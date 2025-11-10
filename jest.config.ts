import type { Config } from 'jest';

const config: Config = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  moduleNameMapper: {
    '^src/(.*)$': '<rootDir>/src/$1',
  },

  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.spec.ts',
    '!src/**/dto/**/*',
    '!src/**/interfaces/**/*',
    '!src/infra/**/*',
    '!src/**/strategies/**/*',
    '!src/modules/cloudinary/**/*',
    '!src/main.ts',
    '!src/app.module.ts',
  ],

  coveragePathIgnorePatterns: [
    '/node_modules/',
    '/dist/',
    '/test/',
    '/src/infra/',
    '/src/.*/dto/.*',
    '/src/.*/interfaces/.*',
    '/src/.*/strategies/.*',
    '/src/modules/cloudinary/',
  ],

  coverageDirectory: './coverage',
  coverageReporters: ['text', 'lcov'],
  testEnvironment: 'node',
};

export default config;
