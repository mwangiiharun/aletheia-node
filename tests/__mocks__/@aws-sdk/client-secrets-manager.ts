// Mock for @aws-sdk/client-secrets-manager
export const mockSend = jest.fn();

export const SecretsManagerClient = jest.fn().mockImplementation(() => ({
  send: mockSend
}));

export const GetSecretValueCommand = jest.fn().mockImplementation((params: any) => ({
  SecretId: params.SecretId
}));
