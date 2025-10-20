import EchartsPlugin from '../src/index';

// Mock ECharts
jest.mock('echarts', () => ({
  init: jest.fn().mockImplementation(() => ({
    setOption: jest.fn(),
    resize: jest.fn(),
    dispose: jest.fn(),
    on: jest.fn(),
    showLoading: jest.fn(),
    hideLoading: jest.fn(),
    getDataURL: jest.fn().mockReturnValue('data:image/png;base64,...'),
    clear: jest.fn()
  })),
  registerTheme: jest.fn()
}));

describe('EchartsPlugin', () => {
  let plugin: EchartsPlugin;
  let mockContext: any;

  beforeEach(() => {
    plugin = new EchartsPlugin();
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
    expect(plugin.id).toBe('echarts-plugin');
    expect(plugin.name).toBe('ECharts Plugin');
    expect(plugin.category).toBe('visualization');
  });

  test('should validate configuration correctly', () => {
    const validConfig = {
      options: {
        title: { text: 'Test Chart' },
        series: [{ type: 'line', data: [1, 2, 3] }]
      }
    };
    
    const invalidConfig = {
      options: {
        series: [{ type: 'invalid-type' }] // Invalid series type
      }
    };
    
    expect(plugin.validateConfig(validConfig).isValid).toBe(true);
    expect(plugin.validateConfig(invalidConfig).isValid).toBe(false);
  });

  test('should handle configuration updates', async () => {
    await plugin.initialize(mockContext);
    
    const newConfig = {
      options: {
        title: { text: 'Updated Chart' },
        series: [{ type: 'bar', data: [4, 5, 6] }]
      },
      theme: 'dark'
    };
    
    plugin.setConfig(newConfig);
    
    expect(plugin.getConfig().theme).toBe('dark');
  });

  test('should handle chart rendering', async () => {
    await plugin.initialize(mockContext);
    
    const mockContainer = document.createElement('div');
    const config = {
      options: {
        series: [{ type: 'line', data: [1, 2, 3] }]
      }
    };
    
    await plugin.render(config, mockContainer);
    
    // Verify that ECharts initialization was called
    const echarts = await import('echarts');
    expect(echarts.init).toHaveBeenCalled();
  });

  test('should handle termination correctly', async () => {
    await plugin.initialize(mockContext);
    await plugin.terminate();

    // Plugin should be properly cleaned up
    expect(plugin.getChartInstance()).toBeNull();
  });

  test('should validate ECharts options structure', () => {
    const validOptions = {
      title: { text: 'Valid Chart' },
      xAxis: { type: 'category', data: ['A', 'B', 'C'] },
      yAxis: { type: 'value' },
      series: [{ type: 'line', data: [1, 2, 3] }]
    };
    
    const invalidOptions = {
      series: [{ type: 'invalid-type' }] // Invalid type
    };
    
    const validResult = plugin.validateConfig({ options: validOptions });
    const invalidResult = plugin.validateConfig({ options: invalidOptions });
    
    expect(validResult.isValid).toBe(true);
    expect(invalidResult.isValid).toBe(false);
  });
});