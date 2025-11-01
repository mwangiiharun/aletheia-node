/**
 * ENV Provider - Reads secrets from environment variables
 * Matches Java implementation: checks environment variables first, then system properties
 */

import { SecretProvider } from './secret-provider';

export class EnvProvider implements SecretProvider {
  async getSecret(key: string): Promise<string | null> {
    // Java checks System.getenv() first, then System.getProperty()
    // In Node.js: process.env is equivalent to both
    const value = process.env[key];
    if (value != null && value.length > 0) {
      return value;
    }
    // No System.getProperty equivalent in Node.js (would be process.env)
    return null;
  }

  supports(key: string): boolean {
    return true; // Supports all keys (matches Java)
  }
}

