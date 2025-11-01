/**
 * Jest setup file
 */
import 'reflect-metadata';

// Mock console methods in tests to reduce noise
global.console = {
  ...console,
  debug: jest.fn(),
  warn: jest.fn(),
};

