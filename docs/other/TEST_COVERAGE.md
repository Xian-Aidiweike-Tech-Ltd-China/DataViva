# Test Coverage Documentation

## Overview

This document provides an overview of the comprehensive test suite for the DataViva platform.

## Test Structure

### Unit Tests

Unit tests are located in `__tests__` directories alongside the source files they test.

#### Core Utilities Tests

- **`src/core/utils/__tests__/data-chunking.test.ts`**
  - Tests for data chunking utilities
  - Covers: `processInChunks`, `transformInChunks`, `filterInChunks`, `chunkGenerator`, `calculateOptimalChunkSize`, `processWithProgress`

- **`src/core/utils/__tests__/memory-monitor.test.ts`**
  - Tests for memory monitoring utilities
  - Covers: `getMemoryStats`, `formatMemorySize`, `isMemoryLow`, `forceGarbageCollection`, `monitorMemory`

#### Plugin System Tests

- **`src/core/plugin-system/__tests__/plugin-utils.test.ts`**
  - Tests for PluginUtils class
  - Covers: `transformData`, `validateData`, `debounce`, `throttle`, `deepClone`, `deepEqual`, `generateCorrelationId`, event creation methods

- **`src/core/plugin-system/__tests__/plugin-registry.test.ts`**
  - Tests for plugin registry
  - Covers: plugin registration, retrieval, unregistration

#### Event System Tests

- **`src/core/event-bus/__tests__/event-bus.test.ts`**
  - Tests for EventBus
  - Covers: `emit`, `on`, `off`, `once`, `removeAllListeners`

#### Data Transformation Tests

- **`src/core/data/__tests__/transformer.test.ts`**
  - Tests for DataTransformer
  - Covers: `toUnifiedFormat`, `validateData`, `normalizeData`

#### Plugin Base Tests

- **`src/plugins/base/__tests__/BasePlugin.test.ts`**
  - Tests for BasePlugin abstract class
  - Covers: metadata properties, config management, data management, lifecycle methods, utility methods

#### Helper Classes Tests

- **`src/plugins/presentation/helpers/__tests__/ConfigManager.test.ts`**
  - Tests for ConfigManager
  - Covers: `mergeConfig`, `mergeConfigWithStylePreservation`, `normalizeConfig`, `validateConfig`

- **`src/plugins/presentation/helpers/__tests__/DataExtractor.test.ts`**
  - Tests for DataExtractor
  - Covers: `extract`, `extractByPath`, `extractField`, `extractNested`, `groupBy`, `filter`, `sort`

- **`src/plugins/presentation/helpers/__tests__/ContainerManager.test.ts`**
  - Tests for ContainerManager
  - Covers: `setup`, `getDimensions`, `onResize`, `cleanup`

- **`src/plugins/presentation/helpers/__tests__/LifecycleManager.test.ts`**
  - Tests for LifecycleManager
  - Covers: `markInitialized`, `markRendered`, `markLoading`, `markError`, `reset`, `getState`

- **`src/plugins/presentation/helpers/__tests__/DataAccessUtils.test.ts`**
  - Tests for DataAccessUtils
  - Covers: `getNestedValue`, `setNestedValue`, `hasNestedValue`, `deleteNestedValue`

### Plugin Feature Tests

#### GIS Plugin Tests

- **`src/plugins/presentation/gis-plugin/tests/index.test.ts`** - Core GIS plugin functionality
- **`src/plugins/presentation/gis-plugin/tests/manual-animation.test.ts`** - Manual animation control
- **`src/plugins/presentation/gis-plugin/tests/unified-animation-settings.test.ts`** - Unified animation settings
- **`src/plugins/presentation/gis-plugin/tests/coordinate-transformation.test.ts`** - Coordinate transformation
- **`src/plugins/presentation/gis-plugin/tests/hybrid-model.test.ts`** - Hybrid model loading
- **`src/plugins/presentation/gis-plugin/tests/enhanced-schema.test.ts`** - Enhanced schema validation

#### Other Plugin Tests

