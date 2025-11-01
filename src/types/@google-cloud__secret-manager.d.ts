// Type declarations for @google-cloud/secret-manager (optional peer dependency)
declare module '@google-cloud/secret-manager' {
  export interface AccessSecretVersionRequest {
    name: string;
  }

  export interface SecretPayload {
    data?: string | Buffer | Uint8Array;
  }

  export interface AccessSecretVersionResponse {
    payload?: SecretPayload;
  }

  export interface SecretManagerServiceClientConfig {
    projectId?: string;
    credentials?: string;
  }

  export class SecretManagerServiceClient {
    constructor(config?: SecretManagerServiceClientConfig);
    accessSecretVersion(
      request: AccessSecretVersionRequest
    ): Promise<[AccessSecretVersionResponse]>;
  }

  // Mock functions for testing (exported by __mocks__/@google-cloud/secret-manager.ts)
  export const mockAccessSecretVersion: jest.Mock;
}

