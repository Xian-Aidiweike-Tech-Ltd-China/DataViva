# ECharts Plugin Tests

This directory contains comprehensive Jest tests for the ECharts plugin.

## Test Files

- **`index.test.ts`** - Basic plugin functionality tests
- **`defaults.test.ts`** - Default configuration tests
- **`EChartsPlugin.comprehensive.test.ts`** - Comprehensive test suite covering:
  - Plugin initialization and lifecycle
  - Chart rendering with different chart types (line, bar, pie, scatter, radar, gauge)
  - Data updates and refresh functionality
  - Configuration merging and validation
  - Event handling
  - Theme switching
  - Responsive resize handling
  - Error handling
  - Animation configuration

## Running Tests

### Run all ECharts plugin tests:
```bash
yarn test src/plugins/presentation/echarts-plugin/tests
```

### Run specific test file:
```bash
yarn test src/plugins/presentation/echarts-plugin/tests/EChartsPlugin.comprehensive.test.ts
```

### Run tests in watch mode:
```bash
yarn test:watch src/plugins/presentation/echarts-plugin/tests
```

### Run tests with coverage:
```bash
yarn test:coverage src/plugins/presentation/echarts-plugin/tests
```

## Test Coverage

The comprehensive test suite covers:

1. **Initialization**
   - Plugin metadata
   - ECharts library loading
   - Configuration acceptance

2. **Chart Rendering**
   - Line charts
   - Bar charts
   - Pie charts
   - Scatter charts
   - Radar charts
   - Gauge charts
   - Empty data handling
   - Loading animations

3. **Data Updates**
   - Data updates
   - UnifiedDataSet format
   - Refresh intervals

4. **Configuration**
   - Configuration merging
   - Validation
   - Theme configuration
   - Renderer configuration

5. **Event Handling**
   - Event handler setup
   - Click events

6. **Resize Handling**
   - Container resize
   - ResizeObserver setup

7. **Lifecycle**
   - Initialization state
   - Rendering state
   - Termination

8. **Export**
   - Chart data URL generation

9. **Error Handling**
   - Render errors
   - Invalid containers
   - Uninitialized plugin

10. **Animation**
    - Default animation
    - Animation disabling
    - Custom animation settings

## Mocking

Tests use Jest mocks for:
- ECharts library (`echarts`)
- DOM APIs (`requestAnimationFrame`, `ResizeObserver`)
- Timers (`setTimeout`, `setInterval`)

## Writing New Tests

When adding new tests:

1. Follow the existing test structure
2. Use descriptive test names
3. Mock external dependencies
4. Clean up after tests (use `beforeEach`/`afterEach`)
5. Test both success and error cases
6. Test edge cases (empty data, null values, etc.)

## Example Test Structure

```typescript
describe('Feature Name', () => {
  beforeEach(() => {
    // Setup
  });

  afterEach(() => {
    // Cleanup
  });

  it('should do something', async () => {
    // Arrange
    const input = 'test';
    
    // Act
    const result = await plugin.method(input);
    
    // Assert
    expect(result).toBe('expected');
  });
});
```

