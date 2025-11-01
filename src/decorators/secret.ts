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

    // Get existing secrets metadata
    const secrets = Reflect.getMetadata('aletheia:secrets', target.constructor) || [];
    
    // Add this secret
    secrets.push({
      propertyKey,
      key,
      required,
      defaultValue
    });

    // Store metadata
    Reflect.defineMetadata('aletheia:secrets', secrets, target.constructor);
  };
}

