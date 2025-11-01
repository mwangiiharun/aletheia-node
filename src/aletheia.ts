/**
 * Core Aletheia class - Main entry point for secret resolution and injection
 */

import { SecretProvider } from './providers/secret-provider';
import { EnvProvider } from './providers/env-provider';
import { FileProvider } from './providers/file-provider';
import { CachedProvider } from './providers/cached-provider';
import { AletheiaConfig, AletheiaConfigOptions } from './config/aletheia-config';
import { 
  AletheiaException, 
  SecretNotFoundException, 
  InvalidSecretKeyException,
  CircularSecretReferenceException,
  ProviderException,
  SecretInjectionException
} from './exceptions';

/**
 * Main Aletheia class for secret management
 */
export class Aletheia {
  private static providers: SecretProvider[] = [];
  private static initialized: boolean = false;
  private static activeLookups = new Map<number, Set<string>>(); // Key 0 for main call stack

  /**
   * Initialize Aletheia with configuration
   */
  static async initialize(config?: Partial<AletheiaConfigOptions>): Promise<void> {
    if (this.initialized) {
      return;
    }

    const aletheiaConfig = AletheiaConfig.load(config);
    const providerOrder = aletheiaConfig.providers || ['ENV'];
    const cacheTtl = aletheiaConfig.cacheTtl || 3600;

    this.providers = [];

    for (const type of providerOrder) {
      const provider = await this.createProvider(type.toUpperCase(), aletheiaConfig);
      if (provider) {
        this.providers.push(new CachedProvider(provider, cacheTtl));
      }
    }

    // Default to ENV provider if no providers configured
    if (this.providers.length === 0) {
      this.providers.push(new CachedProvider(new EnvProvider(), cacheTtl));
    }

    this.initialized = true;
  }

  /**
   * Get a secret by key from the provider chain
   */
  static async getSecret(key: string): Promise<string> {
    if (!this.initialized) {
      await this.initialize();
    }

    if (!key || key.trim().length === 0) {
      throw new InvalidSecretKeyException('Secret key cannot be null or blank');
    }

    // Circular reference detection - use a simple Set since Node.js is single-threaded
    // We track active lookups per call stack
    const activeLookups = this.activeLookups.get(0) || new Set<string>();
    if (activeLookups.has(key)) {
      throw new CircularSecretReferenceException(`Circular reference detected for key: ${key}`);
    }

    activeLookups.add(key);
    this.activeLookups.set(0, activeLookups);

    try {
      for (const provider of this.providers) {
        try {
          const value = await provider.getSecret(key);
          if (value != null && value.length > 0) {
            return value;
          }
        } catch (error: any) {
          // Only catch ProviderException-equivalent errors and continue
          // Other exceptions should propagate (matching Java behavior)
          if (error && error instanceof ProviderException) {
            // Continue to next provider
            console.debug(`Provider ${provider.constructor.name} error:`, error.message);
          } else {
            // Re-throw non-provider exceptions (matching Java behavior)
            throw new ProviderException(provider.constructor.name, error);
          }
        }
      }
    } finally {
      activeLookups.delete(key);
      if (activeLookups.size === 0) {
        this.activeLookups.delete(0);
      }
    }

    throw new SecretNotFoundException(key);
  }

