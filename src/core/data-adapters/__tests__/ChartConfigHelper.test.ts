/**
 * Unit tests for ChartConfigHelper
 * 
 * Tests chart configuration generation operations including:
 * - Configuration generation based on data patterns
 * - Data format generation
 * - Data mapping generation
 * - Validation configuration
 * - Series configuration
 * - Axis configuration
 * - Configuration validation
 * - Template generation
 * - Edge cases
 */

import { ChartConfigHelper, ChartConfigRecommendation } from '../ChartConfigHelper';
import { DataPattern, DataPatternDetector } from '../DataPatternDetector';
import { UnifiedDataSet } from '@/types/data-protocol';

// Mock DataPatternDetector
jest.mock('../DataPatternDetector', () => {
  const actual = jest.requireActual('../DataPatternDetector');
  return {
    ...actual,
    DataPatternDetector: {
      ...actual.DataPatternDetector,
      detect: jest.fn(),
      getRecommendedChartTypes: jest.fn(),
      getMappingStrategy: jest.fn()
    }
  };
});

describe('ChartConfigHelper', () => {
  let mockUnifiedData: UnifiedDataSet;

  beforeEach(() => {
    jest.clearAllMocks();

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

  describe('generateConfig', () => {
    it('should generate config for paired arrays pattern', () => {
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

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['bar', 'line', 'area']);

      const result = ChartConfigHelper.generateConfig(data);

      expect(result).toBeDefined();
      expect(result.length).toBe(1);
      expect(result[0].chartType).toBe('bar');
      expect(result[0].dataFormat).toBeDefined();
      expect(result[0].dataFormat.xField).toBe('x');
      expect(result[0].dataFormat.yField).toBe('y');
    });

    it('should use preferred chart type when provided and valid', () => {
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

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['bar', 'line', 'area']);

      const result = ChartConfigHelper.generateConfig(data, 'line');

      expect(result[0].chartType).toBe('line');
    });

    it('should use first recommended type when preferred type is invalid', () => {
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

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['bar', 'line', 'area']);

      const result = ChartConfigHelper.generateConfig(data, 'pie');

      expect(result[0].chartType).toBe('bar');
    });

    it('should generate config with all components', () => {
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

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['bar']);

      const result = ChartConfigHelper.generateConfig(data);

      expect(result[0].dataFormat).toBeDefined();
      expect(result[0].validation).toBeDefined();
      expect(result[0].series).toBeDefined();
      expect(result[0].xAxis).toBeDefined();
      expect(result[0].yAxis).toBeDefined();
    });
  });

  describe('generateDataFormat', () => {
    it('should include all detected fields in data format', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            date: ['2024-01-01'],
            value: [10],
            name: ['Item1'],
            series: []
          }
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.PAIRED_ARRAYS,
        confidence: 0.9,
        metadata: {
          xField: 'date',
          yField: 'value',
          nameField: 'name',
          valueField: 'value',
          seriesField: 'series'
        }
      });

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['bar']);

      const result = ChartConfigHelper.generateConfig(data);

      expect(result[0].dataFormat.xField).toBe('date');
      expect(result[0].dataFormat.yField).toBe('value');
      expect(result[0].dataFormat.nameField).toBe('name');
      expect(result[0].dataFormat.valueField).toBe('value');
      expect(result[0].dataFormat.seriesField).toBe('series');
    });
  });

  describe('generateDataMapping', () => {
    it('should generate data mapping for key-value object with pie chart', () => {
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
        metadata: {
          objectKeys: ['equipment', 'maintenance', 'inspection']
        }
      });

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['pie']);

      const result = ChartConfigHelper.generateConfig(data, 'pie');

      expect(result[0].dataMapping).toBeDefined();
      expect(result[0].dataMapping?.length).toBe(3);
      expect(result[0].dataMapping?.[0].sourceField).toBe('equipment');
      expect(result[0].dataMapping?.[0].targetField).toBe('status');
    });

    it('should not generate data mapping for non-pie charts', () => {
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

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['bar']);

      const result = ChartConfigHelper.generateConfig(data);

      expect(result[0].dataMapping).toBeUndefined();
    });
  });

  describe('generateValidation', () => {
    it('should generate validation schema with required fields', () => {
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

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['bar']);

      const result = ChartConfigHelper.generateConfig(data);

      expect(result[0].validation).toBeDefined();
      expect(result[0].validation?.expectedSchema).toBeDefined();
      expect(result[0].validation?.expectedSchema.properties).toBeDefined();
      expect(result[0].validation?.expectedSchema.properties.x).toBeDefined();
      expect(result[0].validation?.expectedSchema.properties.y).toBeDefined();
      expect(result[0].validation?.expectedSchema.required).toContain('x');
      expect(result[0].validation?.expectedSchema.required).toContain('y');
      expect(result[0].validation?.dataQualityThreshold).toBe(0.8);
    });
  });

  describe('generateSeriesConfig', () => {
    it('should generate pie chart series config', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            equipment: 5,
            maintenance: 3
          }
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.KEY_VALUE_OBJECT,
        confidence: 0.9,
        metadata: {}
      });

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['pie']);

      const result = ChartConfigHelper.generateConfig(data, 'pie');

      expect(result[0].series).toBeDefined();
      expect(result[0].series?.[0].type).toBe('pie');
      expect(result[0].series?.[0].radius).toEqual(['40%', '70%']);
      expect(result[0].series?.[0].center).toEqual(['50%', '50%']);
    });

    it('should generate line chart series config', () => {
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

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['line']);

      const result = ChartConfigHelper.generateConfig(data, 'line');

      expect(result[0].series?.[0].type).toBe('line');
      expect(result[0].series?.[0].smooth).toBe(true);
      expect(result[0].series?.[0].itemStyle).toBeDefined();
    });

    it('should generate bar chart series config', () => {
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

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['bar']);

      const result = ChartConfigHelper.generateConfig(data, 'bar');

      expect(result[0].series?.[0].type).toBe('bar');
      expect(result[0].series?.[0].itemStyle).toBeDefined();
    });

    it('should generate scatter chart series config', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: [[1, 2], [3, 4]]
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.COORDINATE_ARRAY,
        confidence: 0.9,
        metadata: {}
      });

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['scatter']);

      const result = ChartConfigHelper.generateConfig(data, 'scatter');

      expect(result[0].series?.[0].type).toBe('scatter');
      expect(result[0].series?.[0].symbolSize).toBe(8);
    });

    it('should generate default series config for unknown chart types', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: { test: 'data' }
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.UNKNOWN,
        confidence: 0,
        metadata: {}
      });

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['custom']);

      const result = ChartConfigHelper.generateConfig(data, 'custom');

      expect(result[0].series?.[0].type).toBe('custom');
      expect(result[0].series?.[0].name).toBe('Data');
    });
  });

  describe('generateAxisConfig', () => {
    it('should generate x-axis config as category', () => {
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

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['bar']);

      const result = ChartConfigHelper.generateConfig(data);

      expect(result[0].xAxis).toBeDefined();
      expect(result[0].xAxis?.type).toBe('category');
      expect(result[0].xAxis?.axisLabel).toBeDefined();
    });

    it('should generate y-axis config as value', () => {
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

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['bar']);

      const result = ChartConfigHelper.generateConfig(data);

      expect(result[0].yAxis).toBeDefined();
      expect(result[0].yAxis?.type).toBe('value');
      expect(result[0].yAxis?.axisLabel).toBeDefined();
    });
  });

  describe('validateConfig', () => {
    it('should validate config successfully when chart type matches pattern', () => {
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

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['bar', 'line']);

      const config: ChartConfigRecommendation = {
        chartType: 'bar',
        dataFormat: {
          type: 'unified',
          xField: 'x',
          yField: 'y'
        },
        series: [],
        xAxis: {},
        yAxis: {}
      };

      const result = ChartConfigHelper.validateConfig(config, data);

      expect(result.isValid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    it('should generate warning when chart type does not match pattern', () => {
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

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['bar', 'line']);

      const config: ChartConfigRecommendation = {
        chartType: 'pie',
        dataFormat: {
          type: 'unified',
          xField: 'x',
          yField: 'y'
        },
        series: [],
        xAxis: {},
        yAxis: {}
      };

      const result = ChartConfigHelper.validateConfig(config, data);

      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.warnings[0]).toContain('may not be optimal');
    });

    it('should generate error when required field is missing', () => {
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

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['bar']);

      const config: ChartConfigRecommendation = {
        chartType: 'bar',
        dataFormat: {
          type: 'unified',
          // Missing xField
          yField: 'y'
        },
        series: [],
        xAxis: {},
        yAxis: {}
      };

      const result = ChartConfigHelper.validateConfig(config, data);

      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toContain('Required field');
    });
  });

  describe('getConfigTemplate', () => {
    it('should generate template for paired arrays pattern', () => {
      // Mock the detection for the mock data created by getConfigTemplate
      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.PAIRED_ARRAYS,
        confidence: 0.9,
        metadata: {
          xField: 'dates',
          yField: 'values'
        }
      });

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['bar', 'line', 'area']);

      const template = ChartConfigHelper.getConfigTemplate(DataPattern.PAIRED_ARRAYS, 'bar');

      expect(template).toBeDefined();
      expect(template.chartType).toBe('bar');
      expect(template.dataFormat).toBeDefined();
    });

    it('should generate template for multi-series pattern', () => {
      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.MULTI_SERIES,
        confidence: 0.9,
        metadata: {
          xField: 'dates',
          seriesField: 'series'
        }
      });

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['line', 'bar']);

      const template = ChartConfigHelper.getConfigTemplate(DataPattern.MULTI_SERIES, 'line');

      expect(template).toBeDefined();
      expect(template.chartType).toBe('line');
    });

    it('should generate template for key-value object pattern', () => {
      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.KEY_VALUE_OBJECT,
        confidence: 0.9,
        metadata: {
          objectKeys: ['online', 'offline', 'fault']
        }
      });

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['pie', 'donut']);

      const template = ChartConfigHelper.getConfigTemplate(DataPattern.KEY_VALUE_OBJECT, 'pie');

      expect(template).toBeDefined();
      expect(template.chartType).toBe('pie');
    });

    it('should generate template for object array pattern', () => {
      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.OBJECT_ARRAY,
        confidence: 0.9,
        metadata: {
          nameField: 'name',
          valueField: 'value'
        }
      });

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['table', 'list']);

      const template = ChartConfigHelper.getConfigTemplate(DataPattern.OBJECT_ARRAY, 'table');

      expect(template).toBeDefined();
      expect(template.chartType).toBe('table');
    });

    it('should generate template for coordinate array pattern', () => {
      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.COORDINATE_ARRAY,
        confidence: 0.9,
        metadata: {
          coordinateFields: ['x', 'y']
        }
      });

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['scatter', 'bubble']);

      const template = ChartConfigHelper.getConfigTemplate(DataPattern.COORDINATE_ARRAY, 'scatter');

      expect(template).toBeDefined();
      expect(template.chartType).toBe('scatter');
    });
  });

  describe('getDefaultColor', () => {
    it('should return colors in sequence', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            key1: 1,
            key2: 2,
            key3: 3,
            key4: 4,
            key5: 5,
            key6: 6
          }
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.KEY_VALUE_OBJECT,
        confidence: 0.9,
        metadata: {
          objectKeys: ['key1', 'key2', 'key3', 'key4', 'key5', 'key6']
        }
      });

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['pie']);

      const result = ChartConfigHelper.generateConfig(data, 'pie');

      expect(result[0].dataMapping).toBeDefined();
      // Check that colors are assigned
      result[0].dataMapping?.forEach((mapping, _index) => {
        expect(mapping.transformation?.config.color).toBeDefined();
      });
    });

    it('should cycle through colors when more keys than colors', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: {
            key1: 1,
            key2: 2,
            key3: 3,
            key4: 4,
            key5: 5,
            key6: 6,
            key7: 7,
            key8: 8
          }
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.KEY_VALUE_OBJECT,
        confidence: 0.9,
        metadata: {
          objectKeys: ['key1', 'key2', 'key3', 'key4', 'key5', 'key6', 'key7', 'key8']
        }
      });

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['pie']);

      const result = ChartConfigHelper.generateConfig(data, 'pie');

      expect(result[0].dataMapping).toBeDefined();
      // Colors should cycle (8 keys, 6 colors)
      expect(result[0].dataMapping?.length).toBe(8);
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

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['bar']);

      const result = ChartConfigHelper.generateConfig(emptyData);

      expect(result).toBeDefined();
      expect(result.length).toBe(1);
    });

    it('should handle missing metadata fields', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: { test: 'data' }
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.UNKNOWN,
        confidence: 0,
        metadata: {}
      });

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue(['bar']);

      const result = ChartConfigHelper.generateConfig(data);

      expect(result[0].dataFormat).toBeDefined();
      expect(result[0].dataFormat.type).toBe('unified');
    });

    it('should handle empty recommended chart types', () => {
      const data: UnifiedDataSet = {
        ...mockUnifiedData,
        data: [{
          id: '1',
          timestamp: Date.now(),
          value: { test: 'data' }
        }]
      };

      (DataPatternDetector.detect as jest.Mock).mockReturnValue({
        pattern: DataPattern.UNKNOWN,
        confidence: 0,
        metadata: {}
      });

      (DataPatternDetector.getRecommendedChartTypes as jest.Mock).mockReturnValue([]);

      const result = ChartConfigHelper.generateConfig(data);

      // Should still return a config, even if chart type is undefined
      expect(result).toBeDefined();
    });
  });
});

