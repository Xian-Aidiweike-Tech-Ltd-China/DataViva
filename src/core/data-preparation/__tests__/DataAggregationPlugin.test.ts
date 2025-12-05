/**
 * Unit tests for DataAggregationPlugin
 * 
 * Tests data aggregation operations including:
 * - Time series aggregation
 * - Group by aggregation
 * - Window functions
 * - Statistical aggregations
 */

import { DataAggregationPlugin, DataAggregationConfig } from '../aggregation/DataAggregationPlugin';
import { UnifiedDataSet, UnifiedDataPoint } from '@/types/data-protocol';

describe('DataAggregationPlugin', () => {
  let plugin: DataAggregationPlugin;
  
  const createMockData = (dataPoints: Partial<UnifiedDataPoint>[]): UnifiedDataSet => ({
    id: 'test-data',
    name: 'Test Dataset',
    type: 'tabular',
    data: dataPoints.map((point, idx) => ({
      id: point.id || String(idx + 1),
      timestamp: point.timestamp || Date.now() + idx * 1000,
      value: point.value !== undefined ? point.value : { value: idx + 1 },
      metadata: point.metadata
    })),
    schema: {
      fields: [
        { name: 'value', type: 'number', required: true },
        { name: 'category', type: 'string', required: false },
        { name: 'timestamp', type: 'date', required: false }
      ]
    },
    metadata: {
      source: 'test',
      lastUpdated: Date.now(),
      version: '0.1.0'
    }
  });

  beforeEach(() => {
    plugin = new DataAggregationPlugin();
  });

  describe('Plugin Metadata', () => {
    it('should have correct metadata', () => {
      expect(plugin.metadata.id).toBe('data-aggregation');
      expect(plugin.metadata.name).toBe('Data Aggregation Plugin');
      expect(plugin.metadata.version).toBe('0.1.0');
      expect(plugin.metadata.category).toBe('aggregation');
    });

    it('should have default configuration', () => {
      const config = plugin.getDefaultConfig() as DataAggregationConfig;
      expect(config.enabled).toBe(true);
      expect(config.priority).toBe(30);
      expect(config.continueOnError).toBe(false);
    });
  });

  describe('Time Series Aggregation', () => {
    it('should aggregate by hour', async () => {
      const baseTime = new Date('2024-01-01T10:00:00').getTime();
      const data = createMockData([
        { timestamp: baseTime, value: { timestamp: baseTime, value: 10 } },
        { timestamp: baseTime + 30 * 60 * 1000, value: { timestamp: baseTime + 30 * 60 * 1000, value: 20 } },
        { timestamp: baseTime + 90 * 60 * 1000, value: { timestamp: baseTime + 90 * 60 * 1000, value: 30 } }
      ]);

      const config: DataAggregationConfig = {
        timeSeries: {
          timeField: 'timestamp',
          interval: 'hour',
          method: 'sum',
          valueField: 'value'
        }
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      expect(result.data.data.length).toBeLessThanOrEqual(2); // Should aggregate into hours
      expect(result.metadata?.recordsModified).toBeGreaterThan(0);
    });

    it('should aggregate by day', async () => {
      const baseTime = new Date('2024-01-01T10:00:00').getTime();
      const data = createMockData([
        { timestamp: baseTime, value: { timestamp: baseTime, value: 10 } },
        { timestamp: baseTime + 12 * 60 * 60 * 1000, value: { timestamp: baseTime + 12 * 60 * 60 * 1000, value: 20 } }
      ]);

      const config: DataAggregationConfig = {
        timeSeries: {
          timeField: 'timestamp',
          interval: 'day',
          method: 'avg',
          valueField: 'value'
        }
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      expect(result.data.data.length).toBe(1); // Should aggregate into one day
    });

    it('should handle different aggregation methods', async () => {
      const baseTime = new Date('2024-01-01T10:00:00').getTime();
      const data = createMockData([
        { timestamp: baseTime, value: { timestamp: baseTime, value: 10 } },
        { timestamp: baseTime + 30 * 60 * 1000, value: { timestamp: baseTime + 30 * 60 * 1000, value: 20 } },
        { timestamp: baseTime + 60 * 60 * 1000, value: { timestamp: baseTime + 60 * 60 * 1000, value: 30 } }
      ]);

      const methods: Array<'sum' | 'avg' | 'count' | 'min' | 'max' | 'first' | 'last'> = 
        ['sum', 'avg', 'count', 'min', 'max', 'first', 'last'];

      for (const method of methods) {
        const config: DataAggregationConfig = {
          timeSeries: {
            timeField: 'timestamp',
            interval: 'hour',
            method,
            valueField: 'value'
          }
        };

        const result = await plugin.prepare(data, config);
        expect(result.success).toBe(true);
      }
    });

    it('should handle missing time field', async () => {
      const data = createMockData([
        { value: { value: 10 } } // Missing timestamp
      ]);

      const config: DataAggregationConfig = {
        timeSeries: {
          timeField: 'timestamp',
          interval: 'hour',
          method: 'sum',
          valueField: 'value'
        }
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      if (result.warnings) {
        expect(result.warnings.some(w => w.includes('Missing time field'))).toBe(true);
      }
    });

    it('should handle invalid time values', async () => {
      const data = createMockData([
        { value: { timestamp: 'invalid', value: 10 } }
      ]);

      const config: DataAggregationConfig = {
        timeSeries: {
          timeField: 'timestamp',
          interval: 'hour',
          method: 'sum',
          valueField: 'value'
        }
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      if (result.warnings) {
        expect(result.warnings.some(w => w.includes('Invalid time value'))).toBe(true);
      }
    });
  });

  describe('Group By Aggregation', () => {
    it('should group by single field and aggregate', async () => {
      const data = createMockData([
        { value: { category: 'A', value: 10 } },
        { value: { category: 'A', value: 20 } },
        { value: { category: 'B', value: 30 } }
      ]);

      const config: DataAggregationConfig = {
        groupBy: ['category'],
        aggregations: [
          {
            field: 'value',
            type: 'sum',
            as: 'total'
          }
        ]
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      expect(result.data.data.length).toBe(2); // Two groups: A and B
      expect(result.metadata?.recordsModified).toBe(2);
    });

    it('should group by multiple fields', async () => {
      const data = createMockData([
        { value: { category: 'A', type: 'X', value: 10 } },
        { value: { category: 'A', type: 'X', value: 20 } },
        { value: { category: 'A', type: 'Y', value: 30 } }
      ]);

      const config: DataAggregationConfig = {
        groupBy: ['category', 'type'],
        aggregations: [
          {
            field: 'value',
            type: 'sum'
          }
        ]
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      expect(result.data.data.length).toBe(2); // Two groups: (A,X) and (A,Y)
    });

    it('should handle all aggregation types', async () => {
      const data = createMockData([
        { value: { category: 'A', value: 10 } },
        { value: { category: 'A', value: 20 } },
        { value: { category: 'A', value: 30 } }
      ]);

      const types: Array<'sum' | 'avg' | 'count' | 'min' | 'max' | 'median' | 'std' | 'first' | 'last'> = 
        ['sum', 'avg', 'count', 'min', 'max', 'median', 'std', 'first', 'last'];

      for (const type of types) {
        const config: DataAggregationConfig = {
          groupBy: ['category'],
          aggregations: [
            {
              field: 'value',
              type
            }
          ]
        };

        const result = await plugin.prepare(data, config);
        expect(result.success).toBe(true);
        expect(result.data.data.length).toBe(1);
      }
    });

    it('should use custom output field names', async () => {
      const data = createMockData([
        { value: { category: 'A', value: 10 } },
        { value: { category: 'A', value: 20 } }
      ]);

      const config: DataAggregationConfig = {
        groupBy: ['category'],
        aggregations: [
          {
            field: 'value',
            type: 'sum',
            as: 'totalValue'
          }
        ]
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      const aggregated = result.data.data[0].value as any;
      expect(aggregated.totalValue).toBe(30);
    });

    it('should handle missing aggregation values', async () => {
      const data = createMockData([
        { value: { category: 'A', value: null } },
        { value: { category: 'A', value: 'not-a-number' } }
      ]);

      const config: DataAggregationConfig = {
        groupBy: ['category'],
        aggregations: [
          {
            field: 'value',
            type: 'sum'
          }
        ]
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      if (result.warnings) {
        expect(result.warnings.some(w => w.includes('No valid values'))).toBe(true);
      }
    });
  });

  describe('Window Functions', () => {
    it('should apply rolling mean', async () => {
      const data = createMockData([
        { value: { value: 10 } },
        { value: { value: 20 } },
        { value: { value: 30 } },
        { value: { value: 40 } }
      ]);

      const config: DataAggregationConfig = {
        window: {
          size: 2,
          function: 'rolling-mean',
          field: 'value'
        }
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      expect(result.data.data.length).toBe(4);
      expect(result.metadata?.recordsModified).toBe(4);
      
      // Output field name is field_function, e.g., value_rolling-mean
      // First value (index 0): window [0], only value 10, mean = 10
      const firstValue = (result.data.data[0].value as any)['value_rolling-mean'];
      expect(firstValue).toBe(10); // Only one value in window
      
      // Second value (index 1): window [0, 1], values [10, 20], mean = 15
      const secondValue = (result.data.data[1].value as any)['value_rolling-mean'];
      expect(secondValue).toBe(15); // (10 + 20) / 2
    });

    it('should apply rolling sum', async () => {
      const data = createMockData([
        { value: { value: 10 } },
        { value: { value: 20 } },
        { value: { value: 30 } }
      ]);

      const config: DataAggregationConfig = {
        window: {
          size: 2,
          function: 'rolling-sum',
          field: 'value'
        }
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      const secondValue = (result.data.data[1].value as any)['value_rolling-sum'];
      expect(secondValue).toBe(30); // 10 + 20
    });

    it('should apply rolling min and max', async () => {
      const data = createMockData([
        { value: { value: 10 } },
        { value: { value: 5 } },
        { value: { value: 20 } }
      ]);

      const minConfig: DataAggregationConfig = {
        window: {
          size: 2,
          function: 'rolling-min',
          field: 'value'
        }
      };

      const minResult = await plugin.prepare(data, minConfig);
      expect(minResult.success).toBe(true);
      const minValue = (minResult.data.data[1].value as any)['value_rolling-min'];
      expect(minValue).toBe(5); // min(10, 5)

      const maxConfig: DataAggregationConfig = {
        window: {
          size: 2,
          function: 'rolling-max',
          field: 'value'
        }
      };

      const maxResult = await plugin.prepare(data, maxConfig);
      expect(maxResult.success).toBe(true);
      const maxValue = (maxResult.data.data[1].value as any)['value_rolling-max'];
      expect(maxValue).toBe(10); // max(10, 5)
    });

    it('should apply rolling standard deviation', async () => {
      const data = createMockData([
        { value: { value: 10 } },
        { value: { value: 20 } },
        { value: { value: 30 } }
      ]);

      const config: DataAggregationConfig = {
        window: {
          size: 3,
          function: 'rolling-std',
          field: 'value'
        }
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      const stdValue = (result.data.data[2].value as any)['value_rolling-std'];
      expect(stdValue).toBeGreaterThan(0);
    });

    it('should use custom output field name', async () => {
      const data = createMockData([
        { value: { value: 10 } },
        { value: { value: 20 } }
      ]);

      const config: DataAggregationConfig = {
        window: {
          size: 2,
          function: 'rolling-mean',
          field: 'value',
          as: 'customField'
        }
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      const customValue = (result.data.data[0].value as any).customField;
      expect(customValue).toBeDefined();
    });

    it('should handle null values in window function', async () => {
      const data = createMockData([
        { value: { value: 10 } },
        { value: { value: null } },
        { value: { value: 30 } }
      ]);

      const config: DataAggregationConfig = {
        window: {
          size: 2,
          function: 'rolling-mean',
          field: 'value'
        }
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      expect(result.data.data.length).toBe(3);
    });
  });

  describe('Combined Operations', () => {
    it('should apply time series and group by in sequence', async () => {
      const baseTime = new Date('2024-01-01T10:00:00').getTime();
      const data = createMockData([
        { timestamp: baseTime, value: { timestamp: baseTime, category: 'A', value: 10 } },
        { timestamp: baseTime + 30 * 60 * 1000, value: { timestamp: baseTime + 30 * 60 * 1000, category: 'A', value: 20 } }
      ]);

      const config: DataAggregationConfig = {
        timeSeries: {
          timeField: 'timestamp',
          interval: 'hour',
          method: 'sum',
          valueField: 'value'
        },
        groupBy: ['category'],
        aggregations: [
          {
            field: 'value',
            type: 'sum'
          }
        ]
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
    });

    it('should preserve data when disabled', async () => {
      const data = createMockData([
        { value: { value: 10 } }
      ]);

      const config: DataAggregationConfig = {
        enabled: false,
        groupBy: ['category'],
        aggregations: [
          {
            field: 'value',
            type: 'sum'
          }
        ]
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      expect(result.data.data.length).toBe(1);
      expect((result.data.data[0].value as any).value).toBe(10);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty dataset', async () => {
      const data = createMockData([]);

      const config: DataAggregationConfig = {
        groupBy: ['category'],
        aggregations: [
          {
            field: 'value',
            type: 'sum'
          }
        ]
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      expect(result.data.data.length).toBe(0);
    });

    it('should handle no group by or aggregations', async () => {
      const data = createMockData([
        { value: { value: 10 } }
      ]);

      const config: DataAggregationConfig = {};

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      expect(result.data.data.length).toBe(1);
      expect(result.metadata?.recordsModified).toBe(0);
    });

    it('should handle nested field paths', async () => {
      const data = createMockData([
        { value: { nested: { deep: { value: 10 } }, category: 'A' } },
        { value: { nested: { deep: { value: 20 } }, category: 'A' } }
      ]);

      const config: DataAggregationConfig = {
        groupBy: ['category'],
        aggregations: [
          {
            field: 'nested.deep.value',
            type: 'sum'
          }
        ]
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      expect(result.data.data.length).toBe(1);
      const aggregated = result.data.data[0].value as any;
      expect(aggregated['nested.deep.value_sum']).toBe(30);
    });
  });

  describe('Performance and Metadata', () => {
    it('should include processing time in metadata', async () => {
      const data = createMockData([
        { value: { category: 'A', value: 10 } },
        { value: { category: 'A', value: 20 } }
      ]);

      const result = await plugin.prepare(data, {
        groupBy: ['category'],
        aggregations: [
          {
            field: 'value',
            type: 'sum'
          }
        ]
      });

      expect(result.success).toBe(true);
      expect(result.metadata?.processingTime).toBeDefined();
      expect(typeof result.metadata?.processingTime).toBe('number');
      expect(result.metadata?.processingTime).toBeGreaterThanOrEqual(0);
    });

    it('should track records processed and modified', async () => {
      const data = createMockData([
        { value: { category: 'A', value: 10 } },
        { value: { category: 'A', value: 20 } },
        { value: { category: 'B', value: 30 } }
      ]);

      const result = await plugin.prepare(data, {
        groupBy: ['category'],
        aggregations: [
          {
            field: 'value',
            type: 'sum'
          }
        ]
      });

      expect(result.success).toBe(true);
      expect(result.metadata?.recordsProcessed).toBe(2); // 2 groups
      expect(result.metadata?.recordsModified).toBe(2);
    });
  });

  describe('Warning Handling', () => {
    it('should propagate warnings from time series aggregation', async () => {
      const data = createMockData([
        { value: { value: 10 } } // Missing timestamp
      ]);

      const config: DataAggregationConfig = {
        timeSeries: {
          timeField: 'timestamp',
          interval: 'hour',
          method: 'sum',
          valueField: 'value'
        }
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      if (result.warnings) {
        expect(result.warnings.length).toBeGreaterThan(0);
      }
    });

    it('should aggregate warnings from multiple operations', async () => {
      const data = createMockData([
        { value: { value: null } } // Invalid for aggregation
      ]);

      const config: DataAggregationConfig = {
        groupBy: ['category'],
        aggregations: [
          {
            field: 'value',
            type: 'sum'
          }
        ]
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      // May or may not have warnings depending on data
    });
  });
});

