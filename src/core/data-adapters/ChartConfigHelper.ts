/**
 * Chart Configuration Helper
 * 
 * Provides utilities to generate chart configurations based on data patterns
 * and recommended mapping strategies.
 */

import { DataPattern, DataPatternDetector } from './DataPatternDetector';
import { ChartMappingStrategies } from './ChartMappingStrategies';

export interface ChartConfigRecommendation {
  chartType: string;
  dataFormat: {
    type: string;
    xField?: string;
    yField?: string;
    nameField?: string;
    valueField?: string;
    seriesField?: string;
  };
  dataMapping?: Array<{
    sourceField: string;
    targetField: string;
    transformation?: {
      type: string;
      config: any;
    };
  }>;
  validation?: {
    expectedSchema: any;
    dataQualityThreshold: number;
  };
  series?: any[];
  xAxis?: any;
  yAxis?: any;
}

export class ChartConfigHelper {
  /**
   * Generate chart configuration recommendations based on data pattern
   */
  static generateConfig(
    unifiedData: any, 
    preferredChartType?: string
  ): ChartConfigRecommendation[] {
    const detection = DataPatternDetector.detect(unifiedData);
    const recommendedTypes = DataPatternDetector.getRecommendedChartTypes(detection.pattern);
    
    const chartType = preferredChartType && recommendedTypes.includes(preferredChartType) 
      ? preferredChartType 
      : recommendedTypes[0];

    // const _hints = ChartMappingStrategies.getMappingHints(detection.pattern, chartType);
    
    return [{
      chartType,
      dataFormat: this.generateDataFormat(detection, chartType),
      dataMapping: this.generateDataMapping(detection, chartType),
      validation: this.generateValidation(detection),
      series: this.generateSeriesConfig(chartType),
      xAxis: this.generateAxisConfig('x', detection, chartType),
      yAxis: this.generateAxisConfig('y', detection, chartType)
    }];
  }

  /**
   * Generate data format configuration
   */
  private static generateDataFormat(
    detection: any, 
    _chartType: string
  ): any {
    const format: any = { type: 'unified' };
    
    if (detection.metadata.xField) format.xField = detection.metadata.xField;
    if (detection.metadata.yField) format.yField = detection.metadata.yField;
    if (detection.metadata.nameField) format.nameField = detection.metadata.nameField;
    if (detection.metadata.valueField) format.valueField = detection.metadata.valueField;
    if (detection.metadata.seriesField) format.seriesField = detection.metadata.seriesField;

    return format;
  }

  /**
   * Generate data mapping configuration
   */
  private static generateDataMapping(
    detection: any, 
    chartType: string
  ): any[] | undefined {
    if (detection.pattern === DataPattern.KEY_VALUE_OBJECT && chartType === 'pie') {
      // Generate mapping for pie chart
      const mappings = [];
      for (const key of detection.metadata.objectKeys || []) {
        mappings.push({
          sourceField: key,
          targetField: 'status',
          transformation: {
            type: 'format',
            config: { 
              name: key,
              color: this.getDefaultColor(mappings.length)
            }
          }
        });
      }
      return mappings;
    }
    
    return undefined;
  }

  /**
   * Generate validation configuration
   */
  private static generateValidation(detection: any): any {
    const schema: any = {
      type: 'object',
      properties: {},
      required: []
    };

    if (detection.metadata.xField) {
      schema.properties[detection.metadata.xField] = { type: 'array' };
      schema.required.push(detection.metadata.xField);
    }

    if (detection.metadata.yField) {
      schema.properties[detection.metadata.yField] = { type: 'array' };
      schema.required.push(detection.metadata.yField);
    }

    return {
      expectedSchema: schema,
      dataQualityThreshold: 0.8
    };
  }

