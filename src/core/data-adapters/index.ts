/**
 * Data Adapters
 * 
 * This module provides data adapters to convert UnifiedDataSet format
 * into various visualization-specific formats.
 */

import { UnifiedDataSet, UnifiedDataPoint } from '@/types/data-protocol';
import { DataSourceSchema, DataSourceSchemaValidator } from '@/core/schemas/DataSourceSchema';
import { ChartMappingStrategies } from './ChartMappingStrategies';
import { UniversalDataMapper } from './UniversalDataMapper';
import type { UniversalMappingOptions } from './UniversalDataMapper';

export interface IDataAdapter {
  adapt(unifiedData: UnifiedDataSet, targetFormat: string, options?: any): any;
  canHandle(targetFormat: string): boolean;
  validateData?(data: any, schema?: DataSourceSchema): boolean;
}

/**
 * Base data adapter with common utilities
 */
export abstract class BaseDataAdapter implements IDataAdapter {
  abstract adapt(unifiedData: UnifiedDataSet, targetFormat: string, options?: any): any;
  abstract canHandle(targetFormat: string): boolean;

  /**
   * Extract field values from UnifiedDataPoint array
   */
  protected extractFieldValues(data: UnifiedDataPoint[], fieldName: string): any[] {
    return data.map(point => {
      if (typeof point.value === 'object' && point.value !== null) {
        return (point.value as any)[fieldName];
      }
      return point.value;
    });
  }

  /**
   * Extract multiple field values as arrays
   */
  protected extractMultipleFields(data: UnifiedDataPoint[], fieldNames: string[]): Record<string, any[]> {
    const result: Record<string, any[]> = {};
    
    fieldNames.forEach(fieldName => {
      result[fieldName] = this.extractFieldValues(data, fieldName);
    });
    
    return result;
  }

  /**
   * Convert to key-value pairs for charts
   */
  protected toKeyValuePairs(data: UnifiedDataPoint[], keyField: string, valueField: string): Array<[string, number]> {
    return data.map(point => {
      const key = (point.value as any)[keyField];
      const value = (point.value as any)[valueField];
      return [key, value];
    });
  }

  /**
   * Convert to ECharts series data format
   */
  protected toEChartsSeriesData(data: UnifiedDataPoint[], valueField: string): number[] {
    return this.extractFieldValues(data, valueField);
  }

  /**
   * Convert to ECharts category data format
   */
  protected toEChartsCategoryData(data: UnifiedDataPoint[], categoryField: string): string[] {
    return this.extractFieldValues(data, categoryField);
  }
}

/**
 * ECharts data adapter
 */
export class UniversalDataAdapter extends BaseDataAdapter {
  canHandle(_targetFormat: string): boolean {
    // Can handle any chart type
    return true;
  }

  adapt(unifiedData: UnifiedDataSet, targetFormat: string, options?: any): any {
    const mappingOptions: UniversalMappingOptions = {
      chartType: targetFormat,
      dataFormat: options?.dataFormat,
      dataMapping: options?.dataMapping,
      validation: options?.validation,
      series: options?.series,
      xAxis: options?.xAxis,
      yAxis: options?.yAxis
    };

    return UniversalDataMapper.mapData(unifiedData, mappingOptions);
  }
}

export class EChartsAdapter extends BaseDataAdapter {
  canHandle(targetFormat: string): boolean {
    return ['bar', 'line', 'pie', 'scatter', 'area', 'funnel'].includes(targetFormat);
  }

