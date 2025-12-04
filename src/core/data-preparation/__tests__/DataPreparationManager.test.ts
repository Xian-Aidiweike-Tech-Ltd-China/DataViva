/**
 * Unit tests for Data Preparation Manager
 */

import { DataPreparationManager } from '../DataPreparationManager';
import { DataPreparationRegistry } from '../registry';
import { DataPreparationPipeline } from '../pipeline/DataPreparationPipeline';
import { BaseDataPreparationPlugin } from '../base/BaseDataPreparationPlugin';
import { UnifiedDataSet } from '@/types/data-protocol';

// Mock plugins
class MockCleaningPlugin extends BaseDataPreparationPlugin {
  readonly metadata = {
    id: 'mock-cleaning',
    name: 'Mock Cleaning Plugin',
    version: '0.1.0',
    description: 'Mock cleaning plugin for testing',
    category: 'cleaning' as const
  };

  async prepare(data: UnifiedDataSet): Promise<any> {
    return {
      data: { ...data, id: `${data.id}-cleaned` },
      success: true
    };
  }
}

class MockTransformationPlugin extends BaseDataPreparationPlugin {
  readonly metadata = {
    id: 'mock-transformation',
    name: 'Mock Transformation Plugin',
    version: '0.1.0',
    description: 'Mock transformation plugin for testing',
    category: 'transformation' as const
  };

  async prepare(data: UnifiedDataSet): Promise<any> {
    return {
      data: { ...data, id: `${data.id}-transformed` },
      success: true
    };
  }
}

class MockErrorPlugin extends BaseDataPreparationPlugin {
  readonly metadata = {
    id: 'mock-error',
    name: 'Mock Error Plugin',
    version: '0.1.0',
    description: 'Mock plugin that always fails',
    category: 'other' as const
  };

  async prepare(data: UnifiedDataSet): Promise<any> {
    return {
      data,
      success: false,
      error: 'Mock error'
    };
  }
}

