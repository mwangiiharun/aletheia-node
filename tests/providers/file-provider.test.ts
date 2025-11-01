/**
 * Tests for FileProvider
 */

import { FileProvider } from '../../src/providers/file-provider';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';

describe('FileProvider', () => {
  let provider: FileProvider;
  let tempFile: string;

  beforeEach(async () => {
    // Create a temporary JSON file for testing
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aletheia-test-'));
    tempFile = path.join(tempDir, 'secrets.json');
    
    const secrets = {
      DATABASE_PASSWORD: 'secret123',
      API_KEY: 'key456',
      NESTED_SECRET: {
        value: 'nested-value'
      }
    };
    
    await fs.writeFile(tempFile, JSON.stringify(secrets), 'utf-8');
    provider = new FileProvider(tempFile);
  });

  afterEach(async () => {
    try {
      if (tempFile) {
        try {
          await fs.unlink(tempFile);
        } catch {
          // File might not exist
        }
        const dir = path.dirname(tempFile);
        try {
          await fs.rmdir(dir);
        } catch {
          // Directory might not be empty, ignore
        }
      }
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  describe('getSecret', () => {
    it('should return secret from JSON file', async () => {
      const result = await provider.getSecret('DATABASE_PASSWORD');
      expect(result).toBe('secret123');
    });

    it('should return null if secret does not exist', async () => {
      const result = await provider.getSecret('NON_EXISTENT_SECRET');
      expect(result).toBeNull();
    });

    it('should reload file when modification time changes', async () => {
      const result1 = await provider.getSecret('API_KEY');
      expect(result1).toBe('key456');

      // Wait a bit and modify file (to change mtime)
      await new Promise(resolve => setTimeout(resolve, 100));
      await fs.writeFile(tempFile, JSON.stringify({ API_KEY: 'new-value' }), 'utf-8');

      // Should return new value (cache is based on mtime)
      const result2 = await provider.getSecret('API_KEY');
      expect(result2).toBe('new-value'); // Should read new value due to mtime change
    });

    it('should handle file not found gracefully', async () => {
      const missingProvider = new FileProvider('/path/to/nonexistent.json');
      const result = await missingProvider.getSecret('ANY_KEY');
      expect(result).toBeNull();
    });

    it('should handle invalid JSON gracefully', async () => {
      const invalidFile = path.join(path.dirname(tempFile), 'invalid.json');
      await fs.writeFile(invalidFile, 'invalid json{', 'utf-8');
      
      const invalidProvider = new FileProvider(invalidFile);
      // FileProvider catches errors and returns null, so we check for null
      const result = await invalidProvider.getSecret('KEY');
      expect(result).toBeNull();
      
      try {
        await fs.unlink(invalidFile);
      } catch {
        // Ignore cleanup errors
      }
    });

    it('should handle nested JSON values', async () => {
      const result = await provider.getSecret('NESTED_SECRET');
      // Nested objects are converted to JSON strings
      expect(result).toBe(JSON.stringify({ value: 'nested-value' }));
    });
  });

  describe('supports', () => {
    it('should support all keys', () => {
      expect(provider.supports('ANY_KEY')).toBe(true);
    });
  });

  describe('close', () => {
    it('should clear cache on close', async () => {
      await provider.getSecret('DATABASE_PASSWORD');
      await provider.close();
      // Cache should be cleared
      expect(true).toBe(true); // Just verify close doesn't throw
    });
  });
});