  /**
   * Generate series configuration
   */
  private static generateSeriesConfig(chartType: string): any[] {
    const baseSeries = {
      name: 'Data',
      type: chartType
    };

    switch (chartType) {
      case 'pie':
        return [{
          ...baseSeries,
          radius: ['40%', '70%'],
          center: ['50%', '50%'],
          label: { show: false },
          labelLine: { show: false }
        }];
      case 'line':
        return [{
          ...baseSeries,
          smooth: true,
          itemStyle: { color: '#4299e1' },
          lineStyle: { width: 2 }
        }];
      case 'bar':
        return [{
          ...baseSeries,
          itemStyle: { color: '#4299e1' }
        }];
      case 'scatter':
        return [{
          ...baseSeries,
          itemStyle: { color: '#48bb78' },
          symbolSize: 8
        }];
      default:
        return [baseSeries];
    }
  }

  /**
   * Generate axis configuration
   */
  private static generateAxisConfig(
    axis: 'x' | 'y', 
    _detection: any, 
    _chartType: string
  ): any {
    const baseConfig = {
      axisLabel: {
        color: '#e2e8f0',
        fontSize: 12
      }
    };

    if (axis === 'x') {
      return {
        type: 'category',
        ...baseConfig
      };
    } else {
      return {
        type: 'value',
        ...baseConfig
      };
    }
  }

  /**
   * Get default color for pie chart segments
   */
  private static getDefaultColor(index: number): string {
    const colors = ['#48bb78', '#ed8936', '#f56565', '#4299e1', '#9f7aea', '#38b2ac'];
    return colors[index % colors.length];
  }

  /**
   * Validate chart configuration against data pattern
   */
  static validateConfig(
    config: ChartConfigRecommendation, 
    unifiedData: any
  ): { isValid: boolean; errors: string[]; warnings: string[] } {
    const detection = DataPatternDetector.detect(unifiedData);
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check if chart type is appropriate for data pattern
    const recommendedTypes = DataPatternDetector.getRecommendedChartTypes(detection.pattern);
    if (!recommendedTypes.includes(config.chartType)) {
      warnings.push(`Chart type '${config.chartType}' may not be optimal for data pattern '${detection.pattern}'. Recommended: ${recommendedTypes.join(', ')}`);
    }

    // Check required fields
    const hints = ChartMappingStrategies.getMappingHints(detection.pattern, config.chartType);
    for (const field of hints.requiredFields || []) {
      if (!(config.dataFormat as any)[field]) {
        errors.push(`Required field '${field}' is missing from dataFormat configuration`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Get configuration template for a specific data pattern and chart type
   */
  static getConfigTemplate(pattern: DataPattern, chartType: string): ChartConfigRecommendation {
    const mockData = this.createMockData(pattern);
    // const _detection = DataPatternDetector.detect(mockData);
    
    return this.generateConfig(mockData, chartType)[0];
  }

  /**
   * Create mock data for testing pattern detection
   */
  private static createMockData(pattern: DataPattern): any {
    switch (pattern) {
      case DataPattern.PAIRED_ARRAYS:
        return {
          data: [{
            value: {
              dates: ['1', '2', '3'],
              values: [10, 20, 30]
            }
          }],
          schema: { fields: [] },
          metadata: {}
        };
      case DataPattern.MULTI_SERIES:
        return {
          data: [{
            value: {
              dates: ['1', '2', '3'],
              series: [
                { name: 'Series 1', data: [10, 20, 30] },
                { name: 'Series 2', data: [15, 25, 35] }
              ]
            }
          }],
          schema: { fields: [] },
          metadata: {}
        };
      case DataPattern.KEY_VALUE_OBJECT:
        return {
          data: [{
            value: { online: 100, offline: 50, fault: 10 }
          }],
          schema: { fields: [] },
          metadata: {}
        };
      case DataPattern.OBJECT_ARRAY:
        return {
          data: [{
            value: [
              { name: 'Item 1', value: 100 },
              { name: 'Item 2', value: 200 }
            ]
          }],
          schema: { fields: [] },
          metadata: {}
        };
      case DataPattern.COORDINATE_ARRAY:
        return {
          data: [{
            value: [[1, 2], [3, 4], [5, 6]]
          }],
          schema: { fields: [] },
          metadata: {}
        };
      default:
        return {
          data: [],
          schema: { fields: [] },
          metadata: {}
        };
    }
  }
}