  /**
   * Inject secrets into an object using decorators
   * Matches Java implementation: walks class hierarchy, skips static/readonly fields
   */
  static async injectSecrets(target: any): Promise<void> {
    if (!target) {
      throw new AletheiaException('Target object cannot be null for injection');
    }

    if (!this.initialized) {
      await this.initialize();
    }

    // Walk up the class hierarchy (matching Java's while (clazz != null) loop)
    let clazz = target.constructor;
    const processedFields = new Set<string>(); // Track processed fields to avoid duplicates

    while (clazz && clazz !== Object && clazz !== Function) {
      // Get metadata for this specific class level
      const secrets = Reflect.getMetadata('aletheia:secrets', clazz) || [];
      
      for (const { propertyKey, key, required, defaultValue } of secrets) {
        // Skip if we've already processed this field (from parent class)
        if (processedFields.has(propertyKey)) {
          continue;
        }

        // Check if field is static or readonly (TypeScript readonly = Java final)
        // Note: TypeScript doesn't expose static/readonly at runtime the same way,
        // so we rely on the decorator metadata. Static fields shouldn't have decorators applied.
        const descriptor = Object.getOwnPropertyDescriptor(clazz.prototype, propertyKey);
        if (descriptor && (descriptor.writable === false)) {
          // Field is readonly (final in Java), skip it
          processedFields.add(propertyKey);
          continue;
        }

        processedFields.add(propertyKey);

        try {
          const value = await this.resolveSecretValue(key, required, defaultValue || '');
          target[propertyKey] = value;
        } catch (error: any) {
          if (error instanceof SecretNotFoundException) {
            if (required && !defaultValue) {
              throw error;
            }
            target[propertyKey] = defaultValue || '';
          } else {
            throw new SecretInjectionException(propertyKey, error);
          }
        }
      }

      // Move to parent class
      clazz = Object.getPrototypeOf(clazz);
    }
  }

  /**
   * Resolve secret value with default handling (matches Java resolveSecretValue)
   */
  private static async resolveSecretValue(key: string, required: boolean, defaultValue: string): Promise<string> {
    try {
      const value = await this.getSecret(key);
      return (value != null && value.length > 0) ? value : defaultValue;
    } catch (error) {
      if (error instanceof SecretNotFoundException) {
        if (required && !defaultValue) {
          throw error;
        }
        return defaultValue;
      }
      throw error;
    }
  }

  /**
   * Get the list of active providers
   */
  static getProviders(): SecretProvider[] {
    return [...this.providers];
  }

  /**
   * Reinitialize providers (useful for testing)
   */
  static async reinitializeProviders(config?: Partial<AletheiaConfigOptions>): Promise<void> {
    this.providers = [];
    this.initialized = false;
    await this.initialize(config);
  }

  /**
   * Shutdown and cleanup resources
   */
  static async shutdown(): Promise<void> {
    for (const provider of this.providers) {
      if (typeof provider.close === 'function') {
        await provider.close();
      }
    }
    this.providers = [];
    this.initialized = false;
    this.activeLookups.clear();
  }

  /**
   * Create a provider instance based on type
   */
  private static async createProvider(
    type: string,
    config: AletheiaConfig
  ): Promise<SecretProvider | null> {
    switch (type) {
      case 'ENV':
        return new EnvProvider();
      
      case 'FILE':
        if (config.file?.path) {
          return new FileProvider(config.file.path);
        }
        return null;
      
      case 'AWS':
        try {
          const { AwsSecretsProvider } = await import('./providers/aws-secrets-provider');
          if (config.aws?.region) {
            return new AwsSecretsProvider(config.aws);
          }
        } catch (error: any) {
          console.warn('AWS SDK not available:', error?.message || error);
        }
        return null;
      
      case 'GCP':
        try {
          const { GcpSecretsProvider } = await import('./providers/gcp-secrets-provider');
          if (config.gcp?.projectId) {
            return new GcpSecretsProvider(config.gcp);
          }
        } catch (error: any) {
          console.warn('GCP SDK not available:', error?.message || error);
        }
        return null;
      
      case 'VAULT':
        try {
          const { VaultProvider } = await import('./providers/vault-provider');
          if (config.vault?.url && config.vault?.token) {
            return new VaultProvider(config.vault);
          }
        } catch (error: any) {
          console.warn('Vault client not available:', error?.message || error);
        }
        return null;
      
      default:
        console.warn(`Unknown provider type '${type}'; defaulting to EnvProvider`);
        return new EnvProvider();
    }
  }
}

