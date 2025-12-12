/**
 * Unit tests for BasePlugin
 */

import { BasePlugin } from '../BasePlugin';
import { PluginMetadata } from '@/types/plugin';

// Create a concrete implementation for testing
class TestPlugin extends BasePlugin {
  readonly metadata: PluginMetadata = {
    id: 'test-plugin',
    name: 'Test Plugin',
    version: '0.1.0',
    type: 'visualization',
    category: 'presentation',
    description: 'Test plugin',
    author: 'Test Author',
    capabilities: []
  };

  async initialize(_context?: any, config?: any): Promise<void> {
    this.setConfig(config || {});
  }

  async render(container: HTMLElement, _data: any, config?: any): Promise<void> {
    container.innerHTML = '<div>Test</div>';
    if (config) {
      this.setConfig(config);
    }
  }

  async update(_data: any, config?: any): Promise<void> {
    if (config) {
      this.setConfig(config);
    }
  }

  async destroy(): Promise<void> {
    // Cleanup
  }
}

describe('BasePlugin', () => {
  let plugin: TestPlugin;

  beforeEach(() => {
    plugin = new TestPlugin();
  });

  describe('metadata properties', () => {
    it('should have correct id', () => {
      expect(plugin.id).toBe('test-plugin');
    });

    it('should have correct name', () => {
      expect(plugin.name).toBe('Test Plugin');
    });

    it('should have correct type', () => {
      expect(plugin.type).toBe('visualization'); // TestPlugin uses 'visualization' type
    });

    it('should have correct category', () => {
      expect(plugin.category).toBe('presentation');
    });
  });

  describe('config management', () => {
    it('should set and get config', () => {
      const config = { title: 'Test', value: 42 };
      plugin.setConfig(config);
      
      expect(plugin.getConfig()).toEqual(config);
    });

    it('should return undefined for unset config', () => {
      expect(plugin.getConfig()).toBeUndefined();
    });
  });

  describe('data management', () => {
    it('should set and get data', () => {
      const data = {
        data: [{ id: 1, value: 100 }],
        metadata: {}
      };
      
      // Use protected method via type assertion for testing
      (plugin as any).setData(data);
      const retrieved = (plugin as any).getData();
      
      expect(retrieved).toEqual(data);
    });
  });

  describe('lifecycle methods', () => {
    it('should initialize', async () => {
      const config = { title: 'Test' };
      await plugin.initialize({}, config);
      
      expect(plugin.getConfig()).toEqual(config);
    });

    it('should render', async () => {
      const container = document.createElement('div');
      await plugin.render(container, []);
      
      expect(container.innerHTML).toBe('<div>Test</div>');
    });

    it('should update', async () => {
      const config = { title: 'Updated' };
      await plugin.update([], config);
      
      expect(plugin.getConfig()).toEqual(config);
    });

    it('should destroy', async () => {
      await expect(plugin.destroy()).resolves.not.toThrow();
    });
  });

  describe('utility methods', () => {
    it('should generate unique IDs', () => {
      const id1 = (plugin as any).generateId();
      const id2 = (plugin as any).generateId();
      
      expect(id1).toMatch(/^test-plugin-/);
      expect(id2).toMatch(/^test-plugin-/);
      expect(id1).not.toBe(id2);
    });

    it('should validate config', () => {
      expect(plugin.validateConfig({})).toBe(true);
      expect(plugin.validateConfig(null)).toBe(false);
      expect(plugin.validateConfig(undefined)).toBe(false);
    });

    it('should get default config', () => {
      const defaultConfig = plugin.getDefaultConfig();
      expect(typeof defaultConfig).toBe('object');
    });
  });

  describe('error handling', () => {
    it('should handle errors', () => {
      const error = new Error('Test error');
      
      expect(() => {
        (plugin as any).handleError(error);
      }).not.toThrow();
    });
  });
});

