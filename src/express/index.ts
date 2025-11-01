/**
 * Express.js integration for Aletheia
 */

import { Request, Response, NextFunction } from 'express';
import { Aletheia } from '../aletheia';
import { AletheiaConfigOptions } from '../config/aletheia-config';

/**
 * Express middleware to initialize Aletheia
 * Should be used early in your middleware chain
 */
export function aletheiaMiddleware(config?: Partial<AletheiaConfigOptions>) {
  let initialized = false;

  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!initialized) {
        await Aletheia.initialize(config);
        initialized = true;
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Express middleware that makes Aletheia available on request object
 * Adds `req.aletheia` for accessing Aletheia in route handlers
 */
export function aletheiaRequestMiddleware() {
  return (req: Request & { aletheia?: typeof Aletheia }, res: Response, next: NextFunction) => {
    req.aletheia = Aletheia;
    next();
  };
}

/**
 * Combined middleware that initializes Aletheia and makes it available on request
 */
export function aletheia(config?: Partial<AletheiaConfigOptions>) {
  return [aletheiaMiddleware(config), aletheiaRequestMiddleware()];
}

/**
 * Helper function to inject secrets into Express request/response locals
 * Useful for making secrets available to views/templates
 */
export async function injectSecretsToLocals(
  req: Request,
  res: Response & { locals: any },
  secrets: string[]
): Promise<void> {
  for (const key of secrets) {
    try {
      const value = await Aletheia.getSecret(key);
      res.locals[key] = value;
    } catch (error) {
      // Skip secrets that aren't found
      res.locals[key] = null;
    }
  }
}

