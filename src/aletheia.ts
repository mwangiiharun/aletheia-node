/**
 * Core Aletheia class - Main entry point for secret resolution and injection
 */

import { SecretProvider } from './providers/secret-provider';
import { EnvProvider } from './providers/env-provider';
import { FileProvider } from './providers/file-provider';
import { CachedProvider } from './providers/cached-provider';
import { AletheiaConfig } from './config/aletheia-config';
import { AletheiaException, SecretNotFoundException } from './exceptions';

/**
 * Main Aletheia class for secret management
 */
export class Aletheia {
  private static providers: SecretProvider[] = [];
  private static initialized: boolean = false;
  private static activeLookups = new Map<number, Set<string>>();

  /**
   * Initialize Aletheia with configuration
   */
  static async initialize(config?: Partial<AletheiaConfig>): Promise<void> {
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
      throw new Error('Secret key cannot be null or empty');
    }

    // Circular reference detection
    const threadId = process.pid;
    let lookups = this.activeLookups.get(threadId);
    if (!lookups) {
      lookups = new Set<string>();
      this.activeLookups.set(threadId, lookups);
    }

    if (lookups.has(key)) {
      throw new Error(`Circular reference detected for key: ${key}`);
    }

    lookups.add(key);

    try {
      for (const provider of this.providers) {
        try {
          const value = await provider.getSecret(key);
          if (value != null && value.length > 0) {
            return value;
          }
        } catch (error) {
          // Continue to next provider
          console.debug(`Provider ${provider.constructor.name} error:`, error);
        }
      }
    } finally {
      lookups.delete(key);
    }

    throw new SecretNotFoundException(key);
  }

  /**
   * Inject secrets into an object using decorators
   */
  static async injectSecrets(target: any): Promise<void> {
    if (!target) {
      throw new Error('Target object cannot be null');
    }

    if (!this.initialized) {
      await this.initialize();
    }

    const secrets = Reflect.getMetadata('aletheia:secrets', target.constructor) || [];
    
    for (const { propertyKey, key, required, defaultValue } of secrets) {
      try {
        const value = await this.getSecret(key);
        target[propertyKey] = value || defaultValue || '';
      } catch (error) {
        if (error instanceof SecretNotFoundException) {
          if (required && !defaultValue) {
            throw error;
          }
          target[propertyKey] = defaultValue || '';
        } else {
          throw error;
        }
      }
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
  static async reinitializeProviders(config?: Partial<AletheiaConfig>): Promise<void> {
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
        console.warn(`Unknown provider type: ${type}`);
        return null;
    }
  }
}

