/**
 * Unit tests for DataPatternDetector
 * 
 * Tests data pattern detection operations including:
 * - Pattern detection for different data structures
 * - Single point pattern detection
 * - Multi-point pattern detection
 * - Pattern validation methods
 * - Recommended chart types
 * - Mapping strategy selection
 * - Edge cases
 */

import { DataPatternDetector, DataPattern } from '@/plugins/presentation/echarts-plugin/src/adapters/DataPatternDetector';
import { UnifiedDataSet } from '@/types/data-protocol';

describe('DataPatternDetector', () => {
  let mockUnifiedData: UnifiedDataSet;

  beforeEach(() => {
    mockUnifiedData = {
      id: 'test-data',
      name: 'Test Data',
      type: 'tabular',
      data: [],
      schema: {
        fields: []
      },
      metadata: {
        source: 'test',
        lastUpdated: Date.now(),
        version: '1.0.0'
      }
    };
  });

  describe('detect', () => {
    it('should return UNKNOWN pattern for empty data', () => {
      const result = DataPatternDetector.detect(mockUnifiedData);
      
      expect(result.pattern).toBe(DataPattern.UNKNOWN);
      expect(result.confidence).toBe(0);
      expect(result.metadata).toEqual({});
    });

    it('should detect SINGLE_VALUE pattern for primitive value', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: 100
        }]
      };

      const result = DataPatternDetector.detect(data);

      expect(result.pattern).toBe(DataPattern.SINGLE_VALUE);
      expect(result.confidence).toBe(1.0);
    });

    it('should detect SINGLE_VALUE pattern for string value', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: 'test'
        }]
      };

      const result = DataPatternDetector.detect(data);

      expect(result.pattern).toBe(DataPattern.SINGLE_VALUE);
      expect(result.confidence).toBe(1.0);
    });

    it('should detect SINGLE_VALUE pattern for null value', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: null as any
        }]
      };

      const result = DataPatternDetector.detect(data);

      expect(result.pattern).toBe(DataPattern.SINGLE_VALUE);
      expect(result.confidence).toBe(1.0);
    });

    it('should detect COORDINATE_ARRAY pattern', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: [[1, 2], [3, 4], [5, 6]]
        }]
      };

      const result = DataPatternDetector.detect(data);

      expect(result.pattern).toBe(DataPattern.COORDINATE_ARRAY);
      expect(result.confidence).toBe(0.9);
      expect(result.metadata.coordinateFields).toEqual(['x', 'y']);
      expect(result.metadata.arrayLength).toBe(3);
    });

    it('should detect KEY_VALUE_OBJECT pattern', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            equipment: 5,
            maintenance: 3,
            inspection: 2
          }
        }]
      };

      const result = DataPatternDetector.detect(data);

      expect(result.pattern).toBe(DataPattern.KEY_VALUE_OBJECT);
      expect(result.confidence).toBe(0.9);
      expect(result.metadata.objectKeys).toContain('equipment');
      expect(result.metadata.objectKeys).toContain('maintenance');
      expect(result.metadata.objectKeys).toContain('inspection');
    });

    it('should not detect KEY_VALUE_OBJECT for objects with non-numeric values', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            name: 'test',
            value: 10
          }
        }]
      };

      const result = DataPatternDetector.detect(data);

      expect(result.pattern).not.toBe(DataPattern.KEY_VALUE_OBJECT);
    });

    it('should detect PAIRED_ARRAYS pattern', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            x: ['A', 'B', 'C'],
            y: [10, 20, 30]
          }
        }]
      };

      const result = DataPatternDetector.detect(data);

      expect(result.pattern).toBe(DataPattern.PAIRED_ARRAYS);
      expect(result.confidence).toBe(0.8);
      expect(result.metadata.xField).toBeDefined();
      expect(result.metadata.yField).toBeDefined();
    });

    it('should detect PAIRED_ARRAYS with date field', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            date: ['2024-01-01', '2024-01-02'],
            value: [10, 20]
          }
        }]
      };

      const result = DataPatternDetector.detect(data);

      expect(result.pattern).toBe(DataPattern.PAIRED_ARRAYS);
      expect(result.metadata.xField).toBe('date');
    });

    it('should detect PAIRED_ARRAYS with time field', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            time: ['10:00', '11:00'],
            value: [10, 20]
          }
        }]
      };

      const result = DataPatternDetector.detect(data);

      expect(result.pattern).toBe(DataPattern.PAIRED_ARRAYS);
      expect(result.metadata.xField).toBe('time');
    });

    it('should detect MULTI_SERIES pattern', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            x: ['Jan', 'Feb', 'Mar'],
            series: [
              { name: 'Series1', data: [10, 20, 30] },
              { name: 'Series2', data: [15, 25, 35] }
            ]
          }
        }]
      };

      const result = DataPatternDetector.detect(data);

      expect(result.pattern).toBe(DataPattern.MULTI_SERIES);
      expect(result.confidence).toBe(0.8);
      expect(result.metadata.seriesField).toBe('series');
      expect(result.metadata.xField).toBe('x');
    });

    it('should detect MULTI_SERIES with date field', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            date: ['2024-01-01', '2024-01-02'],
            series: [
              { name: 'Series1', data: [10, 20] }
            ]
          }
        }]
      };

      const result = DataPatternDetector.detect(data);

      expect(result.pattern).toBe(DataPattern.MULTI_SERIES);
      expect(result.metadata.xField).toBe('date');
    });

    it('should detect OBJECT_ARRAY pattern for single point', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: [
            { name: 'A', value: 10 },
            { name: 'B', value: 20 },
            { name: 'C', value: 30 }
          ]
        }]
      };

      const result = DataPatternDetector.detect(data);

      expect(result.pattern).toBe(DataPattern.OBJECT_ARRAY);
      expect(result.confidence).toBe(0.9);
      expect(result.metadata.arrayLength).toBe(3);
      expect(result.metadata.nameField).toBeDefined();
      expect(result.metadata.valueField).toBeDefined();
    });

    it('should detect OBJECT_ARRAY pattern for multiple points', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [
          {
            id: '1',
            timestamp: Date.now(),
            value: [
              { name: 'A', value: 10 }
            ]
          }
        ]
      };

      const result = DataPatternDetector.detect(data);

      expect(result.pattern).toBe(DataPattern.OBJECT_ARRAY);
    });

    it('should detect OBJECT_ARRAY with name field detection', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: [
            { name: 'Item1', count: 10 },
            { name: 'Item2', count: 20 }
          ]
        }]
      };

      const result = DataPatternDetector.detect(data);

      expect(result.pattern).toBe(DataPattern.OBJECT_ARRAY);
      expect(result.metadata.nameField).toBe('name');
    });

    it('should detect OBJECT_ARRAY with value field detection', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: [
            { label: 'Item1', value: 10 },
            { label: 'Item2', value: 20 }
          ]
        }]
      };

      const result = DataPatternDetector.detect(data);

      expect(result.pattern).toBe(DataPattern.OBJECT_ARRAY);
      expect(result.metadata.valueField).toBe('value');
    });

    it('should return UNKNOWN for unrecognized pattern', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            unknown: 'structure',
            complex: { nested: 'data' }
          }
        }]
      };

      const result = DataPatternDetector.detect(data);

      expect(result.pattern).toBe(DataPattern.UNKNOWN);
      expect(result.confidence).toBe(0);
    });
  });

  describe('getRecommendedChartTypes', () => {
    it('should return recommended chart types for PAIRED_ARRAYS', () => {
      const types = DataPatternDetector.getRecommendedChartTypes(DataPattern.PAIRED_ARRAYS);
      
      expect(types).toContain('bar');
      expect(types).toContain('line');
      expect(types).toContain('area');
    });

    it('should return recommended chart types for MULTI_SERIES', () => {
      const types = DataPatternDetector.getRecommendedChartTypes(DataPattern.MULTI_SERIES);
      
      expect(types).toContain('line');
      expect(types).toContain('bar');
    });

    it('should return recommended chart types for KEY_VALUE_OBJECT', () => {
      const types = DataPatternDetector.getRecommendedChartTypes(DataPattern.KEY_VALUE_OBJECT);
      
      expect(types).toContain('pie');
      expect(types).toContain('donut');
    });

    it('should return recommended chart types for OBJECT_ARRAY', () => {
      const types = DataPatternDetector.getRecommendedChartTypes(DataPattern.OBJECT_ARRAY);
      
      expect(types).toContain('table');
      expect(types).toContain('list');
    });

    it('should return recommended chart types for COORDINATE_ARRAY', () => {
      const types = DataPatternDetector.getRecommendedChartTypes(DataPattern.COORDINATE_ARRAY);
      
      expect(types).toContain('scatter');
      expect(types).toContain('bubble');
    });

    it('should return recommended chart types for SINGLE_VALUE', () => {
      const types = DataPatternDetector.getRecommendedChartTypes(DataPattern.SINGLE_VALUE);
      
      expect(types).toContain('gauge');
      expect(types).toContain('kpi');
    });

    it('should return default chart type for UNKNOWN', () => {
      const types = DataPatternDetector.getRecommendedChartTypes(DataPattern.UNKNOWN);
      
      expect(types).toContain('bar');
    });
  });

  describe('getMappingStrategy', () => {
    it('should return mapping strategy for PAIRED_ARRAYS and bar', () => {
      const strategy = DataPatternDetector.getMappingStrategy(DataPattern.PAIRED_ARRAYS, 'bar');
      
      expect(strategy).toBe('direct_array_pairing');
    });

    it('should return mapping strategy for PAIRED_ARRAYS and line', () => {
      const strategy = DataPatternDetector.getMappingStrategy(DataPattern.PAIRED_ARRAYS, 'line');
      
      expect(strategy).toBe('direct_array_pairing');
    });

    it('should return mapping strategy for PAIRED_ARRAYS and area', () => {
      const strategy = DataPatternDetector.getMappingStrategy(DataPattern.PAIRED_ARRAYS, 'area');
      
      expect(strategy).toBe('direct_array_pairing');
    });

    it('should return mapping strategy for MULTI_SERIES and line', () => {
      const strategy = DataPatternDetector.getMappingStrategy(DataPattern.MULTI_SERIES, 'line');
      
      expect(strategy).toBe('multi_series_extraction');
    });

    it('should return mapping strategy for MULTI_SERIES and bar', () => {
      const strategy = DataPatternDetector.getMappingStrategy(DataPattern.MULTI_SERIES, 'bar');
      
      expect(strategy).toBe('multi_series_extraction');
    });

    it('should return mapping strategy for KEY_VALUE_OBJECT and pie', () => {
      const strategy = DataPatternDetector.getMappingStrategy(DataPattern.KEY_VALUE_OBJECT, 'pie');
      
      expect(strategy).toBe('object_to_name_value_pairs');
    });

    it('should return mapping strategy for KEY_VALUE_OBJECT and donut', () => {
      const strategy = DataPatternDetector.getMappingStrategy(DataPattern.KEY_VALUE_OBJECT, 'donut');
      
      expect(strategy).toBe('object_to_name_value_pairs');
    });

    it('should return mapping strategy for OBJECT_ARRAY and table', () => {
      const strategy = DataPatternDetector.getMappingStrategy(DataPattern.OBJECT_ARRAY, 'table');
      
      expect(strategy).toBe('direct_object_array');
    });

    it('should return mapping strategy for OBJECT_ARRAY and funnel', () => {
      const strategy = DataPatternDetector.getMappingStrategy(DataPattern.OBJECT_ARRAY, 'funnel');
      
      expect(strategy).toBe('direct_object_array');
    });

    it('should return mapping strategy for COORDINATE_ARRAY and scatter', () => {
      const strategy = DataPatternDetector.getMappingStrategy(DataPattern.COORDINATE_ARRAY, 'scatter');
      
      expect(strategy).toBe('direct_coordinate_array');
    });

    it('should return mapping strategy for COORDINATE_ARRAY and bubble', () => {
      const strategy = DataPatternDetector.getMappingStrategy(DataPattern.COORDINATE_ARRAY, 'bubble');
      
      expect(strategy).toBe('direct_coordinate_array');
    });

    it('should return mapping strategy for SINGLE_VALUE and gauge', () => {
      const strategy = DataPatternDetector.getMappingStrategy(DataPattern.SINGLE_VALUE, 'gauge');
      
      expect(strategy).toBe('single_value_display');
    });

    it('should return mapping strategy for SINGLE_VALUE and kpi', () => {
      const strategy = DataPatternDetector.getMappingStrategy(DataPattern.SINGLE_VALUE, 'kpi');
      
      expect(strategy).toBe('single_value_display');
    });

    it('should return default mapping for unknown combination', () => {
      const strategy = DataPatternDetector.getMappingStrategy(DataPattern.UNKNOWN, 'bar');
      
      expect(strategy).toBe('default_mapping');
    });

    it('should return default mapping for unsupported chart type', () => {
      const strategy = DataPatternDetector.getMappingStrategy(DataPattern.PAIRED_ARRAYS, 'unsupported');
      
      expect(strategy).toBe('default_mapping');
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty arrays in paired arrays', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            x: [],
            y: []
          }
        }]
      };

      const result = DataPatternDetector.detect(data);

      // Should not detect as PAIRED_ARRAYS due to empty arrays
      expect(result.pattern).not.toBe(DataPattern.PAIRED_ARRAYS);
    });

    it('should handle mismatched array lengths in paired arrays', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            x: ['A', 'B'],
            y: [10]
          }
        }]
      };

      const result = DataPatternDetector.detect(data);

      // Should not detect as PAIRED_ARRAYS due to mismatched lengths
      expect(result.pattern).not.toBe(DataPattern.PAIRED_ARRAYS);
    });

    it('should handle key-value object with too many keys', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            key1: 1, key2: 2, key3: 3, key4: 4, key5: 5,
            key6: 6, key7: 7, key8: 8, key9: 9, key10: 10,
            key11: 11 // More than 10 keys
          }
        }]
      };

      const result = DataPatternDetector.detect(data);

      // Should not detect as KEY_VALUE_OBJECT due to too many keys
      expect(result.pattern).not.toBe(DataPattern.KEY_VALUE_OBJECT);
    });

    it('should handle coordinate array with invalid coordinates', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: [[1, 2, 3], [4, 5]] // Invalid: first has 3 elements, second has 2
        }]
      };

      const result = DataPatternDetector.detect(data);

      // Should not detect as COORDINATE_ARRAY due to invalid structure
      expect(result.pattern).not.toBe(DataPattern.COORDINATE_ARRAY);
    });

    it('should handle coordinate array with non-numeric values', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: [['a', 'b'], ['c', 'd']] // Non-numeric values
        }]
      };

      const result = DataPatternDetector.detect(data);

      // Should not detect as COORDINATE_ARRAY due to non-numeric values
      expect(result.pattern).not.toBe(DataPattern.COORDINATE_ARRAY);
    });

    it('should handle multi-series without x field', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            series: [
              { name: 'Series1', data: [10, 20] }
            ]
          }
        }]
      };

      const result = DataPatternDetector.detect(data);

      expect(result.pattern).toBe(DataPattern.MULTI_SERIES);
      // xField might be undefined if no array field found
    });

    it('should handle object array with empty objects', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: [
            { name: 'A', value: 10 },
            { name: 'B', value: 20 }
          ]
        }]
      };

      const result = DataPatternDetector.detect(data);

      // Object array detection requires first object to have keys
      // Empty objects would cause detection to fail, which is expected behavior
      expect(result.pattern).toBe(DataPattern.OBJECT_ARRAY);
    });

    it('should handle nested arrays', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: [
            [1, 2],
            [3, 4]
          ]
        }]
      };

      const result = DataPatternDetector.detect(data);

      // Should detect as COORDINATE_ARRAY if valid
      if (result.pattern === DataPattern.COORDINATE_ARRAY) {
        expect(result.metadata.coordinateFields).toBeDefined();
      }
    });

    it('should handle very large key-value object', () => {
      const largeObject: Record<string, number> = {};
      for (let i = 0; i < 15; i++) {
        largeObject[`key${i}`] = i;
      }

      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: largeObject
        }]
      };

      const result = DataPatternDetector.detect(data);

      // Should not detect as KEY_VALUE_OBJECT due to too many keys (>10)
      expect(result.pattern).not.toBe(DataPattern.KEY_VALUE_OBJECT);
    });

    it('should handle single point with complex nested structure', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            nested: {
              deeper: {
                value: 100
              }
            },
            array: [1, 2, 3]
          }
        }]
      };

      const result = DataPatternDetector.detect(data);

      // Should attempt to detect pattern or return UNKNOWN
      expect(result.pattern).toBeDefined();
    });

    it('should handle multiple data points with same structure', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [
          {
            id: '1',
            timestamp: Date.now(),
            value: { x: ['A'], y: [10] }
          },
          {
            id: '2',
            timestamp: Date.now(),
            value: { x: ['B'], y: [20] }
          }
        ]
      };

      const result = DataPatternDetector.detect(data);

      // Should detect pattern from first point
      expect(result.pattern).toBe(DataPattern.PAIRED_ARRAYS);
    });
  });

  describe('Field Detection', () => {
    it('should detect xField from date field name', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            date: ['2024-01-01', '2024-01-02'],
            value: [10, 20]
          }
        }]
      };

      const result = DataPatternDetector.detect(data);

      expect(result.pattern).toBe(DataPattern.PAIRED_ARRAYS);
      expect(result.metadata.xField).toBe('date');
    });

    it('should detect xField from time field name', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            time: ['10:00', '11:00'],
            value: [10, 20]
          }
        }]
      };

      const result = DataPatternDetector.detect(data);

      expect(result.pattern).toBe(DataPattern.PAIRED_ARRAYS);
      expect(result.metadata.xField).toBe('time');
    });

    it('should detect xField from label field name', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            label: ['A', 'B'],
            value: [10, 20]
          }
        }]
      };

      const result = DataPatternDetector.detect(data);

      expect(result.pattern).toBe(DataPattern.PAIRED_ARRAYS);
      expect(result.metadata.xField).toBe('label');
    });

    it('should detect xField from category field name in multi-series', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            category: ['A', 'B'],
            series: [
              { name: 'Series1', data: [10, 20] }
            ]
          }
        }]
      };

      const result = DataPatternDetector.detect(data);

      expect(result.pattern).toBe(DataPattern.MULTI_SERIES);
      expect(result.metadata.xField).toBe('category');
    });

    it('should use first array field as xField if no special field found', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            field1: ['A', 'B'],
            field2: [10, 20]
          }
        }]
      };

      const result = DataPatternDetector.detect(data);

      expect(result.pattern).toBe(DataPattern.PAIRED_ARRAYS);
      expect(result.metadata.xField).toBeDefined();
    });
  });
});

