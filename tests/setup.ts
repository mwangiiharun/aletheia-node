/**
 * Jest setup file
 */
import 'reflect-metadata';

// Mock console methods in tests to reduce noise (but preserve original for debugging)
const originalConsole = console;
global.console = {
  ...originalConsole,
  debug: jest.fn(),
  warn: jest.fn((...args: any[]) => {
    // Suppress known warnings in tests
    const message = String(args[0] || '');
    if (message.includes('SDK not available') || 
        message.includes('Secrets file not found')) {
      return; // Suppress these warnings
    }
    originalConsole.warn(...args);
  }),
  error: jest.fn((...args: any[]) => {
    // Suppress known errors in tests
    const message = String(args[0] || '');
    if (message.includes('Error reading secret from file')) {
      return; // Suppress file reading errors in tests
    }
    originalConsole.error(...args);
  }),
};

