/**
 * Aletheia Configuration
 */

export interface AwsConfig {
  region: string;
  accessKeyId?: string;
  secretAccessKey?: string;
  endpointUrl?: string;
}

export interface GcpConfig {
  projectId: string;
  credentialsPath?: string;
}

export interface VaultConfig {
  url: string;
  token: string;
  path?: string;
}

export interface FileConfig {
  path: string;
}

export interface AletheiaConfigOptions {
  providers?: string[];
  cacheTtl?: number; // TTL in seconds
  file?: FileConfig;
  aws?: AwsConfig;
  gcp?: GcpConfig;
  vault?: VaultConfig;
}

export class AletheiaConfig implements AletheiaConfigOptions {
  providers: string[];
  cacheTtl: number;
  file?: FileConfig;
  aws?: AwsConfig;
  gcp?: GcpConfig;
  vault?: VaultConfig;

  constructor(config?: Partial<AletheiaConfigOptions>) {
    // Load from environment variables first, then override with provided config
    this.providers = config?.providers || 
      (process.env.ALETHEIA_PROVIDERS ? process.env.ALETHEIA_PROVIDERS.split(',').map(p => p.trim()) : ['ENV']);
    
    this.cacheTtl = config?.cacheTtl || 
      (process.env.ALETHEIA_CACHE_TTL ? parseInt(process.env.ALETHEIA_CACHE_TTL, 10) : 3600);

    // File provider config
    if (config?.file?.path || process.env.FILE_PATH) {
      this.file = {
        path: config?.file?.path || process.env.FILE_PATH || ''
      };
    }

    // AWS config
    if (process.env.AWS_REGION || config?.aws) {
      this.aws = {
        region: config?.aws?.region || process.env.AWS_REGION || '',
        accessKeyId: config?.aws?.accessKeyId || process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: config?.aws?.secretAccessKey || process.env.AWS_SECRET_ACCESS_KEY,
        endpointUrl: config?.aws?.endpointUrl || process.env.AWS_ENDPOINT_URL
      };
    }

    // GCP config
    if (process.env.GCP_PROJECT_ID || config?.gcp) {
      this.gcp = {
        projectId: config?.gcp?.projectId || process.env.GCP_PROJECT_ID || '',
        credentialsPath: config?.gcp?.credentialsPath || process.env.GOOGLE_APPLICATION_CREDENTIALS
      };
    }

    // Vault config
    if (process.env.VAULT_URL || config?.vault) {
      this.vault = {
        url: config?.vault?.url || process.env.VAULT_URL || '',
        token: config?.vault?.token || process.env.VAULT_TOKEN || '',
        path: config?.vault?.path || process.env.VAULT_PATH
      };
    }
  }

  static load(config?: Partial<AletheiaConfigOptions>): AletheiaConfig {
    return new AletheiaConfig(config);
  }
}

