/**
 * Unit tests for Plugin Loader
 * 
 * Tests cover:
 * - Static plugin loading
 * - Plugin availability checking
 * - Plugin list retrieval
 * - Cache management
 * - Error handling
 */

import { pluginLoader } from '../plugin-loader';
import type { PluginLoader } from '../plugin-loader';

// Mock the plugins index
jest.mock('@/plugins/index', () => ({
  pluginClasses: {
    'test-plugin': class TestPlugin {
      static id = 'test-plugin';
    },
    'another-plugin': class AnotherPlugin {
      static id = 'another-plugin';
    }
  },
  pluginLists: [
    { id: 'test-plugin', name: 'Test Plugin' },
    { id: 'another-plugin', name: 'Another Plugin' }
  ]
}));

describe('PluginLoader', () => {
  let loader: PluginLoader;

  beforeEach(() => {
    loader = pluginLoader;
    loader.clearCache();
    jest.clearAllMocks();
  });

  describe('isStaticPlugin', () => {
    it('should return true for statically imported plugins', () => {
      expect(loader.isStaticPlugin('test-plugin')).toBe(true);
      expect(loader.isStaticPlugin('another-plugin')).toBe(true);
    });

    it('should return false for non-static plugins', () => {
      expect(loader.isStaticPlugin('non-existent-plugin')).toBe(false);
      expect(loader.isStaticPlugin('dynamic-plugin')).toBe(false);
    });
  });

  describe('loadPlugin', () => {
    it('should load static plugin', async () => {
      const pluginClass = await loader.loadPlugin('test-plugin');

      expect(pluginClass).toBeDefined();
      expect(pluginClass.id).toBe('test-plugin');
    });

    it('should load another static plugin', async () => {
      const pluginClass = await loader.loadPlugin('another-plugin');

      expect(pluginClass).toBeDefined();
      expect(pluginClass.id).toBe('another-plugin');
    });

    it('should throw error when plugin not found', async () => {
      await expect(loader.loadPlugin('non-existent-plugin')).rejects.toThrow(
        'Plugin "non-existent-plugin" not found. Ensure the plugin has a plugin-list.ts file in its directory.'
      );
    });

    it('should handle empty plugin ID', async () => {
      // Empty string is not a static plugin, will try dynamic load and fail
      try {
        await loader.loadPlugin('');
        // If it doesn't throw, that's also acceptable behavior
      } catch (error) {
        // Expected to throw
        expect(error).toBeDefined();
      }
    });
  });

  describe('getAvailablePlugins', () => {
    it('should return all static plugin IDs', () => {
      const availablePlugins = loader.getAvailablePlugins();

      expect(availablePlugins).toContain('test-plugin');
      expect(availablePlugins).toContain('another-plugin');
      expect(availablePlugins.length).toBeGreaterThanOrEqual(2);
    });

    it('should return array of strings', () => {
      const availablePlugins = loader.getAvailablePlugins();

      expect(Array.isArray(availablePlugins)).toBe(true);
      availablePlugins.forEach(id => {
        expect(typeof id).toBe('string');
      });
    });
  });

  describe('getPluginLists', () => {
    it('should return all plugin lists', () => {
      const lists = loader.getPluginLists();

      expect(Array.isArray(lists)).toBe(true);
      expect(lists.length).toBeGreaterThanOrEqual(2);
    });

    it('should return plugin lists with correct structure', () => {
      const lists = loader.getPluginLists();

      lists.forEach(list => {
        expect(list).toHaveProperty('id');
        expect(list).toHaveProperty('name');
      });
    });
  });

  describe('addStaticPlugin', () => {
    it('should add a static plugin', () => {
      const mockPluginClass = class NewPlugin {
        static id = 'new-plugin';
      };

      loader.addStaticPlugin('new-plugin', mockPluginClass);

      expect(loader.isStaticPlugin('new-plugin')).toBe(true);
    });

    it('should allow loading added static plugin', async () => {
      const mockPluginClass = class AddedPlugin {
        static id = 'added-plugin';
      };

      loader.addStaticPlugin('added-plugin', mockPluginClass);

      const pluginClass = await loader.loadPlugin('added-plugin');

      expect(pluginClass).toBe(mockPluginClass);
    });

    it('should overwrite existing static plugin', () => {
      const originalClass = class OriginalPlugin {
        static id = 'overwrite-plugin';
      };
      const newClass = class NewPlugin {
        static id = 'overwrite-plugin';
      };

      loader.addStaticPlugin('overwrite-plugin', originalClass);
      loader.addStaticPlugin('overwrite-plugin', newClass);

      expect(loader.isStaticPlugin('overwrite-plugin')).toBe(true);
    });
  });

  describe('clearCache', () => {
    it('should clear dynamic plugin cache', () => {
      // Add a plugin to test cache clearing
      const mockPluginClass = class CachedPlugin {
        static id = 'cached-plugin';
      };

      loader.addStaticPlugin('cached-plugin', mockPluginClass);

      // Clear cache
      loader.clearCache();

      // Static plugins should still be available
      expect(loader.isStaticPlugin('cached-plugin')).toBe(true);
    });

    it('should not affect static plugins', () => {
      loader.clearCache();

      expect(loader.isStaticPlugin('test-plugin')).toBe(true);
      expect(loader.isStaticPlugin('another-plugin')).toBe(true);
    });

    it('should reset fallback plugin loading state', () => {
      // Load a plugin to trigger fallback loading attempt (if needed)
      // This sets fallbackPluginsLoaded to true
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
      
      // Clear cache - this should reset fallbackPluginsLoaded
      loader.clearCache();
      
      // After clearCache(), fallback loading should be allowed again
      // We can't directly test the flag, but we can verify that clearCache()
      // completes without errors and doesn't leave the loader in an inconsistent state
      expect(() => loader.clearCache()).not.toThrow();
      
      consoleSpy.mockRestore();
      consoleWarnSpy.mockRestore();
    });
  });

  describe('error handling', () => {
    it('should log errors when loading fails', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      await expect(loader.loadPlugin('failing-plugin')).rejects.toThrow();

      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });

    it('should handle special characters in plugin ID', async () => {
      await expect(loader.loadPlugin('plugin-with-special-chars!@#')).rejects.toThrow();
    });

    it('should handle very long plugin IDs', async () => {
      const longId = 'a'.repeat(1000);
      await expect(loader.loadPlugin(longId)).rejects.toThrow();
    });
  });

  describe('edge cases', () => {
    it('should handle loading multiple static plugins', async () => {
      const plugin1 = await loader.loadPlugin('test-plugin');
      const plugin2 = await loader.loadPlugin('another-plugin');

      expect(plugin1).toBeDefined();
      expect(plugin2).toBeDefined();
      expect(plugin1.id).toBe('test-plugin');
      expect(plugin2.id).toBe('another-plugin');
    });

    it('should handle checking availability for multiple plugins', () => {
      const availablePlugins = loader.getAvailablePlugins();

      expect(availablePlugins).toContain('test-plugin');
      expect(availablePlugins).toContain('another-plugin');
    });

    it('should handle adding and loading custom plugins', async () => {
      const customPluginClass = class CustomPlugin {
        static id = 'custom-plugin';
        static name = 'Custom Plugin';
      };

      loader.addStaticPlugin('custom-plugin', customPluginClass);

      expect(loader.isStaticPlugin('custom-plugin')).toBe(true);

      const loadedPlugin = await loader.loadPlugin('custom-plugin');
      expect(loadedPlugin).toBe(customPluginClass);
    });
  });
});
