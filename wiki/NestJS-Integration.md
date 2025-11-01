# NestJS Integration

Guide for integrating Aletheia with NestJS applications.

## Installation

```bash
npm install @aletheia/node @nestjs/common @nestjs/core
```

## Basic Setup

### 1. Import AletheiaModule

Import `AletheiaModule` in your root module:

```typescript
import { Module } from '@nestjs/common';
import { AletheiaModule } from '@aletheia/node/nestjs';

@Module({
  imports: [
    AletheiaModule.forRoot({
      providers: ['ENV', 'FILE'],
      file: { path: './secrets.json' }
    }),
    // ... other modules
  ],
})
export class AppModule {}
```

### 2. Inject AletheiaService

Use `AletheiaService` in your services:

```typescript
import { Injectable } from '@nestjs/common';
import { AletheiaService } from '@aletheia/node/nestjs';

@Injectable()
export class ConfigService {
  constructor(private aletheia: AletheiaService) {}

  async getApiKey(): Promise<string> {
    return this.aletheia.getSecret('API_KEY');
  }
}
```

## Using Decorators

### With @InjectAletheia

```typescript
import { Injectable } from '@nestjs/common';
import { InjectAletheia, AletheiaService } from '@aletheia/node/nestjs';
import { Secret } from '@aletheia/node';

@Injectable()
export class DatabaseService {
  @Secret('DATABASE_URL')
  private databaseUrl!: string;

  @Secret('DATABASE_PASSWORD')
  private password!: string;

  constructor(@InjectAletheia() private aletheia: AletheiaService) {}

  async onModuleInit() {
    await this.aletheia.injectSecrets(this);
  }

  getConnectionString(): string {
    return `${this.databaseUrl}?password=${this.password}`;
  }
}
```

### With AletheiaConfig Base Class

Extend `AletheiaConfig` for automatic secret injection. You need to implement `OnModuleInit` and call `super.onModuleInit()`:

```typescript
import { Injectable, OnModuleInit } from '@nestjs/common';
import { AletheiaConfig, Secret } from '@aletheia/node/nestjs';

@Injectable()
export class AppConfig extends AletheiaConfig implements OnModuleInit {
  @Secret('PORT')
  port!: string;

  @Secret('DATABASE_URL')
  databaseUrl!: string;

  @Secret({ value: 'API_KEY', required: false, defaultValue: 'default' })
  apiKey!: string;

  async onModuleInit() {
    await super.onModuleInit(); // Calls injectSecrets automatically
  }

  getPort(): number {
    return parseInt(this.port) || 3000;
  }
}
```

## Service Example

```typescript
import { Injectable, OnModuleInit } from '@nestjs/common';
import { AletheiaService, Secret } from '@aletheia/node/nestjs';

@Injectable()
export class MyService implements OnModuleInit {
  @Secret('API_KEY')
  private apiKey!: string;

  @Secret('DATABASE_URL')
  private databaseUrl!: string;

  constructor(private aletheia: AletheiaService) {}

  async onModuleInit() {
    // Inject secrets on module initialization
    await this.aletheia.injectSecrets(this);
  }

  async doSomething() {
    // Use injected secrets
    console.log('API Key:', this.apiKey);
    console.log('Database URL:', this.databaseUrl);
  }

  async getSecret(key: string): Promise<string> {
    // Or get secrets dynamically
    return this.aletheia.getSecret(key);
  }
}
```

## Environment-Based Configuration

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AletheiaModule } from '@aletheia/node/nestjs';

@Module({
  imports: [
    ConfigModule.forRoot(),
    AletheiaModule.forRoot({
      providers: process.env.NODE_ENV === 'production' 
        ? ['VAULT', 'AWS'] 
        : ['FILE', 'ENV'],
      file: { path: './secrets.local.json' },
      vault: process.env.VAULT_URL ? {
        url: process.env.VAULT_URL,
        token: process.env.VAULT_TOKEN!,
      } : undefined,
      aws: process.env.AWS_REGION ? {
        region: process.env.AWS_REGION,
      } : undefined,
    }),
  ],
})
export class AppModule {}
```

## Using in Controllers

```typescript
import { Controller, Get } from '@nestjs/common';
import { AletheiaService, SecretNotFoundException } from '@aletheia/node/nestjs';

