/**
 * NestJS service for Aletheia
 */

import { Injectable, OnModuleInit, Inject, Optional } from '@nestjs/common';
import { Aletheia } from '../aletheia';
import { AletheiaConfigOptions } from '../config/aletheia-config';

@Injectable()
export class AletheiaService implements OnModuleInit {
  constructor(
    @Optional() @Inject('ALETHEIA_CONFIG') private config?: Partial<AletheiaConfigOptions>
  ) {}

  async onModuleInit() {
    await Aletheia.initialize(this.config);
  }

  /**
   * Get a secret by key
   */
  async getSecret(key: string): Promise<string> {
    return Aletheia.getSecret(key);
  }

  /**
   * Inject secrets into an object using decorators
   */
  async injectSecrets(target: any): Promise<void> {
    return Aletheia.injectSecrets(target);
  }

  /**
   * Get the Aletheia instance (for advanced usage)
   */
  getAletheia(): typeof Aletheia {
    return Aletheia;
  }
}

