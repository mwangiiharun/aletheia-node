// Mock for @google-cloud/secret-manager
export const mockAccessSecretVersion = jest.fn();

export const SecretManagerServiceClient = jest.fn().mockImplementation(() => ({
  accessSecretVersion: mockAccessSecretVersion
}));
