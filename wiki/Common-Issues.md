# Common Issues

Solutions to frequently encountered problems when using Aletheia Node.js.

## Secrets Not Being Injected

### Problem
Secrets are not being injected into fields annotated with `@Secret`.

### Solutions

**1. Ensure Aletheia is initialized:**
```typescript
await Aletheia.initialize({ providers: ['ENV'] });
await Aletheia.injectSecrets(this);
```

**2. Check provider configuration:**
```typescript
await Aletheia.initialize({
  providers: ['ENV'],
  // ... other config
});
```

**3. Verify secret exists in provider:**
```bash
echo $DATABASE_PASSWORD  # For ENV provider
```

**4. Ensure decorator is applied:**
```typescript
// ✅ Good
@Secret('DATABASE_PASSWORD')
private password!: string;

// ❌ Bad - Missing decorator
private password!: string;
```

**5. Check field visibility:**
Decorators work on all field visibilities (private, protected, public).

## Provider Not Working

### Problem
A configured provider (AWS, GCP, Vault) is not retrieving secrets.

### Solutions

**AWS Secrets Manager:**
- Verify `AWS_REGION` is set
- Check AWS credentials are configured
- Ensure IAM permissions for Secrets Manager
- For local testing, set `AWS_ENDPOINT_URL`
- Install `@aws-sdk/client-secrets-manager`

**GCP Secret Manager:**
- Verify `GCP_PROJECT_ID` is set
- Check `GOOGLE_APPLICATION_CREDENTIALS` points to valid credentials
- Ensure Secret Manager API is enabled
- Check service account has Secret Accessor role
- Install `@google-cloud/secret-manager`

**Vault:**
- Verify `VAULT_URL` is accessible
- Check `VAULT_TOKEN` is valid and not expired
- Ensure vault path exists and token has read permissions
- Check vault path format: `secret/data/myapp` (KV v2)
- Install `node-vault`

**File Provider:**
- Verify `file.path` points to existing file
- Check file format is valid JSON
- Ensure application has read permissions
- Check file path is relative to working directory or absolute

## Module Not Found Errors

### Problem
Getting `Cannot find module '@aws-sdk/client-secrets-manager'` errors.

### Solution
Install the required peer dependencies:

```bash
npm install @aws-sdk/client-secrets-manager
npm install @google-cloud/secret-manager
npm install node-vault
```

These are peer dependencies and must be installed separately.

## Circular Reference Error

### Problem
Getting `CircularSecretReferenceException`.

### Cause
A secret's value references another secret, which references back to the first secret.

### Solution
Break the circular dependency by:
1. Using a direct value instead of referencing another secret
2. Restructuring your secret hierarchy
3. Using different secret keys

## TypeScript Compilation Errors

### Problem
TypeScript errors about decorators or metadata.

### Solutions

**1. Enable decorators in tsconfig.json:**
```json
{
  "compilerOptions": {
    "experimentalDecorators": true,
    "emitDecoratorMetadata": true
  }
}
```

**2. Import reflect-metadata:**
```typescript
import 'reflect-metadata';
```

**3. Ensure TypeScript version:**
Use TypeScript 4.x or higher.

## Cache Not Working

### Problem
Secrets are fetched on every call despite caching.

### Solutions

**1. Check cache TTL:**
```typescript
await Aletheia.initialize({
  providers: ['AWS'],
  cacheTtl: 3600 // Ensure TTL is set
});
```

**2. Verify CachedProvider is used:**
All providers are automatically wrapped, but you can verify:
```typescript
const providers = Aletheia.getProviders();
console.log(providers[0].constructor.name); // Should be 'CachedProvider'
```

**3. Check cache invalidation:**
Cache is per-key, so updating a secret requires restarting or reinitializing.

## Secrets Not Found in Production

### Problem
Secrets work locally but fail in production.

### Solutions

**1. Check environment variables:**
```bash
# Verify environment variables are set
env | grep ALETHEIA
```

**2. Verify provider configuration:**
```typescript
// Add logging
console.log('Providers:', Aletheia.getProviders());
```

**3. Check cloud provider credentials:**
- AWS: Verify IAM roles/permissions
- GCP: Verify service account credentials
- Vault: Verify token and path

**4. Check network connectivity:**
```typescript
// Test provider connectivity
try {
  await Aletheia.getSecret('TEST_KEY');
} catch (error) {
  console.error('Provider error:', error);
}
```

## Performance Issues

### Problem
Secret retrieval is slow.

### Solutions

**1. Increase cache TTL:**
```typescript
await Aletheia.initialize({
  providers: ['AWS'],
  cacheTtl: 7200 // 2 hours
});
```

**2. Reorder providers:**
Put fast providers (ENV, FILE) first:
```typescript
providers: ['ENV', 'FILE', 'AWS'] // Fast providers first
```

**3. Pre-warm cache:**
```typescript
// Load secrets at startup
await Aletheia.getSecret('DATABASE_URL');
await Aletheia.getSecret('API_KEY');
```

## Decorator Not Working with Inheritance

### Problem
Parent class secrets not being injected.

### Solution
Aletheia automatically walks the class hierarchy. Ensure:

```typescript
class Base {
  @Secret('BASE_SECRET')
  protected baseSecret!: string;
}

class Derived extends Base {
  @Secret('DERIVED_SECRET')
  private derivedSecret!: string;

  async init() {
    // This injects both base and derived secrets
    await Aletheia.injectSecrets(this);
  }
}
```

## Import Errors

### Problem
Cannot find module '@aletheia/node'.

### Solutions

**1. Install the package:**
```bash
npm install @aletheia/node
```

**2. Check package.json:**
```json
{
  "dependencies": {
    "@aletheia/node": "^0.1.0"
  }
}
```

**3. Use correct import:**
```typescript
import { Aletheia, Secret } from '@aletheia/node';
```

