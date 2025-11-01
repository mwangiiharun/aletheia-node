# Advanced Usage

Advanced patterns and customization options for Aletheia.

## Custom Providers

Create your own secret provider by implementing `SecretProvider`:

```typescript
import { SecretProvider } from '@aletheia/node';

class DatabaseSecretsProvider implements SecretProvider {
  private connection: DatabaseConnection;

  constructor(config: DatabaseConfig) {
    this.connection = new DatabaseConnection(config);
  }

  async getSecret(key: string): Promise<string | null> {
    try {
      const result = await this.connection.query(
        'SELECT value FROM secrets WHERE key = ?',
        [key]
      );
      return result[0]?.value || null;
    } catch (error) {
      // Return null to let next provider try
      return null;
    }
  }

  supports(key: string): boolean {
    // Only handle keys with specific prefix
    return key.startsWith('DB_');
  }

  async close(): Promise<void> {
    await this.connection.close();
  }
}
```

### Registering Custom Providers

```typescript
import { Aletheia, CachedProvider } from '@aletheia/node';

// Create and wrap in cache
const customProvider = new DatabaseSecretsProvider(dbConfig);
const cached = new CachedProvider(customProvider, 3600);

// For testing, you can manually set providers
// Note: This is typically done in tests only
const providers = [
  cached,
  new CachedProvider(new EnvProvider(), 3600)
];

// Manual registration (advanced)
Aletheia.reinitializeProviders({
  providers: ['ENV'] // Will wrap in CachedProvider automatically
});
```

## Provider Ordering

Control the order providers are queried:

```typescript
// Production: Secure, centralized first
await Aletheia.initialize({
  providers: ['VAULT', 'AWS', 'ENV']
});

// Development: Fast, local first
await Aletheia.initialize({
  providers: ['FILE', 'ENV']
});

// Staging: Hybrid approach
await Aletheia.initialize({
  providers: ['AWS', 'FILE', 'ENV']
});
```

## Caching Strategies

### Default Caching

All providers are automatically wrapped in `CachedProvider`:

```typescript
await Aletheia.initialize({
  providers: ['AWS'],
  cacheTtl: 3600 // 1 hour
});
```

### Disable Caching (Advanced)

If you need to bypass caching for specific use cases, create providers without cache:

```typescript
const provider = new EnvProvider();
// Use directly (not recommended for production)
```

### Custom Cache TTL per Provider

```typescript
// Use different TTLs for different providers
// This requires manual provider creation (advanced)
const awsProvider = new AwsSecretsProvider(config);
const shortCache = new CachedProvider(awsProvider, 300); // 5 minutes

const envProvider = new EnvProvider();
const longCache = new CachedProvider(envProvider, 86400); // 24 hours
```

## Environment-Specific Configuration

### Development

```typescript
// .env.development
ALETHEIA_PROVIDERS=FILE,ENV
FILE_PATH=./secrets.local.json
ALETHEIA_CACHE_TTL=60
```

### Production

```typescript
// .env.production
ALETHEIA_PROVIDERS=VAULT,AWS
VAULT_URL=https://vault.example.com
VAULT_TOKEN=${VAULT_TOKEN}
AWS_REGION=us-east-1
ALETHEIA_CACHE_TTL=3600
```

### Configuration Factory

```typescript
function getAletheiaConfig(): AletheiaConfigOptions {
  const env = process.env.NODE_ENV || 'development';

  if (env === 'production') {
    return {
      providers: ['VAULT', 'AWS'],
      vault: {
        url: process.env.VAULT_URL!,
        token: process.env.VAULT_TOKEN!
      },
      aws: {
        region: process.env.AWS_REGION!
      },
      cacheTtl: 3600
    };
  } else {
    return {
      providers: ['FILE', 'ENV'],
      file: { path: './secrets.local.json' },
      cacheTtl: 60
    };
  }
}

await Aletheia.initialize(getAletheiaConfig());
```

## TypeScript Best Practices

### Typed Configuration Classes

```typescript
import { Secret } from '@aletheia/node';

interface AppConfig {
  databaseUrl: string;
  apiKey: string;
  port: number;
}

class Config implements AppConfig {
  @Secret('DATABASE_URL')
  databaseUrl!: string;

  @Secret('API_KEY')
  apiKey!: string;

  @Secret({ value: 'PORT', defaultValue: '3000' })
  private portStr!: string;

  get port(): number {
    return parseInt(this.portStr);
  }

  async init() {
    await Aletheia.injectSecrets(this);
    return this;
  }
}

const config = await new Config().init();
```

### Dependency Injection

```typescript
import { Injectable } from '@nestjs/common';
import { Aletheia, Secret } from '@aletheia/node';

@Injectable()
export class SecretsService {
  @Secret('DATABASE_URL')
  private databaseUrl!: string;

  constructor() {
    // Inject in constructor if using framework
  }

  async onModuleInit() {
    await Aletheia.injectSecrets(this);
  }

  getDatabaseUrl(): string {
    return this.databaseUrl;
  }
}
```

## Testing

### Mock Providers

```typescript
import { SecretProvider } from '@aletheia/node';

class MockProvider implements SecretProvider {
  private secrets: Map<string, string> = new Map();

  setSecret(key: string, value: string): void {
    this.secrets.set(key, value);
  }

  async getSecret(key: string): Promise<string | null> {
    return this.secrets.get(key) || null;
  }

  supports(key: string): boolean {
    return true;
  }
}

// Use in tests
const mockProvider = new MockProvider();
mockProvider.setSecret('TEST_SECRET', 'test-value');

await Aletheia.reinitializeProviders({
  providers: ['ENV'] // Will use mock if configured
});
```

### Reset Between Tests

```typescript
beforeEach(async () => {
  await Aletheia.reinitializeProviders({ providers: ['ENV'] });
});

afterEach(async () => {
  await Aletheia.shutdown();
});
```

## Performance Optimization

### Pre-warm Cache

```typescript
async function prewarmCache(keys: string[]): Promise<void> {
  await Promise.all(
    keys.map(key => Aletheia.getSecret(key).catch(() => null))
  );
}

// At application startup
await prewarmCache(['DATABASE_URL', 'API_KEY', 'REDIS_URL']);
```

### Batch Secret Loading

```typescript
async function loadSecrets(keys: string[]): Promise<Map<string, string>> {
  const secrets = new Map<string, string>();
  
  await Promise.all(
    keys.map(async (key) => {
      try {
        const value = await Aletheia.getSecret(key);
        secrets.set(key, value);
      } catch (error) {
        // Handle errors
      }
    })
  );

  return secrets;
}
```

## Monitoring and Observability

### Logging Secret Access

```typescript
import { Aletheia } from '@aletheia/node';

const originalGetSecret = Aletheia.getSecret;
Aletheia.getSecret = async function(key: string) {
  console.log(`[Aletheia] Fetching secret: ${key}`);
  const start = Date.now();
  try {
    const value = await originalGetSecret.call(Aletheia, key);
    console.log(`[Aletheia] Secret found: ${key} (${Date.now() - start}ms)`);
    return value;
  } catch (error) {
    console.error(`[Aletheia] Secret not found: ${key} (${Date.now() - start}ms)`);
    throw error;
  }
};
```

### Metrics Collection

```typescript
const metrics = {
  secretLookups: 0,
  cacheHits: 0,
  cacheMisses: 0
};

// Wrap getSecret to collect metrics
// (Implementation depends on your metrics library)
```

