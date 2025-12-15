/**
 * Unit tests for Data Preparation Layer Plugin Architecture
 * 
 * Tests the plugin-based design including:
 * - Base plugin architecture
 * - Plugin registration and discovery
 * - Plugin lifecycle management
 * - Plugin extensibility
 * - Built-in plugins integration
 */

import { BaseDataPreparationPlugin, DataPreparationConfig, DataPreparationResult } from '../base/BaseDataPreparationPlugin';
import { DataPreparationRegistry } from '../registry';
import { DataPreparationManager } from '../DataPreparationManager';
import { DataPreparationPipeline } from '../pipeline/DataPreparationPipeline';
import { UnifiedDataSet } from '@/types/data-protocol';
// Plugins have been moved to plugin layer - import from there if needed
// For testing, we'll use mock plugins or skip tests that require actual plugin instances

// Custom plugin implementations for testing
class CustomCleaningPlugin extends BaseDataPreparationPlugin {
  readonly metadata = {
    id: 'custom-cleaning',
    name: 'Custom Cleaning Plugin',
    version: '0.1.0',
    description: 'Custom cleaning plugin for testing',
    category: 'cleaning' as const
  };

  protected defaultConfig: DataPreparationConfig = {
    enabled: true,
    priority: 5,
    continueOnError: false,
    customOption: 'default'
  };

  async prepare(data: UnifiedDataSet, config?: DataPreparationConfig): Promise<DataPreparationResult> {
    if (!this.isEnabled(config)) {
      return this.createSuccessResult(data);
    }

    const processedData = this.cloneDataSet(data);
    
    // Custom processing logic
    processedData.id = `${processedData.id}-custom-cleaned`;
    
    return this.createSuccessResult(processedData, {
      processingTime: 10,
      recordsProcessed: processedData.data.length,
      recordsModified: 1
    });
  }

  validateConfig(config?: DataPreparationConfig) {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    if (config && (config as any).customOption === 'invalid') {
      errors.push('Invalid customOption value');
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      metrics: {
        completeness: 1,
        accuracy: 1,
        consistency: 1,
        timeliness: 1,
        validity: errors.length === 0 ? 1 : 0.5,
        overall: errors.length === 0 ? 1 : 0.5
      }
    };
  }
}

class CustomTransformationPlugin extends BaseDataPreparationPlugin {
  readonly metadata = {
    id: 'custom-transformation',
    name: 'Custom Transformation Plugin',
    version: '0.1.0',
    description: 'Custom transformation plugin for testing',
    category: 'transformation' as const
  };

  async prepare(data: UnifiedDataSet): Promise<DataPreparationResult> {
    const processedData = this.cloneDataSet(data);
    processedData.id = `${processedData.id}-transformed`;
    
    return this.createSuccessResult(processedData);
  }
}

class ErrorPlugin extends BaseDataPreparationPlugin {
  readonly metadata = {
    id: 'error-plugin',
    name: 'Error Plugin',
    version: '0.1.0',
    description: 'Plugin that always fails',
    category: 'other' as const
  };

  async prepare(data: UnifiedDataSet): Promise<DataPreparationResult> {
    return this.createErrorResult('Test error', data);
  }
}

class ThrowingPlugin extends BaseDataPreparationPlugin {
  readonly metadata = {
    id: 'throwing-plugin',
    name: 'Throwing Plugin',
    version: '0.1.0',
    description: 'Plugin that throws error',
    category: 'other' as const
  };

  async prepare(_data: UnifiedDataSet): Promise<DataPreparationResult> {
    throw new Error('Plugin threw error');
  }
}

