/**
 * ENV Provider - Reads secrets from environment variables
 */

import { SecretProvider } from './secret-provider';

export class EnvProvider implements SecretProvider {
  async getSecret(key: string): Promise<string | null> {
    // Check process.env first (higher priority)
    const value = process.env[key];
    if (value != null && value.length > 0) {
      return value;
    }
    return null;
  }

  supports(key: string): boolean {
    return true; // Supports all keys
  }
}

