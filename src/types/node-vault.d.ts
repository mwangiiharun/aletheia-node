// Type declarations for node-vault (optional peer dependency)
declare module 'node-vault' {
  interface VaultOptions {
    endpoint?: string;
    token?: string;
  }

  interface VaultResponse {
    data?: any;
  }

  interface VaultClient {
    read(path: string): Promise<VaultResponse>;
    health(): Promise<any>;
  }

  function vault(options?: VaultOptions): VaultClient;
  export default vault;

  // Mock functions for testing (exported by __mocks__/node-vault.ts)
  export const mockRead: jest.Mock;
  export const mockHealth: jest.Mock;
}