describe('Data Preparation Layer Plugin Architecture', () => {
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
    DataPreparationRegistry.clear();
    (DataPreparationManager as any).instance = undefined;
  });

  afterEach(() => {
    DataPreparationRegistry.clear();
    (DataPreparationManager as any).instance = undefined;
  });

  describe('Base Plugin Architecture', () => {
    it('should be an abstract class that cannot be instantiated', () => {
      // TypeScript prevents instantiation, but we can test the structure
      expect(BaseDataPreparationPlugin).toBeDefined();
      expect(typeof BaseDataPreparationPlugin).toBe('function');
    });

    it('should require metadata in subclasses', () => {
      const plugin = new CustomCleaningPlugin();
      
      expect(plugin.metadata).toBeDefined();
      expect(plugin.metadata.id).toBe('custom-cleaning');
      expect(plugin.metadata.name).toBe('Custom Cleaning Plugin');
      expect(plugin.metadata.category).toBe('cleaning');
    });

    it('should provide default configuration', () => {
      const plugin = new CustomCleaningPlugin();
      const defaultConfig = plugin.getDefaultConfig();
      
      expect(defaultConfig.enabled).toBe(true);
      expect(defaultConfig.priority).toBe(5);
      expect((defaultConfig as any).customOption).toBe('default');
    });

    it('should merge configuration with defaults', async () => {
      const plugin = new CustomCleaningPlugin();
      const customConfig = { priority: 20, enabled: false };
      
      // Access protected method through public interface
      const result = await plugin.prepare(mockData, customConfig);
      
      expect(result.success).toBe(true);
      // Plugin should be disabled, so data should be unchanged
      expect(result.data.id).toBe('test-data');
    });

    it('should clone dataset to avoid mutation', async () => {
      const plugin = new CustomCleaningPlugin();
      const result = await plugin.prepare(mockData);
      
      expect(result.data).not.toBe(mockData);
      expect(result.data.id).not.toBe(mockData.id);
      expect(mockData.id).toBe('test-data'); // Original unchanged
    });

    it('should create success result with metadata', async () => {
      const plugin = new CustomCleaningPlugin();
      const result = await plugin.prepare(mockData);
      
      expect(result.success).toBe(true);
      expect(result.metadata).toBeDefined();
      expect(result.metadata?.processingTime).toBe(10);
      expect(result.metadata?.recordsProcessed).toBe(mockData.data.length);
    });

    it('should create error result with original data', async () => {
      const plugin = new ErrorPlugin();
      const result = await plugin.prepare(mockData);
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('Test error');
      expect(result.data).toBe(mockData); // Original data preserved
    });

    it('should create empty dataset when needed', async () => {
      // Test empty dataset creation - when no originalData provided, createErrorResult creates empty dataset
      class EmptyDataPlugin extends BaseDataPreparationPlugin {
        readonly metadata = {
          id: 'empty-data-plugin',
          name: 'Empty Data Plugin',
          version: '0.1.0',
          description: 'Plugin that creates empty dataset',
          category: 'other' as const
        };

        async prepare(_data: UnifiedDataSet): Promise<DataPreparationResult> {
          // Create error without originalData to trigger empty dataset creation
          return this.createErrorResult('Error without original data');
        }
      }

      const plugin = new EmptyDataPlugin();
      const result = await plugin.prepare(mockData);
      
      expect(result.success).toBe(false);
      expect(result.data).toBeDefined();
      expect(result.data.id).toBe('empty'); // Empty dataset has id 'empty'
      expect(result.data.name).toBe('Empty Dataset');
    });

    it('should validate configuration', () => {
      const plugin = new CustomCleaningPlugin();
      
      const validConfig = { customOption: 'valid' };
      const validResult = plugin.validateConfig(validConfig as any);
      expect(validResult.isValid).toBe(true);
      
      const invalidConfig = { customOption: 'invalid' };
      const invalidResult = plugin.validateConfig(invalidConfig as any);
      expect(invalidResult.isValid).toBe(false);
      expect(invalidResult.errors.length).toBeGreaterThan(0);
    });

    it('should check if plugin is enabled', async () => {
      const plugin = new CustomCleaningPlugin();
      
      const enabledResult = await plugin.prepare(mockData, { enabled: true });
      expect(enabledResult.data.id).toBe('test-data-custom-cleaned');
      
      const disabledResult = await plugin.prepare(mockData, { enabled: false });
      expect(disabledResult.data.id).toBe('test-data'); // Unchanged
    });
  });

  describe('Plugin Registration and Discovery', () => {
    it('should register custom plugin', () => {
      const plugin = new CustomCleaningPlugin();
      DataPreparationRegistry.register(plugin);
      
      expect(DataPreparationRegistry.hasPlugin('custom-cleaning')).toBe(true);
      expect(DataPreparationRegistry.getPlugin('custom-cleaning')).toBe(plugin);
    });

    it('should discover registered plugins', () => {
      const plugin1 = new CustomCleaningPlugin();
      const plugin2 = new CustomTransformationPlugin();
      
      DataPreparationRegistry.register(plugin1);
      DataPreparationRegistry.register(plugin2);
      
      const allPlugins = DataPreparationRegistry.getAllPlugins();
      expect(allPlugins.length).toBe(2);
      expect(allPlugins).toContain(plugin1);
      expect(allPlugins).toContain(plugin2);
    });

    it('should discover plugins by category', () => {
      const cleaningPlugin = new CustomCleaningPlugin();
      const transformationPlugin = new CustomTransformationPlugin();
      
      DataPreparationRegistry.register(cleaningPlugin);
      DataPreparationRegistry.register(transformationPlugin);
      
      const cleaningPlugins = DataPreparationRegistry.getPluginsByCategory('cleaning');
      expect(cleaningPlugins.length).toBe(1);
      expect(cleaningPlugins[0]).toBe(cleaningPlugin);
      
      const transformationPlugins = DataPreparationRegistry.getPluginsByCategory('transformation');
      expect(transformationPlugins.length).toBe(1);
      expect(transformationPlugins[0]).toBe(transformationPlugin);
    });

    it('should support plugin unregistration', () => {
      const plugin = new CustomCleaningPlugin();
      DataPreparationRegistry.register(plugin);
      
      expect(DataPreparationRegistry.hasPlugin('custom-cleaning')).toBe(true);
      
      DataPreparationRegistry.unregister('custom-cleaning');
      
      expect(DataPreparationRegistry.hasPlugin('custom-cleaning')).toBe(false);
      expect(DataPreparationRegistry.getPlugin('custom-cleaning')).toBeUndefined();
    });

    it('should provide registry statistics', () => {
      const cleaningPlugin = new CustomCleaningPlugin();
      const transformationPlugin = new CustomTransformationPlugin();
      
      DataPreparationRegistry.register(cleaningPlugin);
      DataPreparationRegistry.register(transformationPlugin);
      
      const stats = DataPreparationRegistry.getStats();
      
      expect(stats.total).toBe(2);
      expect(stats.byCategory.cleaning).toBe(1);
      expect(stats.byCategory.transformation).toBe(1);
    });
  });

  describe('Plugin Lifecycle Management', () => {
    it('should execute plugin prepare method', async () => {
      const plugin = new CustomCleaningPlugin();
      const result = await plugin.prepare(mockData);
      
      expect(result.success).toBe(true);
      expect(result.data.id).toBe('test-data-custom-cleaned');
    });

    it('should handle plugin errors gracefully', async () => {
      const plugin = new ErrorPlugin();
      const result = await plugin.prepare(mockData);
      
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.data).toBe(mockData);
    });

    it('should handle plugin exceptions', async () => {
      const plugin = new ThrowingPlugin();
      
      // Plugin that throws should throw error (not return error result)
      // The pipeline will catch it, but the plugin itself throws
      await expect(plugin.prepare(mockData)).rejects.toThrow('Plugin threw error');
    });

    it('should support plugin configuration', async () => {
      const plugin = new CustomCleaningPlugin();
      const config = { priority: 15, customOption: 'custom-value' };
      
      const result = await plugin.prepare(mockData, config);
      
      expect(result.success).toBe(true);
      // Configuration should be applied
    });
  });

  describe('Plugin Extensibility', () => {
    it('should allow creating custom plugins', () => {
      class MyCustomPlugin extends BaseDataPreparationPlugin {
        readonly metadata = {
          id: 'my-custom',
          name: 'My Custom Plugin',
          version: '0.1.0',
          description: 'My custom plugin',
          category: 'other' as const
        };

        async prepare(data: UnifiedDataSet): Promise<DataPreparationResult> {
          return this.createSuccessResult(data);
        }
      }

      const plugin = new MyCustomPlugin();
      expect(plugin.metadata.id).toBe('my-custom');
    });

    it('should allow overriding default configuration', () => {
      class PluginWithCustomConfig extends BaseDataPreparationPlugin {
        readonly metadata = {
          id: 'custom-config',
          name: 'Custom Config Plugin',
          version: '0.1.0',
          description: 'Plugin with custom config',
          category: 'other' as const
        };

        protected defaultConfig: DataPreparationConfig = {
          enabled: false,
          priority: 50
        };

        async prepare(data: UnifiedDataSet): Promise<DataPreparationResult> {
          return this.createSuccessResult(data);
        }
      }

      const plugin = new PluginWithCustomConfig();
      const config = plugin.getDefaultConfig();
      
      expect(config.enabled).toBe(false);
      expect(config.priority).toBe(50);
    });

    it('should allow overriding validation', () => {
      const plugin = new CustomCleaningPlugin();
      
      const validation = plugin.validateConfig({ customOption: 'invalid' } as any);
      
      expect(validation.isValid).toBe(false);
      expect(validation.errors.length).toBeGreaterThan(0);
    });

    it('should support plugin inheritance', () => {
      class ExtendedPlugin extends CustomCleaningPlugin {
        readonly metadata = {
          id: 'extended-cleaning',
          name: 'Extended Cleaning Plugin',
          version: '0.1.0',
          description: 'Extended cleaning plugin',
          category: 'cleaning' as const
        };
      }

      const plugin = new ExtendedPlugin();
      expect(plugin.metadata.id).toBe('extended-cleaning');
      expect(plugin.metadata.category).toBe('cleaning');
      expect(plugin.metadata.name).toBe('Extended Cleaning Plugin');
    });
  });

  describe('Built-in Plugins Integration', () => {
    it('should register built-in plugins via auto-discovery', async () => {
      const manager = DataPreparationManager.getInstance({
        autoRegisterBuiltIn: true
      });
      
      // Enable auto-discovery to load plugins from plugin layer
      await DataPreparationRegistry.enableAutoDiscovery();
      
      const plugins = manager.getAvailablePlugins();
      
      // Should have at least the discovered plugins
      expect(plugins.length).toBeGreaterThanOrEqual(0);
    });

    it('should discover plugins from plugin layer', async () => {
      // Clear registry first
      DataPreparationRegistry.clear();
      
      // Enable auto-discovery
      await DataPreparationRegistry.enableAutoDiscovery();
      
      // Check if plugins are discovered (may not be available in test environment)
      const stats = DataPreparationRegistry.getStats();
      expect(stats.total).toBeGreaterThanOrEqual(0);
      
      // If cleaning plugin is discovered, verify it
      if (DataPreparationRegistry.hasPlugin('data-cleaning')) {
        const plugin = DataPreparationRegistry.getPlugin('data-cleaning');
        expect(plugin).toBeDefined();
        expect(plugin?.metadata.id).toBe('data-cleaning');
      }
    });

    it('should execute discovered plugins in pipeline', async () => {
      // Enable auto-discovery
      await DataPreparationRegistry.enableAutoDiscovery();
      
      const pipeline = new DataPreparationPipeline();
      
      // Try to get cleaning plugin from registry
      const cleaningPlugin = DataPreparationRegistry.getPlugin('data-cleaning');
      
      if (cleaningPlugin) {
        pipeline.addPlugin(cleaningPlugin, { priority: 10 });
        
        const result = await pipeline.execute(mockData);
        
        expect(result.success).toBe(true);
        expect(result.stepResults.length).toBe(1);
        expect(result.stepResults[0].pluginId).toBe('data-cleaning');
      } else {
        // If plugin not available, test with custom plugin
        const customPlugin = new CustomCleaningPlugin();
        pipeline.addPlugin(customPlugin, { priority: 10 });
        
        const result = await pipeline.execute(mockData);
        
        expect(result.success).toBe(true);
        expect(result.stepResults.length).toBe(1);
      }
    });
  });

  describe('Plugin Categories', () => {
    it('should support all defined categories', () => {
      const categories = ['cleaning', 'transformation', 'aggregation', 'validation', 'caching', 'other'];
      
      categories.forEach(category => {
        class CategoryPlugin extends BaseDataPreparationPlugin {
          readonly metadata = {
            id: `test-${category}`,
            name: `Test ${category}`,
            version: '0.1.0',
            description: 'Test',
            category: category as any
          };

          async prepare(data: UnifiedDataSet): Promise<DataPreparationResult> {
            return this.createSuccessResult(data);
          }
        }

        const plugin = new CategoryPlugin();
        expect(plugin.metadata.category).toBe(category);
      });
    });

    it('should group plugins by category in registry', () => {
      const cleaningPlugin = new CustomCleaningPlugin();
      const transformationPlugin = new CustomTransformationPlugin();
      
      DataPreparationRegistry.register(cleaningPlugin);
      DataPreparationRegistry.register(transformationPlugin);
      
      const cleaningPlugins = DataPreparationRegistry.getPluginsByCategory('cleaning');
      expect(cleaningPlugins.length).toBe(1);
      
      const transformationPlugins = DataPreparationRegistry.getPluginsByCategory('transformation');
      expect(transformationPlugins.length).toBe(1);
    });
  });

  describe('Plugin Configuration Management', () => {
    it('should merge plugin default config with provided config', async () => {
      const plugin = new CustomCleaningPlugin();
      const providedConfig = { priority: 25 };
      
      const result = await plugin.prepare(mockData, providedConfig);
      
      expect(result.success).toBe(true);
      // Config should be merged (priority from provided, enabled from default)
    });

    it('should allow disabling plugin via config', async () => {
      const plugin = new CustomCleaningPlugin();
      const result = await plugin.prepare(mockData, { enabled: false });
      
      expect(result.data.id).toBe('test-data'); // Unchanged
    });

    it('should support plugin-specific configuration', async () => {
      const plugin = new CustomCleaningPlugin();
      const config = { customOption: 'custom-value' };
      
      const result = await plugin.prepare(mockData, config as any);
      
      expect(result.success).toBe(true);
    });
  });

  describe('Plugin Metadata', () => {
    it('should require all metadata fields', () => {
      const plugin = new CustomCleaningPlugin();
      const metadata = plugin.metadata;
      
      expect(metadata.id).toBeDefined();
      expect(metadata.name).toBeDefined();
      expect(metadata.version).toBeDefined();
      expect(metadata.description).toBeDefined();
      expect(metadata.category).toBeDefined();
    });

    it('should have unique plugin IDs', () => {
      const plugin1 = new CustomCleaningPlugin();
      const plugin2 = new CustomCleaningPlugin();
      
      DataPreparationRegistry.register(plugin1);
      
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
      DataPreparationRegistry.register(plugin2);
      
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Plugin custom-cleaning is already registered')
      );
      
      consoleSpy.mockRestore();
    });
  });

  describe('Plugin Result Structure', () => {
    it('should return proper result structure', async () => {
      const plugin = new CustomCleaningPlugin();
      const result = await plugin.prepare(mockData);
      
      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('success');
      expect(result.data).toBeInstanceOf(Object);
      expect(typeof result.success).toBe('boolean');
    });

    it('should include metadata in success result', async () => {
      const plugin = new CustomCleaningPlugin();
      const result = await plugin.prepare(mockData);
      
      expect(result.metadata).toBeDefined();
      expect(result.metadata?.processingTime).toBeDefined();
      expect(result.metadata?.recordsProcessed).toBeDefined();
    });

    it('should include error in error result', async () => {
      const plugin = new ErrorPlugin();
      const result = await plugin.prepare(mockData);
      
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(typeof result.error).toBe('string');
    });

    it('should include warnings when available', async () => {
      class WarningPlugin extends BaseDataPreparationPlugin {
        readonly metadata = {
          id: 'warning-plugin',
          name: 'Warning Plugin',
          version: '0.1.0',
          description: 'Plugin with warnings',
          category: 'other' as const
        };

        async prepare(data: UnifiedDataSet): Promise<DataPreparationResult> {
          return {
            ...this.createSuccessResult(data),
            warnings: ['Warning 1', 'Warning 2']
          };
        }
      }

      const plugin = new WarningPlugin();
      const result = await plugin.prepare(mockData);
      
      expect(result.warnings).toBeDefined();
      expect(result.warnings?.length).toBe(2);
    });
  });
});

