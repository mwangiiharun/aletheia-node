```
    ___    __            __  __         __    __
   /   |  / /___  ____ _/ /_/ /_  ___  / /_  / /__
  / /| | / / __ \/ __ `/ __/ __ \/ _ \/ __ \/ //_/
 / ___ |/ / /_/ / /_/ / /_/ / / /  __/ /_/ / ,<
/_/  |_/_/\____/\__,_/\__/_/ /_/\___/\____/_/|_|
```

# Aletheia Node.js

[![npm version](https://img.shields.io/npm/v/@aletheia/node.svg)](https://www.npmjs.com/package/@aletheia/node)
[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](https://www.apache.org/licenses/LICENSE-2.0)

> **ἀλήθεια** (Greek: "truth") - Bringing truth and transparency to secret management

**Aletheia Node.js** is a TypeScript/JavaScript port of the Java Aletheia library, providing a lightweight, framework-agnostic secret management solution for Node.js 18+ applications.

## Features

✨ **Multi-Provider Support** - Fetch secrets from Environment Variables, Files, AWS Secrets Manager, Google Cloud Secret Manager, or HashiCorp Vault  
🔄 **Automatic Fallback** - Configure a chain of providers with automatic fallback when secrets aren't found  
💉 **Decorator-Based Injection** - Use `@Secret` decorators to automatically inject secrets into your classes  
🏗️ **Framework Agnostic** - Works standalone or integrates with NestJS, Express, and other Node.js frameworks  
⚡ **Caching** - Built-in TTL-based caching to reduce provider calls  
🔒 **Type-Safe** - Full TypeScript support with type definitions  
🚀 **Async-First** - Built for Node.js's asynchronous nature

## Installation

```bash
npm install @aletheia/node
```

### Optional Provider Dependencies

Install only the providers you need:

```bash
# AWS Secrets Manager
npm install @aws-sdk/client-secrets-manager

# Google Cloud Secret Manager
npm install @google-cloud/secret-manager

# HashiCorp Vault
npm install node-vault
```

## Quick Start

### Basic Usage

```typescript
import { Aletheia } from '@aletheia/node';
import { Secret } from '@aletheia/node/decorators';

class DatabaseConfig {
  @Secret('DATABASE_PASSWORD')
  private dbPassword!: string;
  
  @Secret({ value: 'API_KEY', required: false, defaultValue: 'default-key' })
  private apiKey!: string;
  
  async init() {
    await Aletheia.injectSecrets(this);
  }
}

// Usage
const config = new DatabaseConfig();
await config.init();
console.log(config.dbPassword);
```

### Direct Secret Retrieval

```typescript
import { Aletheia } from '@aletheia/node';

// Configure providers
await Aletheia.initialize({
  providers: ['ENV', 'FILE'],
  cacheTtl: 3600
});

// Retrieve secret
const secret = await Aletheia.getSecret('MY_SECRET_KEY');
```

## Provider Support

- **ENV** - Environment variables (`process.env`)
- **FILE** - JSON file-based secrets
- **AWS** - AWS Secrets Manager
- **GCP** - Google Cloud Secret Manager  
- **VAULT** - HashiCorp Vault

## Configuration

Create `aletheia.config.js` or use environment variables:

```javascript
// aletheia.config.js
module.exports = {
  providers: ['VAULT', 'AWS', 'FILE', 'ENV'],
  cacheTtl: 3600,
  file: {
    path: './secrets.json'
  },
  vault: {
    url: process.env.VAULT_URL,
    token: process.env.VAULT_TOKEN,
    path: 'secret/data/myapp'
  },
  aws: {
    region: process.env.AWS_REGION
  },
  gcp: {
    projectId: process.env.GCP_PROJECT_ID,
    credentialsPath: process.env.GOOGLE_APPLICATION_CREDENTIALS
  }
};
```

## Framework Integration

### NestJS

```typescript
import { Module } from '@nestjs/common';
import { AletheiaModule } from '@aletheia/node/nestjs';

@Module({
  imports: [AletheiaModule.forRoot()],
  // ...
})
export class AppModule {}
```

### Express

```typescript
import { AletheiaMiddleware } from '@aletheia/node/express';

app.use(AletheiaMiddleware());
```

## Status

🚧 **In Development** - This is a work in progress. Core features are being implemented.

## Related

- [Aletheia Java](https://github.com/mwangiiharun/aletheia) - Original Java implementation

## License

Licensed under the Apache License 2.0 - see the [LICENSE](LICENSE) file for details.

## Authors

- **Mwangii K.** - *Lead Developer*

---

**Aletheia** - *Truth in Secrets* 🔐

