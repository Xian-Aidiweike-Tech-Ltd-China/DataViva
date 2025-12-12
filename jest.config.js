module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  setupFiles: ['<rootDir>/src/setupImportMeta.ts'],
  setupFilesAfterEnv: ['<rootDir>/src/setupTests.ts'],
  roots: ['<rootDir>/src'],
  testMatch: [
    '**/__tests__/**/*.test.ts',
    '**/__tests__/**/*.test.tsx',
    '**/?(*.)+(spec|test).ts',
    '**/?(*.)+(spec|test).tsx'
  ],
  transform: {
    '^.+\\.tsx?$': ['babel-jest', {
      configFile: './babel.config.js'
    }],
    '^.+\\.vue$': '@vue/vue3-jest',
    '^.+\\.jsx?$': 'babel-jest'
  },
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'vue'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^\\.(css|less|scss|sass)$': 'identity-obj-proxy',
    // Map Three.js ES modules to CommonJS mocks
    '^three/examples/jsm/(.*)$': '<rootDir>/node_modules/three/examples/jsm/$1',
    '^three$': '<rootDir>/node_modules/three/build/three.cjs'
  },
  // Transform Three.js ES modules
  transformIgnorePatterns: [
    'node_modules/(?!(three|@react-three|three/examples/jsm)/)'
  ],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx,js,jsx,vue}',
    '!src/**/*.d.ts',
    '!**/node_modules/**',
    '!**/vendor/**',
    '!src/main.ts',
    '!src/**/*.test.ts',
    '!src/setupTests.ts'
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov'],
  testEnvironmentOptions: {
    url: 'http://localhost/',
    customExportConditions: ['node', 'node-addons']
  }
};
