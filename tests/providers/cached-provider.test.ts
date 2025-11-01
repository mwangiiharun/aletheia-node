/**
 * Tests for CachedProvider
 */

import { CachedProvider } from '../../src/providers/cached-provider';
import { SecretProvider } from '../../src/providers/secret-provider';

class MockProvider implements SecretProvider {
  private callCount = 0;
  private returnValue: string | null;

  constructor(returnValue: string | null = 'test-secret') {
    this.returnValue = returnValue;
  }

  async getSecret(key: string): Promise<string | null> {
    this.callCount++;
    return this.returnValue;
  }

  supports(key: string): boolean {
    return true;
  }

  getCallCount(): number {
    return this.callCount;
  }
}

describe('CachedProvider', () => {
  it('should cache secret values', async () => {
    const mockProvider = new MockProvider();
    const cachedProvider = new CachedProvider(mockProvider, 10); // 10 second TTL

    const result1 = await cachedProvider.getSecret('TEST_KEY');
    const result2 = await cachedProvider.getSecret('TEST_KEY');

    expect(result1).toBe('test-secret');
    expect(result2).toBe('test-secret');
    expect(mockProvider.getCallCount()).toBe(1); // Should only call underlying provider once
  });

  it('should cache different keys separately', async () => {
    const mockProvider = new MockProvider();
    const cachedProvider = new CachedProvider(mockProvider, 10);

    await cachedProvider.getSecret('KEY1');
    await cachedProvider.getSecret('KEY2');
    await cachedProvider.getSecret('KEY1');

    expect(mockProvider.getCallCount()).toBe(2); // KEY1 twice, KEY2 once
  });

  it('should expire cache after TTL', async () => {
    const mockProvider = new MockProvider();
    const cachedProvider = new CachedProvider(mockProvider, 0.1); // 100ms TTL

    await cachedProvider.getSecret('TEST_KEY');
    await new Promise(resolve => setTimeout(resolve, 150)); // Wait for cache to expire
    await cachedProvider.getSecret('TEST_KEY');

    expect(mockProvider.getCallCount()).toBe(2); // Should call again after expiry
  });

  it('should return null if underlying provider returns null', async () => {
    const mockProvider = new MockProvider(null);
    const cachedProvider = new CachedProvider(mockProvider, 10);

    const result = await cachedProvider.getSecret('TEST_KEY');
    expect(result).toBeNull();
  });

  it('should not cache null values', async () => {
    const mockProvider = new MockProvider(null);
    const cachedProvider = new CachedProvider(mockProvider, 10);

    await cachedProvider.getSecret('TEST_KEY');
    await cachedProvider.getSecret('TEST_KEY');

    // Should call underlying provider each time for null values
    expect(mockProvider.getCallCount()).toBe(2);
  });

  it('should support underlying provider', () => {
    const mockProvider = new MockProvider();
    const cachedProvider = new CachedProvider(mockProvider, 10);

    expect(cachedProvider.supports('TEST_KEY')).toBe(true);
  });

  it('should close underlying provider', async () => {
    let closed = false;
    const mockProvider: SecretProvider = {
      async getSecret() { return 'test'; },
      supports: () => true,
      async close() { closed = true; }
    };

    const cachedProvider = new CachedProvider(mockProvider, 10);
    await cachedProvider.close();

    expect(closed).toBe(true);
  });
});

