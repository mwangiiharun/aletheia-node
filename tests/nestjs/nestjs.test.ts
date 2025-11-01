/**
 * Tests for NestJS integration
 */

import { Test, TestingModule } from '@nestjs/testing';
import { AletheiaModule, AletheiaService, InjectAletheia } from '../../src/nestjs';
import { Secret } from '../../src/decorators/secret';
import { Aletheia } from '../../src/aletheia';

describe('NestJS Integration', () => {
  beforeEach(async () => {
    process.env.NESTJS_TEST_SECRET = 'test-value';
  });

  afterEach(async () => {
    delete process.env.NESTJS_TEST_SECRET;
    await Aletheia.shutdown();
  });

  describe('AletheiaModule', () => {
    it('should create module with configuration', async () => {
      const module: TestingModule = await Test.createTestingModule({
        imports: [
          AletheiaModule.forRoot({
            providers: ['ENV'],
          }),
        ],
      }).compile();

      const service = module.get<AletheiaService>(AletheiaService);
      expect(service).toBeDefined();

      const secret = await service.getSecret('NESTJS_TEST_SECRET');
      expect(secret).toBe('test-value');
    });

    it('should create module without configuration', async () => {
      const module: TestingModule = await Test.createTestingModule({
        imports: [AletheiaModule.forRoot()],
      }).compile();

      const service = module.get<AletheiaService>(AletheiaService);
      expect(service).toBeDefined();
    });
  });

  describe('AletheiaService', () => {
    let module: TestingModule;
    let service: AletheiaService;

    beforeEach(async () => {
      module = await Test.createTestingModule({
        imports: [
          AletheiaModule.forRoot({
            providers: ['ENV'],
          }),
        ],
      }).compile();

      service = module.get<AletheiaService>(AletheiaService);
    });

    it('should get secret', async () => {
      const secret = await service.getSecret('NESTJS_TEST_SECRET');
      expect(secret).toBe('test-value');
    });

    it('should inject secrets', async () => {
      class TestConfig {
        @Secret('NESTJS_TEST_SECRET')
        secret!: string;
      }

      const config = new TestConfig();
      await service.injectSecrets(config);

      expect(config.secret).toBe('test-value');
    });
  });

  describe('InjectAletheia', () => {
    it('should inject AletheiaService', async () => {
      class TestService {
        constructor(@InjectAletheia() public aletheia: AletheiaService) {}
      }

      const module: TestingModule = await Test.createTestingModule({
        imports: [
          AletheiaModule.forRoot({
            providers: ['ENV'],
          }),
        ],
        providers: [TestService],
      }).compile();

      const testService = module.get<TestService>(TestService);
      expect(testService.aletheia).toBeDefined();
      expect(testService.aletheia).toBeInstanceOf(AletheiaService);
    });
  });
});
