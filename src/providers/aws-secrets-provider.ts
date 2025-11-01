/**
 * AWS Secrets Manager Provider
 */

import { SecretProvider } from './secret-provider';
import { AwsConfig } from '../config/aletheia-config';

export class AwsSecretsProvider implements SecretProvider {
  private client: any = null;
  private config: AwsConfig;
  private initialized: boolean = false;

  constructor(config: AwsConfig) {
    this.config = config;
  }

  async getSecret(key: string): Promise<string | null> {
    if (!this.initialized) {
      await this.initialize();
    }

    if (!this.client) {
      return null;
    }

    try {
      const { GetSecretValueCommand } = await import('@aws-sdk/client-secrets-manager');
      const command = new GetSecretValueCommand({
        SecretId: key
      });

      const response = await this.client.send(command);

      // AWS Secrets Manager returns SecretString or SecretBinary
      if (response.SecretString) {
        return response.SecretString;
      }

      // If SecretBinary, convert to string
      if (response.SecretBinary) {
        return Buffer.from(response.SecretBinary).toString('utf-8');
      }

      return null;
    } catch (error: any) {
      // ResourceNotFoundException means secret doesn't exist - return null
      if (error.name === 'ResourceNotFoundException' || error.code === 'ResourceNotFoundException') {
        return null;
      }

      // Log other errors but return null (let other providers try)
      console.debug(`AWS Secrets Manager error for key ${key}:`, error.message);
      return null;
    }
  }

  supports(key: string): boolean {
    // Support all keys - AWS will determine if secret exists
    return true;
  }

  async close(): Promise<void> {
    this.client = null;
    this.initialized = false;
  }

  private async initialize(): Promise<void> {
    try {
      // Dynamic import to avoid requiring AWS SDK as a direct dependency
      const { SecretsManagerClient } = await import('@aws-sdk/client-secrets-manager');

      const clientConfig: any = {
        region: this.config.region
      };

      // Add credentials if provided
      if (this.config.accessKeyId && this.config.secretAccessKey) {
        clientConfig.credentials = {
          accessKeyId: this.config.accessKeyId,
          secretAccessKey: this.config.secretAccessKey
        };
      }

      // Add custom endpoint for local testing (LocalStack, etc.)
      if (this.config.endpointUrl) {
        clientConfig.endpoint = this.config.endpointUrl;
      }

      this.client = new SecretsManagerClient(clientConfig);
      this.initialized = true;
    } catch (error) {
      console.warn('AWS SDK not available. Install @aws-sdk/client-secrets-manager to use AWS provider.');
      this.client = null;
      this.initialized = true; // Mark as initialized to prevent retries
    }
  }
}