  adapt(unifiedData: UnifiedDataSet, targetFormat: string, options?: any): any {
    const { data } = unifiedData;
    
    if (!data || data.length === 0) {
      return this.getEmptyChartOptions(targetFormat);
    }

    // Validate data against schema if provided
    if (options?.schema) {
      const validation = DataSourceSchemaValidator.validate(data, options.schema);
      if (!validation.isValid) {
        console.warn('[EChartsAdapter] Data validation failed:', validation.errors);
      }
      if (validation.warnings.length > 0) {
        console.warn('[EChartsAdapter] Data validation warnings:', validation.warnings);
      }
    }

    // Use new pattern-based mapping strategy
    try {
      const mappingResult = ChartMappingStrategies.mapData(unifiedData, targetFormat, options);
      
      if (ChartMappingStrategies.validateMappingResult(mappingResult, targetFormat)) {
        return mappingResult;
      } else {
        console.warn(`[EChartsAdapter] Pattern-based mapping failed, trying universal mapping`);
        
        // Try universal mapping as fallback
        const universalResult = UniversalDataMapper.mapData(unifiedData, {
          chartType: targetFormat,
          dataFormat: options?.dataFormat,
          dataMapping: options?.dataMapping,
          validation: options?.validation,
          series: options?.series,
          xAxis: options?.xAxis,
          yAxis: options?.yAxis
        });
        
        if (universalResult.series && universalResult.series.length > 0) {
          return universalResult;
        }
        
        console.warn(`[EChartsAdapter] Universal mapping also failed, falling back to legacy methods`);
      }
    } catch (error) {
      console.error(`[EChartsAdapter] Error in pattern-based mapping:`, error);
      
      // Try universal mapping as fallback
      try {
        const universalResult = UniversalDataMapper.mapData(unifiedData, {
          chartType: targetFormat,
          dataFormat: options?.dataFormat,
          dataMapping: options?.dataMapping,
          validation: options?.validation,
          series: options?.series,
          xAxis: options?.xAxis,
          yAxis: options?.yAxis
        });
        
        if (universalResult.series && universalResult.series.length > 0) {
          return universalResult;
        }
      } catch (universalError) {
        console.error(`[EChartsAdapter] Universal mapping also failed:`, universalError);
      }
    }

    // Fallback to legacy methods
    switch (targetFormat) {
      case 'bar':
        return this.adaptToBarChart(data, options);
      case 'line':
        return this.adaptToLineChart(data, options);
      case 'pie':
        return this.adaptToPieChart(data, options);
      case 'scatter':
        return this.adaptToScatterChart(data, options);
      case 'area':
        return this.adaptToAreaChart(data, options);
      case 'funnel':
        return this.adaptToFunnelChart(data, options);
      default:
        return this.adaptToBarChart(data, options); // Default fallback
    }
  }

  validateData(data: any, schema?: DataSourceSchema): boolean {
    if (!schema) return true;
    
    const validation = DataSourceSchemaValidator.validate(data, schema);
    return validation.isValid;
  }

  private adaptToBarChart(data: UnifiedDataPoint[], options?: any): any {
    
    // Auto-detect x and y fields
    const fields = this.detectChartFields(data, options);
    
    
    if (!fields.xField || !fields.yField) {
      console.warn('[EChartsAdapter] Could not detect x/y fields for bar chart');
      return this.getEmptyChartOptions('bar');
    }

    // Handle special case where data contains arrays that need to be paired
    if (data.length === 1 && typeof data[0].value === 'object' && !Array.isArray(data[0].value)) {
      const objData = data[0].value;
      
      // Check if the fields are arrays (common for time series data)
      if (Array.isArray((objData as any)[fields.xField]) && Array.isArray((objData as any)[fields.yField])) {
        const xData = (objData as any)[fields.xField];
        const yData = (objData as any)[fields.yField];
        
        
        
        return {
          xAxis: {
            type: 'category',
            data: xData,
            ...options?.xAxis
          },
          yAxis: {
            type: 'value',
            ...options?.yAxis
          },
          series: [{
            type: 'bar',
            data: yData,
            ...options?.series
          }]
        };
      }
    }

    const xData = this.toEChartsCategoryData(data, fields.xField);
    const yData = this.toEChartsSeriesData(data, fields.yField);

    return {
      xAxis: {
        type: 'category',
        data: xData,
        ...options?.xAxis
      },
      yAxis: {
        type: 'value',
        ...options?.yAxis
      },
      series: [{
        type: 'bar',
        data: yData,
        ...options?.series
      }]
    };
  }

