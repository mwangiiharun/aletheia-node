# Secret Injection

Use decorators to automatically inject secrets into class properties.

## Basic Usage

```typescript
import { Aletheia, Secret } from '@aletheia/node';

class Config {
  @Secret('DATABASE_PASSWORD')
  private password!: string;

  async init() {
    await Aletheia.injectSecrets(this);
  }
}

const config = new Config();
await config.init();
console.log(config.password); // Injected secret value
```

## Decorator Syntax

### Simple Form

```typescript
@Secret('SECRET_KEY')
private mySecret!: string;
```

- `required`: `true` (default)
- `defaultValue`: `''`

### Options Form

```typescript
@Secret({ 
  value: 'API_KEY',
  required: false,
  defaultValue: 'default-value'
})
private apiKey!: string;
```

## Required Secrets

By default, secrets are required:

```typescript
@Secret('DATABASE_PASSWORD') // required = true
private password!: string;
```

If the secret is not found, `SecretNotFoundException` is thrown.

## Optional Secrets

```typescript
@Secret({ 
  value: 'OPTIONAL_KEY', 
  required: false 
})
private optionalKey!: string;
```

If not found, the field remains `undefined`.

## Secrets with Defaults

```typescript
@Secret({ 
  value: 'API_KEY', 
  required: false, 
  defaultValue: 'default-key' 
})
private apiKey!: string;
```

If not found, the field is set to the default value.

## Inheritance Support

Aletheia injects secrets from the entire class hierarchy:

```typescript
class BaseConfig {
  @Secret('BASE_SECRET')
  protected baseSecret!: string;
}

class DerivedConfig extends BaseConfig {
  @Secret('DERIVED_SECRET')
  private derivedSecret!: string;

  async init() {
    await Aletheia.injectSecrets(this);
    // Both baseSecret and derivedSecret are injected
  }
}
```

## Integration with Frameworks

### Express.js

```typescript
import express from 'express';
import { Aletheia, Secret } from '@aletheia/node';

class AppConfig {
  @Secret('PORT')
  private port!: string;

  @Secret('API_KEY')
  private apiKey!: string;

  async init() {
    await Aletheia.injectSecrets(this);
    return this;
  }
}

const app = express();
const config = await new AppConfig().init();

app.listen(parseInt(config.port) || 3000);
```

### NestJS

**Using AletheiaService (Recommended):**

```typescript
import { Injectable, OnModuleInit } from '@nestjs/common';
import { AletheiaService, Secret } from '@aletheia/node/nestjs';

@Injectable()
export class ConfigService implements OnModuleInit {
  @Secret('DATABASE_URL')
  private databaseUrl!: string;

  constructor(private aletheia: AletheiaService) {}

  async onModuleInit() {
    await this.aletheia.injectSecrets(this);
  }

  getDatabaseUrl(): string {
    return this.databaseUrl;
  }
}
```

**Using AletheiaConfig base class:**

```typescript
import { Injectable, OnModuleInit } from '@nestjs/common';
import { AletheiaConfig, Secret } from '@aletheia/node/nestjs';

@Injectable()
export class ConfigService extends AletheiaConfig implements OnModuleInit {
  @Secret('DATABASE_URL')
  private databaseUrl!: string;

  async onModuleInit() {
    await super.onModuleInit(); // Automatically injects secrets
  }

  getDatabaseUrl(): string {
    return this.databaseUrl;
  }
}
```

### Manual Injection

```typescript
class MyService {
  @Secret('SECRET_KEY')
  private secret!: string;

  async initialize() {
    await Aletheia.injectSecrets(this);
  }
}

const service = new MyService();
await service.initialize();
```

## Error Handling

```typescript
try {
  await Aletheia.injectSecrets(config);
} catch (error) {
  if (error instanceof SecretNotFoundException) {
    console.error('Required secret not found:', error.key);
  } else if (error instanceof SecretInjectionException) {
    console.error('Failed to inject:', error.fieldName);
  }
}
```

## Best Practices

### 1. Initialize Once

```typescript
// ✅ Good - Initialize at application startup
await Aletheia.initialize({ providers: ['ENV'] });

// Inject secrets as needed
await Aletheia.injectSecrets(config);
```

### 2. Use Descriptive Key Names

```typescript
// ✅ Good
@Secret('DATABASE_PASSWORD')

// ❌ Bad
@Secret('DB_PASS')
```

### 3. Make Critical Secrets Required

```typescript
@Secret('DATABASE_PASSWORD') // Fail fast if missing
private password!: string;
```

### 4. Use Defaults for Optional Secrets

```typescript
@Secret({ 
  value: 'LOG_LEVEL', 
  defaultValue: 'INFO' 
})
private logLevel!: string;
```

### 5. Document Secret Requirements

```typescript
/**
 * Application configuration.
 * 
 * Required secrets:
 * - DATABASE_PASSWORD: Database password
 * - DATABASE_URL: Database connection URL
 */
class DatabaseConfig {
  @Secret('DATABASE_PASSWORD')
  private password!: string;
}
```

