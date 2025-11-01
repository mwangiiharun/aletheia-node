# Error Handling

Understanding Aletheia's exception hierarchy and how to handle errors.

## Exception Hierarchy

```
AletheiaException (base)
├── InvalidSecretKeyException
├── ProviderException
├── SecretNotFoundException
├── CircularSecretReferenceException
└── SecretInjectionException
```

## Exception Types

### AletheiaException

Base exception for all Aletheia-related errors.

```typescript
import { AletheiaException } from '@aletheia/node';

try {
  await Aletheia.getSecret('MY_SECRET');
} catch (error) {
  if (error instanceof AletheiaException) {
    // Handle any Aletheia error
    console.error('Aletheia error:', error.message);
  }
}
```

### SecretNotFoundException

Thrown when a secret cannot be found in any configured provider.

```typescript
import { SecretNotFoundException } from '@aletheia/node';

try {
  const secret = await Aletheia.getSecret('NON_EXISTENT_SECRET');
} catch (error) {
  if (error instanceof SecretNotFoundException) {
    console.error('Secret not found:', error.key);
    // Handle missing secret
  }
}
```

**When it occurs:**
- Secret key doesn't exist in any provider
- All providers fail to retrieve the secret
- Provider chain exhausted

**How to handle:**
- Use optional secrets (`required: false`)
- Provide default values
- Fail fast for critical secrets

### InvalidSecretKeyException

Thrown when an invalid secret key is provided.

```typescript
import { InvalidSecretKeyException } from '@aletheia/node';

try {
  await Aletheia.getSecret('');  // Empty key
} catch (error) {
  if (error instanceof InvalidSecretKeyException) {
    console.error('Invalid key:', error.message);
  }
}
```

**When it occurs:**
- Secret key is `null`
- Secret key is empty or blank

**How to handle:**
- Validate keys before calling Aletheia
- Use constants for secret keys

### CircularSecretReferenceException

Thrown when a circular reference is detected in secret resolution.

```typescript
import { CircularSecretReferenceException } from '@aletheia/node';

// Secret "KEY_A" = "KEY_B"
// Secret "KEY_B" = "KEY_A"
try {
  await Aletheia.getSecret('KEY_A');
} catch (error) {
  if (error instanceof CircularSecretReferenceException) {
    console.error('Circular reference:', error.message);
  }
}
```

**When it occurs:**
- Secret value references another secret
- That secret references back to the first

**How to handle:**
- Break the circular dependency
- Use direct values instead of references
- Restructure your secret hierarchy

### ProviderException

Thrown when a provider encounters an error (non-ProviderException errors are wrapped).

```typescript
import { ProviderException } from '@aletheia/node';

try {
  await Aletheia.getSecret('MY_SECRET');
} catch (error) {
  if (error instanceof ProviderException) {
    console.error('Provider error:', error.providerName);
    console.error('Cause:', error.cause);
  }
}
```

**When it occurs:**
- Provider fails to initialize
- Network errors connecting to cloud services
- Authentication failures
- Invalid configuration

**How to handle:**
- Check provider configuration
- Verify network connectivity
- Check authentication credentials
- Review provider logs

### SecretInjectionException

Thrown when secret injection fails.

```typescript
import { SecretInjectionException } from '@aletheia/node';

try {
  await Aletheia.injectSecrets(config);
} catch (error) {
  if (error instanceof SecretInjectionException) {
    console.error('Failed to inject:', error.fieldName);
    console.error('Cause:', error.cause);
  }
}
```

**When it occurs:**
- Field is readonly/final
- Reflection access denied
- Field type mismatch

**How to handle:**
- Ensure fields are writable
- Check field visibility
- Verify decorator is applied correctly

## Error Handling Patterns

### Pattern 1: Fail Fast

```typescript
try {
  await Aletheia.getSecret('CRITICAL_SECRET');
} catch (error) {
  if (error instanceof SecretNotFoundException) {
    // Critical secret missing - fail immediately
    process.exit(1);
  }
  throw error;
}
```

### Pattern 2: Graceful Degradation

```typescript
let apiKey: string;
try {
  apiKey = await Aletheia.getSecret('API_KEY');
} catch (error) {
  if (error instanceof SecretNotFoundException) {
    // Use default for non-critical secret
    apiKey = 'default-key';
  } else {
    throw error;
  }
}
```

### Pattern 3: Retry Logic

```typescript
async function getSecretWithRetry(key: string, maxRetries = 3): Promise<string> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await Aletheia.getSecret(key);
    } catch (error) {
      if (error instanceof ProviderException && i < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
        continue;
      }
      throw error;
    }
  }
  throw new Error('Max retries exceeded');
}
```

### Pattern 4: Provider-Specific Handling

```typescript
try {
  await Aletheia.getSecret('MY_SECRET');
} catch (error) {
  if (error instanceof ProviderException) {
    if (error.providerName === 'AwsSecretsProvider') {
      // Handle AWS-specific errors
      console.error('AWS error - check credentials');
    } else if (error.providerName === 'VaultProvider') {
      // Handle Vault-specific errors
      console.error('Vault error - check token');
    }
  }
  throw error;
}
```

## Best Practices

1. **Use specific exception types** - Catch specific exceptions for better error handling
2. **Log errors with context** - Include secret keys and provider names in logs
3. **Fail fast for critical secrets** - Don't silently ignore missing critical secrets
4. **Use default values for optional secrets** - Avoid null checks by providing defaults
5. **Handle ProviderException gracefully** - Network issues are often transient