  private adaptToLineChart(data: UnifiedDataPoint[], options?: any): any {
    const fields = this.detectChartFields(data, options);
    
    if (!fields.xField || !fields.yField) {
      console.warn('[EChartsAdapter] Could not detect x/y fields for line chart');
      return this.getEmptyChartOptions('line');
    }

    // Handle special case where data contains arrays that need to be paired
    if (data.length === 1 && typeof data[0].value === 'object' && !Array.isArray(data[0].value)) {
      const objData = data[0].value;
      
      // Check if the fields are arrays (common for time series data)
      if (Array.isArray((objData as any)[fields.xField]) && Array.isArray((objData as any)[fields.yField])) {
        const xData = (objData as any)[fields.xField];
        const yData = (objData as any)[fields.yField];
        
        return {
          xAxis: {
            type: 'category',
            data: xData,
            ...options?.xAxis
          },
          yAxis: {
            type: 'value',
            ...options?.yAxis
          },
          series: [{
            type: 'line',
            data: yData,
            ...options?.series
          }]
        };
      }
    }

    const xData = this.toEChartsCategoryData(data, fields.xField);
    const yData = this.toEChartsSeriesData(data, fields.yField);

    return {
      xAxis: {
        type: 'category',
        data: xData,
        ...options?.xAxis
      },
      yAxis: {
        type: 'value',
        ...options?.yAxis
      },
      series: [{
        type: 'line',
        data: yData,
        ...options?.series
      }]
    };
  }

  private adaptToPieChart(data: UnifiedDataPoint[], options?: any): any {
    
    const fields = this.detectChartFields(data, options);
    
    // Handle special case for object with multiple numeric fields (like equipment status)
    if (data.length === 1 && typeof data[0].value === 'object' && !Array.isArray(data[0].value)) {
      const objData = data[0].value;
      const pieData: Array<{name: string, value: number, itemStyle?: {color: string}}> = [];
      
      // Check if we have data mapping configuration
      if (options?.dataMapping && Array.isArray(options.dataMapping)) {
        for (const mapping of options.dataMapping) {
          if ((objData as any)[mapping.sourceField] !== undefined) {
            pieData.push({
              name: mapping.transformation?.config?.name || mapping.sourceField,
              value: (objData as any)[mapping.sourceField],
              itemStyle: mapping.transformation?.config?.color ? { color: mapping.transformation.config.color } : undefined
            });
          }
        }
      } else {
        // Auto-detect numeric fields
        for (const [key, value] of Object.entries(objData)) {
          if (typeof value === 'number') {
            pieData.push({
              name: key,
              value: value
            });
          }
        }
      }
      
      
      if (pieData.length > 0) {
        return {
          series: [{
            type: 'pie',
            data: pieData,
            ...options?.series
          }]
        };
      }
    }
    
    // Original logic for array-based data
    if (!fields.nameField || !fields.valueField) {
      console.warn('[EChartsAdapter] Could not detect name/value fields for pie chart');
      return this.getEmptyChartOptions('pie');
    }

    const pieData = data.map(point => ({
      name: (point.value as any)[fields.nameField!],
      value: (point.value as any)[fields.valueField!]
    }));

    return {
      series: [{
        type: 'pie',
        data: pieData,
        ...options?.series
      }]
    };
  }

