/**
 * NestJS module for Aletheia
 */

import { DynamicModule, Module, Global, OnModuleInit } from '@nestjs/common';
import { Aletheia } from '../aletheia';
import { AletheiaConfigOptions } from '../config/aletheia-config';
import { AletheiaService } from './aletheia.service';

@Global()
@Module({})
export class AletheiaModule implements OnModuleInit {
  private static config?: Partial<AletheiaConfigOptions>;

  static forRoot(config?: Partial<AletheiaConfigOptions>): DynamicModule {
    AletheiaModule.config = config;

    return {
      module: AletheiaModule,
      providers: [
        {
          provide: 'ALETHEIA_CONFIG',
          useValue: config || {},
        },
        AletheiaService,
      ],
      exports: ['ALETHEIA_CONFIG', AletheiaService],
    };
  }

  async onModuleInit() {
    await Aletheia.initialize(AletheiaModule.config);
  }
}

