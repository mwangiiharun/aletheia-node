/**
 * Tests for AletheiaConfig
 */

import { AletheiaConfig } from '../../src/config/aletheia-config';

describe('AletheiaConfig', () => {
  beforeEach(() => {
    // Clear environment variables
    delete process.env.ALETHEIA_PROVIDERS;
    delete process.env.ALETHEIA_CACHE_TTL;
    delete process.env.FILE_PATH;
    delete process.env.AWS_REGION;
    delete process.env.AWS_ACCESS_KEY_ID;
    delete process.env.AWS_SECRET_ACCESS_KEY;
    delete process.env.GCP_PROJECT_ID;
    delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
    delete process.env.VAULT_URL;
    delete process.env.VAULT_TOKEN;
    delete process.env.VAULT_PATH;
  });

  it('should load from environment variables', () => {
    process.env.ALETHEIA_PROVIDERS = 'ENV,FILE';
    process.env.ALETHEIA_CACHE_TTL = '1800';
    process.env.FILE_PATH = '/path/to/secrets.json';
    process.env.AWS_REGION = 'us-east-1';
    process.env.GCP_PROJECT_ID = 'test-project';
    process.env.VAULT_URL = 'http://vault:8200';
    process.env.VAULT_TOKEN = 'test-token';

    const config = AletheiaConfig.load();

    expect(config.providers).toEqual(['ENV', 'FILE']);
    expect(config.cacheTtl).toBe(1800);
    expect(config.file?.path).toBe('/path/to/secrets.json');
    expect(config.aws?.region).toBe('us-east-1');
    expect(config.gcp?.projectId).toBe('test-project');
    expect(config.vault?.url).toBe('http://vault:8200');
  });

  it('should use default values when environment variables are not set', () => {
    const config = AletheiaConfig.load();

    expect(config.providers).toEqual(['ENV']);
    expect(config.cacheTtl).toBe(3600);
  });

  it('should override with provided config', () => {
    const config = AletheiaConfig.load({
      providers: ['VAULT', 'AWS'],
      cacheTtl: 7200,
      file: {
        path: './custom-secrets.json'
      }
    });

    expect(config.providers).toEqual(['VAULT', 'AWS']);
    expect(config.cacheTtl).toBe(7200);
    expect(config.file?.path).toBe('./custom-secrets.json');
  });

  it('should handle AWS configuration', () => {
    process.env.AWS_REGION = 'eu-west-1';
    process.env.AWS_ACCESS_KEY_ID = 'test-key';
    process.env.AWS_SECRET_ACCESS_KEY = 'test-secret';

    const config = AletheiaConfig.load();

    expect(config.aws?.region).toBe('eu-west-1');
    expect(config.aws?.accessKeyId).toBe('test-key');
    expect(config.aws?.secretAccessKey).toBe('test-secret');
  });

  it('should handle GCP configuration', () => {
    process.env.GCP_PROJECT_ID = 'my-project';
    process.env.GOOGLE_APPLICATION_CREDENTIALS = '/path/to/creds.json';

    const config = AletheiaConfig.load();

    expect(config.gcp?.projectId).toBe('my-project');
    expect(config.gcp?.credentialsPath).toBe('/path/to/creds.json');
  });

  it('should handle Vault configuration', () => {
    process.env.VAULT_URL = 'https://vault.example.com';
    process.env.VAULT_TOKEN = 'vault-token';
    process.env.VAULT_PATH = 'secret/data/myapp';

    const config = AletheiaConfig.load();

    expect(config.vault?.url).toBe('https://vault.example.com');
    expect(config.vault?.token).toBe('vault-token');
    expect(config.vault?.path).toBe('secret/data/myapp');
  });
});

