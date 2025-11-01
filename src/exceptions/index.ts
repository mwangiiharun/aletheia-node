/**
 * Exception classes
 */

export class AletheiaException extends Error {
  constructor(message: string, public readonly cause?: Error) {
    super(message);
    this.name = 'AletheiaException';
    // Capture stack trace if available (Node.js)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

export class SecretNotFoundException extends AletheiaException {
  constructor(public readonly key: string) {
    super(`Secret not found: ${key}`);
    this.name = 'SecretNotFoundException';
  }
}

export class InvalidSecretKeyException extends AletheiaException {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidSecretKeyException';
  }
}

export class ProviderException extends AletheiaException {
  constructor(public readonly providerName: string, cause?: Error) {
    super(`Provider ${providerName} error`, cause);
    this.name = 'ProviderException';
  }
}

export class CircularSecretReferenceException extends AletheiaException {
  constructor(message: string) {
    super(message);
    this.name = 'CircularSecretReferenceException';
  }
}

export class SecretInjectionException extends AletheiaException {
  constructor(public readonly fieldName: string, cause?: Error) {
    super(`Failed to inject secret into field: ${fieldName}`, cause);
    this.name = 'SecretInjectionException';
  }
}

