/**
 * NestJS integration for Aletheia
 */

export { AletheiaModule } from './aletheia.module';
export { AletheiaService } from './aletheia.service';
export { InjectAletheia, AletheiaConfig } from './aletheia.decorator';

// Re-export core Aletheia for convenience
export { Aletheia } from '../aletheia';
export { Secret } from '../decorators/secret';

