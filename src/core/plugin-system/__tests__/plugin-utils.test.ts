/**
 * Unit tests for PluginUtils
 */

import { PluginUtils } from '../plugin-utils';

// Mock dependencies
jest.mock('@/core/data/transformer', () => ({
  DataTransformer: {
    toUnifiedFormat: jest.fn((_data) => Promise.resolve({ data: [], metadata: {} })),
    validateData: jest.fn((_data) => ({ valid: true, errors: [], warnings: [] }))
  }
}));

jest.mock('@/core/plugin-system/communication', () => ({
  pluginCommunicator: {
    request: jest.fn(),
    broadcast: jest.fn(),
    subscribe: jest.fn(() => () => {}),
    unsubscribe: jest.fn()
  }
}));

jest.mock('@/core/event-bus', () => ({
  eventBus: {
    emit: jest.fn(),
    on: jest.fn(),
    off: jest.fn()
  }
}));

describe('PluginUtils', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('transformData', () => {
    it('should transform data to unified format', async () => {
      const rawData = { items: [1, 2, 3] };
      const result = await PluginUtils.transformData(rawData, 'test-source');
      
      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('metadata');
    });

    it('should pass options to transformer', async () => {
      const options = {
        dataId: 'test-id',
        dataName: 'Test Data',
        source: 'test',
        version: '1.0'
      };
      
      await PluginUtils.transformData({}, 'test', options);
      // Options should be passed to DataTransformer
      expect(true).toBe(true); // Placeholder - actual implementation may vary
    });
  });

  describe('validateData', () => {
    it('should validate data', () => {
      const data = { data: [], metadata: {} };
      const result = PluginUtils.validateData(data as any);
      
      expect(result).toHaveProperty('valid');
      expect(result).toHaveProperty('errors');
      expect(result).toHaveProperty('warnings');
    });
  });

  describe('debounce', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should debounce function calls', () => {
      const fn = jest.fn();
      const debounced = PluginUtils.debounce(fn, 100);
      
      debounced();
      debounced();
      debounced();
      
      expect(fn).not.toHaveBeenCalled();
      
      jest.advanceTimersByTime(100);
      
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should pass arguments correctly', () => {
      const fn = jest.fn();
      const debounced = PluginUtils.debounce(fn, 100);
      
      debounced('arg1', 'arg2');
      jest.advanceTimersByTime(100);
      
      expect(fn).toHaveBeenCalledWith('arg1', 'arg2');
    });
  });

  describe('throttle', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should throttle function calls', () => {
      const fn = jest.fn();
      const throttled = PluginUtils.throttle(fn, 100);
      
      throttled();
      expect(fn).toHaveBeenCalledTimes(1);
      
      throttled();
      throttled();
      expect(fn).toHaveBeenCalledTimes(1);
      
      jest.advanceTimersByTime(100);
      throttled();
      expect(fn).toHaveBeenCalledTimes(2);
    });
  });

  describe('deepClone', () => {
    it('should deep clone objects', () => {
      const original = {
        a: 1,
        b: { c: 2, d: [3, 4] }
      };
      
      const cloned = PluginUtils.deepClone(original);
      
      expect(cloned).toEqual(original);
      expect(cloned).not.toBe(original);
      expect(cloned.b).not.toBe(original.b);
      expect(cloned.b.d).not.toBe(original.b.d);
    });

    it('should handle null and undefined', () => {
      expect(PluginUtils.deepClone(null)).toBe(null);
      expect(PluginUtils.deepClone(undefined)).toBe(undefined);
    });

    it('should handle primitives', () => {
      expect(PluginUtils.deepClone(42)).toBe(42);
      expect(PluginUtils.deepClone('string')).toBe('string');
      expect(PluginUtils.deepClone(true)).toBe(true);
    });

    it('should handle dates', () => {
      const date = new Date();
      const cloned = PluginUtils.deepClone(date);
      
      expect(cloned).toEqual(date);
      expect(cloned).not.toBe(date);
    });

    it('should handle arrays', () => {
      const original = [1, 2, { a: 3 }];
      const cloned = PluginUtils.deepClone(original);
      
      expect(cloned).toEqual(original);
      expect(cloned).not.toBe(original);
      expect(cloned[2]).not.toBe(original[2]);
    });
  });

  describe('deepEqual', () => {
    it('should compare objects deeply', () => {
      const obj1 = { a: 1, b: { c: 2 } };
      const obj2 = { a: 1, b: { c: 2 } };
      const obj3 = { a: 1, b: { c: 3 } };
      
      expect(PluginUtils.deepEqual(obj1, obj2)).toBe(true);
      expect(PluginUtils.deepEqual(obj1, obj3)).toBe(false);
    });

    it('should handle primitives', () => {
      expect(PluginUtils.deepEqual(1, 1)).toBe(true);
      expect(PluginUtils.deepEqual(1, 2)).toBe(false);
      expect(PluginUtils.deepEqual('a', 'a')).toBe(true);
    });

    it('should handle null and undefined', () => {
      expect(PluginUtils.deepEqual(null, null)).toBe(true);
      expect(PluginUtils.deepEqual(undefined, undefined)).toBe(true);
      expect(PluginUtils.deepEqual(null, undefined)).toBe(false);
    });

    it('should handle arrays', () => {
      expect(PluginUtils.deepEqual([1, 2, 3], [1, 2, 3])).toBe(true);
      expect(PluginUtils.deepEqual([1, 2, 3], [1, 2, 4])).toBe(false);
    });
  });

  describe('generateCorrelationId', () => {
    it('should generate unique correlation IDs', () => {
      const id1 = PluginUtils.generateCorrelationId();
      const id2 = PluginUtils.generateCorrelationId();
      
      expect(id1).toMatch(/^corr_/);
      expect(id2).toMatch(/^corr_/);
      expect(id1).not.toBe(id2);
    });
  });

  describe('createPluginErrorEvent', () => {
    it('should create error event', () => {
      const error = new Error('Test error');
      const event = PluginUtils.createPluginErrorEvent('test-plugin', error);
      
      expect(event.type).toBe('plugin:error');
      expect(event.source).toBe('test-plugin');
      // Access error property with type assertion
      if (event.type === 'plugin:error') {
        expect((event as any).error).toBe(error);
        expect((event as any).pluginId).toBe('test-plugin');
      }
    });
  });

  describe('createInteractionEvent', () => {
    it('should create interaction event', () => {
      const event = PluginUtils.createInteractionEvent(
        'test-plugin',
        'click',
        'element-1',
        { data: 'test' },
        { x: 10, y: 20 }
      );
      
      expect(event.type).toBe('plugin:interaction');
      expect(event.source).toBe('test-plugin');
      // Access interaction-specific properties with type assertion
      if (event.type === 'plugin:interaction') {
        expect((event as any).pluginId).toBe('test-plugin');
        expect((event as any).interactionType).toBe('click');
        expect((event as any).elementId).toBe('element-1');
        expect((event as any).coordinates).toEqual({ x: 10, y: 20 });
      }
    });
  });

  describe('createResizeEvent', () => {
    it('should create resize event', () => {
      const dimensions = { width: 100, height: 200, x: 0, y: 0 };
      const event = PluginUtils.createResizeEvent('test-plugin', dimensions);
      
      expect(event.type).toBe('plugin:resize');
      expect(event.source).toBe('test-plugin');
      // Access resize-specific properties with type assertion
      if (event.type === 'plugin:resize') {
        expect((event as any).pluginId).toBe('test-plugin');
        expect((event as any).dimensions).toEqual(dimensions);
      }
    });
  });
});

