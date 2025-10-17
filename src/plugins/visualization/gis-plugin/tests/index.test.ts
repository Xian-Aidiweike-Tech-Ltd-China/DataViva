import GisPlugin from '../src/index';

// Mock Cesium
jest.mock('cesium', () => ({
  Ion: {
    defaultAccessToken: ''
  },
  Viewer: jest.fn().mockImplementation(() => ({
    entities: {
      removeAll: jest.fn(),
      add: jest.fn()
    },
    camera: {
      setView: jest.fn(),
      position: {},
      changed: {
        addEventListener: jest.fn()
      }
    },
    scene: {
      pick: jest.fn()
    },
    destroy: jest.fn(),
    resize: jest.fn()
  })),
  createWorldTerrainAsync: jest.fn(),
  Cartesian3: {
    fromDegrees: jest.fn()
  },
  ScreenSpaceEventType: {
    LEFT_CLICK: 0
  },
  Math: {
    toDegrees: jest.fn()
  },
  Cartographic: {
    fromCartesian: jest.fn()
  },
  EllipsoidTerrainProvider: jest.fn(),
  Entity: jest.fn()
}));

describe('GisPlugin', () => {
  let plugin: GisPlugin;
  let mockContext: any;

  beforeEach(() => {
    plugin = new GisPlugin();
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
    expect(plugin.id).toBe('gis-plugin');
    expect(plugin.name).toBe('GIS Plugin');
    expect(plugin.category).toBe('visualization');
  });

  test('should validate configuration correctly', () => {
    const validConfig = {
      initialView: {
        longitude: -75.59777,
        latitude: 40.03883,
        height: 100000
      },
      entities: [
        {
          id: 'test-entity',
          type: 'point',
          position: { longitude: -75, latitude: 40 }
        }
      ]
    };
    
    const invalidConfig = {
      initialView: {
        longitude: 200, // Invalid longitude
        latitude: 40,
        height: 100000
      }
    };
    
    expect(plugin.validateConfig(validConfig).valid).toBe(true);
    expect(plugin.validateConfig(invalidConfig).valid).toBe(false);
  });

  test('should handle configuration updates', async () => {
    await plugin.initialize(mockContext);
    
    const newConfig = {
      initialView: {
        longitude: -122.4194,
        latitude: 37.7749,
        height: 50000
      }
    };
    
    plugin.setConfig(newConfig);
    
    expect(plugin.getConfig().initialView.longitude).toBe(-122.4194);
    expect(plugin.getConfig().initialView.latitude).toBe(37.7749);
  });

  test('should handle termination correctly', async () => {
    await plugin.initialize(mockContext);
    await plugin.terminate();
    
    // Verify that cleanup operations were performed
    expect(mockContext.logger.info).toHaveBeenCalledWith('GisPlugin terminated');
  });
});