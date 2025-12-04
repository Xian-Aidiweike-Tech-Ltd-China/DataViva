/**
 * Unit tests for Plugin Registry
 * 
 * Tests cover:
 * - Plugin registration and validation
 * - Plugin retrieval
 * - Dependency management
 * - Plugin initialization
 * - Plugin unregistration
 * - Category and type filtering
 */

import { PluginRegistry } from '../registry';
import type { IPlugin, ValidationResult } from '../interfaces';
import type { PluginManifest, PluginCategory } from '@/types/plugin-manifest';
import type { PluginContext } from '@/types/plugin-context';
import type { PluginType } from '@/types/dashboard';

// Mock plugin implementation
class MockPlugin implements IPlugin {
  readonly id: string;
  readonly name: string;
  readonly version: string;
  readonly type: PluginType;
  readonly category: PluginCategory;
  readonly manifest: PluginManifest;
  
  private config: any = {};

  constructor(manifest: PluginManifest) {
    this.id = manifest.id;
    this.name = manifest.name;
    this.version = manifest.version;
    this.type = manifest.type;
    this.category = manifest.category;
    this.manifest = manifest;
  }

  async initialize(_context: PluginContext, config?: any): Promise<void> {
    if (config) {
      this.config = config;
    }
  }

  async execute(data?: any): Promise<any> {
    return { success: true, data };
  }

  async terminate(): Promise<void> {
    // Plugin terminated
  }

  getConfig(): any {
    return this.config;
  }

  setConfig(config: any): void {
    this.config = config;
  }

  validateConfig(_config: any): ValidationResult {
    return { isValid: true };
  }
}

// Helper function to create a valid manifest
function createValidManifest(overrides?: Partial<PluginManifest>): PluginManifest {
  return {
    id: 'test-plugin',
    name: 'Test Plugin',
    version: '0.1.0',
    type: 'presentation',
    category: 'presentation',
    entry: './index.ts',
    description: 'A test plugin',
    author: 'Test Author',
    capabilities: ['render'],
    platformVersion: '0.1.0',
    ...overrides
  };
}

