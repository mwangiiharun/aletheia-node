# Express.js Integration

Guide for integrating Aletheia with Express.js applications.

## Installation

```bash
npm install @aletheia/node express
npm install --save-dev @types/express
```

## Basic Setup

### 1. Initialize Aletheia Middleware

Add the Aletheia middleware early in your Express app:

```typescript
import express from 'express';
import { aletheia } from '@aletheia/node/express';

const app = express();

// Initialize Aletheia (should be early in middleware chain)
app.use(aletheia({
  providers: ['ENV', 'FILE'],
  file: { path: './secrets.json' }
}));

// Your other middleware and routes
app.use(express.json());

app.listen(3000);
```

### 2. Use Individual Middlewares

You can also use the middlewares separately:

```typescript
import { aletheiaMiddleware, aletheiaRequestMiddleware } from '@aletheia/node/express';

// Initialize Aletheia
app.use(aletheiaMiddleware({
  providers: ['ENV']
}));

// Make Aletheia available on request object
app.use(aletheiaRequestMiddleware());
```

## Usage in Routes

### Access Aletheia on Request

```typescript
import { Request } from 'express';

app.get('/api/config', async (req: Request & { aletheia?: typeof Aletheia }, res) => {
  if (req.aletheia) {
    const secret = await req.aletheia.getSecret('API_KEY');
    res.json({ apiKey: secret });
  }
});
```

### Direct Import

You can also import Aletheia directly:

```typescript
import { Aletheia } from '@aletheia/node';

app.get('/api/config', async (req, res) => {
  const secret = await Aletheia.getSecret('API_KEY');
  res.json({ apiKey: secret });
});
```

## Using Decorators

### With Class-Based Controllers

```typescript
import { Secret } from '@aletheia/node';
import { Aletheia } from '@aletheia/node';

class ApiController {
  @Secret('API_KEY')
  private apiKey!: string;

  @Secret('DATABASE_URL')
  private databaseUrl!: string;

  async initialize() {
    await Aletheia.injectSecrets(this);
  }

  getApiKey(): string {
    return this.apiKey;
  }
}

// In your route handler
const controller = new ApiController();
await controller.initialize();

app.get('/api/key', (req, res) => {
  res.json({ key: controller.getApiKey() });
});
```

## Inject Secrets into Response Locals

Make secrets available to views/templates:

```typescript
import { injectSecretsToLocals } from '@aletheia/node/express';

app.use(async (req, res, next) => {
  await injectSecretsToLocals(req, res, [
    'SITE_NAME',
    'ANALYTICS_ID',
    'PUBLIC_API_KEY'
  ]);
  next();
});

// In your template engine
app.set('view engine', 'ejs');
app.get('/', (req, res) => {
  // res.locals.SITE_NAME, res.locals.ANALYTICS_ID, etc. are available
  res.render('index');
});
```

## Environment-Based Configuration

```typescript
import { aletheia } from '@aletheia/node/express';

const getAletheiaConfig = () => {
  if (process.env.NODE_ENV === 'production') {
    return {
      providers: ['VAULT', 'AWS'],
      vault: {
        url: process.env.VAULT_URL!,
        token: process.env.VAULT_TOKEN!
      },
      aws: {
        region: process.env.AWS_REGION!
      }
    };
  } else {
    return {
      providers: ['FILE', 'ENV'],
      file: { path: './secrets.local.json' }
    };
  }
};

app.use(aletheia(getAletheiaConfig()));
```

## Error Handling

```typescript
import { SecretNotFoundException } from '@aletheia/node';

app.use(aletheia({ providers: ['ENV'] }));

app.get('/api/secret/:key', async (req, res, next) => {
  try {
    const secret = await Aletheia.getSecret(req.params.key);
    res.json({ value: secret });
  } catch (error) {
    if (error instanceof SecretNotFoundException) {
      res.status(404).json({ error: 'Secret not found' });
    } else {
      next(error);
    }
  }
});
```

## Complete Example

```typescript
import express from 'express';
import { aletheia, Aletheia, Secret } from '@aletheia/node';
import { SecretNotFoundException } from '@aletheia/node';

class AppConfig {
  @Secret('PORT')
  private port!: string;

  @Secret('DATABASE_URL')
  private databaseUrl!: string;

  async init() {
    await Aletheia.injectSecrets(this);
  }

  getPort(): number {
    return parseInt(this.port) || 3000;
  }

  getDatabaseUrl(): string {
    return this.databaseUrl;
  }
}

const app = express();

// Initialize Aletheia
app.use(aletheia({
  providers: ['ENV', 'FILE'],
  file: { path: './secrets.json' }
}));

app.use(express.json());

// Initialize config
const config = new AppConfig();
await config.init();

// Routes
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/config', async (req, res) => {
  try {
    const apiKey = await Aletheia.getSecret('API_KEY');
    res.json({ apiKey });
  } catch (error) {
    if (error instanceof SecretNotFoundException) {
      res.status(404).json({ error: 'API_KEY not found' });
    } else {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
});

app.listen(config.getPort(), () => {
  console.log(`Server running on port ${config.getPort()}`);
});
```

## Best Practices

1. **Initialize early**: Add Aletheia middleware before other middleware
2. **Use environment variables**: Configure providers based on environment
3. **Error handling**: Always handle `SecretNotFoundException`
4. **Cache configuration**: Use appropriate cache TTL for your use case
5. **Security**: Never expose secrets in response without proper authorization

