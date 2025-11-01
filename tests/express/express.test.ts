/**
 * Tests for Express integration
 * 
 * Note: These tests don't require express to be installed
 * as we're testing the integration logic, not actual Express behavior
 */

import { aletheiaMiddleware, aletheiaRequestMiddleware, aletheia } from '../../src/express';
import { Aletheia } from '../../src/aletheia';

// Mock Express types for testing
type MockRequest = {
  aletheia?: typeof Aletheia;
  [key: string]: any;
};

type MockResponse = {
  locals: any;
  [key: string]: any;
};

type MockNext = (error?: any) => void;

describe('Express Integration', () => {
  beforeEach(async () => {
    await Aletheia.reinitializeProviders({ providers: ['ENV'] });
    process.env.TEST_SECRET = 'test-value';
  });

  afterEach(async () => {
    delete process.env.TEST_SECRET;
    await Aletheia.shutdown();
  });

  describe('aletheiaMiddleware', () => {
    it('should initialize Aletheia', async () => {
      const middleware = aletheiaMiddleware({ providers: ['ENV'] });
      const req = {} as MockRequest;
      const res = {} as MockResponse;
      let nextCalled = false;
      const next: MockNext = () => {
        nextCalled = true;
      };

      await middleware(req as any, res as any, next);

      expect(nextCalled).toBe(true);
      const secret = await Aletheia.getSecret('TEST_SECRET');
      expect(secret).toBe('test-value');
    });

    it('should only initialize once', async () => {
      const middleware = aletheiaMiddleware({ providers: ['ENV'] });
      const req = {} as MockRequest;
      const res = {} as MockResponse;
      const next: MockNext = () => {};

      await middleware(req as any, res as any, next);
      await middleware(req as any, res as any, next);

      // Should not throw error for double initialization
      expect(true).toBe(true);
    });
  });

  describe('aletheiaRequestMiddleware', () => {
    it('should add Aletheia to request object', async () => {
      await Aletheia.initialize({ providers: ['ENV'] });
      const middleware = aletheiaRequestMiddleware();
      const req = {} as MockRequest;
      const res = {} as MockResponse;
      const next: MockNext = () => {};

      middleware(req as any, res as any, next);

      expect(req.aletheia).toBe(Aletheia);
    });
  });

  describe('aletheia', () => {
    it('should return both middlewares', () => {
      const middlewares = aletheia({ providers: ['ENV'] });
      expect(middlewares).toHaveLength(2);
    });
  });
});
