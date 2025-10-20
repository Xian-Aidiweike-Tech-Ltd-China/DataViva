import StaticDataPlugin from '../src/index';

describe('StaticDataPlugin', () => {
  let plugin: StaticDataPlugin;

  beforeEach(() => {
    plugin = new StaticDataPlugin();
  });

  test('should initialize with correct metadata', () => {
    expect(plugin.id).toBe('static-data-plugin');
    expect(plugin.name).toBe('Static Data Plugin');
    expect(plugin.category).toBe('data-source');
  });

  test('should validate configuration', () => {
    const validConfig = { data: { test: 'value' } };
    const invalidConfig = { data: null };
    
    expect(plugin.validateConfig(validConfig).isValid).toBe(true);
    expect(plugin.validateConfig(invalidConfig).isValid).toBe(false);
  });

  test('should fetch data correctly', async () => {
    const mockContext = {
      logger: {
        info: jest.fn(),
        warn: jest.fn(),
        error: jest.fn()
      }
    } as any;

    await plugin.initialize(mockContext, { data: { test: [1, 2, 3] } });
    
    const result = await plugin.fetchData({ key: 'test' });
    
    expect(result.data).toEqual([1, 2, 3]);
    expect(result.metadata.source).toBe('static');
  });
});