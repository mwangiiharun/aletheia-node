/**
 * Tests for AwsSecretsProvider
 */

import { AwsSecretsProvider } from '../../src/providers/aws-secrets-provider';
import { AwsConfig } from '../../src/config/aletheia-config';
import { SecretsManagerClient } from '@aws-sdk/client-secrets-manager';
import { mockSend } from '@aws-sdk/client-secrets-manager';

describe('AwsSecretsProvider', () => {
  let provider: AwsSecretsProvider;
  let config: AwsConfig;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockSend.mockClear();
    
    config = {
      region: 'us-east-1'
    };
    provider = new AwsSecretsProvider(config);
    await provider['initialize']();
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
      const binaryBuffer = Buffer.from('binary-secret-value');
      mockSend.mockResolvedValue({
        SecretBinary: binaryBuffer
      });

      const result = await provider.getSecret('my-secret');
      expect(result).toBe('binary-secret-value');
    });

    it('should return null if secret does not exist', async () => {
      const error: any = new Error('Secret not found');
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
      const result = await uninitializedProvider.getSecret('key');
      expect(result).toBeNull();
    });
  });

  describe('supports', () => {
    it('should support all keys', () => {
      expect(provider.supports('ANY_KEY')).toBe(true);
    });
  });
});
