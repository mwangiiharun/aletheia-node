# Aletheia Node.js

<div align="center">

```
   ___      __    __    _______   __       __  .___________.  ______   .__   __. 
  /   \    |  |  |  |  |       \ |  |     |  | |           | /  __  \  |  \ |  | 
 /  ^  \   |  |  |  |  |  .--.  ||  |     |  | `---|  |----`|  |  |  | |   \|  | 
/  /_\  \  |  |  |  |  |  |  |  ||  |     |  |     |  |     |  |  |  | |  . `  | 
/  _____  \ |  `--'  |  |  '--'  ||  `--. |  |     |  |     |  `--'  | |  |\   | 
/__/     \__\ \______/   |_______/ |______||__|     |__|      \______/  |__| \__| 
                                                                                   
                         Node.js & TypeScript Edition
```

**Annotation-driven secret & configuration library for Node.js/TypeScript**

[![npm version](https://img.shields.io/npm/v/@aletheia-js/node.svg)](https://www.npmjs.com/package/@aletheia-js/node)
[![npm downloads](https://img.shields.io/npm/dm/@aletheia-js/node.svg)](https://www.npmjs.com/package/@aletheia-js/node)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

**Author:** Mwangii K.

**Package:** [`@aletheia-js/node`](https://www.npmjs.com/package/@aletheia-js/node)

</div>

---

Aletheia provides a simple, elegant way to manage secrets and configuration in Node.js applications. It supports multiple secret providers (Environment Variables, Files, AWS Secrets Manager, GCP Secret Manager, HashiCorp Vault) with automatic caching and decorator-based injection.

## Features

- 🔐 **Multiple Providers**: Environment Variables, Files, AWS Secrets Manager, GCP Secret Manager, HashiCorp Vault
- 💉 **Decorator-Based Injection**: Use `@Secret` decorator for automatic secret injection
- 🔄 **Provider Chain**: Configure multiple providers with automatic fallback
- ⚡ **Caching**: Built-in TTL-based caching to reduce API calls
- 🛡️ **Type-Safe**: Full TypeScript support
- 🧵 **Async/Await**: Modern async API
- 🔍 **Circular Reference Detection**: Prevents infinite loops
- 📚 **Comprehensive Documentation**: See [Wiki](./wiki/) for detailed guides

## Installation

```bash
npm install @aletheia-js/node
```

Or using yarn:

```bash
yarn add @aletheia-js/node
```

Or using pnpm:

```bash
pnpm add @aletheia-js/node
```

**NPM Package:** https://www.npmjs.com/package/@aletheia-js/node

### Optional Peer Dependencies

**For cloud providers**, install the corresponding SDK:

```bash
# AWS Secrets Manager
npm install @aws-sdk/client-secrets-manager

# Google Cloud Secret Manager
npm install @google-cloud/secret-manager

# HashiCorp Vault
npm install node-vault
```

**For framework integrations**, install the corresponding packages:

```bash
# Express.js integration
npm install express @types/express

# NestJS integration
npm install @nestjs/common @nestjs/core
```

## Quick Start

### 1. Initialize Aletheia

```typescript
import { Aletheia } from '@aletheia-js/node';

await Aletheia.initialize({
  providers: ['ENV', 'FILE'],
  file: { path: './secrets.json' }
});
```

### 2. Get Secrets

```typescript
import { Aletheia } from '@aletheia-js/node';

const secret = await Aletheia.getSecret('DATABASE_PASSWORD');
console.log(secret);
```

### 3. Use Decorators

```typescript
import { Aletheia, Secret } from '@aletheia-js/node';

class DatabaseConfig {
  @Secret('DATABASE_URL')
  private url!: string;

  @Secret({ value: 'DATABASE_PASSWORD', required: true })
  private password!: string;

  async init() {
    await Aletheia.injectSecrets(this);
  }
}

const config = new DatabaseConfig();
await config.init();
```

## Providers

### Environment Variables

```typescript
await Aletheia.initialize({ providers: ['ENV'] });
// Reads from process.env
```

### File Provider

```typescript
await Aletheia.initialize({
  providers: ['FILE'],
  file: { path: './secrets.json' }
});
```

**secrets.json:**
```json
{
  "DATABASE_PASSWORD": "secret123",
  "API_KEY": "key456"
}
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

## Configuration via Environment Variables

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

## Advanced Usage

### Provider Chain

Configure multiple providers with automatic fallback:

```typescript
await Aletheia.initialize({
  providers: ['VAULT', 'AWS', 'FILE', 'ENV']
});
```

Aletheia will try each provider in order until a secret is found.

### Caching

All providers are automatically wrapped in a cache:

```typescript
await Aletheia.initialize({
  providers: ['AWS'],
  cacheTtl: 3600 // 1 hour cache
});
```

### Custom Providers

```typescript
import { SecretProvider, CachedProvider } from '@aletheia-js/node';

class MyCustomProvider implements SecretProvider {
  async getSecret(key: string): Promise<string | null> {
    // Your logic here
    return null;
  }

  supports(key: string): boolean {
    return true;
  }
}

const cached = new CachedProvider(new MyCustomProvider(), 3600);
```

## Framework Integration

### Express.js

```typescript
import express from 'express';
import { aletheia } from '@aletheia-js/node/express';

const app = express();
app.use(aletheia({ providers: ['ENV'] }));

app.get('/api/config', async (req, res) => {
  const secret = await req.aletheia?.getSecret('API_KEY');
  res.json({ apiKey: secret });
});
```

See [Express Integration Guide](./wiki/Express-Integration.md) for details.

### NestJS

```typescript
import { Module } from '@nestjs/common';
import { Injectable, OnModuleInit } from '@nestjs/common';
import { AletheiaModule, AletheiaConfig, Secret } from '@aletheia-js/node/nestjs';

@Module({
  imports: [AletheiaModule.forRoot({ providers: ['ENV'] })],
})
export class AppModule {}

@Injectable()
export class ConfigService extends AletheiaConfig implements OnModuleInit {
  @Secret('DATABASE_URL')
  databaseUrl!: string;

  async onModuleInit() {
    await super.onModuleInit(); // Automatically injects secrets
  }
}
```

See [NestJS Integration Guide](./wiki/NestJS-Integration.md) for details.

## Documentation

Comprehensive documentation is available in the [Wiki](./wiki/):

- [Getting Started](./wiki/Getting-Started.md) - Installation and basic usage
- [Providers](./wiki/Providers.md) - Detailed provider documentation
- [Secret Injection](./wiki/Secret-Injection.md) - Using decorators
- [Error Handling](./wiki/Error-Handling.md) - Exception handling guide
- [Advanced Usage](./wiki/Advanced-Usage.md) - Custom providers and patterns
- [Common Issues](./wiki/Common-Issues.md) - Troubleshooting guide
- [Express Integration](./wiki/Express-Integration.md) - Express.js integration
- [NestJS Integration](./wiki/NestJS-Integration.md) - NestJS integration

## Error Handling

```typescript
import { SecretNotFoundException, InvalidSecretKeyException } from '@aletheia-js/node';

try {
  const secret = await Aletheia.getSecret('MY_SECRET');
} catch (error) {
  if (error instanceof SecretNotFoundException) {
    console.error('Secret not found:', error.key);
  } else if (error instanceof InvalidSecretKeyException) {
    console.error('Invalid key:', error.message);
  }
}
```

## TypeScript Support

Full TypeScript support with type safety:

```typescript
import { Aletheia, Secret } from '@aletheia-js/node';

class Config {
  @Secret('DATABASE_URL')
  private databaseUrl!: string; // Type-safe

  async init() {
    await Aletheia.injectSecrets(this);
  }
}
```

## Requirements

- Node.js >= 18.0.0
- TypeScript >= 4.0 (optional but recommended)

### Optional Framework Dependencies

For framework integrations, install the corresponding packages:

```bash
# For Express.js
npm install express @types/express

# For NestJS
npm install @nestjs/common @nestjs/core
```

## License

Apache License 2.0 - see [LICENSE](LICENSE) file for details.

## Contributing

Contributions are welcome! Please read our contributing guidelines before submitting PRs.

## Status

✅ **Production Ready** - Core features are complete and tested. Framework integrations are available for Express.js and NestJS.

## NPM Package

📦 **Installation:**
```bash
npm install @aletheia-js/node
```

🔗 **Package URL:** https://www.npmjs.com/package/@aletheia-js/node

📊 **NPM Statistics:**
- [npm package page](https://www.npmjs.com/package/@aletheia-js/node)
- [npm downloads](https://www.npmjs.com/package/@aletheia-js/node?activeTab=versions)

## Related Projects

- [Aletheia Java](https://github.com/mwangiiharun/aletheia) - Java version of Aletheia with Spring Boot and Quarkus support
  - [Maven Central](https://central.sonatype.com/artifact/io.github.mwangiiharun/aletheia)

---

**Made with ❤️ by Mwangii K.**
