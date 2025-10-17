import TablePlugin from '../src/index';

describe('TablePlugin', () => {
  let plugin: TablePlugin;
  let mockContext: any;

  beforeEach(() => {
    plugin = new TablePlugin();
    mockContext = {
      logger: {
        info: jest.fn(),
        warn: jest.fn(),
        error: jest.fn()
      },
      eventBus: {
        emit: jest.fn()
      }
    };
  });

  test('should initialize with correct metadata', () => {
    expect(plugin.id).toBe('table-plugin');
    expect(plugin.name).toBe('Table Plugin');
    expect(plugin.category).toBe('visualization');
  });

  test('should validate configuration correctly', () => {
    const validConfig = {
      data: [
        { id: 1, name: 'John', age: 30 },
        { id: 2, name: 'Jane', age: 25 }
      ]
    };
    
    const invalidConfig = {
      data: 'not-an-array' // Invalid data type
    };
    
    expect(plugin.validateConfig(validConfig).isValid).toBe(true);
    expect(plugin.validateConfig(invalidConfig).isValid).toBe(false);
  });

  test('should infer columns from data', async () => {
    await plugin.initialize(mockContext, {
      data: [
        { id: 1, name: 'John', age: 30 },
        { id: 2, name: 'Jane', age: 25 }
      ]
    });
    
    const config = plugin.getConfig();
    expect(config.columns).toHaveLength(3);
    expect(config.columns[0].key).toBe('id');
    expect(config.columns[1].key).toBe('name');
    expect(config.columns[2].key).toBe('age');
  });

  test('should handle table rendering', async () => {
    await plugin.initialize(mockContext, {
      data: [
        { id: 1, name: 'John', age: 30 },
        { id: 2, name: 'Jane', age: 25 }
      ]
    });
    
    const mockContainer = document.createElement('div');
    await plugin.render({}, mockContainer);
    
    // Verify table was created
    const table = mockContainer.querySelector('table');
    expect(table).toBeDefined();
    expect(table?.querySelectorAll('th')).toHaveLength(3);
    expect(table?.querySelectorAll('tbody tr')).toHaveLength(2);
  });

  test('should handle data updates', async () => {
    await plugin.initialize(mockContext, {
      data: [
        { id: 1, name: 'John', age: 30 }
      ]
    });
    
    const mockContainer = document.createElement('div');
    await plugin.render({}, mockContainer);
    
    // Update with new data
    await plugin.update({
      data: [
        { id: 1, name: 'John', age: 30 },
        { id: 2, name: 'Jane', age: 25 },
        { id: 3, name: 'Bob', age: 35 }
      ]
    });
    
    const table = mockContainer.querySelector('table');
    expect(table?.querySelectorAll('tbody tr')).toHaveLength(3);
  });

  test('should handle termination correctly', async () => {
    await plugin.initialize(mockContext);
    await plugin.terminate();
    
    expect(mockContext.logger.info).toHaveBeenCalledWith('TablePlugin terminated');
  });
});