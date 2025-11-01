/**
 * FILE Provider - Reads secrets from JSON file
 */

import { SecretProvider } from './secret-provider';
import * as fs from 'fs/promises';
import * as path from 'path';

interface SecretsCache {
  data: Record<string, string>;
  lastModified: number;
}

export class FileProvider implements SecretProvider {
  private filePath: string;
  private cache: SecretsCache | null = null;

  constructor(filePath: string) {
    this.filePath = filePath;
  }

  async getSecret(key: string): Promise<string | null> {
    try {
      const secrets = await this.loadSecrets();
      return secrets[key] || null;
    } catch (error) {
      console.error(`Error reading secret from file: ${error}`);
      return null;
    }
  }

  supports(key: string): boolean {
    return true; // Supports all keys in the file
  }

  private async loadSecrets(): Promise<Record<string, string>> {
    try {
      const stats = await fs.stat(this.filePath);
      const lastModified = stats.mtimeMs;

      // Return cached data if file hasn't changed
      if (this.cache && this.cache.lastModified === lastModified) {
        return this.cache.data;
      }

      // Read and parse JSON file
      const content = await fs.readFile(this.filePath, 'utf-8');
      const parsed = JSON.parse(content);
      
      // Flatten nested objects to simple key-value pairs
      const data: Record<string, string> = {};
      for (const [key, value] of Object.entries(parsed)) {
        if (typeof value === 'string') {
          data[key] = value;
        } else {
          // For non-string values, convert to JSON string
          data[key] = JSON.stringify(value);
        }
      }

      // Update cache
      this.cache = {
        data,
        lastModified
      };

      return data;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        console.warn(`Secrets file not found: ${this.filePath}`);
        return {};
      }
      throw error;
    }
  }

  async close(): Promise<void> {
    this.cache = null;
  }
}

