module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src', '<rootDir>/tests'],
  testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
  transform: {
    '^.+\\.ts$': ['ts-jest', {
      tsconfig: '<rootDir>/tsconfig.json',
    }],
  },
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/index.ts',
  ],
  coverageDirectory: 'coverage',
  moduleFileExtensions: ['ts', 'js', 'json'],
  setupFilesAfterEnv: ['<rootDir>/tests/setup.ts'],
  moduleNameMapper: {
    // Mock optional peer dependencies
    '^@aws-sdk/client-secrets-manager$': '<rootDir>/tests/__mocks__/@aws-sdk/client-secrets-manager.ts',
    '^@google-cloud/secret-manager$': '<rootDir>/tests/__mocks__/@google-cloud/secret-manager.ts',
    '^node-vault$': '<rootDir>/tests/__mocks__/node-vault.ts',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(@aws-sdk|@google-cloud|node-vault)/)',
  ],
};

