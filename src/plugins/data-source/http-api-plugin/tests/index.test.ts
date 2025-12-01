import HttpApiPlugin from '../src/index';

// Mock fetch
global.fetch = jest.fn();

describe('HttpApiPlugin', () => {
  let plugin: HttpApiPlugin;
  let mockContext: any;

  beforeEach(() => {
    plugin = new HttpApiPlugin();
    mockContext = {
      logger: {
        info: jest.fn(),
        warn: jest.fn(),
        error: jest.fn()
      }
    };
    
    (fetch as jest.Mock).mockClear();
  });

  test('should initialize with correct metadata', () => {
    expect(plugin.id).toBe('http-api');
    expect(plugin.name).toBe('HTTP API Plugin');
    expect(plugin.category).toBe('data-source');
  });

  test('should validate configuration correctly', () => {
    const validConfig = {
      endpoints: {
        default: 'https://api.example.com/data'
      }
    };
    
    const invalidConfig = {
      endpoints: {}
    };
    
    expect(plugin.validateConfig(validConfig)).toBe(true);
    expect(plugin.validateConfig(invalidConfig)).toBe(false);
  });

  test('should fetch data successfully', async () => {
    const mockResponse = {
      ok: true,
      status: 200,
      headers: new Headers(),
      json: jest.fn().mockResolvedValue([{ id: 1, value: 'test' }])
    };
    
    (fetch as jest.Mock).mockResolvedValue(mockResponse);
    
    await plugin.initialize(mockContext, {
      endpoints: {
        default: 'https://api.example.com/data'
      }
    });
    
    const result = await plugin.fetchData({ endpoint: 'default' });
    
    expect(result.data).toEqual([{ id: 1, value: 'test' }]);
    expect(result.metadata.status).toBe(200);
  });

  test('should handle fetch errors gracefully', async () => {
    (fetch as jest.Mock).mockRejectedValue(new Error('Network error'));
    
    await plugin.initialize(mockContext, {
      endpoints: {
        default: 'https://api.example.com/data'
      }
    });
    
    const result = await plugin.fetchData({ endpoint: 'default' });
    
    expect(result.errors).toBeDefined();
    expect(result.data).toEqual([]);
  });

  test('should apply data transformations', async () => {
    const mockData = [
      { name: 'Alice', age: 30 },
      { name: 'Bob', age: 25 }
    ];
    
    const transformed = plugin.applyTransformations(mockData, [
      {
        type: 'filter',
        config: {
          conditions: [
            { field: 'age', operator: 'greaterThan', value: 26 }
          ]
        }
      }
    ]);
    
    expect(transformed).toEqual([{ name: 'Alice', age: 30 }]);
  });

  test('should test connection successfully', async () => {
    const mockResponse = {
      ok: true,
      headers: new Headers()
    };
    
    (fetch as jest.Mock).mockResolvedValue(mockResponse);
    
    await plugin.initialize(mockContext, {
      endpoints: {
        default: 'https://api.example.com/data'
      }
    });
    
    const connected = await plugin.testConnection();
    
    expect(connected).toBe(true);
  });

  test('should support legacy endpoint string configuration', async () => {
    const legacyEndpoint = 'https://api.example.com/legacy';
    
    await plugin.initialize(mockContext, {
      endpoint: legacyEndpoint
    });
    
    expect(plugin.getEndpointUrl('default')).toBe(legacyEndpoint);
  });
});