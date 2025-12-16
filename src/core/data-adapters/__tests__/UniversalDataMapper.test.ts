/**
 * Unit tests for UniversalDataMapper
 * 
 * Tests universal data mapping operations including:
 * - Data pattern detection and strategy selection
 * - Mapping strategies for different patterns
 * - Field name resolution
 * - Result validation
 * - Fallback mechanisms
 * - Edge cases
 */

import { UniversalDataMapper, UniversalMappingOptions } from '@/plugins/presentation/echarts-plugin/src/adapters/UniversalDataMapper';
import { UnifiedDataSet } from '@/types/data-protocol';
import { DataPattern, DataPatternDetector } from '@/plugins/presentation/echarts-plugin/src/adapters/DataPatternDetector';

// Mock DataPatternDetector
jest.mock('@/plugins/presentation/echarts-plugin/src/adapters/DataPatternDetector', () => {
  const actual = jest.requireActual('@/plugins/presentation/echarts-plugin/src/adapters/DataPatternDetector');
  return {
    ...actual,
    DataPatternDetector: {
      ...actual.DataPatternDetector,
      detect: jest.fn()
    }
  };
});

describe('UniversalDataMapper', () => {
  let mockUnifiedData: UnifiedDataSet;

  beforeEach(() => {
    jest.clearAllMocks();

    mockUnifiedData = {
      id: 'test-data',
      name: 'Test Data',
      type: 'tabular',
      data: [
        {
          id: '1',
          timestamp: Date.now(),
          value: { name: 'A', value: 10, category: 'Cat1' }
        },
        {
          id: '2',
          timestamp: Date.now(),
          value: { name: 'B', value: 20, category: 'Cat2' }
        }
      ],
      schema: {
        fields: [
          { name: 'name', type: 'string', required: true },
          { name: 'value', type: 'number', required: true }
        ]
      },
      metadata: {
        source: 'test',
        lastUpdated: Date.now(),
        version: '1.0.0'
      }
    };
  });

  describe('mapData', () => {
    it('should map data with paired arrays pattern', () => {
      const pairedArrayData: UnifiedDataSet = {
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

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.PAIRED_ARRAYS,
        confidence: 0.9,
        metadata: {
          xField: 'x',
          yField: 'y'
        }
      });

      const options: UniversalMappingOptions = {
        chartType: 'bar'
      };

      const result = UniversalDataMapper.mapData(pairedArrayData, options);

      expect(result).toBeDefined();
      expect(result.series).toBeDefined();
      expect(result.xAxis).toBeDefined();
      expect(result.yAxis).toBeDefined();
      expect(result.metadata).toBeDefined();
      expect(result.metadata?.pattern).toBe(DataPattern.PAIRED_ARRAYS);
    });

    it('should map data with multi-series pattern', () => {
      const multiSeriesData: UnifiedDataSet = {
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

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.MULTI_SERIES,
        confidence: 0.9,
        metadata: {
          xField: 'x',
          seriesField: 'series'
        }
      });

      const options: UniversalMappingOptions = {
        chartType: 'line'
      };

      const result = UniversalDataMapper.mapData(multiSeriesData, options);

      expect(result).toBeDefined();
      expect(result.series).toBeDefined();
      expect(result.series?.length).toBeGreaterThan(0);
      expect(result.metadata?.pattern).toBe(DataPattern.MULTI_SERIES);
    });

    it('should map data with key-value object pattern', () => {
      const keyValueData: UnifiedDataSet = {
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

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.KEY_VALUE_OBJECT,
        confidence: 0.9,
        metadata: {
          objectKeys: ['equipment', 'maintenance', 'inspection']
        }
      });

      const options: UniversalMappingOptions = {
        chartType: 'pie'
      };

      const result = UniversalDataMapper.mapData(keyValueData, options);

      expect(result).toBeDefined();
      expect(result.series).toBeDefined();
      expect(result.series?.[0].type).toBe('pie');
      expect(result.metadata?.pattern).toBe(DataPattern.KEY_VALUE_OBJECT);
    });

    it('should map data with object array pattern', () => {
      const objectArrayData: UnifiedDataSet = {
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

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.OBJECT_ARRAY,
        confidence: 0.9,
        metadata: {
          nameField: 'name',
          valueField: 'value'
        }
      });

      const options: UniversalMappingOptions = {
        chartType: 'bar'
      };

      const result = UniversalDataMapper.mapData(objectArrayData, options);

      expect(result).toBeDefined();
      expect(result.series).toBeDefined();
      expect(result.metadata?.pattern).toBe(DataPattern.OBJECT_ARRAY);
    });

    it('should map data with coordinate array pattern', () => {
      const coordinateData: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: [[1, 2], [3, 4], [5, 6]]
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.COORDINATE_ARRAY,
        confidence: 0.9,
        metadata: {
          coordinateFields: ['x', 'y']
        }
      });

      const options: UniversalMappingOptions = {
        chartType: 'scatter'
      };

      const result = UniversalDataMapper.mapData(coordinateData, options);

      expect(result).toBeDefined();
      expect(result.series).toBeDefined();
      expect(result.series?.[0].type).toBe('scatter');
      expect(result.metadata?.pattern).toBe(DataPattern.COORDINATE_ARRAY);
    });

    it('should map data with single value pattern', () => {
      const singleValueData: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: 100
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.SINGLE_VALUE,
        confidence: 1.0,
        metadata: {}
      });

      const options: UniversalMappingOptions = {
        chartType: 'gauge'
      };

      const result = UniversalDataMapper.mapData(singleValueData, options);

      expect(result).toBeDefined();
      expect(result.series).toBeDefined();
      expect(result.metadata?.pattern).toBe(DataPattern.SINGLE_VALUE);
    });

    it('should handle mapping errors gracefully', () => {
      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.UNKNOWN,
        confidence: 0,
        metadata: {}
      });

      const invalidData: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: null as any
        }]
      };

      const options: UniversalMappingOptions = {
        chartType: 'bar'
      };

      const result = UniversalDataMapper.mapData(invalidData, options);

      expect(result).toBeDefined();
      expect(result.metadata).toBeDefined();
      expect(result.metadata?.mappingStrategy).toBe('error_fallback');
      expect(result.metadata?.warnings).toBeDefined();
    });

    it('should use options dataFormat when provided', () => {
      const pairedArrayData: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            category: ['A', 'B', 'C'],
            amount: [10, 20, 30]
          }
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.PAIRED_ARRAYS,
        confidence: 0.9,
        metadata: {
          xField: 'x',
          yField: 'y'
        }
      });

      const options: UniversalMappingOptions = {
        chartType: 'bar',
        dataFormat: {
          xField: 'category',
          yField: 'amount'
        }
      };

      const result = UniversalDataMapper.mapData(pairedArrayData, options);

      expect(result).toBeDefined();
      expect(result.xAxis?.data).toEqual(['A', 'B', 'C']);
      expect(result.series?.[0].data).toEqual([10, 20, 30]);
    });

    it('should merge options with result', () => {
      const pairedArrayData: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            x: ['A', 'B'],
            y: [10, 20]
          }
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.PAIRED_ARRAYS,
        confidence: 0.9,
        metadata: {
          xField: 'x',
          yField: 'y'
        }
      });

      const options: UniversalMappingOptions = {
        chartType: 'bar',
        xAxis: { name: 'Categories' },
        yAxis: { name: 'Values' },
        series: [{ name: 'Data Series' }]
      };

      const result = UniversalDataMapper.mapData(pairedArrayData, options);

      expect(result.xAxis?.name).toBe('Categories');
      expect(result.yAxis?.name).toBe('Values');
      expect(result.series?.[0].name).toBe('Data Series');
    });
  });

  describe('Mapping Strategies', () => {
    describe('Paired Arrays', () => {
      it('should map paired arrays to bar chart', () => {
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

        (DataPatternDetector.detect as jest.Mock).mockReturnValue({
          pattern: DataPattern.PAIRED_ARRAYS,
          confidence: 0.9,
          metadata: {
            xField: 'x',
            yField: 'y'
          }
        });

        const result = UniversalDataMapper.mapData(data, { chartType: 'bar' });

        expect(result.xAxis?.type).toBe('category');
        expect(result.yAxis?.type).toBe('value');
        expect(result.series?.[0].type).toBe('bar');
        expect(result.series?.[0].data).toEqual([10, 20, 30]);
      });

      it('should map paired arrays to line chart', () => {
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

        (DataPatternDetector.detect as jest.Mock).mockReturnValue({
          pattern: DataPattern.PAIRED_ARRAYS,
          confidence: 0.9,
          metadata: {
            xField: 'date',
            yField: 'value'
          }
        });

        const result = UniversalDataMapper.mapData(data, { chartType: 'line' });

        expect(result.series?.[0].type).toBe('line');
      });

      it('should map paired arrays to area chart', () => {
        const data: UnifiedDataSet = {
          ...mockUnifiedData,
          data: [{
            id: '1',
            timestamp: Date.now(),
            value: {
              x: ['A', 'B'],
              y: [10, 20]
            }
          }]
        };

        (DataPatternDetector.detect as jest.Mock).mockReturnValue({
          pattern: DataPattern.PAIRED_ARRAYS,
          confidence: 0.9,
          metadata: {
            xField: 'x',
            yField: 'y'
          }
        });

        const result = UniversalDataMapper.mapData(data, { chartType: 'area' });

        expect(result.series?.[0].type).toBe('area');
      });
    });

    describe('Multi-Series', () => {
      it('should map multi-series to line chart', () => {
        const data: UnifiedDataSet = {
          ...mockUnifiedData,
          data: [{
            id: '1',
            timestamp: Date.now(),
            value: {
              x: ['Jan', 'Feb'],
              series: [
                { name: 'Series1', data: [10, 20] },
                { name: 'Series2', data: [15, 25] }
              ]
            }
          }]
        };

        (DataPatternDetector.detect as jest.Mock).mockReturnValue({
          pattern: DataPattern.MULTI_SERIES,
          confidence: 0.9,
          metadata: {
            xField: 'x',
            seriesField: 'series'
          }
        });

        const result = UniversalDataMapper.mapData(data, { chartType: 'line' });

        expect(result.series?.length).toBe(2);
        expect(result.series?.[0].type).toBe('line');
        expect(result.series?.[0].name).toBe('Series1');
      });

      it('should map multi-series to bar chart', () => {
        const data: UnifiedDataSet = {
          ...mockUnifiedData,
          data: [{
            id: '1',
            timestamp: Date.now(),
            value: {
              x: ['Jan', 'Feb'],
              series: [
                { name: 'Series1', data: [10, 20] }
              ]
            }
          }]
        };

        (DataPatternDetector.detect as jest.Mock).mockReturnValue({
          pattern: DataPattern.MULTI_SERIES,
          confidence: 0.9,
          metadata: {
            xField: 'x',
            seriesField: 'series'
          }
        });

        const result = UniversalDataMapper.mapData(data, { chartType: 'bar' });

        expect(result.series?.[0].type).toBe('bar');
      });
    });

    describe('Key-Value Object', () => {
      it('should map key-value object to pie chart', () => {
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

        (DataPatternDetector.detect as jest.Mock).mockReturnValue({
          pattern: DataPattern.KEY_VALUE_OBJECT,
          confidence: 0.9,
          metadata: {}
        });

        const result = UniversalDataMapper.mapData(data, { chartType: 'pie' });

        expect(result.series?.[0].type).toBe('pie');
        expect(result.series?.[0].data?.length).toBe(3);
        expect(result.series?.[0].data?.some((d: any) => d.name === 'equipment')).toBe(true);
      });
    });

    describe('Object Array', () => {
      it('should map object array to table', () => {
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

        (DataPatternDetector.detect as jest.Mock).mockReturnValue({
          pattern: DataPattern.OBJECT_ARRAY,
          confidence: 0.9,
          metadata: {}
        });

        const result = UniversalDataMapper.mapData(data, { chartType: 'table' });

        expect(result.data).toBeDefined();
        expect(Array.isArray(result.data)).toBe(true);
      });

      it('should map object array to funnel chart', () => {
        const data: UnifiedDataSet = {
          ...mockUnifiedData,
          data: [{
            id: '1',
            timestamp: Date.now(),
            value: [
              { name: 'Step1', value: 100 },
              { name: 'Step2', value: 80 },
              { name: 'Step3', value: 60 }
            ]
          }]
        };

        (DataPatternDetector.detect as jest.Mock).mockReturnValue({
          pattern: DataPattern.OBJECT_ARRAY,
          confidence: 0.9,
          metadata: {
            nameField: 'name',
            valueField: 'value'
          }
        });

        const result = UniversalDataMapper.mapData(data, { chartType: 'funnel' });

        expect(result.series?.[0].type).toBe('funnel');
        expect(result.series?.[0].data?.length).toBe(3);
      });

      it('should map object array to pie chart', () => {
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

        (DataPatternDetector.detect as jest.Mock).mockReturnValue({
          pattern: DataPattern.OBJECT_ARRAY,
          confidence: 0.9,
          metadata: {
            nameField: 'name',
            valueField: 'value'
          }
        });

        const result = UniversalDataMapper.mapData(data, { chartType: 'pie' });

        expect(result.series?.[0].type).toBe('pie');
        expect(result.series?.[0].data?.length).toBe(2);
      });

      it('should map object array to bar chart', () => {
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

        (DataPatternDetector.detect as jest.Mock).mockReturnValue({
          pattern: DataPattern.OBJECT_ARRAY,
          confidence: 0.9,
          metadata: {
            nameField: 'name',
            valueField: 'value'
          }
        });

        const result = UniversalDataMapper.mapData(data, { chartType: 'bar' });

        expect(result.series?.[0].type).toBe('bar');
        expect(result.xAxis?.data).toEqual(['A', 'B']);
        expect(result.series?.[0].data).toEqual([10, 20]);
      });

      it('should map object array to scatter chart', () => {
        const data: UnifiedDataSet = {
          ...mockUnifiedData,
          data: [{
            id: '1',
            timestamp: Date.now(),
            value: [
              { x: 1, y: 2 },
              { x: 3, y: 4 }
            ]
          }]
        };

        (DataPatternDetector.detect as jest.Mock).mockReturnValue({
          pattern: DataPattern.OBJECT_ARRAY,
          confidence: 0.9,
          metadata: {
            xField: 'x',
            yField: 'y'
          }
        });

        const result = UniversalDataMapper.mapData(data, { chartType: 'scatter' });

        expect(result.series?.[0].type).toBe('scatter');
        expect(result.series?.[0].data).toEqual([[1, 2], [3, 4]]);
      });
    });

    describe('Coordinate Array', () => {
      it('should map coordinate array to scatter chart', () => {
        const data: UnifiedDataSet = {
          ...mockUnifiedData,
          data: [{
            id: '1',
            timestamp: Date.now(),
            value: [[1, 2], [3, 4], [5, 6]]
          }]
        };

        (DataPatternDetector.detect as jest.Mock).mockReturnValue({
          pattern: DataPattern.COORDINATE_ARRAY,
          confidence: 0.9,
          metadata: {}
        });

        const result = UniversalDataMapper.mapData(data, { chartType: 'scatter' });

        expect(result.series?.[0].type).toBe('scatter');
        expect(result.series?.[0].data).toEqual([[1, 2], [3, 4], [5, 6]]);
      });
    });

    describe('Single Value', () => {
      it('should map single value to gauge', () => {
        const data: UnifiedDataSet = {
          ...mockUnifiedData,
          data: [{
            id: '1',
            timestamp: Date.now(),
            value: 75
          }]
        };

        (DataPatternDetector.detect as jest.Mock).mockReturnValue({
          pattern: DataPattern.SINGLE_VALUE,
          confidence: 1.0,
          metadata: {}
        });

        const result = UniversalDataMapper.mapData(data, { chartType: 'gauge' });

        expect(result.series?.[0].type).toBe('gauge');
        expect(result.series?.[0].data?.[0].value).toBe(75);
      });

      it('should map single value to KPI', () => {
        const data: UnifiedDataSet = {
          ...mockUnifiedData,
          data: [{
            id: '1',
            timestamp: Date.now(),
            value: 100
          }]
        };

        (DataPatternDetector.detect as jest.Mock).mockReturnValue({
          pattern: DataPattern.SINGLE_VALUE,
          confidence: 1.0,
          metadata: {}
        });

        const result = UniversalDataMapper.mapData(data, { chartType: 'kpi' });

        expect(result.series?.[0].type).toBe('kpi');
        expect(result.series?.[0].data?.[0].value).toBe(100);
      });
    });
  });

  describe('Universal Fallback', () => {
    it('should use fallback for unknown pattern', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: { unknown: 'structure' }
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.UNKNOWN,
        confidence: 0,
        metadata: {}
      });

      const result = UniversalDataMapper.mapData(data, { chartType: 'bar' });

      expect(result).toBeDefined();
      expect(result.metadata?.mappingStrategy).toBe('universal_fallback');
    });

    it('should handle array of primitives in fallback', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: [10, 20, 30]
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.UNKNOWN,
        confidence: 0,
        metadata: {}
      });

      const result = UniversalDataMapper.mapData(data, { chartType: 'line' });

      expect(result).toBeDefined();
      expect(result.series?.[0].type).toBe('line');
      expect(result.series?.[0].data).toEqual([10, 20, 30]);
    });

    it('should handle object with numeric values in fallback', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            a: 10,
            b: 20,
            c: 30
          }
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.UNKNOWN,
        confidence: 0,
        metadata: {}
      });

      const result = UniversalDataMapper.mapData(data, { chartType: 'pie' });

      expect(result).toBeDefined();
      if (result.series?.[0]) {
        expect(result.series[0].type).toBe('pie');
      }
    });
  });

  describe('Result Validation', () => {
    it('should validate result quality', () => {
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

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.PAIRED_ARRAYS,
        confidence: 0.9,
        metadata: {
          xField: 'x',
          yField: 'y'
        }
      });

      const result = UniversalDataMapper.mapData(data, { chartType: 'bar' });

      expect(result.metadata?.dataQuality).toBeDefined();
      expect(['excellent', 'good', 'fair', 'poor']).toContain(result.metadata?.dataQuality);
    });

    it('should include warnings for poor quality data', () => {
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

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.PAIRED_ARRAYS,
        confidence: 0.9,
        metadata: {
          xField: 'x',
          yField: 'y'
        }
      });

      const result = UniversalDataMapper.mapData(data, { chartType: 'bar' });

      expect(result.metadata?.warnings).toBeDefined();
      expect(Array.isArray(result.metadata?.warnings)).toBe(true);
    });

    it('should include suggestions when warnings exist', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {}
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.UNKNOWN,
        confidence: 0,
        metadata: {}
      });

      const result = UniversalDataMapper.mapData(data, { chartType: 'bar' });

      if (result.metadata?.warnings && result.metadata.warnings.length > 0) {
        expect(result.metadata?.suggestions).toBeDefined();
        expect(Array.isArray(result.metadata?.suggestions)).toBe(true);
      }
    });
  });

  describe('Field Name Resolution', () => {
    it('should prioritize options dataFormat over detection metadata', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            category: ['A', 'B'],
            amount: [10, 20]
          }
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.PAIRED_ARRAYS,
        confidence: 0.9,
        metadata: {
          xField: 'x',
          yField: 'y'
        }
      });

      const options: UniversalMappingOptions = {
        chartType: 'bar',
        dataFormat: {
          xField: 'category',
          yField: 'amount'
        }
      };

      const result = UniversalDataMapper.mapData(data, options);

      expect(result.xAxis?.data).toEqual(['A', 'B']);
      expect(result.series?.[0].data).toEqual([10, 20]);
    });

    it('should use detection metadata when options not provided', () => {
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

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.PAIRED_ARRAYS,
        confidence: 0.9,
        metadata: {
          xField: 'date',
          yField: 'value'
        }
      });

      const result = UniversalDataMapper.mapData(data, { chartType: 'bar' });

      expect(result.xAxis?.data).toEqual(['2024-01-01', '2024-01-02']);
      expect(result.series?.[0].data).toEqual([10, 20]);
    });

    it('should use default field names when neither provided', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            x: ['A', 'B'],
            y: [10, 20]
          }
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.PAIRED_ARRAYS,
        confidence: 0.9,
        metadata: {}
      });

      const result = UniversalDataMapper.mapData(data, { chartType: 'bar' });

      // Should still work with default field names
      expect(result).toBeDefined();
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty data', () => {
      const emptyData: UnifiedDataSet = {
        ...mockUnifiedData,
        data: []
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.UNKNOWN,
        confidence: 0,
        metadata: {}
      });

      const result = UniversalDataMapper.mapData(emptyData, { chartType: 'bar' });

      expect(result).toBeDefined();
      expect(result.metadata).toBeDefined();
    });

    it('should handle null values', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            x: ['A', 'B'],
            y: [10, null as any]
          }
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.PAIRED_ARRAYS,
        confidence: 0.9,
        metadata: {
          xField: 'x',
          yField: 'y'
        }
      });

      const result = UniversalDataMapper.mapData(data, { chartType: 'bar' });

      expect(result).toBeDefined();
    });

    it('should handle undefined values', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            x: ['A', 'B'],
            y: [10, undefined as any]
          }
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.PAIRED_ARRAYS,
        confidence: 0.9,
        metadata: {
          xField: 'x',
          yField: 'y'
        }
      });

      const result = UniversalDataMapper.mapData(data, { chartType: 'bar' });

      expect(result).toBeDefined();
    });

    it('should handle missing fields in object array', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: [
            { name: 'A' }, // missing value
            { value: 20 }  // missing name
          ]
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.OBJECT_ARRAY,
        confidence: 0.9,
        metadata: {
          nameField: 'name',
          valueField: 'value'
        }
      });

      const result = UniversalDataMapper.mapData(data, { chartType: 'bar' });

      expect(result).toBeDefined();
    });

    it('should handle very large datasets', () => {
      const largeData: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            x: Array.from({ length: 1000 }, (_, i) => `Item${i}`),
            y: Array.from({ length: 1000 }, (_, i) => i * 10)
          }
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.PAIRED_ARRAYS,
        confidence: 0.9,
        metadata: {
          xField: 'x',
          yField: 'y'
        }
      });

      const result = UniversalDataMapper.mapData(largeData, { chartType: 'bar' });

      expect(result).toBeDefined();
      expect(result.xAxis?.data?.length).toBe(1000);
      expect(result.series?.[0].data?.length).toBe(1000);
    });

    it('should handle nested objects', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            info: {
              categories: ['A', 'B'],
              values: [10, 20]
            }
          }
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.UNKNOWN,
        confidence: 0,
        metadata: {}
      });

      const result = UniversalDataMapper.mapData(data, { chartType: 'bar' });

      expect(result).toBeDefined();
    });

    it('should handle validation options', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            x: ['A'],
            y: [10]
          }
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.PAIRED_ARRAYS,
        confidence: 0.9,
        metadata: {
          xField: 'x',
          yField: 'y'
        }
      });

      const options: UniversalMappingOptions = {
        chartType: 'bar',
        validation: {
          minDataPoints: 2,
          requiredFields: ['x', 'y']
        }
      };

      const result = UniversalDataMapper.mapData(data, options);

      expect(result).toBeDefined();
      expect(result.metadata).toBeDefined();
    });
  });

  describe('Metadata', () => {
    it('should include pattern in metadata', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: { x: ['A'], y: [10] }
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.PAIRED_ARRAYS,
        confidence: 0.9,
        metadata: { xField: 'x', yField: 'y' }
      });

      const result = UniversalDataMapper.mapData(data, { chartType: 'bar' });

      expect(result.metadata?.pattern).toBe(DataPattern.PAIRED_ARRAYS);
    });

    it('should include confidence in metadata', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: { x: ['A'], y: [10] }
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.PAIRED_ARRAYS,
        confidence: 0.95,
        metadata: { xField: 'x', yField: 'y' }
      });

      const result = UniversalDataMapper.mapData(data, { chartType: 'bar' });

      expect(result.metadata?.confidence).toBe(0.95);
    });

    it('should include mapping strategy in metadata', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: { x: ['A'], y: [10] }
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.PAIRED_ARRAYS,
        confidence: 0.9,
        metadata: { xField: 'x', yField: 'y' }
      });

      const result = UniversalDataMapper.mapData(data, { chartType: 'bar' });

      expect(result.metadata?.mappingStrategy).toBe('paired_arrays_to_bar');
    });
  });
});