describe('PluginRegistry', () => {
  let registry: PluginRegistry;

  beforeEach(() => {
    registry = new PluginRegistry();
  });

  describe('register', () => {
    it('should register a valid plugin', async () => {
      const manifest = createValidManifest();
      const factory = async () => new MockPlugin(manifest);

      const result = await registry.register(manifest, factory);

      expect(result).toBe(true);
      expect(registry.getPlugin(manifest.id)).toBeDefined();
      expect(registry.getManifest(manifest.id)).toEqual(manifest);
    });

    it('should reject plugin with missing required fields', async () => {
      const invalidManifest = createValidManifest({ id: '' });
      const factory = async () => new MockPlugin(createValidManifest());

      await expect(registry.register(invalidManifest, factory)).resolves.toBe(false);
      expect(registry.getPlugin('')).toBeUndefined();
    });

    it('should reject plugin with invalid version format', async () => {
      const invalidManifest = createValidManifest({ version: 'invalid' });
      const factory = async () => new MockPlugin(createValidManifest());

      await expect(registry.register(invalidManifest, factory)).resolves.toBe(false);
    });

    it('should reject plugin with invalid ID format', async () => {
      const invalidManifest = createValidManifest({ id: 'Invalid_ID' });
      const factory = async () => new MockPlugin(createValidManifest());

      await expect(registry.register(invalidManifest, factory)).resolves.toBe(false);
    });

    it('should check dependencies before registration', async () => {
      // Register a dependency plugin first
      const depManifest = createValidManifest({ id: 'dependency-plugin', version: '0.1.0' });
      await registry.register(depManifest, async () => new MockPlugin(depManifest));

      // Register a plugin that depends on it
      const pluginManifest = createValidManifest({
        id: 'dependent-plugin',
        dependencies: { 'dependency-plugin': '0.1.0' }
      });

      const result = await registry.register(
        pluginManifest,
        async () => new MockPlugin(pluginManifest)
      );

      expect(result).toBe(true);
    });

    it('should reject plugin with missing dependencies', async () => {
      const pluginManifest = createValidManifest({
        id: 'dependent-plugin',
        dependencies: { 'missing-plugin': '0.1.0' }
      });

      const result = await registry.register(
        pluginManifest,
        async () => new MockPlugin(pluginManifest)
      );

      expect(result).toBe(false);
    });

    it('should reject plugin with version mismatch in dependencies', async () => {
      // Register a dependency plugin with version 0.1.0
      const depManifest = createValidManifest({ id: 'dependency-plugin', version: '0.1.0' });
      await registry.register(depManifest, async () => new MockPlugin(depManifest));

      // Try to register a plugin that requires version 2.0.0
      const pluginManifest = createValidManifest({
        id: 'dependent-plugin',
        dependencies: { 'dependency-plugin': '2.0.0' }
      });

      const result = await registry.register(
        pluginManifest,
        async () => new MockPlugin(pluginManifest)
      );

      expect(result).toBe(false);
    });

    it('should accept wildcard dependency version', async () => {
      const depManifest = createValidManifest({ id: 'dependency-plugin', version: '0.1.0' });
      await registry.register(depManifest, async () => new MockPlugin(depManifest));

      const pluginManifest = createValidManifest({
        id: 'dependent-plugin',
        dependencies: { 'dependency-plugin': '*' }
      });

      const result = await registry.register(
        pluginManifest,
        async () => new MockPlugin(pluginManifest)
      );

      expect(result).toBe(true);
    });

    it('should handle factory function errors gracefully', async () => {
      const manifest = createValidManifest();
      const factory = async () => {
        throw new Error('Factory error');
      };

      const result = await registry.register(manifest, factory);

      expect(result).toBe(false);
      expect(registry.getPlugin(manifest.id)).toBeUndefined();
    });
  });

  describe('getPlugin', () => {
    it('should retrieve registered plugin', async () => {
      const manifest = createValidManifest();
      await registry.register(manifest, async () => new MockPlugin(manifest));

      const plugin = registry.getPlugin(manifest.id);

      expect(plugin).toBeDefined();
      expect(plugin?.id).toBe(manifest.id);
    });

    it('should return undefined for non-existent plugin', () => {
      const plugin = registry.getPlugin('non-existent');

      expect(plugin).toBeUndefined();
    });

    it('should return plugin with correct type', async () => {
      const manifest = createValidManifest();
      await registry.register(manifest, async () => new MockPlugin(manifest));

      const plugin = registry.getPlugin<MockPlugin>(manifest.id);

      expect(plugin).toBeInstanceOf(MockPlugin);
    });
  });

  describe('getManifest', () => {
    it('should retrieve plugin manifest', async () => {
      const manifest = createValidManifest();
      await registry.register(manifest, async () => new MockPlugin(manifest));

      const retrievedManifest = registry.getManifest(manifest.id);

      expect(retrievedManifest).toEqual(manifest);
    });

    it('should return undefined for non-existent manifest', () => {
      const manifest = registry.getManifest('non-existent');

      expect(manifest).toBeUndefined();
    });
  });

  describe('getPluginsByType', () => {
    it('should return plugins of specific type', async () => {
      const presentationManifest = createValidManifest({ id: 'presentation-plugin', type: 'presentation' });
      const dataSourceManifest = createValidManifest({ id: 'data-source-plugin', type: 'data-source' });

      await registry.register(presentationManifest, async () => new MockPlugin(presentationManifest));
      await registry.register(dataSourceManifest, async () => new MockPlugin(dataSourceManifest));

      const presentationPlugins = registry.getPluginsByType('presentation');
      const dataSourcePlugins = registry.getPluginsByType('data-source');

      expect(presentationPlugins).toHaveLength(1);
      expect(presentationPlugins[0].id).toBe('presentation-plugin');
      expect(dataSourcePlugins).toHaveLength(1);
      expect(dataSourcePlugins[0].id).toBe('data-source-plugin');
    });

    it('should return empty array when no plugins of type exist', async () => {
      const plugins = registry.getPluginsByType('presentation');

      expect(plugins).toHaveLength(0);
    });
  });

  describe('getAllManifests', () => {
    it('should return all registered manifests', async () => {
      const manifest1 = createValidManifest({ id: 'plugin-1' });
      const manifest2 = createValidManifest({ id: 'plugin-2' });

      await registry.register(manifest1, async () => new MockPlugin(manifest1));
      await registry.register(manifest2, async () => new MockPlugin(manifest2));

      const manifests = registry.getAllManifests();

      expect(manifests).toHaveLength(2);
      expect(manifests.map(m => m.id)).toContain('plugin-1');
      expect(manifests.map(m => m.id)).toContain('plugin-2');
    });

    it('should return empty array when no plugins registered', () => {
      const manifests = registry.getAllManifests();

      expect(manifests).toHaveLength(0);
    });
  });

  describe('initializePlugin', () => {
    it('should initialize plugin with context', async () => {
      const manifest = createValidManifest();
      const plugin = new MockPlugin(manifest);
      await registry.register(manifest, async () => plugin);

      const context: PluginContext = {
        eventBus: {} as any,
        dataManager: {} as any,
        configManager: {} as any,
        logger: {
          info: jest.fn(),
          warn: jest.fn(),
          error: jest.fn(),
          debug: jest.fn()
        },
        storage: {
          get: jest.fn(),
          set: jest.fn(),
          delete: jest.fn(),
          clear: jest.fn()
        },
        http: {
          get: jest.fn(),
          post: jest.fn(),
          put: jest.fn(),
          delete: jest.fn()
        },
        ui: {
          showNotification: jest.fn(),
          openModal: jest.fn(),
          closeModal: jest.fn()
        },
        data: {
          transform: jest.fn(),
          validate: jest.fn(),
          normalize: jest.fn()
        },
        plugins: {
          get: jest.fn(),
          list: jest.fn()
        }
      };
      const result = await registry.initializePlugin(manifest.id, context);

      expect(result).toBe(true);
      expect(plugin.getConfig()).toBeDefined();
    });

    it('should return false for non-existent plugin', async () => {
      const context: PluginContext = {
        eventBus: {} as any,
        dataManager: {} as any,
        configManager: {} as any,
        logger: {
          info: jest.fn(),
          warn: jest.fn(),
          error: jest.fn(),
          debug: jest.fn()
        },
        storage: {
          get: jest.fn(),
          set: jest.fn(),
          delete: jest.fn(),
          clear: jest.fn()
        },
        http: {
          get: jest.fn(),
          post: jest.fn(),
          put: jest.fn(),
          delete: jest.fn()
        },
        ui: {
          showNotification: jest.fn(),
          openModal: jest.fn(),
          closeModal: jest.fn()
        },
        data: {
          transform: jest.fn(),
          validate: jest.fn(),
          normalize: jest.fn()
        },
        plugins: {
          get: jest.fn(),
          list: jest.fn()
        }
      };
      const result = await registry.initializePlugin('non-existent', context);

      expect(result).toBe(false);
    });

    it('should handle initialization errors gracefully', async () => {
      const manifest = createValidManifest();
      const plugin = new MockPlugin(manifest);
      
      // Make initialize throw an error
      plugin.initialize = jest.fn().mockRejectedValue(new Error('Init error'));

      await registry.register(manifest, async () => plugin);

      const context: PluginContext = {
        eventBus: {} as any,
        dataManager: {} as any,
        configManager: {} as any,
        logger: {
          info: jest.fn(),
          warn: jest.fn(),
          error: jest.fn(),
          debug: jest.fn()
        },
        storage: {
          get: jest.fn(),
          set: jest.fn(),
          delete: jest.fn(),
          clear: jest.fn()
        },
        http: {
          get: jest.fn(),
          post: jest.fn(),
          put: jest.fn(),
          delete: jest.fn()
        },
        ui: {
          showNotification: jest.fn(),
          openModal: jest.fn(),
          closeModal: jest.fn()
        },
        data: {
          transform: jest.fn(),
          validate: jest.fn(),
          normalize: jest.fn()
        },
        plugins: {
          get: jest.fn(),
          list: jest.fn()
        }
      };
      const result = await registry.initializePlugin(manifest.id, context);

      expect(result).toBe(false);
    });
  });

  describe('unregister', () => {
    it('should unregister a plugin', async () => {
      const manifest = createValidManifest();
      const plugin = new MockPlugin(manifest);
      await registry.register(manifest, async () => plugin);

      const terminateSpy = jest.spyOn(plugin, 'terminate');
      const result = await registry.unregister(manifest.id);

      expect(result).toBe(true);
      expect(terminateSpy).toHaveBeenCalled();
      expect(registry.getPlugin(manifest.id)).toBeUndefined();
      expect(registry.getManifest(manifest.id)).toBeUndefined();
    });

    it('should return false for non-existent plugin', async () => {
      const result = await registry.unregister('non-existent');

      expect(result).toBe(false);
    });

    it('should handle termination errors gracefully', async () => {
      const manifest = createValidManifest();
      const plugin = new MockPlugin(manifest);
      
      // Make terminate throw an error
      plugin.terminate = jest.fn().mockRejectedValue(new Error('Terminate error'));

      await registry.register(manifest, async () => plugin);

      const result = await registry.unregister(manifest.id);

      expect(result).toBe(false);
    });
  });

  describe('getDependents', () => {
    it('should return plugins that depend on a specific plugin', async () => {
      // Register base plugin
      const baseManifest = createValidManifest({ id: 'base-plugin' });
      await registry.register(baseManifest, async () => new MockPlugin(baseManifest));

      // Register dependent plugins
      const dep1Manifest = createValidManifest({
        id: 'dependent-1',
        dependencies: { 'base-plugin': '0.1.0' }
      });
      const dep2Manifest = createValidManifest({
        id: 'dependent-2',
        dependencies: { 'base-plugin': '*' }
      });

      await registry.register(dep1Manifest, async () => new MockPlugin(dep1Manifest));
      await registry.register(dep2Manifest, async () => new MockPlugin(dep2Manifest));

      const dependents = registry.getDependents('base-plugin');

      expect(dependents).toHaveLength(2);
      expect(dependents).toContain('dependent-1');
      expect(dependents).toContain('dependent-2');
    });

    it('should return empty array when no dependents exist', async () => {
      const manifest = createValidManifest();
      await registry.register(manifest, async () => new MockPlugin(manifest));

      const dependents = registry.getDependents(manifest.id);

      expect(dependents).toHaveLength(0);
    });
  });

  describe('getPluginsByCategory', () => {
    it('should return plugins of specific category', async () => {
      const presentationManifest = createValidManifest({
        id: 'presentation-plugin',
        category: 'presentation'
      });
      const dataSourceManifest = createValidManifest({
        id: 'data-source-plugin',
        category: 'data-source'
      });

      await registry.register(presentationManifest, async () => new MockPlugin(presentationManifest));
      await registry.register(dataSourceManifest, async () => new MockPlugin(dataSourceManifest));

      const presentationPlugins = registry.getPluginsByCategory('presentation');
      const dataSourcePlugins = registry.getPluginsByCategory('data-source');

      expect(presentationPlugins).toHaveLength(1);
      expect(presentationPlugins[0].id).toBe('presentation-plugin');
      expect(dataSourcePlugins).toHaveLength(1);
      expect(dataSourcePlugins[0].id).toBe('data-source-plugin');
    });

    it('should return empty array when no plugins of category exist', () => {
      const plugins = registry.getPluginsByCategory('utility');

      expect(plugins).toHaveLength(0);
    });
  });

  describe('getPluginsByCategoryAndType', () => {
    it('should return plugins matching both category and type', async () => {
      const manifest1 = createValidManifest({
        id: 'plugin-1',
        category: 'presentation',
        type: 'presentation'
      });
      const manifest2 = createValidManifest({
        id: 'plugin-2',
        category: 'presentation',
        type: 'data-source' // Different type
      });

      await registry.register(manifest1, async () => new MockPlugin(manifest1));
      await registry.register(manifest2, async () => new MockPlugin(manifest2));

      const plugins = registry.getPluginsByCategoryAndType('presentation', 'presentation');

      expect(plugins).toHaveLength(1);
      expect(plugins[0].id).toBe('plugin-1');
    });

    it('should return empty array when no matching plugins exist', () => {
      const plugins = registry.getPluginsByCategoryAndType('presentation', 'data-source');

      expect(plugins).toHaveLength(0);
    });
  });

  describe('getAvailableCategories', () => {
    it('should return all available categories', async () => {
      const manifest1 = createValidManifest({ id: 'plugin-1', category: 'presentation' });
      const manifest2 = createValidManifest({ id: 'plugin-2', category: 'data-source' });
      const manifest3 = createValidManifest({ id: 'plugin-3', category: 'utility' });

      await registry.register(manifest1, async () => new MockPlugin(manifest1));
      await registry.register(manifest2, async () => new MockPlugin(manifest2));
      await registry.register(manifest3, async () => new MockPlugin(manifest3));

      const categories = registry.getAvailableCategories();

      expect(categories).toHaveLength(3);
      expect(categories).toContain('presentation');
      expect(categories).toContain('data-source');
      expect(categories).toContain('utility');
    });

    it('should return empty array when no plugins registered', () => {
      const categories = registry.getAvailableCategories();

      expect(categories).toHaveLength(0);
    });

    it('should return unique categories only', async () => {
      const manifest1 = createValidManifest({ id: 'plugin-1', category: 'presentation' });
      const manifest2 = createValidManifest({ id: 'plugin-2', category: 'presentation' });

      await registry.register(manifest1, async () => new MockPlugin(manifest1));
      await registry.register(manifest2, async () => new MockPlugin(manifest2));

      const categories = registry.getAvailableCategories();

      expect(categories).toHaveLength(1);
      expect(categories).toContain('presentation');
    });
  });

  describe('edge cases', () => {
    it('should handle multiple registrations of same plugin ID', async () => {
      const manifest = createValidManifest();
      
      const result1 = await registry.register(manifest, async () => new MockPlugin(manifest));
      const result2 = await registry.register(manifest, async () => new MockPlugin(manifest));

      // Second registration should overwrite the first
      expect(result1).toBe(true);
      expect(result2).toBe(true);
      expect(registry.getPlugin(manifest.id)).toBeDefined();
    });

    it('should handle unregistering plugin with dependents', async () => {
      const baseManifest = createValidManifest({ id: 'base-plugin' });
      await registry.register(baseManifest, async () => new MockPlugin(baseManifest));

      const depManifest = createValidManifest({
        id: 'dependent-plugin',
        dependencies: { 'base-plugin': '0.1.0' }
      });
      await registry.register(depManifest, async () => new MockPlugin(depManifest));

      // Unregister base plugin
      await registry.unregister('base-plugin');

      expect(registry.getPlugin('base-plugin')).toBeUndefined();
      // Dependent should still exist
      expect(registry.getPlugin('dependent-plugin')).toBeDefined();
    });

    it('should handle complex dependency chains', async () => {
      // Register plugins in dependency order
      const plugin1 = createValidManifest({ id: 'plugin-1' });
      const plugin2 = createValidManifest({ id: 'plugin-2', dependencies: { 'plugin-1': '0.1.0' } });
      const plugin3 = createValidManifest({ id: 'plugin-3', dependencies: { 'plugin-2': '0.1.0' } });

      await registry.register(plugin1, async () => new MockPlugin(plugin1));
      await registry.register(plugin2, async () => new MockPlugin(plugin2));
      await registry.register(plugin3, async () => new MockPlugin(plugin3));

      expect(registry.getDependents('plugin-1')).toContain('plugin-2');
      expect(registry.getDependents('plugin-2')).toContain('plugin-3');
    });
  });
});
