# Getting Started

Quick start guide for using Aletheia Node.js in your projects.

## Installation

```bash
npm install @aletheia/node
```

### Peer Dependencies (Optional)

For cloud providers, install the corresponding SDK:

```bash
# AWS Secrets Manager
npm install @aws-sdk/client-secrets-manager

# Google Cloud Secret Manager
npm install @google-cloud/secret-manager

# HashiCorp Vault
npm install node-vault
```

## Basic Usage

### 1. Initialize Aletheia

```typescript
import { Aletheia } from '@aletheia/node';

// Initialize with default ENV provider
await Aletheia.initialize();

// Or with custom configuration
await Aletheia.initialize({
  providers: ['ENV', 'FILE'],
  file: { path: './secrets.json' }
});
```

### 2. Get a Secret

```typescript
import { Aletheia } from '@aletheia/node';

await Aletheia.initialize({ providers: ['ENV'] });

try {
  const secret = await Aletheia.getSecret('DATABASE_PASSWORD');
  console.log('Secret:', secret);
} catch (error) {
  if (error instanceof SecretNotFoundException) {
    console.error('Secret not found:', error.key);
  }
}
```

### 3. Use Decorators

```typescript
import { Aletheia, Secret } from '@aletheia/node';

class DatabaseConfig {
  @Secret('DATABASE_URL')
  private url!: string;

  @Secret({ value: 'DATABASE_PASSWORD', required: true })
  private password!: string;

  @Secret({ value: 'API_KEY', required: false, defaultValue: 'default-key' })
  private apiKey!: string;

  async init() {
    await Aletheia.injectSecrets(this);
  }
}

const config = new DatabaseConfig();
await config.init();
```

## Provider Configuration

### Environment Variables

```typescript
await Aletheia.initialize({
  providers: ['ENV']
});
```

### File Provider

```typescript
await Aletheia.initialize({
  providers: ['FILE'],
  file: {
    path: './secrets.json'
  }
});
```

### AWS Secrets Manager

```typescript
await Aletheia.initialize({
  providers: ['AWS'],
  aws: {
    region: 'us-east-1',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  }
});
```

### Google Cloud Secret Manager

```typescript
await Aletheia.initialize({
  providers: ['GCP'],
  gcp: {
    projectId: 'my-project-id',
    credentialsPath: process.env.GOOGLE_APPLICATION_CREDENTIALS
  }
});
```

### HashiCorp Vault

```typescript
await Aletheia.initialize({
  providers: ['VAULT'],
  vault: {
    url: 'http://vault:8200',
    token: process.env.VAULT_TOKEN,
    path: 'secret/data/myapp'
  }
});
```

## Environment Variables

You can also configure Aletheia using environment variables:

```bash
# Provider order (comma-separated)
export ALETHEIA_PROVIDERS=ENV,FILE,AWS

# Cache TTL in seconds
export ALETHEIA_CACHE_TTL=3600

# File provider
export FILE_PATH=./secrets.json

# AWS provider
export AWS_REGION=us-east-1
export AWS_ACCESS_KEY_ID=your-key
export AWS_SECRET_ACCESS_KEY=your-secret

# GCP provider
export GCP_PROJECT_ID=my-project
export GOOGLE_APPLICATION_CREDENTIALS=/path/to/credentials.json

# Vault provider
export VAULT_URL=http://vault:8200
export VAULT_TOKEN=your-token
export VAULT_PATH=secret/data/myapp
```

## Next Steps

- [Providers](./Providers.md) - Detailed provider documentation
- [Secret Injection](./Secret-Injection.md) - Using decorators
- [Error Handling](./Error-Handling.md) - Exception handling
- [Advanced Usage](./Advanced-Usage.md) - Custom providers and patterns
- [Express Integration](./Express-Integration.md) - Express.js integration guide
- [NestJS Integration](./NestJS-Integration.md) - NestJS integration guide

