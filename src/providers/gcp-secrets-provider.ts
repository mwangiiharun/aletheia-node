/**
 * Google Cloud Secret Manager Provider
 */

import { SecretProvider } from './secret-provider';
import { GcpConfig } from '../config/aletheia-config';

export class GcpSecretsProvider implements SecretProvider {
  private client: any = null;
  private projectId: string;
  private credentialsPath?: string;
  private initialized: boolean = false;

  constructor(config: GcpConfig) {
    this.projectId = config.projectId;
    this.credentialsPath = config.credentialsPath;
  }

  async getSecret(key: string): Promise<string | null> {
    if (!this.initialized) {
      await this.initialize();
    }

    if (!this.client) {
      return null;
    }

    try {
      // GCP Secret Manager uses project path: projects/{project}/secrets/{secret-id}/versions/latest
      const name = `projects/${this.projectId}/secrets/${key}/versions/latest`;
      
      const [version] = await this.client.accessSecretVersion({
        name: name
      });

      // Extract the secret payload
      const payload = version.payload?.data;
      if (!payload) {
        return null;
      }

      // Handle both string and Buffer data
      if (typeof payload === 'string') {
        return payload;
      }

      if (Buffer.isBuffer(payload)) {
        return payload.toString('utf-8');
      }

      // Handle Uint8Array
      if (payload instanceof Uint8Array) {
        return Buffer.from(payload).toString('utf-8');
      }

      return null;
    } catch (error: any) {
      // 5 NOT_FOUND means secret doesn't exist - return null
      if (error.code === 5 || error.message?.includes('NOT_FOUND')) {
        return null;
      }

      // Log other errors but return null (let other providers try)
      console.debug(`GCP Secret Manager error for key ${key}:`, error.message);
      return null;
    }
  }

  supports(key: string): boolean {
    // Support all keys - GCP will determine if secret exists
    return true;
  }

  async close(): Promise<void> {
    this.client = null;
    this.initialized = false;
  }

  private async initialize(): Promise<void> {
    try {
      // Dynamic import to avoid requiring GCP SDK as a direct dependency
      const { SecretManagerServiceClient } = await import('@google-cloud/secret-manager');

      const clientConfig: any = {};

      // Add credentials path if provided
      if (this.credentialsPath) {
        clientConfig.keyFilename = this.credentialsPath;
      }

      // If no credentials path, GCP client will use Application Default Credentials
      // (GOOGLE_APPLICATION_CREDENTIALS env var or metadata server)

      this.client = new SecretManagerServiceClient(clientConfig);
      this.initialized = true;
    } catch (error) {
      console.warn('GCP Secret Manager SDK not available. Install @google-cloud/secret-manager to use GCP provider.');
      this.client = null;
      this.initialized = true; // Mark as initialized to prevent retries
    }
  }
}