- **`src/plugins/presentation/echarts-plugin/tests/index.test.ts`** - ECharts plugin
- **`src/plugins/presentation/table-plugin/tests/index.test.ts`** - Table plugin
- **`src/plugins/presentation/panel-plugin/tests/PanelPlugin.test.ts`** - Panel plugin
- **`src/plugins/data-source/http-api-plugin/tests/index.test.ts`** - HTTP API data source
- **`src/plugins/data-source/static-data-plugin/tests/index.test.ts`** - Static data source

### Integration Tests

- **`src/__tests__/dashboard.spec.ts`** - Dashboard integration tests
- **`src/__tests__/components/DashboardViewer.spec.ts`** - Dashboard viewer component tests

## Running Tests

### Run All Tests

```bash
yarn test
```

### Run Specific Test Suites

```bash
# Run all tests
yarn test:all

# Run tool tests
yarn test:tools

# Run plugin tests
yarn test:plugins

# Run integration tests
yarn test:integration

# Run GIS plugin tests
yarn test:gis
```

### Run with Coverage

```bash
yarn test:coverage
```

### Run in Watch Mode

```bash
yarn test:watch
```

### Run Specific Test File

```bash
yarn test path/to/test/file.test.ts
```ts

## Test Scripts

### Shell Scripts

- **`scripts/test-all.sh`** - Comprehensive test suite runner
- **`scripts/test-tools.sh`** - Plugin management tools tests
- **`scripts/test-plugins.sh`** - Plugin feature tests
- **`scripts/test-integration.sh`** - Integration tests
- **`scripts/test-gis-features.sh`** - GIS plugin feature tests

### Windows Scripts

- **`scripts/test-all.bat`** - Windows batch test runner

## Test Configuration

Tests are configured using Jest (see `jest.config.js`):

- **Test Environment**: `jsdom` (for DOM testing)
- **Test Match**: `**/*.test.ts`, `**/*.spec.ts`
- **Coverage**: Collected from `src/**/*.{ts,tsx,js,jsx,vue}`
- **Transform**: TypeScript files using `ts-jest`, Vue files using `@vue/vue3-jest`

## Writing New Tests

### Test File Naming

- Unit tests: `*.test.ts` or `*.spec.ts`
- Place test files in `__tests__` directories or alongside source files

### Test Structure

```typescript
describe('FeatureName', () => {
  describe('methodName', () => {
    it('should do something', () => {
      // Arrange
      const input = 'test';
      
      // Act
      const result = functionToTest(input);
      
      // Assert
      expect(result).toBe('expected');
    });
  });
});
```ts

### Best Practices

1. **Isolation**: Each test should be independent
2. **Clear Names**: Use descriptive test names
3. **Arrange-Act-Assert**: Follow AAA pattern
4. **Mock Dependencies**: Mock external dependencies
5. **Test Edge Cases**: Include boundary conditions
6. **Clean Up**: Clean up after tests (use `beforeEach`, `afterEach`)

## Coverage Goals

- **Unit Tests**: >80% coverage for core utilities
- **Integration Tests**: Cover critical user flows
- **Plugin Tests**: Cover all plugin features

## Continuous Integration

Tests should be run in CI/CD pipelines:

```yaml
# Example CI configuration
test:
  script:
    - yarn install
    - yarn type-check
    - yarn test:coverage
```ts

## Troubleshooting

### Common Issues

1. **Module not found**: Check `moduleNameMapper` in `jest.config.js`
2. **Type errors**: Ensure `tsconfig.json` is properly configured
3. **DOM errors**: Verify `jsdom` environment is set
4. **Async issues**: Use `async/await` or return promises

### Debugging Tests

```bash
# Run with verbose output
yarn test --verbose

# Run specific test
yarn test --testNamePattern="should do something"

# Run with Node debugger
node --inspect-brk node_modules/.bin/jest --runInBand
```

## Related Documentation

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [Testing Best Practices](./TESTING_BEST_PRACTICES.md)
- [Plugin Development Guide](./PLUGIN_DEVELOPMENT.md)

