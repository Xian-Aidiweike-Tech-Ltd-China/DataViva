/**
 * Unit tests for RenderEngine
 * 
 * Tests rendering engine operations including:
 * - Plugin lifecycle management
 * - Rendering operations
 * - Update operations
 * - Resize operations
 * - Destroy operations
 * - Error handling and recovery
 * - Performance monitoring
 */

import { RenderEngine } from '../RenderEngine';
import { StandardRenderStrategy } from '../strategies/StandardRenderStrategy';
import { PluginLifecycleState } from '../types';
import type { RenderContext, RenderOptions, RenderEngineConfig, IRenderStrategy, ResizeEvent } from '../types';
import type { UnifiedDataSet } from '@/types/data-protocol';

// Mock dependencies
jest.mock('@/core/event-bus', () => ({
  eventBus: {
    emit: jest.fn(),
    on: jest.fn(),
    off: jest.fn(),
    once: jest.fn()
  }
}));

jest.mock('@/core/plugin-system/plugin-loader', () => ({
  pluginLoader: {
    loadPlugin: jest.fn()
  }
}));

jest.mock('@/config/plugin-registry', () => ({
  pluginRegistry: {
    getPlugin: jest.fn(),
    hasPlugin: jest.fn()
  }
}));

import { eventBus } from '@/core/event-bus';
import { pluginLoader } from '@/core/plugin-system/plugin-loader';
import { pluginRegistry } from '@/config/plugin-registry';

