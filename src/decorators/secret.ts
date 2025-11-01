/**
 * @Secret decorator for automatic secret injection
 */

import 'reflect-metadata';

export interface SecretOptions {
  value: string;
  required?: boolean;
  defaultValue?: string;
}

/**
 * Decorator to mark a property for secret injection
 * 
 * @example
 * ```typescript
 * class Config {
 *   @Secret('DATABASE_PASSWORD')
 *   private password: string;
 * 
 *   @Secret({ value: 'API_KEY', required: false, defaultValue: 'default' })
 *   private apiKey: string;
 * }
 * ```
 */
export function Secret(keyOrOptions: string | SecretOptions) {
  return function(target: any, propertyKey: string) {
    let key: string;
    let required = true;
    let defaultValue = '';

    if (typeof keyOrOptions === 'string') {
      key = keyOrOptions;
    } else {
      key = keyOrOptions.value;
      required = keyOrOptions.required ?? true;
      defaultValue = keyOrOptions.defaultValue ?? '';
    }

    // Get secrets metadata stored directly on this constructor (not from prototype chain)
    // This avoids getting inherited metadata when we're defining new metadata
    let secrets = Reflect.getOwnMetadata('aletheia:secrets', target.constructor);
    
    // If no metadata exists on this class yet, initialize it
    // For derived classes, get parent metadata and copy it
    if (!secrets) {
      const parentConstructor = Object.getPrototypeOf(target.constructor);
      const parentMetadata = parentConstructor && parentConstructor !== Object && parentConstructor !== Function.prototype
        ? Reflect.getMetadata('aletheia:secrets', parentConstructor) || []
        : [];
      
      // Start with a copy of parent metadata
      secrets = [...parentMetadata];
      Reflect.defineMetadata('aletheia:secrets', secrets, target.constructor);
    }
    
    // Add this secret to the list
    secrets.push({
      propertyKey,
      key,
      required,
      defaultValue
    });
  };
}

