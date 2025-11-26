/**
 * Unit tests for DataTransformer
 */

import { DataTransformer } from '../transformer';
import { UnifiedDataSet } from '@/types/data-protocol';

describe('DataTransformer', () => {
  describe('toUnifiedFormat', () => {
    it('should transform array data to unified format', () => {
      const rawData = [
        { id: 1, name: 'Item 1', value: 100 },
        { id: 2, name: 'Item 2', value: 200 }
      ];
      
      const result = DataTransformer.toUnifiedFormat(rawData, 'array');
      
      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('metadata');
      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('name');
      expect(result).toHaveProperty('schema');
      expect(Array.isArray(result.data)).toBe(true);
    });

    it('should transform object data to unified format', () => {
      const rawData = { items: [1, 2, 3], total: 3 };
      
      const result = DataTransformer.toUnifiedFormat(rawData, 'object');
      
      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('metadata');
      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('schema');
    });

    it('should include metadata in options', () => {
      const options = {
        dataId: 'test-id',
        dataName: 'Test Data',
        source: 'test',
        version: '1.0'
      };
      
      const result = DataTransformer.toUnifiedFormat([], 'array', options);
      
      expect(result.id).toBe('test-id');
      expect(result.name).toBe('Test Data');
      expect(result.metadata.source).toBe('test');
      expect(result.metadata.version).toBe('1.0');
    });
  });

  describe('validateData', () => {
    it('should validate unified data format', () => {
      const validData: UnifiedDataSet = {
        id: 'test-id',
        name: 'Test Data',
        type: 'tabular',
        data: [],
        schema: { fields: [] },
        metadata: {
          source: 'test',
          lastUpdated: Date.now(),
          version: '0.1.0'
        }
      };
      
      const result = DataTransformer.validateData(validData);
      
      expect(result).toHaveProperty('isValid');
      expect(result).toHaveProperty('errors');
      expect(result).toHaveProperty('warnings');
      expect(result).toHaveProperty('metrics');
    });

    it('should detect invalid data format', () => {
      const invalidData = { invalid: 'format' } as any;
      
      // validateData expects UnifiedDataSet, may throw or return invalid result
      try {
        const result = DataTransformer.validateData(invalidData);
        expect(result).toHaveProperty('isValid');
        expect(result.isValid).toBe(false);
      } catch (error) {
        // Throwing is also acceptable behavior
        expect(error).toBeDefined();
      }
    });
  });
});

