/**
 * HashiCorp Vault Provider
 */

import { SecretProvider } from './secret-provider';
import { VaultConfig } from '../config/aletheia-config';

export class VaultProvider implements SecretProvider {
  private vault: any = null;
  private config: VaultConfig;
  private initialized: boolean = false;
  private basePath: string;

  constructor(config: VaultConfig) {
    this.config = config;
    // Default path prefix for KV v2: secret/data/{path}
    // For KV v1: secret/{path}
    this.basePath = config.path || 'secret/data';
  }

  async getSecret(key: string): Promise<string | null> {
    if (!this.initialized) {
      await this.initialize();
    }

    if (!this.vault) {
      return null;
    }

    try {
      // Construct the full path
      // For KV v2: secret/data/{basePath}/{key}
      // For KV v1: secret/{basePath}/{key}
      const path = this.buildSecretPath(key);

      // Try KV v2 first (most common)
      try {
        const response = await this.vault.read(path);
        
        // KV v2 returns data.data.{key}
        if (response.data?.data?.[key]) {
          return response.data.data[key];
        }

        // If key is the secret name itself in KV v2
        if (response.data?.data) {
          const data = response.data.data;
          // Check if the key matches any field in the secret
          if (typeof data === 'object') {
            // Return the first value if it's a single-key object
            const values = Object.values(data);
            if (values.length === 1 && typeof values[0] === 'string') {
              return values[0] as string;
            }
            // Otherwise try to find a field matching the key
            if (key in data && typeof data[key] === 'string') {
              return data[key] as string;
            }
          }
        }

        // Fallback: try KV v1 format
        if (response.data?.[key]) {
          return response.data[key];
        }

        // If data is a string, return it directly
        if (typeof response.data === 'string') {
          return response.data;
        }

        return null;
      } catch (v2Error: any) {
        // If KV v2 fails, try KV v1 format
        if (v2Error.response?.statusCode === 404) {
          const v1Path = this.buildSecretPathV1(key);
          try {
            const response = await this.vault.read(v1Path);
            if (response.data?.[key]) {
              return response.data[key];
            }
            // If data is a string, return it directly
            if (typeof response.data === 'string') {
              return response.data;
            }
          } catch (v1Error) {
            // Both formats failed - secret doesn't exist
            return null;
          }
        }
        return null;
      }
    } catch (error: any) {
      // 404 means secret doesn't exist - return null
      if (error.response?.statusCode === 404 || error.statusCode === 404) {
        return null;
      }

      // Log other errors but return null (let other providers try)
      console.debug(`Vault error for key ${key}:`, error.message);
      return null;
    }
  }

  supports(key: string): boolean {
    // Support all keys - Vault will determine if secret exists
    return true;
  }

  async close(): Promise<void> {
    this.vault = null;
    this.initialized = false;
  }

  private async initialize(): Promise<void> {
    try {
      // Dynamic import to avoid requiring vault client as a direct dependency
      const vault = (await import('node-vault')).default;

      this.vault = vault({
        endpoint: this.config.url,
        token: this.config.token
      });

      // Test connection
      await this.vault.health();

      this.initialized = true;
    } catch (error) {
      console.warn('Vault client not available. Install node-vault to use Vault provider.');
      this.vault = null;
      this.initialized = true; // Mark as initialized to prevent retries
    }
  }

  /**
   * Build secret path for KV v2 (most common)
   */
  private buildSecretPath(key: string): string {
    // If basePath already includes 'data', use as-is
    // For KV v2: secret/data/{basePath}/{key}
    // The basePath should be the full path to the secret location
    if (this.basePath.includes('/data/')) {
      return `${this.basePath}/${key}`;
    }
    // If basePath ends with /data, append the key
    if (this.basePath.endsWith('/data')) {
      return `${this.basePath}/${key}`;
    }
    // Otherwise, assume KV v2 format: secret/data/{basePath}/{key}
    return `${this.basePath}/${key}`;
  }

  /**
   * Build secret path for KV v1
   */
  private buildSecretPathV1(key: string): string {
    // Remove '/data' if present for KV v1
    const v1BasePath = this.basePath.replace('/data', '');
    return `${v1BasePath}/${key}`;
  }
}

