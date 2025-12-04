/**
 * Unit tests for Data Preparation Pipeline
 */

import { DataPreparationPipeline } from '../pipeline/DataPreparationPipeline';
import { BaseDataPreparationPlugin } from '../base/BaseDataPreparationPlugin';
import { UnifiedDataSet } from '@/types/data-protocol';

// Mock plugins
class MockPlugin1 extends BaseDataPreparationPlugin {
  readonly metadata = {
    id: 'plugin-1',
    name: 'Plugin 1',
    version: '0.1.0',
    description: 'Test plugin 1',
    category: 'cleaning' as const
  };

  async prepare(data: UnifiedDataSet): Promise<any> {
    return {
      data: { ...data, id: `${data.id}-1` },
      success: true
    };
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

  async prepare(data: UnifiedDataSet): Promise<any> {
    return {
      data: { ...data, id: `${data.id}-2` },
      success: true
    };
  }
}

class MockErrorPlugin extends BaseDataPreparationPlugin {
  readonly metadata = {
    id: 'error-plugin',
    name: 'Error Plugin',
    version: '0.1.0',
    description: 'Plugin that always fails',
    category: 'other' as const
  };

  async prepare(data: UnifiedDataSet): Promise<any> {
    return {
      data,
      success: false,
      error: 'Test error'
    };
  }
}

class MockThrowingPlugin extends BaseDataPreparationPlugin {
  readonly metadata = {
    id: 'throwing-plugin',
    name: 'Throwing Plugin',
    version: '0.1.0',
    description: 'Plugin that throws error',
    category: 'other' as const
  };

  async prepare(_data: UnifiedDataSet): Promise<any> {
    throw new Error('Plugin threw error');
  }
}

describe('DataPreparationPipeline', () => {
  let pipeline: DataPreparationPipeline;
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
    pipeline = new DataPreparationPipeline();
  });

  describe('construction', () => {
    it('should create pipeline with default config', () => {
      const newPipeline = new DataPreparationPipeline();
      
      const info = newPipeline.getInfo();
      expect(info.pluginCount).toBe(0);
    });

    it('should create pipeline with custom config', () => {
      const newPipeline = new DataPreparationPipeline({
        stopOnError: true,
        continueOnError: false,
        validateBetweenSteps: true
      });
      
      const info = newPipeline.getInfo();
      expect(info.pluginCount).toBe(0);
    });
  });

  describe('plugin management', () => {
    it('should add plugin to pipeline', () => {
      const plugin = new MockPlugin1();
      pipeline.addPlugin(plugin);
      
      const info = pipeline.getInfo();
      expect(info.pluginCount).toBe(1);
      expect(info.plugins[0].id).toBe('plugin-1');
    });

    it('should add multiple plugins', () => {
      const plugin1 = new MockPlugin1();
      const plugin2 = new MockPlugin2();
      
      pipeline.addPlugin(plugin1);
      pipeline.addPlugin(plugin2);
      
      const info = pipeline.getInfo();
      expect(info.pluginCount).toBe(2);
    });

    it('should sort plugins by priority', () => {
      const plugin1 = new MockPlugin1();
      const plugin2 = new MockPlugin2();
      
      pipeline.addPlugin(plugin2, { priority: 20 });
      pipeline.addPlugin(plugin1, { priority: 10 });
      
      const info = pipeline.getInfo();
      expect(info.plugins[0].id).toBe('plugin-1');
      expect(info.plugins[1].id).toBe('plugin-2');
    });

    it('should remove plugin from pipeline', () => {
      const plugin = new MockPlugin1();
      pipeline.addPlugin(plugin);
      
      const removed = pipeline.removePlugin('plugin-1');
      
      expect(removed).toBe(true);
      const info = pipeline.getInfo();
      expect(info.pluginCount).toBe(0);
    });

    it('should return false when removing non-existent plugin', () => {
      const removed = pipeline.removePlugin('non-existent');
      
      expect(removed).toBe(false);
    });

    it('should clear all plugins', () => {
      const plugin1 = new MockPlugin1();
      const plugin2 = new MockPlugin2();
      
      pipeline.addPlugin(plugin1);
      pipeline.addPlugin(plugin2);
      
      pipeline.clear();
      
      const info = pipeline.getInfo();
      expect(info.pluginCount).toBe(0);
    });
  });

