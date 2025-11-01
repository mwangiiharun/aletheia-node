/**
 * Tests for GcpSecretsProvider
 */

import { GcpSecretsProvider } from '../../src/providers/gcp-secrets-provider';
import { GcpConfig } from '../../src/config/aletheia-config';

// Mock GCP SDK
const mockAccessSecretVersion = jest.fn();
const MockSecretManagerServiceClient = jest.fn().mockImplementation(() => ({
  accessSecretVersion: mockAccessSecretVersion
}));

jest.mock('@google-cloud/secret-manager', () => {
  return {
    SecretManagerServiceClient: MockSecretManagerServiceClient
  };
});

describe('GcpSecretsProvider', () => {
  let provider: GcpSecretsProvider;
  let config: GcpConfig;

  beforeEach(async () => {
    mockAccessSecretVersion.mockClear();
    
    config = {
      projectId: 'test-project'
    };
    provider = new GcpSecretsProvider(config);
    await provider['initialize']();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getSecret', () => {
    it('should return secret from GCP Secret Manager', async () => {
      mockAccessSecretVersion.mockResolvedValue([{
        payload: {
          data: Buffer.from('gcp-secret-value')
        }
      }]);

      const result = await provider.getSecret('my-secret');
      expect(result).toBe('gcp-secret-value');
      expect(mockAccessSecretVersion).toHaveBeenCalledWith({
        name: 'projects/test-project/secrets/my-secret/versions/latest'
      });
    });

    it('should handle string payload', async () => {
      mockAccessSecretVersion.mockResolvedValue([{
        payload: {
          data: 'string-secret-value'
        }
      }]);

      const result = await provider.getSecret('my-secret');
      expect(result).toBe('string-secret-value');
    });

    it('should handle Uint8Array payload', async () => {
      const uint8Array = new Uint8Array([104, 101, 108, 108, 111]); // "hello"
      mockAccessSecretVersion.mockResolvedValue([{
        payload: {
          data: uint8Array
        }
      }]);

      const result = await provider.getSecret('my-secret');
      expect(result).toBe('hello');
    });

    it('should return null if secret does not exist', async () => {
      const error: any = new Error('Secret not found');
      error.code = 5; // NOT_FOUND
      mockAccessSecretVersion.mockRejectedValue(error);

      const result = await provider.getSecret('non-existent-secret');
      expect(result).toBeNull();
    });

    it('should return null on other GCP errors', async () => {
      mockAccessSecretVersion.mockRejectedValue(new Error('Permission denied'));

      const result = await provider.getSecret('my-secret');
      expect(result).toBeNull();
    });

    it('should return null if payload is missing', async () => {
      mockAccessSecretVersion.mockResolvedValue([{}]);

      const result = await provider.getSecret('my-secret');
      expect(result).toBeNull();
    });
  });

  describe('supports', () => {
    it('should support all keys', () => {
      expect(provider.supports('ANY_KEY')).toBe(true);
    });
  });
});