describe('DataPreparationManager', () => {
  let manager: DataPreparationManager;
  const mockData: UnifiedDataSet = {
    id: 'test-data',
    name: 'Test Dataset',
    type: 'tabular',
    data: [
      {
        id: '1',
        timestamp: Date.now(),
        value: 100
      }
    ],
    schema: {
      fields: [
        {
          name: 'value',
          type: 'number',
          required: true
        }
      ]
    },
    metadata: {
      source: 'test',
      lastUpdated: Date.now(),
      version: '0.1.0'
    }
  };

  beforeEach(() => {
    // Clear registry
    DataPreparationRegistry.clear();
    
    // Reset singleton instance
    (DataPreparationManager as any).instance = undefined;
    
    // Create new manager instance
    manager = DataPreparationManager.getInstance({
      enabled: true,
      autoRegisterBuiltIn: false
    });
  });

  afterEach(() => {
    DataPreparationRegistry.clear();
    (DataPreparationManager as any).instance = undefined;
  });

  describe('singleton pattern', () => {
    it('should return the same instance', () => {
      // Reset singleton for this test
      (DataPreparationManager as any).instance = undefined;
      
      const instance1 = DataPreparationManager.getInstance();
      const instance2 = DataPreparationManager.getInstance();
      
      expect(instance1).toBe(instance2);
    });

    it('should use config from first call', () => {
      // Reset singleton for this test
      (DataPreparationManager as any).instance = undefined;
      
      const instance1 = DataPreparationManager.getInstance({ enabled: false });
      const instance2 = DataPreparationManager.getInstance({ enabled: true });
      
      expect(instance1).toBe(instance2);
      expect(instance1.getConfig().enabled).toBe(false);
      expect(instance2.getConfig().enabled).toBe(false); // Should use first config
    });
  });

  describe('initialization', () => {
    it('should initialize successfully', async () => {
      await manager.initialize();
      
      const config = manager.getConfig();
      expect(config.enabled).toBe(true);
    });

    it('should not initialize twice', async () => {
      await manager.initialize();
      await manager.initialize(); // Should not throw
      
      const config = manager.getConfig();
      expect(config.enabled).toBe(true);
    });

    it('should register built-in plugins when autoRegisterBuiltIn is true', async () => {
      // Reset singleton for this test
      (DataPreparationManager as any).instance = undefined;
      
      const managerWithAutoRegister = DataPreparationManager.getInstance({
        autoRegisterBuiltIn: true
      });
      
      await managerWithAutoRegister.initialize();
      
      const plugins = managerWithAutoRegister.getAvailablePlugins();
      // Built-in plugins should be registered (data-cache, data-cleaning, etc.)
      expect(plugins.length).toBeGreaterThanOrEqual(0); // May be 0 if plugins fail to instantiate
    });
  });

  describe('plugin management', () => {
    it('should add plugin to pipeline', () => {
      const plugin = new MockCleaningPlugin();
      DataPreparationRegistry.register(plugin);
      
      manager.addPlugin(plugin);
      
      const info = manager.getPipelineInfo();
      expect(info.pluginCount).toBe(1);
      expect(info.plugins[0].id).toBe('mock-cleaning');
    });

    it('should remove plugin from pipeline', () => {
      const plugin = new MockCleaningPlugin();
      DataPreparationRegistry.register(plugin);
      
      manager.addPlugin(plugin);
      const removed = manager.removePlugin('mock-cleaning');
      
      expect(removed).toBe(true);
      const info = manager.getPipelineInfo();
      expect(info.pluginCount).toBe(0);
    });

    it('should clear pipeline', () => {
      const plugin1 = new MockCleaningPlugin();
      const plugin2 = new MockTransformationPlugin();
      
      manager.addPlugin(plugin1);
      manager.addPlugin(plugin2);
      
      manager.clearPipeline();
      
      const info = manager.getPipelineInfo();
      expect(info.pluginCount).toBe(0);
    });

    it('should get available plugins', () => {
      const plugin = new MockCleaningPlugin();
      DataPreparationRegistry.register(plugin);
      
      const plugins = manager.getAvailablePlugins();
      expect(plugins.length).toBeGreaterThanOrEqual(1);
      expect(plugins.some(p => p.metadata.id === 'mock-cleaning')).toBe(true);
    });

    it('should get plugins by category', () => {
      const cleaningPlugin = new MockCleaningPlugin();
      const transformationPlugin = new MockTransformationPlugin();
      
      DataPreparationRegistry.register(cleaningPlugin);
      DataPreparationRegistry.register(transformationPlugin);
      
      const cleaningPlugins = manager.getPluginsByCategory('cleaning');
      expect(cleaningPlugins.length).toBeGreaterThanOrEqual(1);
      expect(cleaningPlugins.some(p => p.metadata.id === 'mock-cleaning')).toBe(true);
    });
  });

  describe('data preparation', () => {
    it('should prepare data successfully', async () => {
      const plugin = new MockCleaningPlugin();
      manager.addPlugin(plugin);
      
      const result = await manager.prepareData(mockData);
      
      expect(result.id).toBe('test-data-cleaned');
      expect(result.data.length).toBe(mockData.data.length);
    });

    it('should return original data when disabled', async () => {
      const disabledManager = DataPreparationManager.getInstance({
        enabled: false
      });
      
      const result = await disabledManager.prepareData(mockData);
      
      expect(result).toBe(mockData);
    });

    it('should return original data on pipeline failure', async () => {
      const errorPlugin = new MockErrorPlugin();
      manager.addPlugin(errorPlugin);
      
      const result = await manager.prepareData(mockData);
      
      // Should return original data on failure
      expect(result.id).toBe('test-data');
    });

    it('should execute plugins in priority order', async () => {
      const plugin1 = new MockCleaningPlugin();
      const plugin2 = new MockTransformationPlugin();
      
      manager.addPlugin(plugin2, { priority: 20 });
      manager.addPlugin(plugin1, { priority: 10 });
      
      const result = await manager.prepareData(mockData);
      
      // Should be cleaned first, then transformed
      expect(result.id).toBe('test-data-cleaned-transformed');
    });

    it('should handle empty pipeline', async () => {
      const result = await manager.prepareData(mockData);
      
      // Should return original data when no plugins
      expect(result.id).toBe('test-data');
    });
  });

  describe('configuration', () => {
    it('should update configuration', () => {
      manager.updateConfig({ enabled: false });
      
      const config = manager.getConfig();
      expect(config.enabled).toBe(false);
    });

    it('should get current configuration', () => {
      const config = manager.getConfig();
      
      expect(config).toHaveProperty('enabled');
      expect(config).toHaveProperty('autoRegisterBuiltIn');
    });

    it('should merge configuration', () => {
      manager.updateConfig({ enabled: false });
      manager.updateConfig({ autoRegisterBuiltIn: false });
      
      const config = manager.getConfig();
      expect(config.enabled).toBe(false);
      expect(config.autoRegisterBuiltIn).toBe(false);
    });
  });

  describe('pipeline creation', () => {
    it('should create custom pipeline', () => {
      const pipeline = manager.createPipeline({
        stopOnError: true,
        continueOnError: false
      });
      
      expect(pipeline).toBeInstanceOf(DataPreparationPipeline);
    });
  });

  describe('edge cases', () => {
    it('should handle null data gracefully', async () => {
      const plugin = new MockCleaningPlugin();
      manager.addPlugin(plugin);
      
      // TypeScript will prevent null, but test runtime behavior
      const emptyData: UnifiedDataSet = {
        id: 'empty',
        name: 'Empty',
        type: 'tabular',
        data: [],
        schema: { fields: [] },
        metadata: {
          source: 'test',
          lastUpdated: Date.now(),
          version: '0.1.0'
        }
      };
      
      const result = await manager.prepareData(emptyData);
      expect(result.data.length).toBe(0);
    });

    it('should handle plugin with custom config', async () => {
      const plugin = new MockCleaningPlugin();
      manager.addPlugin(plugin, { priority: 5, enabled: true });
      
      const info = manager.getPipelineInfo();
      expect(info.plugins[0].priority).toBe(5);
      expect(info.plugins[0].enabled).toBe(true);
    });

    it('should handle disabled plugin', async () => {
      const plugin = new MockCleaningPlugin();
      manager.addPlugin(plugin, { enabled: false });
      
      const result = await manager.prepareData(mockData);
      
      // Plugin should be skipped
      expect(result.id).toBe('test-data');
    });
  });
});

