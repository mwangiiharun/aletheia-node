# Providers

Aletheia supports multiple secret providers that are queried in a configurable order.

## Provider Chain

Providers are queried in the order specified in configuration. The first provider to return a value wins.

```typescript
await Aletheia.initialize({
  providers: ['VAULT', 'AWS', 'FILE', 'ENV']
});
```

In this example, Aletheia will:
1. Try Vault first
2. If not found, try AWS Secrets Manager
3. If not found, try File provider
4. If not found, try Environment variables
5. If still not found, throw `SecretNotFoundException`

## Supported Providers

### ENV Provider

Reads from environment variables. Always available, no setup required.

```typescript
await Aletheia.initialize({ providers: ['ENV'] });

// Reads from process.env.DATABASE_PASSWORD
const password = await Aletheia.getSecret('DATABASE_PASSWORD');
```

**Configuration:**
- No configuration required
- Reads from `process.env`

**When to use:**
- Local development
- Docker containers with env vars
- Simple deployments

### FILE Provider

Reads secrets from a JSON file.

```typescript
await Aletheia.initialize({
  providers: ['FILE'],
  file: { path: './secrets.json' }
});
```

**File format:**
```json
{
  "DATABASE_PASSWORD": "secret123",
  "API_KEY": "key456",
  "NESTED_SECRET": {
    "value": "nested-value"
  }
}
```

**Configuration:**
- `path`: Path to JSON file (required)

**When to use:**
- Local development
- Docker secrets files
- CI/CD environments with mounted secrets

### AWS Secrets Manager

Retrieves secrets from AWS Secrets Manager.

```typescript
await Aletheia.initialize({
  providers: ['AWS'],
  aws: {
    region: 'us-east-1',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    endpointUrl: process.env.AWS_ENDPOINT_URL // Optional, for local testing
  }
});
```

**Prerequisites:**
- Install `@aws-sdk/client-secrets-manager`
- AWS credentials configured (IAM, environment variables, or EC2 instance profile)

**Configuration:**
- `region`: AWS region (required)
- `accessKeyId`: AWS access key (optional, can use default credential chain)
- `secretAccessKey`: AWS secret key (optional)
- `endpointUrl`: Custom endpoint (optional, for LocalStack/testing)

**When to use:**
- Production environments on AWS
- Using AWS Secrets Manager for centralized secrets

### GCP Secret Manager

Retrieves secrets from Google Cloud Secret Manager.

```typescript
await Aletheia.initialize({
  providers: ['GCP'],
  gcp: {
    projectId: 'my-project-id',
    credentialsPath: process.env.GOOGLE_APPLICATION_CREDENTIALS
  }
});
```

**Prerequisites:**
- Install `@google-cloud/secret-manager`
- GCP credentials configured

**Configuration:**
- `projectId`: GCP project ID (required)
- `credentialsPath`: Path to service account JSON (optional, can use default credentials)

**When to use:**
- Production environments on GCP
- Using GCP Secret Manager

### VAULT Provider

Retrieves secrets from HashiCorp Vault.

```typescript
await Aletheia.initialize({
  providers: ['VAULT'],
  vault: {
    url: 'http://vault:8200',
    token: process.env.VAULT_TOKEN,
    path: 'secret/data/myapp' // KV v2 path
  }
});
```

**Prerequisites:**
- Install `node-vault`
- Vault server accessible
- Valid Vault token

**Configuration:**
- `url`: Vault server URL (required)
- `token`: Vault authentication token (required)
- `path`: Secret path (optional, defaults to 'secret/data')

**Path formats:**
- KV v2: `secret/data/myapp` (secrets under `data.data`)
- KV v1: `secret/myapp` (secrets directly)

**When to use:**
- Centralized secret management
- Dynamic secrets
- Multi-environment deployments

## Provider Priority

Order matters! Providers are queried in sequence:

```typescript
// Production: Secure providers first
providers: ['VAULT', 'AWS', 'ENV']

// Development: Fast, local providers first
providers: ['FILE', 'ENV']

// Hybrid: Try cloud, fallback to local
providers: ['AWS', 'FILE', 'ENV']
```

## Caching

All providers are automatically wrapped in a cache with configurable TTL:

```typescript
await Aletheia.initialize({
  providers: ['AWS'],
  cacheTtl: 3600 // 1 hour cache
});
```

- Default TTL: 3600 seconds (1 hour)
- Reduces API calls to cloud providers
- Speeds up secret retrieval

## Custom Providers

Create custom providers by implementing `SecretProvider`:

```typescript
import { SecretProvider } from '@aletheia/node';

class MyCustomProvider implements SecretProvider {
  async getSecret(key: string): Promise<string | null> {
    // Your logic here
    return null;
  }

  supports(key: string): boolean {
    return true;
  }
}

// Wrap in CachedProvider
import { CachedProvider } from '@aletheia/node';
const cached = new CachedProvider(new MyCustomProvider(), 3600);
```

