/**
 * Aletheia Node.js - Main entry point
 * 
 * Annotation-driven secret & configuration library for Node.js/TypeScript
 */

import 'reflect-metadata';

export { Aletheia } from './aletheia';
export { Secret } from './decorators/secret';
export { SecretProvider } from './providers/secret-provider';
export * from './providers';
export * from './exceptions';
// Export config types and class
export type { AletheiaConfigOptions } from './config/aletheia-config';
export { AletheiaConfig } from './config/aletheia-config';

// Framework integrations
export * from './express';
// Export NestJS exports explicitly, excluding AletheiaConfig to avoid conflict with config class
export { AletheiaModule, AletheiaService, InjectAletheia, NestJSAletheiaConfig } from './nestjs';