  describe('execution', () => {
    it('should execute pipeline successfully', async () => {
      const plugin = new MockPlugin1();
      pipeline.addPlugin(plugin);
      
      const result = await pipeline.execute(mockData);
      
      expect(result.success).toBe(true);
      expect(result.data.id).toBe('test-data-1');
      expect(result.stepResults.length).toBe(1);
    });

    it('should execute plugins in sequence', async () => {
      const plugin1 = new MockPlugin1();
      const plugin2 = new MockPlugin2();
      
      pipeline.addPlugin(plugin1, { priority: 10 });
      pipeline.addPlugin(plugin2, { priority: 20 });
      
      const result = await pipeline.execute(mockData);
      
      expect(result.success).toBe(true);
      expect(result.data.id).toBe('test-data-1-2');
      expect(result.stepResults.length).toBe(2);
    });

    it('should handle empty pipeline', async () => {
      const result = await pipeline.execute(mockData);
      
      expect(result.success).toBe(true);
      expect(result.data.id).toBe('test-data');
      expect(result.warnings).toContain('No enabled plugins in pipeline');
    });

    it('should skip disabled plugins', async () => {
      const plugin1 = new MockPlugin1();
      const plugin2 = new MockPlugin2();
      
      pipeline.addPlugin(plugin1, { enabled: false });
      pipeline.addPlugin(plugin2, { enabled: true });
      
      const result = await pipeline.execute(mockData);
      
      expect(result.success).toBe(true);
      expect(result.data.id).toBe('test-data-2');
      expect(result.stepResults.length).toBe(1);
    });

    it('should continue on error when continueOnError is true', async () => {
      const errorPlugin = new MockErrorPlugin();
      const plugin2 = new MockPlugin2();
      
      pipeline = new DataPreparationPipeline({ continueOnError: true });
      pipeline.addPlugin(errorPlugin);
      pipeline.addPlugin(plugin2);
      
      const result = await pipeline.execute(mockData);
      
      expect(result.success).toBe(true);
      expect(result.stepResults.length).toBe(2);
      expect(result.warnings.length).toBeGreaterThan(0);
    });

    it('should stop on error when stopOnError is true', async () => {
      const errorPlugin = new MockErrorPlugin();
      const plugin2 = new MockPlugin2();
      
      pipeline = new DataPreparationPipeline({ stopOnError: true, continueOnError: false });
      pipeline.addPlugin(errorPlugin);
      pipeline.addPlugin(plugin2);
      
      const result = await pipeline.execute(mockData);
      
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.stepResults.length).toBe(1);
    });

    it('should handle plugin throwing error', async () => {
      const throwingPlugin = new MockThrowingPlugin();
      
      pipeline = new DataPreparationPipeline({ continueOnError: true });
      pipeline.addPlugin(throwingPlugin);
      
      const result = await pipeline.execute(mockData);
      
      expect(result.success).toBe(true);
      expect(result.stepResults.length).toBe(1);
      expect(result.stepResults[0].result.success).toBe(false);
      expect(result.warnings.length).toBeGreaterThan(0);
    });

    it('should track execution time', async () => {
      const plugin = new MockPlugin1();
      pipeline.addPlugin(plugin);
      
      const result = await pipeline.execute(mockData);
      
      expect(result.totalExecutionTime).toBeGreaterThanOrEqual(0);
      expect(result.stepResults[0].executionTime).toBeGreaterThanOrEqual(0);
    });

    it('should collect warnings from plugins', async () => {
      const plugin = new MockPlugin1();
      pipeline.addPlugin(plugin);
      
      // Mock plugin to return warnings
      jest.spyOn(plugin, 'prepare').mockResolvedValue({
        data: mockData,
        success: true,
        warnings: ['Warning 1', 'Warning 2']
      });
      
      const result = await pipeline.execute(mockData);
      
      expect(result.warnings.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('pipeline info', () => {
    it('should get pipeline information', () => {
      const plugin1 = new MockPlugin1();
      const plugin2 = new MockPlugin2();
      
      pipeline.addPlugin(plugin1, { priority: 10, enabled: true });
      pipeline.addPlugin(plugin2, { priority: 20, enabled: false });
      
      const info = pipeline.getInfo();
      
      expect(info.pluginCount).toBe(2);
      expect(info.enabledCount).toBe(1);
      expect(info.plugins.length).toBe(2);
      expect(info.plugins[0].id).toBe('plugin-1');
      expect(info.plugins[0].priority).toBe(10);
      expect(info.plugins[0].enabled).toBe(true);
    });
  });

  describe('edge cases', () => {
    it('should handle plugin with custom config', async () => {
      const plugin = new MockPlugin1();
      pipeline.addPlugin(plugin, { priority: 5, enabled: true });
      
      const info = pipeline.getInfo();
      expect(info.plugins[0].priority).toBe(5);
    });

    it('should handle all plugins disabled', async () => {
      const plugin1 = new MockPlugin1();
      const plugin2 = new MockPlugin2();
      
      pipeline.addPlugin(plugin1, { enabled: false });
      pipeline.addPlugin(plugin2, { enabled: false });
      
      const result = await pipeline.execute(mockData);
      
      expect(result.success).toBe(true);
      expect(result.warnings).toContain('No enabled plugins in pipeline');
    });
  });

  describe('complex pipeline scenarios', () => {
    it('should handle long pipeline with many plugins', async () => {
      // Create 10 plugins
      for (let i = 0; i < 10; i++) {
        const plugin = new MockPlugin1();
        (plugin as any).metadata = {
          ...plugin.metadata,
          id: `plugin-${i}`,
          name: `Plugin ${i}`
        };
        pipeline.addPlugin(plugin, { priority: i * 10 });
      }
      
      const result = await pipeline.execute(mockData);
      
      expect(result.success).toBe(true);
      expect(result.stepResults.length).toBe(10);
      expect(result.totalExecutionTime).toBeGreaterThanOrEqual(0);
    });

    it('should handle mixed success and error plugins', async () => {
      const plugin1 = new MockPlugin1();
      const errorPlugin = new MockErrorPlugin();
      const plugin2 = new MockPlugin2();
      
      pipeline = new DataPreparationPipeline({ continueOnError: true });
      pipeline.addPlugin(plugin1, { priority: 10 });
      pipeline.addPlugin(errorPlugin, { priority: 20 });
      pipeline.addPlugin(plugin2, { priority: 30 });
      
      const result = await pipeline.execute(mockData);
      
      expect(result.success).toBe(true);
      expect(result.stepResults.length).toBe(3);
      expect(result.stepResults[1].result.success).toBe(false);
      expect(result.warnings.length).toBeGreaterThan(0);
    });

    it('should handle pipeline with validation between steps', async () => {
      const plugin1 = new MockPlugin1();
      const plugin2 = new MockPlugin2();
      
      pipeline = new DataPreparationPipeline({ validateBetweenSteps: true });
      pipeline.addPlugin(plugin1, { priority: 10 });
      pipeline.addPlugin(plugin2, { priority: 20 });
      
      const result = await pipeline.execute(mockData);
      
      expect(result.success).toBe(true);
      expect(result.stepResults.length).toBe(2);
    });

    it('should handle data transformation through multiple steps', async () => {
      const plugin1 = new MockPlugin1();
      const plugin2 = new MockPlugin2();
      
      pipeline.addPlugin(plugin1, { priority: 10 });
      pipeline.addPlugin(plugin2, { priority: 20 });
      
      const result = await pipeline.execute(mockData);
      
      // Data should be transformed through both plugins
      expect(result.data.id).toBe('test-data-1-2');
      expect(result.stepResults[0].result.data.id).toBe('test-data-1');
      expect(result.stepResults[1].result.data.id).toBe('test-data-1-2');
    });

    it('should maintain data integrity through pipeline', async () => {
      const plugin1 = new MockPlugin1();
      const plugin2 = new MockPlugin2();
      
      pipeline.addPlugin(plugin1, { priority: 10 });
      pipeline.addPlugin(plugin2, { priority: 20 });
      
      const result = await pipeline.execute(mockData);
      
      // Original data structure should be preserved
      expect(result.data.data.length).toBe(mockData.data.length);
      expect(result.data.schema).toBeDefined();
      expect(result.data.metadata).toBeDefined();
    });
  });

  describe('performance and monitoring', () => {
    it('should track execution time for each step', async () => {
      const plugin1 = new MockPlugin1();
      const plugin2 = new MockPlugin2();
      
      pipeline.addPlugin(plugin1);
      pipeline.addPlugin(plugin2);
      
      const result = await pipeline.execute(mockData);
      
      expect(result.stepResults[0].executionTime).toBeGreaterThanOrEqual(0);
      expect(result.stepResults[1].executionTime).toBeGreaterThanOrEqual(0);
      expect(result.totalExecutionTime).toBeGreaterThanOrEqual(
        result.stepResults[0].executionTime + result.stepResults[1].executionTime
      );
    });

    it('should collect all warnings from all steps', async () => {
      const plugin1 = new MockPlugin1();
      const plugin2 = new MockPlugin2();
      
      jest.spyOn(plugin1, 'prepare').mockResolvedValue({
        data: mockData,
        success: true,
        warnings: ['Warning from plugin 1']
      });
      
      jest.spyOn(plugin2, 'prepare').mockResolvedValue({
        data: mockData,
        success: true,
        warnings: ['Warning from plugin 2']
      });
      
      pipeline.addPlugin(plugin1);
      pipeline.addPlugin(plugin2);
      
      const result = await pipeline.execute(mockData);
      
      expect(result.warnings.length).toBeGreaterThanOrEqual(2);
      expect(result.warnings.some(w => w.includes('plugin 1'))).toBe(true);
      expect(result.warnings.some(w => w.includes('plugin 2'))).toBe(true);
    });

    it('should provide detailed step results', async () => {
      const plugin = new MockPlugin1();
      pipeline.addPlugin(plugin);
      
      const result = await pipeline.execute(mockData);
      
      expect(result.stepResults[0]).toHaveProperty('pluginId');
      expect(result.stepResults[0]).toHaveProperty('pluginName');
      expect(result.stepResults[0]).toHaveProperty('result');
      expect(result.stepResults[0]).toHaveProperty('executionTime');
      expect(result.stepResults[0].pluginId).toBe('plugin-1');
      expect(result.stepResults[0].pluginName).toBe('Plugin 1');
    });
  });

  describe('priority ordering', () => {
    it('should execute plugins in correct priority order', async () => {
      const plugin1 = new MockPlugin1();
      const plugin2 = new MockPlugin2();
      const plugin3 = new MockPlugin1();
      
      (plugin3 as any).metadata = {
        ...plugin3.metadata,
        id: 'plugin-3',
        name: 'Plugin 3'
      };
      
      // Add in reverse order
      pipeline.addPlugin(plugin3, { priority: 30 });
      pipeline.addPlugin(plugin2, { priority: 20 });
      pipeline.addPlugin(plugin1, { priority: 10 });
      
      const executionOrder: string[] = [];
      jest.spyOn(plugin1, 'prepare').mockImplementation(async (data) => {
        executionOrder.push('plugin-1');
        return { data: { ...data, id: `${data.id}-1` }, success: true };
      });
      jest.spyOn(plugin2, 'prepare').mockImplementation(async (data) => {
        executionOrder.push('plugin-2');
        return { data: { ...data, id: `${data.id}-2` }, success: true };
      });
      jest.spyOn(plugin3, 'prepare').mockImplementation(async (data) => {
        executionOrder.push('plugin-3');
        return { data: { ...data, id: `${data.id}-3` }, success: true };
      });
      
      await pipeline.execute(mockData);
      
      expect(executionOrder).toEqual(['plugin-1', 'plugin-2', 'plugin-3']);
    });

    it('should handle plugins with same priority', async () => {
      const plugin1 = new MockPlugin1();
      const plugin2 = new MockPlugin2();
      
      pipeline.addPlugin(plugin2, { priority: 10 });
      pipeline.addPlugin(plugin1, { priority: 10 });
      
      const info = pipeline.getInfo();
      expect(info.plugins.length).toBe(2);
      // Order should be stable (first added first)
      expect(info.plugins[0].id).toBe('plugin-2');
      expect(info.plugins[1].id).toBe('plugin-1');
    });

    it('should handle plugins without priority (default to 100)', async () => {
      const plugin1 = new MockPlugin1();
      const plugin2 = new MockPlugin2();
      
      pipeline.addPlugin(plugin1); // No priority
      pipeline.addPlugin(plugin2, { priority: 50 });
      
      const info = pipeline.getInfo();
      expect(info.plugins[0].id).toBe('plugin-2'); // Lower priority first
      expect(info.plugins[1].id).toBe('plugin-1');
    });
  });

  describe('error recovery', () => {
    it('should recover from error and continue with next plugin', async () => {
      const errorPlugin = new MockErrorPlugin();
      const plugin2 = new MockPlugin2();
      
      pipeline = new DataPreparationPipeline({ continueOnError: true });
      pipeline.addPlugin(errorPlugin, { priority: 10 });
      pipeline.addPlugin(plugin2, { priority: 20 });
      
      const result = await pipeline.execute(mockData);
      
      expect(result.success).toBe(true);
      expect(result.stepResults.length).toBe(2);
      expect(result.stepResults[0].result.success).toBe(false);
      expect(result.stepResults[1].result.success).toBe(true);
    });

    it('should use fallback data when plugin fails', async () => {
      const errorPlugin = new MockErrorPlugin();
      
      pipeline = new DataPreparationPipeline({ continueOnError: true });
      pipeline.addPlugin(errorPlugin);
      
      const result = await pipeline.execute(mockData);
      
      expect(result.success).toBe(true);
      expect(result.data.id).toBe('test-data'); // Original data preserved
    });
  });
});

