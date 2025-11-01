/**
 * Tests for AwsSecretsProvider
 */

import { AwsSecretsProvider } from '../../src/providers/aws-secrets-provider';
import { AwsConfig } from '../../src/config/aletheia-config';

// Mock AWS SDK
jest.mock('@aws-sdk/client-secrets-manager', () => {
  const mockSend = jest.fn();
  return {
    SecretsManagerClient: jest.fn().mockImplementation(() => ({
      send: mockSend
    })),
    GetSecretValueCommand: jest.fn().mockImplementation((params) => ({
      SecretId: params.SecretId
    })),
    mockSend // Export for test access
  };
});

describe('AwsSecretsProvider', () => {
  let provider: AwsSecretsProvider;
  let config: AwsConfig;

  beforeEach(async () => {
    mockSend.mockClear();
    
    config = {
      region: 'us-east-1'
    };
    provider = new AwsSecretsProvider(config);
    await provider['initialize'](); // Access private method for testing
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getSecret', () => {
    it('should return secret from AWS Secrets Manager', async () => {
      mockSend.mockResolvedValue({
        SecretString: 'aws-secret-value'
      });

      const result = await provider.getSecret('my-secret');
      expect(result).toBe('aws-secret-value');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should handle SecretBinary', async () => {
      mockSend.mockResolvedValue({
        SecretBinary: Buffer.from('binary-secret-value')
      });

      const result = await provider.getSecret('my-secret');
      expect(result).toBe('binary-secret-value');
    });

    it('should return null if secret does not exist', async () => {
      const error = new Error('Secret not found');
      error.name = 'ResourceNotFoundException';
      mockSend.mockRejectedValue(error);

      const result = await provider.getSecret('non-existent-secret');
      expect(result).toBeNull();
    });

    it('should return null on other AWS errors', async () => {
      mockSend.mockRejectedValue(new Error('Network error'));

      const result = await provider.getSecret('my-secret');
      expect(result).toBeNull();
    });

    it('should return null if client not initialized', async () => {
      const uninitializedProvider = new AwsSecretsProvider(config);
      // Don't initialize
      const result = await uninitializedProvider.getSecret('key');
      expect(result).toBeNull();
    });
  });

  describe('supports', () => {
    it('should support all keys', () => {
      expect(provider.supports('ANY_KEY')).toBe(true);
    });
  });

  describe('initialization', () => {
    it('should handle missing AWS SDK gracefully', async () => {
      jest.resetModules();
      jest.doMock('@aws-sdk/client-secrets-manager', () => {
        throw new Error('Module not found');
      });

      const { AwsSecretsProvider: AwsProvider } = await import('../../src/providers/aws-secrets-provider');
      const providerWithoutSdk = new AwsProvider(config);
      await providerWithoutSdk['initialize']();

      const result = await providerWithoutSdk.getSecret('key');
      expect(result).toBeNull();
    });
  });
});