@Controller('config')
export class ConfigController {
  constructor(private aletheia: AletheiaService) {}

  @Get('api-key')
  async getApiKey() {
    try {
      const apiKey = await this.aletheia.getSecret('API_KEY');
      return { apiKey };
    } catch (error) {
      if (error instanceof SecretNotFoundException) {
        throw new NotFoundException('API key not found');
      }
      throw error;
    }
  }
}
```

## Module Configuration

### Global Module

`AletheiaModule` is marked as `@Global()`, so you only need to import it once:

```typescript
@Module({
  imports: [AletheiaModule.forRoot()],
})
export class AppModule {}

// In other modules, you can directly inject AletheiaService
@Module({
  providers: [MyService], // MyService can inject AletheiaService
})
export class MyModule {}
```

### Multiple Module Configuration

If you need different configurations in different modules, you can create separate instances:

```typescript
@Module({
  imports: [
    AletheiaModule.forRoot({ providers: ['ENV'] }), // Global
  ],
})
export class AppModule {}

@Module({
  imports: [
    AletheiaModule.forRoot({ providers: ['FILE'] }), // Local (not recommended)
  ],
})
export class LocalModule {}
```

## Testing

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { AletheiaModule, AletheiaService } from '@aletheia/node/nestjs';

describe('MyService', () => {
  let service: MyService;
  let aletheiaService: AletheiaService;

  beforeEach(async () => {
    process.env.TEST_SECRET = 'test-value';

    const module: TestingModule = await Test.createTestingModule({
      imports: [
        AletheiaModule.forRoot({
          providers: ['ENV'],
        }),
      ],
      providers: [MyService],
    }).compile();

    service = module.get<MyService>(MyService);
    aletheiaService = module.get<AletheiaService>(AletheiaService);
  });

  afterEach(async () => {
    delete process.env.TEST_SECRET;
    await aletheiaService.getAletheia().shutdown();
  });

  it('should get secret', async () => {
    const secret = await aletheiaService.getSecret('TEST_SECRET');
    expect(secret).toBe('test-value');
  });
});
```

## Complete Example

```typescript
// app.module.ts
import { Module } from '@nestjs/common';
import { AletheiaModule } from '@aletheia/node/nestjs';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseService } from './database.service';

@Module({
  imports: [
    AletheiaModule.forRoot({
      providers: ['ENV', 'FILE'],
      file: { path: './secrets.json' },
      cacheTtl: 3600,
    }),
  ],
  controllers: [AppController],
  providers: [AppService, DatabaseService],
})
export class AppModule {}

// database.service.ts
import { Injectable, OnModuleInit } from '@nestjs/common';
import { AletheiaConfig, Secret } from '@aletheia/node/nestjs';

@Injectable()
export class DatabaseService extends AletheiaConfig implements OnModuleInit {
  @Secret('DATABASE_URL')
  databaseUrl!: string;

  @Secret('DATABASE_PASSWORD')
  password!: string;

  async onModuleInit() {
    await super.onModuleInit(); // Automatically injects secrets
  }

  getConnectionString(): string {
    return `postgresql://user:${this.password}@${this.databaseUrl}`;
  }
}

// app.controller.ts
import { Controller, Get } from '@nestjs/common';
import { AletheiaService } from '@aletheia/node/nestjs';

@Controller()
export class AppController {
  constructor(private aletheia: AletheiaService) {}

  @Get('config')
  async getConfig() {
    const apiKey = await this.aletheia.getSecret('API_KEY');
    return { apiKey };
  }
}
```

## Best Practices

1. **Initialize once**: Import `AletheiaModule` only in your root module (it's a `@Global()` module)
2. **Use OnModuleInit**: Always implement `OnModuleInit` when extending `AletheiaConfig` and call `super.onModuleInit()`
3. **Extend AletheiaConfig**: Use base class for automatic injection when you have multiple secrets
4. **Error handling**: Always handle `SecretNotFoundException`
5. **Testing**: Reset Aletheia between tests using `shutdown()` in `afterEach`
6. **Service injection**: Use `@InjectAletheia()` decorator when you need `AletheiaService` injected into your services

