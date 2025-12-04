/**
 * Unit tests for Data Source Manager
 * 
 * Tests cover:
 * - Singleton pattern
 * - Type mapping registration
 * - Data source instance management
 * - Data fetching
 * - Connection testing
 * - Schema retrieval
 * - Data update callbacks
 * - Cleanup
 * - Configuration conversion
 * - Edge cases
 */

jest.mock('@/core/plugin-system/plugin-loader', () => ({
  pluginLoader: {
    loadPlugin: jest.fn()
  }
}));

jest.mock('@/core/data/transformer', () => ({
  DataTransformer: {
    toUnifiedFormat: jest.fn(),
    validateData: jest.fn()
  }
}));

jest.mock('../data-preparation/DataPreparationManager', () => ({
  dataPreparationManager: {
    prepareData: jest.fn()
  }
}), { virtual: true });

import { DataSourceManager } from '../DataSourceManager';
import { pluginLoader } from '@/core/plugin-system/plugin-loader';
import { DataTransformer } from '@/core/data/transformer';
import type { IDataSourcePlugin } from '@/core/plugin-system/interfaces';
import type { DataSourceConfig } from '@/types/dashboard';
import type { UnifiedDataSet } from '@/types/data-protocol';

describe('DataSourceManager', () => {
  let manager: DataSourceManager;
  let mockPluginInstance: jest.Mocked<IDataSourcePlugin>;
  let mockPluginClass: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Reset singleton instance
    (DataSourceManager as any).instance = undefined;
    manager = DataSourceManager.getInstance();
    
    // Create mock plugin instance
    mockPluginInstance = {
      category: 'data-source',
      id: 'test-plugin',
      name: 'Test Plugin',
      version: '1.0.0',
      initialize: jest.fn().mockResolvedValue(undefined),
      terminate: jest.fn().mockResolvedValue(undefined),
      fetchData: jest.fn().mockResolvedValue({ data: { test: 'data' } }),
      testConnection: jest.fn().mockResolvedValue(true),
      getSchema: jest.fn().mockResolvedValue({ fields: [] }),
      transformData: jest.fn(),
      onDataUpdate: jest.fn(),
      offDataUpdate: jest.fn(),
      getConfig: jest.fn().mockReturnValue({}),
      validateConfig: jest.fn().mockReturnValue({ isValid: true, errors: [] })
    } as any;
    
    // Create mock plugin class
    mockPluginClass = jest.fn(() => mockPluginInstance);
    
    // Mock plugin loader
    (pluginLoader.loadPlugin as jest.Mock).mockResolvedValue(mockPluginClass);
    
    // Mock DataTransformer
    (DataTransformer.toUnifiedFormat as jest.Mock).mockReturnValue({
      id: 'test-data',
      name: 'Test Data',
      type: 'tabular',
      data: [],
      schema: { fields: [] },
      metadata: { source: 'test', lastUpdated: Date.now(), version: '0.1.0' }
    } as UnifiedDataSet);
    
    (DataTransformer.validateData as jest.Mock).mockReturnValue({
      isValid: true,
      errors: [],
      warnings: [],
      metrics: { completeness: 1, accuracy: 1, consistency: 1, timeliness: 1, validity: 1, overall: 1 }
    });
  });

  describe('getInstance', () => {
    it('should return singleton instance', () => {
      const instance1 = DataSourceManager.getInstance();
      const instance2 = DataSourceManager.getInstance();
      
      expect(instance1).toBe(instance2);
    });

    it('should create new instance if none exists', () => {
      (DataSourceManager as any).instance = undefined;
      const instance = DataSourceManager.getInstance();
      
      expect(instance).toBeDefined();
      expect(instance).toBeInstanceOf(DataSourceManager);
    });
  });

  describe('registerTypeMapping', () => {
    it('should register type mapping', () => {
      manager.registerTypeMapping('custom-type', 'custom-plugin-id');
      
      const mappings = manager.getTypeMappings();
      expect(mappings['custom-type']).toBe('custom-plugin-id');
    });

    it('should overwrite existing mapping', () => {
      manager.registerTypeMapping('http', 'new-http-plugin');
      
      const mappings = manager.getTypeMappings();
      expect(mappings['http']).toBe('new-http-plugin');
    });
  });

  describe('getTypeMappings', () => {
    it('should return copy of type mappings', () => {
      const mappings1 = manager.getTypeMappings();
      const mappings2 = manager.getTypeMappings();
      
      expect(mappings1).toEqual(mappings2);
      expect(mappings1).not.toBe(mappings2); // Should be a copy
    });

    it('should include default mappings', () => {
      const mappings = manager.getTypeMappings();
      
      expect(mappings['http']).toBe('http-api');
      expect(mappings['static']).toBe('static-data');
    });
  });

  describe('getDataSourceInstance', () => {
    const mockConfig: DataSourceConfig = {
      id: 'test-source',
      type: 'http',
      endpoint: 'https://api.example.com/data'
    };

    it('should create new plugin instance', async () => {
      const instance = await manager.getDataSourceInstance(mockConfig);
      
      expect(pluginLoader.loadPlugin).toHaveBeenCalledWith('http-api');
      expect(mockPluginClass).toHaveBeenCalled();
      expect(mockPluginInstance.initialize).toHaveBeenCalled();
      expect(instance).toBe(mockPluginInstance);
    });

    it('should return cached instance on subsequent calls', async () => {
      const instance1 = await manager.getDataSourceInstance(mockConfig);
      const instance2 = await manager.getDataSourceInstance(mockConfig);
      
      expect(instance1).toBe(instance2);
      expect(pluginLoader.loadPlugin).toHaveBeenCalledTimes(1);
    });

    it('should create new instance when forceNew is true', async () => {
      await manager.getDataSourceInstance(mockConfig);
      await manager.getDataSourceInstance(mockConfig, true);
      
      expect(mockPluginInstance.terminate).toHaveBeenCalled();
      expect(pluginLoader.loadPlugin).toHaveBeenCalledTimes(2);
    });

    it('should throw error for unregistered type', async () => {
      const invalidConfig: DataSourceConfig = {
        id: 'invalid',
        type: 'unknown-type' as any,
        endpoint: 'https://api.example.com'
      };
      
      await expect(manager.getDataSourceInstance(invalidConfig)).rejects.toThrow(
        'No plugin registered for data source type'
      );
    });

    it('should handle plugin initialization errors', async () => {
      mockPluginInstance.initialize.mockRejectedValue(new Error('Init failed'));
      
      await expect(manager.getDataSourceInstance(mockConfig)).rejects.toThrow('Init failed');
    });

    it('should prevent duplicate instance creation', async () => {
      // Create two promises simultaneously
      const promise1 = manager.getDataSourceInstance(mockConfig);
      const promise2 = manager.getDataSourceInstance(mockConfig);
      
      const [instance1, instance2] = await Promise.all([promise1, promise2]);
      
      expect(instance1).toBe(instance2);
      expect(pluginLoader.loadPlugin).toHaveBeenCalledTimes(1);
    });
  });

  describe('fetchData', () => {
    const mockConfig: DataSourceConfig = {
      id: 'test-source',
      type: 'http',
      endpoint: 'https://api.example.com/data'
    };

    it('should fetch and transform data', async () => {
      const result = await manager.fetchData(mockConfig);
      
      expect(mockPluginInstance.fetchData).toHaveBeenCalled();
      expect(DataTransformer.toUnifiedFormat).toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('should handle query parameters', async () => {
      const query = { page: 1, limit: 10 };
      await manager.fetchData(mockConfig, query);
      
      expect(mockPluginInstance.fetchData).toHaveBeenCalledWith(query);
    });

    it('should deduplicate concurrent requests', async () => {
      const promise1 = manager.fetchData(mockConfig);
      const promise2 = manager.fetchData(mockConfig);
      
      const [result1, result2] = await Promise.all([promise1, promise2]);
      
      expect(result1).toBe(result2);
      expect(mockPluginInstance.fetchData).toHaveBeenCalledTimes(1);
    });

    it('should handle errors in fetch', async () => {
      mockPluginInstance.fetchData.mockRejectedValue(new Error('Fetch failed'));
      
      await expect(manager.fetchData(mockConfig)).rejects.toThrow('Fetch failed');
    });

    it('should extract data from UnifiedDataResponse', async () => {
      mockPluginInstance.fetchData.mockResolvedValue({
        data: { items: [1, 2, 3] },
        metadata: { source: 'test', timestamp: Date.now() }
      } as any);
      
      await manager.fetchData(mockConfig);
      
      expect(DataTransformer.toUnifiedFormat).toHaveBeenCalledWith(
        { items: [1, 2, 3] },
        'http',
        expect.any(Object)
      );
    });

    it('should handle response with errors', async () => {
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
      mockPluginInstance.fetchData.mockResolvedValue({
        data: { items: [] },
        metadata: { source: 'test', timestamp: Date.now() },
        errors: ['Error 1', 'Error 2']
      } as any);
      
      await manager.fetchData(mockConfig);
      
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        expect.stringContaining('returned errors'),
        ['Error 1', 'Error 2']
      );
      
      consoleWarnSpy.mockRestore();
    });
  });

  describe('testConnection', () => {
    const mockConfig: DataSourceConfig = {
      id: 'test-source',
      type: 'http',
      endpoint: 'https://api.example.com/data'
    };

    it('should test connection successfully', async () => {
      const result = await manager.testConnection(mockConfig);
      
      expect(mockPluginInstance.testConnection).toHaveBeenCalled();
      expect(result).toBe(true);
    });

    it('should return false on connection failure', async () => {
      mockPluginInstance.testConnection.mockResolvedValue(false);
      
      const result = await manager.testConnection(mockConfig);
      
      expect(result).toBe(false);
    });

    it('should handle connection test errors', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      mockPluginInstance.testConnection.mockRejectedValue(new Error('Connection failed'));
      
      const result = await manager.testConnection(mockConfig);
      
      expect(result).toBe(false);
      expect(consoleErrorSpy).toHaveBeenCalled();
      
      consoleErrorSpy.mockRestore();
    });
  });

  describe('getSchema', () => {
    const mockConfig: DataSourceConfig = {
      id: 'test-source',
      type: 'http',
      endpoint: 'https://api.example.com/data'
    };

    it('should get schema from plugin', async () => {
      const schema = { fields: [{ name: 'id', type: 'string' as const }], metadata: { source: 'test', inferred: false, timestamp: Date.now() } };
      mockPluginInstance.getSchema.mockResolvedValue(schema);
      
      const result = await manager.getSchema(mockConfig);
      
      expect(mockPluginInstance.getSchema).toHaveBeenCalled();
      expect(result).toEqual(schema);
    });
  });

  describe('setupDataUpdateCallback', () => {
    const mockConfig: DataSourceConfig = {
      id: 'test-source',
      type: 'http',
      endpoint: 'https://api.example.com/data'
    };

    it('should setup callback for data updates', async () => {
      const callback = jest.fn();
      await manager.setupDataUpdateCallback(mockConfig, callback);
      
      expect(mockPluginInstance.onDataUpdate).toHaveBeenCalled();
    });

    it('should transform data in callback', async () => {
      const callback = jest.fn();
      await manager.setupDataUpdateCallback(mockConfig, callback);
      
      // Get the callback that was registered
      const registeredCallback = (mockPluginInstance.onDataUpdate as jest.Mock).mock.calls[0][0];
      
      // Simulate data update
      await registeredCallback({ raw: 'data' });
      
      expect(DataTransformer.toUnifiedFormat).toHaveBeenCalled();
      expect(callback).toHaveBeenCalled();
    });
  });

  describe('removeDataUpdateCallback', () => {
    const mockConfig: DataSourceConfig = {
      id: 'test-source',
      type: 'http',
      endpoint: 'https://api.example.com/data'
    };

    it('should remove callback', async () => {
      const callback = jest.fn();
      await manager.removeDataUpdateCallback(mockConfig, callback);
      
      expect(mockPluginInstance.offDataUpdate).toHaveBeenCalledWith(callback);
    });
  });

  describe('cleanup', () => {
    const mockConfig: DataSourceConfig = {
      id: 'test-source',
      type: 'http',
      endpoint: 'https://api.example.com/data'
    };

    it('should cleanup instance', async () => {
      await manager.getDataSourceInstance(mockConfig);
      await manager.cleanup(mockConfig);
      
      expect(mockPluginInstance.terminate).toHaveBeenCalled();
      expect(manager.getActiveInstances()).not.toContain('http-test-source');
    });

    it('should handle cleanup errors gracefully', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      mockPluginInstance.terminate.mockRejectedValue(new Error('Cleanup failed'));
      
      await manager.getDataSourceInstance(mockConfig);
      await manager.cleanup(mockConfig);
      
      expect(consoleErrorSpy).toHaveBeenCalled();
      
      consoleErrorSpy.mockRestore();
    });
  });

  describe('getActiveInstances', () => {
    it('should return empty array when no instances', () => {
      const instances = manager.getActiveInstances();
      
      expect(instances).toEqual([]);
    });

    it('should return active instance keys', async () => {
      const config: DataSourceConfig = {
        id: 'test-source',
        type: 'http',
        endpoint: 'https://api.example.com/data'
      };
      
      await manager.getDataSourceInstance(config);
      const instances = manager.getActiveInstances();
      
      expect(instances).toContain('http-test-source');
    });
  });

  describe('convertToPluginConfig', () => {
    it('should convert endpoint string to endpoints map', () => {
      const manager = DataSourceManager.getInstance() as any;
      const config: DataSourceConfig = {
        id: 'test-source',
        type: 'http',
        endpoint: 'https://api.example.com/data'
      };
      
      const pluginConfig = manager.convertToPluginConfig(config);
      
      expect(pluginConfig.endpoints).toEqual({
        default: 'https://api.example.com/data'
      });
    });

    it('should preserve endpoints map', () => {
      const manager = DataSourceManager.getInstance() as any;
      const config: DataSourceConfig = {
        id: 'test-source',
        type: 'http',
        endpoints: {
          default: 'https://api.example.com/default',
          backup: 'https://api.example.com/backup'
        }
      };
      
      const pluginConfig = manager.convertToPluginConfig(config);
      
      expect(pluginConfig.endpoints).toEqual({
        default: 'https://api.example.com/default',
        backup: 'https://api.example.com/backup'
      });
    });

    it('should handle refresh configuration', () => {
      const manager = DataSourceManager.getInstance() as any;
      const config: DataSourceConfig = {
        id: 'test-source',
        type: 'http',
        endpoint: 'https://api.example.com/data',
        enableRefresh: true,
        refreshInterval: 10000
      };
      
      const pluginConfig = manager.convertToPluginConfig(config);
      
      expect(pluginConfig.polling.enabled).toBe(true);
      expect(pluginConfig.polling.interval).toBe(10000);
    });

    it('should disable polling when refresh is disabled', () => {
      const manager = DataSourceManager.getInstance() as any;
      const config: DataSourceConfig = {
        id: 'test-source',
        type: 'http',
        endpoint: 'https://api.example.com/data',
        enableRefresh: false
      };
      
      const pluginConfig = manager.convertToPluginConfig(config);
      
      expect(pluginConfig.polling.enabled).toBe(false);
    });

    it('should handle cache configuration', () => {
      const manager = DataSourceManager.getInstance() as any;
      const config: DataSourceConfig = {
        id: 'test-source',
        type: 'http',
        endpoint: 'https://api.example.com/data',
        cache: {
          enabled: true,
          maxAge: 60000
        }
      };
      
      const pluginConfig = manager.convertToPluginConfig(config);
      
      expect(pluginConfig.cache.enabled).toBe(true);
      expect(pluginConfig.cacheTTL).toBe(60000);
    });

    it('should handle authentication configuration', () => {
      const manager = DataSourceManager.getInstance() as any;
      const config: DataSourceConfig = {
        id: 'test-source',
        type: 'http',
        endpoint: 'https://api.example.com/data',
        authentication: {
          type: 'bearer',
          token: 'test-token'
        }
      };
      
      const pluginConfig = manager.convertToPluginConfig(config);
      
      expect(pluginConfig.authentication).toEqual({
        type: 'bearer',
        token: 'test-token'
      });
    });

    it('should set default scope to global', () => {
      const manager = DataSourceManager.getInstance() as any;
      const config: DataSourceConfig = {
        id: 'test-source',
        type: 'http',
        endpoint: 'https://api.example.com/data'
      };
      
      const pluginConfig = manager.convertToPluginConfig(config);
      
      expect(pluginConfig.scope).toBe('global');
    });

    it('should preserve custom scope', () => {
      const manager = DataSourceManager.getInstance() as any;
      const config: DataSourceConfig = {
        id: 'test-source',
        type: 'http',
        endpoint: 'https://api.example.com/data',
        scope: 'page'
      };
      
      const pluginConfig = manager.convertToPluginConfig(config);
      
      expect(pluginConfig.scope).toBe('page');
    });
  });

  describe('autoRegisterTypeMappings', () => {
    it('should auto-register type mappings from plugin lists', () => {
      const pluginLists = [
        {
          id: 'custom-http-plugin',
          category: 'data-source',
          dataSourceType: 'custom-http'
        },
        {
          id: 'csv-plugin',
          category: 'data-source',
          dataSourceType: 'csv'
        },
        {
          id: 'presentation-plugin',
          category: 'presentation'
          // No dataSourceType - should be ignored
        }
      ];
      
      const count = manager.autoRegisterTypeMappings(pluginLists as any);
      
      expect(count).toBe(2);
      const mappings = manager.getTypeMappings();
      expect(mappings['custom-http']).toBe('custom-http-plugin');
      expect(mappings['csv']).toBe('csv-plugin');
      // Presentation plugin should not be registered
      expect(mappings['presentation']).toBeUndefined();
    });

    it('should ignore plugins without dataSourceType', () => {
      const pluginLists = [
        {
          id: 'http-plugin',
          category: 'data-source'
          // Missing dataSourceType
        }
      ];
      
      const initialMappings = manager.getTypeMappings();
      const count = manager.autoRegisterTypeMappings(pluginLists as any);
      
      expect(count).toBe(0);
      // Mappings should not change
      const afterMappings = manager.getTypeMappings();
      expect(Object.keys(afterMappings).length).toBe(Object.keys(initialMappings).length);
    });

    it('should overwrite existing mappings', () => {
      const pluginLists = [
        {
          id: 'new-http-plugin',
          category: 'data-source',
          dataSourceType: 'http'
        }
      ];
      
      const count = manager.autoRegisterTypeMappings(pluginLists as any);
      
      expect(count).toBe(1);
      const mappings = manager.getTypeMappings();
      expect(mappings['http']).toBe('new-http-plugin');
    });

    it('should return 0 for invalid input', () => {
      expect(manager.autoRegisterTypeMappings(null as any)).toBe(0);
      expect(manager.autoRegisterTypeMappings(undefined as any)).toBe(0);
      expect(manager.autoRegisterTypeMappings([])).toBe(0);
    });

    it('should handle empty plugin lists', () => {
      const count = manager.autoRegisterTypeMappings([]);
      
      expect(count).toBe(0);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty query parameters', async () => {
      const config: DataSourceConfig = {
        id: 'test-source',
        type: 'http',
        endpoint: 'https://api.example.com/data'
      };
      
      await manager.fetchData(config, {});
      
      expect(mockPluginInstance.fetchData).toHaveBeenCalledWith({});
    });

    it('should handle undefined query parameters', async () => {
      const config: DataSourceConfig = {
        id: 'test-source',
        type: 'http',
        endpoint: 'https://api.example.com/data'
      };
      
      await manager.fetchData(config, undefined);
      
      expect(mockPluginInstance.fetchData).toHaveBeenCalledWith(undefined);
    });

    it('should handle cleanup of non-existent instance', async () => {
      const config: DataSourceConfig = {
        id: 'non-existent',
        type: 'http',
        endpoint: 'https://api.example.com/data'
      };
      
      // Should not throw
      await expect(manager.cleanup(config)).resolves.not.toThrow();
    });
  });
});
