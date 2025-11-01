/**
 * Tests for exception classes
 */

import {
  AletheiaException,
  SecretNotFoundException,
  InvalidSecretKeyException,
  ProviderException,
  CircularSecretReferenceException,
  SecretInjectionException
} from '../../src/exceptions';

describe('Exceptions', () => {
  describe('AletheiaException', () => {
    it('should create exception with message', () => {
      const error = new AletheiaException('Test error');
      expect(error.message).toBe('Test error');
      expect(error.name).toBe('AletheiaException');
    });

    it('should include cause', () => {
      const cause = new Error('Original error');
      const error = new AletheiaException('Wrapped error', cause);
      expect(error.cause).toBe(cause);
    });
  });

  describe('SecretNotFoundException', () => {
    it('should include the key in message', () => {
      const error = new SecretNotFoundException('MY_SECRET');
      expect(error.message).toContain('MY_SECRET');
      expect(error.key).toBe('MY_SECRET');
      expect(error.name).toBe('SecretNotFoundException');
    });
  });

  describe('InvalidSecretKeyException', () => {
    it('should create with message', () => {
      const error = new InvalidSecretKeyException('Key cannot be empty');
      expect(error.message).toBe('Key cannot be empty');
      expect(error.name).toBe('InvalidSecretKeyException');
    });
  });

  describe('ProviderException', () => {
    it('should include provider name', () => {
      const error = new ProviderException('AWS', new Error('Network error'));
      expect(error.message).toContain('AWS');
      expect(error.providerName).toBe('AWS');
      expect(error.name).toBe('ProviderException');
    });
  });

  describe('CircularSecretReferenceException', () => {
    it('should create with message', () => {
      const error = new CircularSecretReferenceException('Circular reference detected');
      expect(error.message).toBe('Circular reference detected');
      expect(error.name).toBe('CircularSecretReferenceException');
    });
  });

  describe('SecretInjectionException', () => {
    it('should include field name', () => {
      const cause = new Error('Access denied');
      const error = new SecretInjectionException('dbPassword', cause);
      expect(error.message).toContain('dbPassword');
      expect(error.fieldName).toBe('dbPassword');
      expect(error.name).toBe('SecretInjectionException');
    });
  });
});

