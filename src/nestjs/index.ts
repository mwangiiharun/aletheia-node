/**
 * NestJS integration for Aletheia
 */

export { AletheiaModule } from './aletheia.module';
export { AletheiaService } from './aletheia.service';
export { InjectAletheia } from './aletheia.decorator';
// Export as NestJSAletheiaConfig to avoid conflict with config AletheiaConfig
export { AletheiaConfig as NestJSAletheiaConfig } from './aletheia.decorator';
// Also export as AletheiaConfig for backward compatibility when importing from nestjs directly
export { AletheiaConfig } from './aletheia.decorator';

// Re-export core Aletheia for convenience
export { Aletheia } from '../aletheia';
export { Secret } from '../decorators/secret';

