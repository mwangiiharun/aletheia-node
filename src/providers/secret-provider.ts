/**
 * SecretProvider interface - Base interface for all secret providers
 */

export interface SecretProvider {
  /**
   * Get a secret by key
   * @param key The secret key
   * @returns The secret value, or null if not found
   */
  getSecret(key: string): Promise<string | null>;

  /**
   * Check if this provider supports the given key
   * @param key The secret key
   * @returns true if supported, false otherwise
   */
  supports(key: string): boolean;

  /**
   * Close and cleanup resources
   */
  close?(): Promise<void>;
}

