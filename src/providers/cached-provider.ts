/**
 * CachedProvider - Wraps a provider with TTL-based caching
 */

import { SecretProvider } from './secret-provider';

interface CacheEntry {
  value: string;
  expiresAt: number;
}

export class CachedProvider implements SecretProvider {
  private provider: SecretProvider;
  private ttl: number; // TTL in seconds
  private cache: Map<string, CacheEntry> = new Map();

  constructor(provider: SecretProvider, ttlSeconds: number) {
    this.provider = provider;
    this.ttl = ttlSeconds * 1000; // Convert to milliseconds
  }

  async getSecret(key: string): Promise<string | null> {
    const now = Date.now();
    const cached = this.cache.get(key);

    // Return cached value if valid
    if (cached && cached.expiresAt > now) {
      return cached.value;
    }

    // Fetch from underlying provider
    const value = await this.provider.getSecret(key);

    // Cache the value if found
    if (value != null) {
      this.cache.set(key, {
        value,
        expiresAt: now + this.ttl
      });
    }

    return value;
  }

  supports(key: string): boolean {
    return this.provider.supports(key);
  }

  async close(): Promise<void> {
    this.cache.clear();
    if (this.provider.close) {
      await this.provider.close();
    }
  }
}

