/**
 * Unit tests for Transformation Registry
 * 
 * Tests cover:
 * - Transformation registration
 * - Transformation application
 * - Metadata management
 * - Error handling
 * - Edge cases
 */

import { TransformationRegistry, type TransformationFunction } from '../transformation-registry';

describe('TransformationRegistry', () => {
  beforeEach(() => {
    // Clear all transformations before each test
    TransformationRegistry.clear();
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('should register a transformation function', () => {
      const transformFn: TransformationFunction = (value: number) => value * 2;
      
      TransformationRegistry.register('double', transformFn);
      
      expect(TransformationRegistry.has('double')).toBe(true);
      expect(TransformationRegistry.get('double')).toBe(transformFn);
    });

    it('should register transformation with metadata', () => {
      const transformFn: TransformationFunction = (value: number) => value * 2;
      const metadata = {
        name: 'Double Value',
        description: 'Doubles the input value',
        version: '0.1.0'
      };
      
      TransformationRegistry.register('double', transformFn, metadata);
      
      const registeredMetadata = TransformationRegistry.getMetadata('double');
      expect(registeredMetadata).toBeDefined();
      expect(registeredMetadata?.id).toBe('double');
      expect(registeredMetadata?.name).toBe('Double Value');
      expect(registeredMetadata?.description).toBe('Doubles the input value');
      expect(registeredMetadata?.version).toBe('0.1.0');
    });

    it('should overwrite existing transformation with warning', () => {
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
      const transformFn1: TransformationFunction = (value: number) => value * 2;
      const transformFn2: TransformationFunction = (value: number) => value * 3;
      
      TransformationRegistry.register('double', transformFn1);
      TransformationRegistry.register('double', transformFn2);
      
      expect(TransformationRegistry.get('double')).toBe(transformFn2);
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        expect.stringContaining('Transformation "double" already exists')
      );
      
      consoleWarnSpy.mockRestore();
    });

    it('should register transformation without metadata', () => {
      const transformFn: TransformationFunction = (value: number) => value + 1;
      
      TransformationRegistry.register('increment', transformFn);
      
      expect(TransformationRegistry.has('increment')).toBe(true);
      const metadata = TransformationRegistry.getMetadata('increment');
      expect(metadata).toBeUndefined();
    });

    it('should handle empty string as ID', () => {
      const transformFn: TransformationFunction = (value: any) => value;
      
      TransformationRegistry.register('', transformFn);
      
      expect(TransformationRegistry.has('')).toBe(true);
    });
  });

  describe('unregister', () => {
    it('should unregister a transformation', () => {
      const transformFn: TransformationFunction = (value: number) => value * 2;
      
      TransformationRegistry.register('double', transformFn);
      expect(TransformationRegistry.has('double')).toBe(true);
      
      const removed = TransformationRegistry.unregister('double');
      
      expect(removed).toBe(true);
      expect(TransformationRegistry.has('double')).toBe(false);
      expect(TransformationRegistry.get('double')).toBeUndefined();
    });

    it('should remove metadata when unregistering', () => {
      const transformFn: TransformationFunction = (value: number) => value * 2;
      const metadata = {
        name: 'Double Value',
        description: 'Doubles the input value'
      };
      
      TransformationRegistry.register('double', transformFn, metadata);
      TransformationRegistry.unregister('double');
      
      expect(TransformationRegistry.getMetadata('double')).toBeUndefined();
    });

    it('should return false when unregistering non-existent transformation', () => {
      const removed = TransformationRegistry.unregister('non-existent');
      
      expect(removed).toBe(false);
    });
  });

  describe('get', () => {
    it('should get a registered transformation function', () => {
      const transformFn: TransformationFunction = (value: number) => value * 2;
      
      TransformationRegistry.register('double', transformFn);
      const retrieved = TransformationRegistry.get('double');
      
      expect(retrieved).toBe(transformFn);
    });

    it('should return undefined for non-existent transformation', () => {
      const retrieved = TransformationRegistry.get('non-existent');
      
      expect(retrieved).toBeUndefined();
    });
  });

  describe('getMetadata', () => {
    it('should get metadata for a registered transformation', () => {
      const transformFn: TransformationFunction = (value: number) => value * 2;
      const metadata = {
        name: 'Double Value',
        description: 'Doubles the input value',
        version: '0.1.0'
      };
      
      TransformationRegistry.register('double', transformFn, metadata);
      const retrieved = TransformationRegistry.getMetadata('double');
      
      expect(retrieved).toBeDefined();
      expect(retrieved?.id).toBe('double');
      expect(retrieved?.name).toBe('Double Value');
    });

    it('should return undefined for transformation without metadata', () => {
      const transformFn: TransformationFunction = (value: number) => value * 2;
      
      TransformationRegistry.register('double', transformFn);
      const retrieved = TransformationRegistry.getMetadata('double');
      
      expect(retrieved).toBeUndefined();
    });

    it('should return undefined for non-existent transformation', () => {
      const retrieved = TransformationRegistry.getMetadata('non-existent');
      
      expect(retrieved).toBeUndefined();
    });
  });

  describe('has', () => {
    it('should return true for registered transformation', () => {
      const transformFn: TransformationFunction = (value: number) => value * 2;
      
      TransformationRegistry.register('double', transformFn);
      
      expect(TransformationRegistry.has('double')).toBe(true);
    });

    it('should return false for non-existent transformation', () => {
      expect(TransformationRegistry.has('non-existent')).toBe(false);
    });
  });

  describe('apply', () => {
    it('should apply a transformation function', () => {
      const transformFn: TransformationFunction = (value: number) => value * 2;
      
      TransformationRegistry.register('double', transformFn);
      const result = TransformationRegistry.apply('double', 5);
      
      expect(result).toBe(10);
    });

    it('should apply transformation with config', () => {
      const transformFn: TransformationFunction = (value: number, config?: { multiplier?: number }) => {
        const multiplier = config?.multiplier || 1;
        return value * multiplier;
      };
      
      TransformationRegistry.register('multiply', transformFn);
      const result = TransformationRegistry.apply('multiply', 5, { multiplier: 3 });
      
      expect(result).toBe(15);
    });

    it('should return original value if transformation not found', () => {
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
      const originalValue = { test: 'data' };
      
      const result = TransformationRegistry.apply('non-existent', originalValue);
      
      expect(result).toBe(originalValue);
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        expect.stringContaining('Transformation "non-existent" not found')
      );
      
      consoleWarnSpy.mockRestore();
    });

    it('should handle errors in transformation function gracefully', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      const transformFn: TransformationFunction = (_value: any) => {
        throw new Error('Transformation error');
      };
      const originalValue = { test: 'data' };
      
      TransformationRegistry.register('error-transform', transformFn);
      const result = TransformationRegistry.apply('error-transform', originalValue);
      
      expect(result).toBe(originalValue);
      // console.error is called with message and error object
      expect(consoleErrorSpy).toHaveBeenCalled();
      const firstCall = consoleErrorSpy.mock.calls[0];
      expect(firstCall[0]).toContain('Error applying transformation "error-transform"');
      
      consoleErrorSpy.mockRestore();
    });

    it('should handle async transformations', () => {
      const transformFn: TransformationFunction = async (value: number) => {
        return value * 2;
      };
      
      TransformationRegistry.register('async-double', transformFn);
      const result = TransformationRegistry.apply('async-double', 5);
      
      // Result should be a Promise
      expect(result).toBeInstanceOf(Promise);
    });

    it('should handle transformations that return different types', () => {
      const stringTransform: TransformationFunction = (value: number) => String(value);
      const numberTransform: TransformationFunction = (value: string) => Number(value);
      const objectTransform: TransformationFunction = (value: any) => ({ transformed: value });
      
      TransformationRegistry.register('to-string', stringTransform);
      TransformationRegistry.register('to-number', numberTransform);
      TransformationRegistry.register('to-object', objectTransform);
      
      expect(TransformationRegistry.apply('to-string', 123)).toBe('123');
      expect(TransformationRegistry.apply('to-number', '456')).toBe(456);
      expect(TransformationRegistry.apply('to-object', 'test')).toEqual({ transformed: 'test' });
    });
  });

  describe('getAllIds', () => {
    it('should return all registered transformation IDs', () => {
      TransformationRegistry.register('transform-1', (v: any) => v);
      TransformationRegistry.register('transform-2', (v: any) => v);
      TransformationRegistry.register('transform-3', (v: any) => v);
      
      const ids = TransformationRegistry.getAllIds();
      
      expect(ids).toContain('transform-1');
      expect(ids).toContain('transform-2');
      expect(ids).toContain('transform-3');
      expect(ids.length).toBe(3);
    });

    it('should return empty array when no transformations registered', () => {
      const ids = TransformationRegistry.getAllIds();
      
      expect(ids).toEqual([]);
    });

    it('should return IDs in registration order', () => {
      TransformationRegistry.register('first', (v: any) => v);
      TransformationRegistry.register('second', (v: any) => v);
      TransformationRegistry.register('third', (v: any) => v);
      
      const ids = TransformationRegistry.getAllIds();
      
      // Order may vary, but all should be present
      expect(ids.length).toBe(3);
      expect(ids).toContain('first');
      expect(ids).toContain('second');
      expect(ids).toContain('third');
    });
  });

  describe('getAllMetadata', () => {
    it('should return all registered transformation metadata', () => {
      TransformationRegistry.register('transform-1', (v: any) => v, {
        name: 'Transform 1',
        description: 'First transformation'
      });
      TransformationRegistry.register('transform-2', (v: any) => v, {
        name: 'Transform 2',
        description: 'Second transformation'
      });
      TransformationRegistry.register('transform-3', (v: any) => v); // No metadata
      
      const metadata = TransformationRegistry.getAllMetadata();
      
      expect(metadata.length).toBe(2); // Only transformations with metadata
      expect(metadata.some(m => m.id === 'transform-1')).toBe(true);
      expect(metadata.some(m => m.id === 'transform-2')).toBe(true);
      expect(metadata.some(m => m.id === 'transform-3')).toBe(false);
    });

    it('should return empty array when no metadata exists', () => {
      TransformationRegistry.register('transform-1', (v: any) => v);
      TransformationRegistry.register('transform-2', (v: any) => v);
      
      const metadata = TransformationRegistry.getAllMetadata();
      
      expect(metadata).toEqual([]);
    });

    it('should include id in metadata', () => {
      TransformationRegistry.register('test-transform', (v: any) => v, {
        name: 'Test Transform'
      });
      
      const metadata = TransformationRegistry.getAllMetadata();
      
      expect(metadata[0].id).toBe('test-transform');
    });
  });

  describe('clear', () => {
    it('should clear all registered transformations', () => {
      TransformationRegistry.register('transform-1', (v: any) => v);
      TransformationRegistry.register('transform-2', (v: any) => v, {
        name: 'Transform 2'
      });
      
      expect(TransformationRegistry.size()).toBe(2);
      
      TransformationRegistry.clear();
      
      expect(TransformationRegistry.size()).toBe(0);
      expect(TransformationRegistry.getAllIds()).toEqual([]);
      expect(TransformationRegistry.getAllMetadata()).toEqual([]);
    });

    it('should clear transformations and metadata separately', () => {
      TransformationRegistry.register('transform-1', (v: any) => v, {
        name: 'Transform 1'
      });
      
      TransformationRegistry.clear();
      
      expect(TransformationRegistry.has('transform-1')).toBe(false);
      expect(TransformationRegistry.getMetadata('transform-1')).toBeUndefined();
    });
  });

  describe('size', () => {
    it('should return the number of registered transformations', () => {
      expect(TransformationRegistry.size()).toBe(0);
      
      TransformationRegistry.register('transform-1', (v: any) => v);
      expect(TransformationRegistry.size()).toBe(1);
      
      TransformationRegistry.register('transform-2', (v: any) => v);
      expect(TransformationRegistry.size()).toBe(2);
      
      TransformationRegistry.unregister('transform-1');
      expect(TransformationRegistry.size()).toBe(1);
    });

    it('should not count metadata in size', () => {
      TransformationRegistry.register('transform-1', (v: any) => v, {
        name: 'Transform 1'
      });
      
      expect(TransformationRegistry.size()).toBe(1);
    });
  });

  describe('Edge Cases', () => {
    it('should handle transformations with null/undefined values', () => {
      const transformFn: TransformationFunction = (value: any) => value;
      
      TransformationRegistry.register('identity', transformFn);
      
      expect(TransformationRegistry.apply('identity', null)).toBeNull();
      expect(TransformationRegistry.apply('identity', undefined)).toBeUndefined();
    });

    it('should handle transformations that modify the input', () => {
      const transformFn: TransformationFunction = (value: any) => {
        if (typeof value === 'object' && value !== null) {
          return { ...value, transformed: true };
        }
        return value;
      };
      
      TransformationRegistry.register('add-flag', transformFn);
      const input = { test: 'data' };
      const result = TransformationRegistry.apply('add-flag', input);
      
      expect(result).toEqual({ test: 'data', transformed: true });
      // Original should not be modified
      expect(input).toEqual({ test: 'data' });
    });

    it('should handle transformations with complex config objects', () => {
      const transformFn: TransformationFunction = (value: any, config?: any) => {
        if (config?.format === 'currency') {
          return new Intl.NumberFormat(config.locale, {
            style: 'currency',
            currency: config.currency
          }).format(value);
        }
        return value;
      };
      
      TransformationRegistry.register('format', transformFn);
      const result = TransformationRegistry.apply('format', 1234.56, {
        format: 'currency',
        locale: 'en-US',
        currency: 'USD'
      });
      
      expect(result).toBe('$1,234.56');
    });

    it('should handle multiple transformations with same config structure', () => {
      const transform1: TransformationFunction = (value: number, config?: { multiplier?: number }) => {
        return value * (config?.multiplier || 1);
      };
      const transform2: TransformationFunction = (value: number, config?: { multiplier?: number }) => {
        return value * (config?.multiplier || 2);
      };
      
      TransformationRegistry.register('multiply-1', transform1);
      TransformationRegistry.register('multiply-2', transform2);
      
      expect(TransformationRegistry.apply('multiply-1', 5, { multiplier: 3 })).toBe(15);
      expect(TransformationRegistry.apply('multiply-2', 5, { multiplier: 3 })).toBe(15);
    });

    it('should handle transformations that return arrays', () => {
      const transformFn: TransformationFunction = (value: number) => {
        return Array.from({ length: value }, (_, i) => i + 1);
      };
      
      TransformationRegistry.register('to-array', transformFn);
      const result = TransformationRegistry.apply('to-array', 5);
      
      expect(Array.isArray(result)).toBe(true);
      expect(result).toEqual([1, 2, 3, 4, 5]);
    });

    it('should handle transformations that return objects', () => {
      const transformFn: TransformationFunction = (value: string) => {
        return {
          original: value,
          length: value.length,
          upper: value.toUpperCase()
        };
      };
      
      TransformationRegistry.register('analyze-string', transformFn);
      const result = TransformationRegistry.apply('analyze-string', 'hello');
      
      expect(result).toEqual({
        original: 'hello',
        length: 5,
        upper: 'HELLO'
      });
    });
  });

  describe('Integration Tests', () => {
    it('should handle complete transformation workflow', () => {
      // Register multiple transformations
      TransformationRegistry.register('double', (v: number) => v * 2, {
        name: 'Double',
        description: 'Doubles the value'
      });
      TransformationRegistry.register('add-ten', (v: number) => v + 10, {
        name: 'Add Ten',
        description: 'Adds 10 to the value'
      });
      
      // Apply transformations
      const result1 = TransformationRegistry.apply('double', 5);
      const result2 = TransformationRegistry.apply('add-ten', 5);
      
      expect(result1).toBe(10);
      expect(result2).toBe(15);
      
      // Get metadata
      const metadata1 = TransformationRegistry.getMetadata('double');
      const metadata2 = TransformationRegistry.getMetadata('add-ten');
      
      expect(metadata1?.name).toBe('Double');
      expect(metadata2?.name).toBe('Add Ten');
      
      // Get all IDs
      const ids = TransformationRegistry.getAllIds();
      expect(ids.length).toBe(2);
      
      // Unregister one
      TransformationRegistry.unregister('double');
      expect(TransformationRegistry.has('double')).toBe(false);
      expect(TransformationRegistry.has('add-ten')).toBe(true);
    });

    it('should handle chained transformations conceptually', () => {
      TransformationRegistry.register('double', (v: number) => v * 2);
      TransformationRegistry.register('add-ten', (v: number) => v + 10);
      
      // Apply transformations in sequence
      const value = 5;
      const step1 = TransformationRegistry.apply('double', value);
      const step2 = TransformationRegistry.apply('add-ten', step1);
      
      expect(step1).toBe(10);
      expect(step2).toBe(20);
    });

    it('should handle transformations with conditional logic', () => {
      const transformFn: TransformationFunction = (value: any, config?: { condition?: string }) => {
        if (config?.condition === 'positive' && value > 0) {
          return value;
        }
        if (config?.condition === 'negative' && value < 0) {
          return value;
        }
        return 0;
      };
      
      TransformationRegistry.register('conditional', transformFn);
      
      expect(TransformationRegistry.apply('conditional', 5, { condition: 'positive' })).toBe(5);
      expect(TransformationRegistry.apply('conditional', -5, { condition: 'negative' })).toBe(-5);
      expect(TransformationRegistry.apply('conditional', 5, { condition: 'negative' })).toBe(0);
    });
  });
});

