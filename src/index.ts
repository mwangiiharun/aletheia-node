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
export * from './config';

// Framework integrations
export * from './express';
export * from './nestjs';

