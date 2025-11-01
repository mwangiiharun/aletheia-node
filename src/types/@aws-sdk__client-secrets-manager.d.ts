// Type declarations for @aws-sdk/client-secrets-manager (optional peer dependency)
declare module '@aws-sdk/client-secrets-manager' {
  export interface GetSecretValueCommandInput {
    SecretId: string;
  }

  export class GetSecretValueCommand {
    constructor(input: GetSecretValueCommandInput);
  }

  export interface SecretsManagerClientConfig {
    region?: string;
    credentials?: {
      accessKeyId?: string;
      secretAccessKey?: string;
    };
    endpoint?: string;
  }

  export class SecretsManagerClient {
    constructor(config?: SecretsManagerClientConfig);
    send(command: any): Promise<any>;
  }

  // Mock functions for testing (exported by __mocks__/@aws-sdk/client-secrets-manager.ts)
  export const mockSend: jest.Mock;
}

