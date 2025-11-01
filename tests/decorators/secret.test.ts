/**
 * Tests for @Secret decorator
 */

import 'reflect-metadata';
import { Secret } from '../../src/decorators/secret';
import { Aletheia } from '../../src/aletheia';

describe('@Secret decorator', () => {
  beforeEach(async () => {
    await Aletheia.reinitializeProviders();
    delete process.env.DECORATOR_TEST;
  });

  afterEach(async () => {
    await Aletheia.shutdown();
    delete process.env.DECORATOR_TEST;
  });

  it('should register secret metadata', () => {
    class TestClass {
      @Secret('SECRET_KEY')
      private secret!: string;
    }

    const metadata = Reflect.getMetadata('aletheia:secrets', TestClass);
    expect(metadata).toBeDefined();
    expect(metadata.length).toBe(1);
    expect(metadata[0]).toMatchObject({
      propertyKey: 'secret',
      key: 'SECRET_KEY',
      required: true,
      defaultValue: ''
    });
  });

  it('should support options object', () => {
    class TestClass {
      @Secret({ value: 'API_KEY', required: false, defaultValue: 'default' })
      private apiKey!: string;
    }

    const metadata = Reflect.getMetadata('aletheia:secrets', TestClass);
    expect(metadata[0]).toMatchObject({
      propertyKey: 'apiKey',
      key: 'API_KEY',
      required: false,
      defaultValue: 'default'
    });
  });

  it('should support multiple secrets', () => {
    class TestClass {
      @Secret('SECRET1')
      private secret1!: string;

      @Secret('SECRET2')
      private secret2!: string;
    }

    const metadata = Reflect.getMetadata('aletheia:secrets', TestClass);
    expect(metadata.length).toBe(2);
    expect(metadata[0].key).toBe('SECRET1');
    expect(metadata[1].key).toBe('SECRET2');
  });

  it('should work with inheritance', () => {
    class BaseClass {
      @Secret('BASE_SECRET')
      protected baseSecret!: string;
    }

    class DerivedClass extends BaseClass {
      @Secret('DERIVED_SECRET')
      private derivedSecret!: string;
    }

    // Check metadata using getMetadata (walks up prototype chain)
    const baseMetadata = Reflect.getMetadata('aletheia:secrets', BaseClass);
    const derivedMetadata = Reflect.getMetadata('aletheia:secrets', DerivedClass);

    // Base class should have its own metadata
    expect(baseMetadata.length).toBe(1);
    expect(baseMetadata[0].key).toBe('BASE_SECRET');
    
    // Derived class should have both base class and derived class secrets
    // Since we merge parent metadata when storing, derived class has 2 secrets
    expect(derivedMetadata.length).toBe(2);
    // Check that both secrets are present
    const keys = derivedMetadata.map((m: any) => m.key);
    expect(keys).toContain('BASE_SECRET');
    expect(keys).toContain('DERIVED_SECRET');
  });

  it('should inject secrets when used with Aletheia', async () => {
    process.env.DECORATOR_TEST = 'injected-value';
    await Aletheia.initialize({ providers: ['ENV'] });

    class TestClass {
      @Secret('DECORATOR_TEST')
      public secret!: string;
    }

    const instance = new TestClass();
    await Aletheia.injectSecrets(instance);

    expect(instance.secret).toBe('injected-value');
  });
});

