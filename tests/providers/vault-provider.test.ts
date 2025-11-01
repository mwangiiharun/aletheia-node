/**
 * Tests for VaultProvider
 */

import { VaultProvider } from '../../src/providers/vault-provider';
import { VaultConfig } from '../../src/config/aletheia-config';

// Import mocks from the mocked module
import vault, { mockRead, mockHealth } from 'node-vault';

describe('VaultProvider', () => {
  let provider: VaultProvider;
  let config: VaultConfig;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockRead.mockClear();
    mockHealth.mockClear();
    mockHealth.mockResolvedValue({});
    
    config = {
      url: 'http://vault:8200',
      token: 'test-token',
      path: 'secret/data/myapp'
    };
    provider = new VaultProvider(config);
    await provider['initialize']();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getSecret', () => {
    it('should return secret from Vault KV v2', async () => {
      mockRead.mockResolvedValue({
        data: {
          data: {
            'my-secret-key': 'vault-secret-value'
          }
        }
      });

      const result = await provider.getSecret('my-secret-key');
      expect(result).toBe('vault-secret-value');
      expect(mockRead).toHaveBeenCalledWith(expect.stringContaining('my-secret-key'));
    });

    it('should handle KV v2 with single value', async () => {
      mockRead.mockResolvedValue({
        data: {
          data: {
            'password': 'secret123'
          }
        }
      });

      const result = await provider.getSecret('password');
      expect(result).toBe('secret123');
    });

    it('should fallback to KV v1 if KV v2 fails', async () => {
      mockRead.mockRejectedValueOnce({
        response: { statusCode: 404 }
      });

      mockRead.mockResolvedValueOnce({
        data: {
          'my-secret-key': 'vault-v1-value'
        }
      });

      const result = await provider.getSecret('my-secret-key');
      expect(result).toBe('vault-v1-value');
    });

    it('should return null if secret does not exist', async () => {
      mockRead.mockRejectedValue({
        response: { statusCode: 404 }
      });

      const result = await provider.getSecret('non-existent-secret');
      expect(result).toBeNull();
    });

    it('should return null on other Vault errors', async () => {
      mockRead.mockRejectedValue(new Error('Permission denied'));

      const result = await provider.getSecret('my-secret');
      expect(result).toBeNull();
    });

    it('should handle path without /data prefix', async () => {
      mockRead.mockClear();
      
      const providerWithV1Path = new VaultProvider({
        url: 'http://vault:8200',
        token: 'test-token',
        path: 'secret/myapp'
      });
      await providerWithV1Path['initialize']();

      mockRead.mockResolvedValue({
        data: {
          'key': 'value'
        }
      });

      const result = await providerWithV1Path.getSecret('key');
      expect(result).toBe('value');
    });
  });

  describe('supports', () => {
    it('should support all keys', () => {
      expect(provider.supports('ANY_KEY')).toBe(true);
    });
  });
});
