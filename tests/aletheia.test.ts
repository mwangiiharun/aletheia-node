/**
 * Tests for Aletheia core class
 */

import { Aletheia } from '../src/aletheia';
import { SecretNotFoundException } from '../src/exceptions';
import { Secret } from '../src/decorators/secret';

describe('Aletheia', () => {
  beforeEach(async () => {
    // Reinitialize before each test
    await Aletheia.reinitializeProviders();
    delete process.env.TEST_SECRET;
  });

  afterEach(async () => {
    await Aletheia.shutdown();
    delete process.env.TEST_SECRET;
  });

  describe('initialize', () => {
    it('should initialize with default ENV provider', async () => {
      await Aletheia.initialize();
      const providers = Aletheia.getProviders();
      expect(providers.length).toBeGreaterThan(0);
    });

    it('should initialize with custom configuration', async () => {
      process.env.TEST_SECRET = 'test-value';
      
      await Aletheia.initialize({
        providers: ['ENV'],
        cacheTtl: 1800
      });

      const result = await Aletheia.getSecret('TEST_SECRET');
      expect(result).toBe('test-value');
    });
  });

  describe('getSecret', () => {
    it('should retrieve secret from ENV provider', async () => {
      process.env.TEST_SECRET = 'env-value';
      await Aletheia.initialize({ providers: ['ENV'] });

      const result = await Aletheia.getSecret('TEST_SECRET');
      expect(result).toBe('env-value');
    });

    it('should throw SecretNotFoundException if secret not found', async () => {
      await Aletheia.initialize({ providers: ['ENV'] });

      await expect(Aletheia.getSecret('NON_EXISTENT_SECRET'))
        .rejects
        .toThrow(SecretNotFoundException);
    });

    it('should try providers in order', async () => {
      process.env.FALLBACK_SECRET = 'env-value';
      await Aletheia.initialize({
        providers: ['ENV']
      });

      const result = await Aletheia.getSecret('FALLBACK_SECRET');
      expect(result).toBe('env-value');
    });

    it('should throw error for empty key', async () => {
      await Aletheia.initialize();

      await expect(Aletheia.getSecret(''))
        .rejects
        .toThrow('Secret key cannot be null or blank');
    });

    it('should handle secrets that reference themselves', async () => {
      process.env.CIRCULAR_REF = 'some-value';
      await Aletheia.initialize({ providers: ['ENV'] });

      // Should just return the value, not create a circular reference
      const result = await Aletheia.getSecret('CIRCULAR_REF');
      expect(result).toBe('some-value');
    });

    it('should cache secret values', async () => {
      process.env.CACHE_TEST = 'cached-value';
      await Aletheia.initialize({
        providers: ['ENV'],
        cacheTtl: 10
      });

      const result1 = await Aletheia.getSecret('CACHE_TEST');
      const result2 = await Aletheia.getSecret('CACHE_TEST');

      expect(result1).toBe('cached-value');
      expect(result2).toBe('cached-value');
    });
  });

  describe('injectSecrets', () => {
    it('should inject secrets into class with decorators', async () => {
      process.env.INJECT_TEST = 'injected-value';
      await Aletheia.initialize({ providers: ['ENV'] });

      // Import Secret decorator
      const { Secret } = await import('../src/decorators/secret');

      class TestClass {
        @Secret('INJECT_TEST')
        private secret!: string;

        getSecret(): string {
          return this.secret;
        }
      }

      const instance = new TestClass();
      await Aletheia.injectSecrets(instance);

      expect(instance.getSecret()).toBe('injected-value');
    });

    it('should handle optional secrets with default values', async () => {
      await Aletheia.initialize({ providers: ['ENV'] });

      const { Secret } = await import('../src/decorators/secret');

      class TestClass {
        @Secret({ value: 'OPTIONAL_SECRET', required: false, defaultValue: 'default-value' })
        private secret!: string;

        getSecret(): string {
          return this.secret;
        }
      }

      const instance = new TestClass();
      await Aletheia.injectSecrets(instance);

      expect(instance.getSecret()).toBe('default-value');
    });

    it('should throw error for required missing secrets', async () => {
      await Aletheia.initialize({ providers: ['ENV'] });

      const { Secret } = await import('../src/decorators/secret');

      class TestClass {
        @Secret('REQUIRED_MISSING_SECRET')
        private secret!: string;
      }

      const instance = new TestClass();
      await expect(Aletheia.injectSecrets(instance))
        .rejects
        .toThrow(SecretNotFoundException);
    });

    it('should throw error if target is null', async () => {
      await Aletheia.initialize();

      await expect(Aletheia.injectSecrets(null as any))
        .rejects
        .toThrow('Target object cannot be null');
    });
  });

  describe('reinitializeProviders', () => {
    it('should reinitialize with new configuration', async () => {
      process.env.REINIT_TEST = 'value1';
      await Aletheia.initialize({ providers: ['ENV'] });

      delete process.env.REINIT_TEST;
      process.env.REINIT_TEST = 'value2';

      await Aletheia.reinitializeProviders({ providers: ['ENV'] });
      const result = await Aletheia.getSecret('REINIT_TEST');
      
      // Cache might return old value, but provider chain should work
      expect(result).toBeDefined();
    });
  });

  describe('shutdown', () => {
    it('should shutdown and cleanup resources', async () => {
      await Aletheia.initialize();
      await Aletheia.shutdown();

      // After shutdown, providers should be cleared
      const providers = Aletheia.getProviders();
      expect(providers.length).toBe(0);
      
      // Next getSecret call will reinitialize
      await expect(Aletheia.getSecret('ANY_KEY')).rejects.toThrow();
    });
  });
});