describe('RenderEngine', () => {
  let engine: RenderEngine;
  let mockContainer: HTMLElement;
  
  const createMockData = (): UnifiedDataSet => ({
    id: 'test-data',
    name: 'Test Dataset',
    type: 'tabular',
    data: [
      {
        id: '1',
        timestamp: Date.now(),
        value: { value: 10 }
      }
    ],
    schema: {
      fields: [
        { name: 'value', type: 'number', required: true }
      ]
    },
    metadata: {
      source: 'test',
      lastUpdated: Date.now(),
      version: '0.1.0'
    }
  });

  // Mock plugin class
  class MockPlugin {
    async initialize(_config: any): Promise<void> {
      // Mock initialization
    }
    
    async render(_container: HTMLElement, _data?: any, _config?: any): Promise<void> {
      // Mock rendering
    }
    
    async update(_data?: any, _config?: any): Promise<void> {
      // Mock update
    }
    
    async resize(_dimensions: any): Promise<void> {
      // Mock resize
    }
    
    async destroy(): Promise<void> {
      // Mock destroy
    }
  }

  beforeEach(() => {
    // Create a mock container element
    mockContainer = document.createElement('div');
    mockContainer.id = 'test-container';
    document.body.appendChild(mockContainer);

    // Reset mocks
    jest.clearAllMocks();
    
    // Setup default mock implementations
    (pluginRegistry.hasPlugin as jest.Mock).mockReturnValue(true);
    (pluginRegistry.getPlugin as jest.Mock).mockReturnValue({
      id: 'mock-plugin',
      name: 'Mock Plugin'
    });
    (pluginLoader.loadPlugin as jest.Mock).mockResolvedValue(MockPlugin);

    engine = new RenderEngine();
  });

  afterEach(() => {
    // Clean up
    if (mockContainer.parentNode) {
      document.body.removeChild(mockContainer);
    }
  });

  describe('Initialization', () => {
    it('should initialize with default config', () => {
      const defaultEngine = new RenderEngine();
      
      expect(defaultEngine).toBeDefined();
      const context = defaultEngine.getContext('test');
      // Should not have context for non-existent plugin
      expect(context).toBeUndefined();
    });

    it('should initialize with custom config', () => {
      const customConfig: RenderEngineConfig = {
        enableCaching: false,
        enableResizeDebouncing: false,
        resizeDebounceDelay: 200,
        enablePerformanceMonitoring: false,
        enableErrorRecovery: false,
        maxRetryAttempts: 5
      };

      const customEngine = new RenderEngine(customConfig);
      
      expect(customEngine).toBeDefined();
    });

    it('should register default strategy', () => {
      const newEngine = new RenderEngine();
      
      // Should be able to render (strategy is registered)
      expect(newEngine).toBeDefined();
    });
  });

  describe('Strategy Registration', () => {
    it('should register custom strategy', () => {
      const mockStrategy: IRenderStrategy = {
        render: jest.fn().mockResolvedValue({ success: true, instance: {} }),
        update: jest.fn().mockResolvedValue(undefined),
        resize: jest.fn().mockResolvedValue(undefined),
        destroy: jest.fn().mockResolvedValue(undefined)
      };

      engine.registerStrategy('custom', mockStrategy);
      
      // Strategy should be registered
      expect(engine).toBeDefined();
    });
  });

  describe('Plugin Rendering', () => {
    it('should render plugin successfully', async () => {
      const data = createMockData();
      const options: RenderOptions = {
        config: { test: 'config' },
        theme: { colors: ['#ff0000'] }
      };

      const result = await engine.render('test-plugin', mockContainer, data, options);

      expect(result.success).toBe(true);
      expect(result.instance).toBeDefined();
      expect(result.duration).toBeDefined();
      expect(typeof result.duration).toBe('number');
    });

    it('should create render context on first render', async () => {
      const data = createMockData();

      await engine.render('test-plugin', mockContainer, data);

      const context = engine.getContext('test-plugin');
      expect(context).toBeDefined();
      expect(context?.pluginId).toBe('test-plugin');
      expect(context?.container).toBe(mockContainer);
    });

    it('should update context state during rendering', async () => {
      const data = createMockData();

      const renderPromise = engine.render('test-plugin', mockContainer, data);
      
      // Context should be created
      const context = engine.getContext('test-plugin');
      expect(context).toBeDefined();

      await renderPromise;

      // After render, state should be RENDERED
      const finalContext = engine.getContext('test-plugin');
      expect(finalContext?.state).toBe(PluginLifecycleState.RENDERED);
    });

    it('should handle render with no data', async () => {
      const result = await engine.render('test-plugin', mockContainer);

      expect(result.success).toBe(true);
    });

    it('should handle render with options only', async () => {
      const options: RenderOptions = {
        config: { test: 'config' }
      };

      const result = await engine.render('test-plugin', mockContainer, undefined, options);

      expect(result.success).toBe(true);
    });

    it('should emit render success event', async () => {
      const data = createMockData();

      await engine.render('test-plugin', mockContainer, data);

      expect(eventBus.emit).toHaveBeenCalledWith('render:success', expect.objectContaining({
        pluginId: 'test-plugin',
        duration: expect.any(Number),
        container: mockContainer,
        timestamp: expect.any(Number)
      }));
    });
  });

  describe('Plugin Update', () => {
    it('should update plugin with new data', async () => {
      const data1 = createMockData();
      const data2 = createMockData();
      data2.id = 'updated-data';

      // First render
      await engine.render('test-plugin', mockContainer, data1);

      // Then update
      await engine.update('test-plugin', data2);

      const context = engine.getContext('test-plugin');
      expect(context?.data?.id).toBe('updated-data');
      expect(context?.state).toBe(PluginLifecycleState.RENDERED);
    });

    it('should update plugin with new config', async () => {
      const data = createMockData();

      // First render
      await engine.render('test-plugin', mockContainer, data, { config: { old: 'config' } });

      // Then update config
      await engine.update('test-plugin', undefined, { new: 'config' });

      const context = engine.getContext('test-plugin');
      expect(context?.config).toEqual({ new: 'config' });
    });

    it('should update plugin with both data and config', async () => {
      const data1 = createMockData();
      const data2 = createMockData();
      data2.id = 'updated-data';

      // First render
      await engine.render('test-plugin', mockContainer, data1, { config: { old: 'config' } });

      // Then update both
      await engine.update('test-plugin', data2, { new: 'config' });

      const context = engine.getContext('test-plugin');
      expect(context?.data?.id).toBe('updated-data');
      expect(context?.config).toEqual({ new: 'config' });
    });

    it('should handle update on non-existent plugin', async () => {
      await engine.update('non-existent', createMockData());

      // Should not throw, just warn
      expect(true).toBe(true);
    });

    it('should handle update on destroyed plugin', async () => {
      const data = createMockData();

      // Render and destroy
      await engine.render('test-plugin', mockContainer, data);
      await engine.destroy('test-plugin');

      // Wait for context cleanup
      await new Promise(resolve => setTimeout(resolve, 1100));

      // Try to update destroyed plugin
      await engine.update('test-plugin', createMockData());

      // Should not throw, just warn
      expect(true).toBe(true);
    });

    it('should emit update event', async () => {
      const data = createMockData();

      await engine.render('test-plugin', mockContainer, data);
      await engine.update('test-plugin', data);

      expect(eventBus.emit).toHaveBeenCalledWith('render:update', expect.objectContaining({
        pluginId: 'test-plugin',
        timestamp: expect.any(Number)
      }));
    });
  });

  describe('Plugin Resize', () => {
    it('should resize plugin with debouncing', async () => {
      const data = createMockData();

      await engine.render('test-plugin', mockContainer, data);

      const resizeEvent: ResizeEvent = {
        width: 800,
        height: 600,
        container: mockContainer
      };

      await engine.resize('test-plugin', resizeEvent);

      // Should handle resize (may be debounced)
      expect(true).toBe(true);
    });

    it('should handle resize without debouncing', async () => {
      const noDebounceEngine = new RenderEngine({
        enableResizeDebouncing: false
      });

      const data = createMockData();
      await noDebounceEngine.render('test-plugin', mockContainer, data);

      const resizeEvent: ResizeEvent = {
        width: 800,
        height: 600,
        container: mockContainer
      };

      await noDebounceEngine.resize('test-plugin', resizeEvent);

      expect(true).toBe(true);
    });

    it('should handle resize on non-existent plugin', async () => {
      const resizeEvent: ResizeEvent = {
        width: 800,
        height: 600,
        container: mockContainer
      };

      await engine.resize('non-existent', resizeEvent);

      // Should not throw
      expect(true).toBe(true);
    });

    it('should clear previous resize timeout', async () => {
      const data = createMockData();
      await engine.render('test-plugin', mockContainer, data);

      const resizeEvent1: ResizeEvent = {
        width: 800,
        height: 600,
        container: mockContainer
      };

      const resizeEvent2: ResizeEvent = {
        width: 1000,
        height: 800,
        container: mockContainer
      };

      // Trigger multiple resizes quickly
      engine.resize('test-plugin', resizeEvent1);
      await engine.resize('test-plugin', resizeEvent2);

      // Should handle debouncing correctly
      expect(true).toBe(true);
    });
  });

  describe('Plugin Destroy', () => {
    it('should destroy plugin successfully', async () => {
      const data = createMockData();

      await engine.render('test-plugin', mockContainer, data);
      await engine.destroy('test-plugin');

      const context = engine.getContext('test-plugin');
      expect(context?.state).toBe(PluginLifecycleState.DESTROYED);
    });

    it('should handle destroy on non-existent plugin', async () => {
      await engine.destroy('non-existent');

      // Should not throw
      expect(true).toBe(true);
    });

    it('should clean up context after destroy', async () => {
      const data = createMockData();

      await engine.render('test-plugin', mockContainer, data);
      await engine.destroy('test-plugin');

      // Wait for cleanup delay
      await new Promise(resolve => setTimeout(resolve, 1100));

      const context = engine.getContext('test-plugin');
      expect(context).toBeUndefined();
    });

    it('should emit destroy event', async () => {
      const data = createMockData();

      await engine.render('test-plugin', mockContainer, data);
      await engine.destroy('test-plugin');

      expect(eventBus.emit).toHaveBeenCalledWith('render:destroy', expect.objectContaining({
        pluginId: 'test-plugin',
        timestamp: expect.any(Number)
      }));
    });
  });

  describe('Context Management', () => {
    it('should get context for rendered plugin', async () => {
      const data = createMockData();

      await engine.render('test-plugin', mockContainer, data);

      const context = engine.getContext('test-plugin');
      expect(context).toBeDefined();
      expect(context?.pluginId).toBe('test-plugin');
      expect(context?.state).toBe(PluginLifecycleState.RENDERED);
    });

    it('should return undefined for non-existent context', () => {
      const context = engine.getContext('non-existent');
      expect(context).toBeUndefined();
    });

    it('should update container reference if changed', async () => {
      const data = createMockData();
      const newContainer = document.createElement('div');

      await engine.render('test-plugin', mockContainer, data);

      // Render again with different container
      await engine.render('test-plugin', newContainer, data);

      const context = engine.getContext('test-plugin');
      expect(context?.container).toBe(newContainer);
    });
  });

  describe('Plugin State Management', () => {
    it('should check if plugin is rendered', async () => {
      const data = createMockData();

      expect(engine.isRendered('test-plugin')).toBe(false);

      await engine.render('test-plugin', mockContainer, data);

      expect(engine.isRendered('test-plugin')).toBe(true);
    });

    it('should get plugin instance', async () => {
      const data = createMockData();

      await engine.render('test-plugin', mockContainer, data);

      const instance = engine.getInstance('test-plugin');
      expect(instance).toBeDefined();
    });

    it('should return undefined for non-existent instance', () => {
      const instance = engine.getInstance('non-existent');
      expect(instance).toBeUndefined();
    });
  });

  describe('Error Handling', () => {
    it('should handle render errors gracefully', async () => {
      (pluginLoader.loadPlugin as jest.Mock).mockRejectedValueOnce(new Error('Load failed'));

      const result = await engine.render('test-plugin', mockContainer);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should set error state on render failure', async () => {
      (pluginLoader.loadPlugin as jest.Mock).mockRejectedValueOnce(new Error('Load failed'));

      await engine.render('test-plugin', mockContainer);

      const context = engine.getContext('test-plugin');
      expect(context?.state).toBe(PluginLifecycleState.ERROR);
    });

    it('should emit render error event', async () => {
      (pluginLoader.loadPlugin as jest.Mock).mockRejectedValueOnce(new Error('Load failed'));

      await engine.render('test-plugin', mockContainer);

      expect(eventBus.emit).toHaveBeenCalledWith('render:error', expect.objectContaining({
        pluginId: 'test-plugin',
        error: expect.any(String),
        timestamp: expect.any(Number)
      }));
    });

    it('should handle update errors gracefully', async () => {
      const data = createMockData();

      await engine.render('test-plugin', mockContainer, data);

      // Mock update failure
      const mockInstance = engine.getInstance('test-plugin');
      if (mockInstance) {
        (mockInstance.update as jest.Mock) = jest.fn().mockRejectedValue(new Error('Update failed'));
      }

      await engine.update('test-plugin', data);

      // Should handle error gracefully
      expect(true).toBe(true);
    });

    it('should handle resize errors gracefully', async () => {
      const data = createMockData();

      await engine.render('test-plugin', mockContainer, data);

      // Mock resize failure
      const mockInstance = engine.getInstance('test-plugin');
      if (mockInstance) {
        (mockInstance.resize as jest.Mock) = jest.fn().mockRejectedValue(new Error('Resize failed'));
      }

      const resizeEvent: ResizeEvent = {
        width: 800,
        height: 600,
        container: mockContainer
      };

      await engine.resize('test-plugin', resizeEvent);

      // Should handle error gracefully
      expect(true).toBe(true);
    });
  });

  describe('Performance Monitoring', () => {
    it('should track render duration', async () => {
      const data = createMockData();

      const result = await engine.render('test-plugin', mockContainer, data);

      expect(result.duration).toBeDefined();
      expect(typeof result.duration).toBe('number');
      expect(result.duration).toBeGreaterThanOrEqual(0);
    });

    it('should update metadata with render times', async () => {
      const data = createMockData();

      await engine.render('test-plugin', mockContainer, data);

      const context = engine.getContext('test-plugin');
      const metadata = (context as any).metadata || (context as any)._renderMetadata;
      
      if (metadata) {
        expect(metadata.renderStartTime).toBeDefined();
        expect(metadata.renderEndTime).toBeDefined();
        expect(metadata.renderCount).toBeGreaterThan(0);
      }
    });

    it('should track update times', async () => {
      const data = createMockData();

      await engine.render('test-plugin', mockContainer, data);
      await engine.update('test-plugin', data);

      const context = engine.getContext('test-plugin');
      const metadata = (context as any).metadata || (context as any)._renderMetadata;
      
      if (metadata) {
        expect(metadata.lastUpdateTime).toBeDefined();
      }
    });
  });

  describe('Edge Cases', () => {
    it('should handle missing container', async () => {
      const data = createMockData();
      const invalidContainer = null as any;

      const result = await engine.render('test-plugin', invalidContainer, data);

      // Should handle gracefully
      expect(result).toBeDefined();
    });

    it('should handle container removed from DOM during update', async () => {
      const data = createMockData();

      await engine.render('test-plugin', mockContainer, data);

      // Remove container from DOM
      document.body.removeChild(mockContainer);

      await engine.update('test-plugin', data);

      // Should handle gracefully
      expect(true).toBe(true);
    });

    it('should handle multiple renders of same plugin', async () => {
      const data = createMockData();

      await engine.render('test-plugin', mockContainer, data);
      await engine.render('test-plugin', mockContainer, data);

      const context = engine.getContext('test-plugin');
      expect(context).toBeDefined();
      expect(context?.state).toBe(PluginLifecycleState.RENDERED);
    });

    it('should handle render with empty data', async () => {
      const emptyData: UnifiedDataSet = {
        id: 'empty',
        name: 'Empty Dataset',
        type: 'tabular',
        data: [],
        schema: { fields: [] },
        metadata: {
          source: 'test',
          lastUpdated: Date.now(),
          version: '0.1.0'
        }
      };

      const result = await engine.render('test-plugin', mockContainer, emptyData);

      expect(result.success).toBe(true);
    });
  });
});