  private adaptToScatterChart(data: UnifiedDataPoint[], options?: any): any {
    
    // Handle coordinate array pattern
    if (data.length === 1 && Array.isArray(data[0].value)) {
      const coordinateData = data[0].value;
      
      return {
        xAxis: {
          type: 'value',
          ...options?.xAxis
        },
        yAxis: {
          type: 'value',
          ...options?.yAxis
        },
        series: [{
          type: 'scatter',
          data: coordinateData,
          ...(options?.series?.[0] || {})
        }]
      };
    }
    
    // Handle regular field-based data
    const fields = this.detectChartFields(data, options);
    
    console.log('[EChartsAdapter] Scatter chart field detection:', {
      dataLength: data.length,
      firstPoint: data[0]?.value,
      detectedFields: fields,
      options: {
        xField: options?.xField,
        yField: options?.yField,
        chartType: options?.chartType
      }
    });
    
    if (!fields.xField || !fields.yField) {
      console.warn('[EChartsAdapter] Could not detect x/y fields for scatter chart', {
        dataLength: data.length,
        firstPoint: data[0]?.value,
        options: options,
        detectedFields: fields
      });
      return this.getEmptyChartOptions('scatter');
    }

    const scatterData = data.map(point => [
      (point.value as any)[fields.xField!],
      (point.value as any)[fields.yField!]
    ]);

    console.log('[EChartsAdapter] Scatter chart data generated:', {
      dataPoints: scatterData.length,
      sampleData: scatterData.slice(0, 3),
      xField: fields.xField,
      yField: fields.yField,
      fullData: scatterData
    });

    // Extract series config from options but preserve data
    const seriesConfig = options?.series?.[0] || {};
    const { data: _, ...seriesConfigWithoutData } = seriesConfig;

    return {
      xAxis: {
        type: 'value',
        ...options?.xAxis
      },
      yAxis: {
        type: 'value',
        ...options?.yAxis
      },
      series: [{
        type: 'scatter',
        data: scatterData,
        ...seriesConfigWithoutData // Merge config properties but preserve our data
      }]
    };
  }

  private adaptToFunnelChart(data: UnifiedDataPoint[], options?: any): any {
    
    // Handle object array pattern (single data point with array of objects)
    if (data.length === 1 && Array.isArray(data[0].value)) {
      const funnelData = data[0].value.map((item: any) => ({
        name: item.name || item.label || 'Unknown',
        value: item.value || item.count || 0
      }));
      
      return {
        series: [{
          type: 'funnel',
          data: funnelData,
          ...options?.series?.[0]
        }]
      };
    }
    
    // Handle individual object data points (legacy pattern)
    if (data.length > 0 && typeof data[0].value === 'object' && !Array.isArray(data[0].value)) {
      
      // Convert array of objects to funnel data format
      const funnelData = data.map(point => ({
        name: (point.value as any).name || (point.value as any).label || 'Unknown',
        value: (point.value as any).value || (point.value as any).count || 0
      }));
      
      return {
        series: [{
          type: 'funnel',
          data: funnelData,
          ...options?.series?.[0]
        }]
      };
    }
    
    console.warn('[EChartsAdapter] Could not process data for funnel chart');
    return this.getEmptyChartOptions('funnel');
  }

  private adaptToAreaChart(data: UnifiedDataPoint[], options?: any): any {
    const fields = this.detectChartFields(data, options);
    
    if (!fields.xField || !fields.yField) {
      console.warn('[EChartsAdapter] Could not detect x/y fields for area chart');
      return this.getEmptyChartOptions('area');
    }

    const xData = this.toEChartsCategoryData(data, fields.xField);
    const yData = this.toEChartsSeriesData(data, fields.yField);

    return {
      xAxis: {
        type: 'category',
        data: xData,
        ...options?.xAxis
      },
      yAxis: {
        type: 'value',
        ...options?.yAxis
      },
      series: [{
        type: 'line',
        areaStyle: {},
        data: yData,
        ...options?.series
      }]
    };
  }

