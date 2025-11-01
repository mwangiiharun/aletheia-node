/**
 * Tests for EnvProvider
 */

import { EnvProvider } from '../../src/providers/env-provider';

describe('EnvProvider', () => {
  let provider: EnvProvider;

  beforeEach(() => {
    provider = new EnvProvider();
    // Clear environment variables
    delete process.env.TEST_SECRET;
  });

  afterEach(() => {
    delete process.env.TEST_SECRET;
  });

  describe('getSecret', () => {
    it('should return secret from environment variable', async () => {
      process.env.TEST_SECRET = 'test-value';
      const result = await provider.getSecret('TEST_SECRET');
      expect(result).toBe('test-value');
    });

    it('should return null if secret does not exist', async () => {
      const result = await provider.getSecret('NON_EXISTENT_SECRET');
      expect(result).toBeNull();
    });

    it('should return null for empty string', async () => {
      process.env.TEST_SECRET = '';
      const result = await provider.getSecret('TEST_SECRET');
      expect(result).toBeNull();
    });

    it('should handle special characters in secret values', async () => {
      const specialValue = 'test@#$%^&*()_+-=[]{}|;:,.<>?';
      process.env.TEST_SECRET = specialValue;
      const result = await provider.getSecret('TEST_SECRET');
      expect(result).toBe(specialValue);
    });
  });

  describe('supports', () => {
    it('should support all keys', () => {
      expect(provider.supports('ANY_KEY')).toBe(true);
      expect(provider.supports('')).toBe(true);
      expect(provider.supports('test-key')).toBe(true);
    });
  });
});

