/**
 * Unit tests for Data Preparation Registry
 */

import { DataPreparationRegistry } from '../registry';
import { BaseDataPreparationPlugin } from '../base/BaseDataPreparationPlugin';

// Mock plugins
class MockPlugin1 extends BaseDataPreparationPlugin {
  readonly metadata = {
    id: 'plugin-1',
    name: 'Plugin 1',
    version: '0.1.0',
    description: 'Test plugin 1',
    category: 'cleaning' as const
  };

  async prepare(data: any): Promise<any> {
    return { data, success: true };
  }
}

class MockPlugin2 extends BaseDataPreparationPlugin {
  readonly metadata = {
    id: 'plugin-2',
    name: 'Plugin 2',
    version: '0.1.0',
    description: 'Test plugin 2',
    category: 'transformation' as const
  };

  async prepare(data: any): Promise<any> {
    return { data, success: true };
  }
}

class MockPlugin3 extends BaseDataPreparationPlugin {
  readonly metadata = {
    id: 'plugin-3',
    name: 'Plugin 3',
    version: '0.1.0',
    description: 'Test plugin 3',
    category: 'cleaning' as const
  };

  async prepare(data: any): Promise<any> {
    return { data, success: true };
  }
}

describe('DataPreparationRegistry', () => {
  beforeEach(() => {
    DataPreparationRegistry.clear();
  });

  afterEach(() => {
    DataPreparationRegistry.clear();
  });

  describe('registration', () => {
    it('should register a plugin', () => {
      const plugin = new MockPlugin1();
      const result = DataPreparationRegistry.register(plugin);
      
      expect(result).toBe(true);
      expect(DataPreparationRegistry.hasPlugin('plugin-1')).toBe(true);
    });

    it('should overwrite existing plugin', () => {
      const plugin1 = new MockPlugin1();
      const plugin2 = new MockPlugin1();
      
      DataPreparationRegistry.register(plugin1);
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
      
      DataPreparationRegistry.register(plugin2);
      
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Plugin plugin-1 is already registered')
      );
      expect(DataPreparationRegistry.getPlugin('plugin-1')).toBe(plugin2);
      
      consoleSpy.mockRestore();
    });

    it('should register multiple plugins', () => {
      const plugin1 = new MockPlugin1();
      const plugin2 = new MockPlugin2();
      
      DataPreparationRegistry.register(plugin1);
      DataPreparationRegistry.register(plugin2);
      
      expect(DataPreparationRegistry.hasPlugin('plugin-1')).toBe(true);
      expect(DataPreparationRegistry.hasPlugin('plugin-2')).toBe(true);
    });
  });

  describe('retrieval', () => {
    it('should get plugin by ID', () => {
      const plugin = new MockPlugin1();
      DataPreparationRegistry.register(plugin);
      
      const retrieved = DataPreparationRegistry.getPlugin('plugin-1');
      
      expect(retrieved).toBe(plugin);
      expect(retrieved?.metadata.id).toBe('plugin-1');
    });

    it('should return undefined for non-existent plugin', () => {
      const retrieved = DataPreparationRegistry.getPlugin('non-existent');
      
      expect(retrieved).toBeUndefined();
    });

    it('should get all plugins', () => {
      const plugin1 = new MockPlugin1();
      const plugin2 = new MockPlugin2();
      
      DataPreparationRegistry.register(plugin1);
      DataPreparationRegistry.register(plugin2);
      
      const allPlugins = DataPreparationRegistry.getAllPlugins();
      
      expect(allPlugins.length).toBe(2);
      expect(allPlugins).toContain(plugin1);
      expect(allPlugins).toContain(plugin2);
    });

    it('should get plugins by category', () => {
      const plugin1 = new MockPlugin1(); // cleaning
      const plugin2 = new MockPlugin2(); // transformation
      const plugin3 = new MockPlugin3(); // cleaning
      
      DataPreparationRegistry.register(plugin1);
      DataPreparationRegistry.register(plugin2);
      DataPreparationRegistry.register(plugin3);
      
      const cleaningPlugins = DataPreparationRegistry.getPluginsByCategory('cleaning');
      
      expect(cleaningPlugins.length).toBe(2);
      expect(cleaningPlugins).toContain(plugin1);
      expect(cleaningPlugins).toContain(plugin3);
      expect(cleaningPlugins).not.toContain(plugin2);
    });

    it('should return empty array for non-existent category', () => {
      const plugin = new MockPlugin1();
      DataPreparationRegistry.register(plugin);
      
      const plugins = DataPreparationRegistry.getPluginsByCategory('non-existent' as any);
      
      expect(plugins.length).toBe(0);
    });
  });

  describe('unregistration', () => {
    it('should unregister a plugin', () => {
      const plugin = new MockPlugin1();
      DataPreparationRegistry.register(plugin);
      
      const result = DataPreparationRegistry.unregister('plugin-1');
      
      expect(result).toBe(true);
      expect(DataPreparationRegistry.hasPlugin('plugin-1')).toBe(false);
    });

    it('should return false when unregistering non-existent plugin', () => {
      const result = DataPreparationRegistry.unregister('non-existent');
      
      expect(result).toBe(false);
    });
  });

  describe('checking', () => {
    it('should check if plugin exists', () => {
      const plugin = new MockPlugin1();
      DataPreparationRegistry.register(plugin);
      
      expect(DataPreparationRegistry.hasPlugin('plugin-1')).toBe(true);
      expect(DataPreparationRegistry.hasPlugin('non-existent')).toBe(false);
    });
  });

  describe('clearing', () => {
    it('should clear all plugins', () => {
      const plugin1 = new MockPlugin1();
      const plugin2 = new MockPlugin2();
      
      DataPreparationRegistry.register(plugin1);
      DataPreparationRegistry.register(plugin2);
      
      DataPreparationRegistry.clear();
      
      expect(DataPreparationRegistry.getAllPlugins().length).toBe(0);
      expect(DataPreparationRegistry.hasPlugin('plugin-1')).toBe(false);
      expect(DataPreparationRegistry.hasPlugin('plugin-2')).toBe(false);
    });
  });

  describe('statistics', () => {
    it('should get registry statistics', () => {
      const plugin1 = new MockPlugin1(); // cleaning
      const plugin2 = new MockPlugin2(); // transformation
      const plugin3 = new MockPlugin3(); // cleaning
      
      DataPreparationRegistry.register(plugin1);
      DataPreparationRegistry.register(plugin2);
      DataPreparationRegistry.register(plugin3);
      
      const stats = DataPreparationRegistry.getStats();
      
      expect(stats.total).toBe(3);
      expect(stats.byCategory.cleaning).toBe(2);
      expect(stats.byCategory.transformation).toBe(1);
    });

    it('should return empty stats when registry is empty', () => {
      const stats = DataPreparationRegistry.getStats();
      
      expect(stats.total).toBe(0);
      expect(Object.keys(stats.byCategory).length).toBe(0);
    });
  });

  describe('edge cases', () => {
    it('should handle registering same plugin multiple times', () => {
      const plugin = new MockPlugin1();
      
      DataPreparationRegistry.register(plugin);
      DataPreparationRegistry.register(plugin);
      DataPreparationRegistry.register(plugin);
      
      const allPlugins = DataPreparationRegistry.getAllPlugins();
      expect(allPlugins.length).toBe(1);
    });

    it('should handle unregistering and re-registering', () => {
      const plugin = new MockPlugin1();
      
      DataPreparationRegistry.register(plugin);
      DataPreparationRegistry.unregister('plugin-1');
      DataPreparationRegistry.register(plugin);
      
      expect(DataPreparationRegistry.hasPlugin('plugin-1')).toBe(true);
    });
  });
});