  private detectChartFields(data: UnifiedDataPoint[], options?: any): {
    xField?: string;
    yField?: string;
    nameField?: string;
    valueField?: string;
  } {
    if (data.length === 0) return {};

    // Use field hints from options if provided
    if (options) {
      const result: any = {};
      if (options.xField) result.xField = options.xField;
      if (options.yField) result.yField = options.yField;
      if (options.nameField) result.nameField = options.nameField;
      if (options.valueField) result.valueField = options.valueField;
      
      // If we have field hints, use them
      if (Object.keys(result).length > 0) {
        return result;
      }
    }

    // Auto-detect fields if no hints provided
    const firstPoint = data[0];
    if (typeof firstPoint.value !== 'object' || firstPoint.value === null) {
      return {};
    }

    const fields = Object.keys(firstPoint.value);
    const result: any = {};

    // Find x-axis field (usually strings or categories)
    result.xField = fields.find(field => {
      const value = (firstPoint.value as any)[field];
      return typeof value === 'string' || (typeof value === 'number' && field.toLowerCase().includes('date'));
    });

    // Find y-axis field (usually numbers)
    result.yField = fields.find(field => {
      const value = (firstPoint.value as any)[field];
      return typeof value === 'number' && field !== result.xField;
    });

    // For pie charts, find name and value fields
    result.nameField = fields.find(field => {
      const value = (firstPoint.value as any)[field];
      return typeof value === 'string' && field !== result.xField;
    });

    result.valueField = result.yField || fields.find(field => {
      const value = (firstPoint.value as any)[field];
      return typeof value === 'number';
    });

    return result;
  }

  private getEmptyChartOptions(chartType: string): any {
    const baseOptions = {
      tooltip: { trigger: 'axis' },
      grid: { left: '3%', right: '4%', bottom: '3%', top: '10%', containLabel: true }
    };

    switch (chartType) {
      case 'bar':
        return {
          ...baseOptions,
          xAxis: { type: 'category', data: [] },
          yAxis: { type: 'value' },
          series: [{ type: 'bar', data: [] }]
        };
      case 'line':
        return {
          ...baseOptions,
          xAxis: { type: 'category', data: [] },
          yAxis: { type: 'value' },
          series: [{ type: 'line', data: [] }]
        };
      case 'pie':
        return {
          ...baseOptions,
          series: [{ type: 'pie', data: [] }]
        };
      case 'scatter':
        return {
          ...baseOptions,
          xAxis: { type: 'value' },
          yAxis: { type: 'value' },
          series: [{ type: 'scatter', data: [] }]
        };
      case 'area':
        return {
          ...baseOptions,
          xAxis: { type: 'category', data: [] },
          yAxis: { type: 'value' },
          series: [{ type: 'line', areaStyle: {}, data: [] }]
        };
      case 'funnel':
        return {
          ...baseOptions,
          series: [{ type: 'funnel', data: [] }]
        };
      default:
        return baseOptions;
    }
  }
}

/**
 * Data adapter registry
 */
export class DataAdapterRegistry {
  private static adapters: Map<string, IDataAdapter> = new Map();

  static register(name: string, adapter: IDataAdapter): void {
    this.adapters.set(name, adapter);
  }

  static get(name: string): IDataAdapter | undefined {
    return this.adapters.get(name);
  }

  static getAdapterForFormat(targetFormat: string): IDataAdapter | undefined {
    for (const adapter of this.adapters.values()) {
      if (adapter.canHandle(targetFormat)) {
        return adapter;
      }
    }
    return undefined;
  }

  static listAdapters(): string[] {
    return Array.from(this.adapters.keys());
  }
}

// Register default adapters
DataAdapterRegistry.register('echarts', new EChartsAdapter());
DataAdapterRegistry.register('universal', new UniversalDataAdapter());

// Export new pattern detection and mapping utilities
export { DataPatternDetector, DataPattern } from './DataPatternDetector';
export { ChartMappingStrategies } from './ChartMappingStrategies';
export { ChartConfigHelper } from './ChartConfigHelper';
export { UniversalDataMapper } from './UniversalDataMapper';
export type { UniversalMappingOptions } from './UniversalDataMapper';
export { EnhancedPatternDetector } from './EnhancedPatternDetector';
export { DataStructureAnalyzer } from './DataStructureAnalyzer';
