/**
 * NestJS decorators for Aletheia
 */

import { Inject, Injectable } from '@nestjs/common';
import { Secret } from '../decorators/secret';
import { AletheiaService } from './aletheia.service';

/**
 * Decorator to inject AletheiaService into a class
 * 
 * @example
 * ```typescript
 * @Injectable()
 * class MyService {
 *   constructor(@InjectAletheia() private aletheia: AletheiaService) {}
 * }
 * ```
 */
export const InjectAletheia = () => Inject(AletheiaService);

/**
 * Base class that automatically injects secrets into properties
 * Extend this class and use @Secret decorator on properties
 * 
 * Note: When using this class, you must implement OnModuleInit and call super.onModuleInit()
 * 
 * @example
 * ```typescript
 * @Injectable()
 * class DatabaseConfig extends AletheiaConfig implements OnModuleInit {
 *   @Secret('DATABASE_URL')
 *   databaseUrl!: string;
 * 
 *   @Secret('DATABASE_PASSWORD')
 *   password!: string;
 * 
 *   async onModuleInit() {
 *     await super.onModuleInit(); // Calls injectSecrets automatically
 *   }
 * }
 * ```
 */
@Injectable()
export abstract class AletheiaConfig {
  constructor(@InjectAletheia() protected aletheiaService: AletheiaService) {}

  protected async onModuleInit() {
    await this.aletheiaService.injectSecrets(this);
  }
}

