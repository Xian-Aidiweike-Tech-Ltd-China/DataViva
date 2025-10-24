/**
 * Data Adapters
 * 
 * This module provides data adapters to convert UnifiedDataSet format
 * into various visualization-specific formats.
 */

import { UnifiedDataSet, UnifiedDataPoint } from '@/types/data-protocol';

export interface IDataAdapter {
  adapt(unifiedData: UnifiedDataSet, targetFormat: string, options?: any): any;
  canHandle(targetFormat: string): boolean;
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
        return point.value[fieldName];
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
      const key = point.value[keyField];
      const value = point.value[valueField];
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
export class EChartsAdapter extends BaseDataAdapter {
  canHandle(targetFormat: string): boolean {
    return ['bar', 'line', 'pie', 'scatter', 'area'].includes(targetFormat);
  }

  adapt(unifiedData: UnifiedDataSet, targetFormat: string, options?: any): any {
    const { data } = unifiedData;
    
    if (!data || data.length === 0) {
      return this.getEmptyChartOptions(targetFormat);
    }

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
      default:
        return this.adaptToBarChart(data, options); // Default fallback
    }
  }

  private adaptToBarChart(data: UnifiedDataPoint[], options?: any): any {
    // Auto-detect x and y fields
    const fields = this.detectChartFields(data, options);
    
    if (!fields.xField || !fields.yField) {
      console.warn('[EChartsAdapter] Could not detect x/y fields for bar chart');
      return this.getEmptyChartOptions('bar');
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
    
    if (!fields.nameField || !fields.valueField) {
      console.warn('[EChartsAdapter] Could not detect name/value fields for pie chart');
      return this.getEmptyChartOptions('pie');
    }

    const pieData = data.map(point => ({
      name: point.value[fields.nameField!],
      value: point.value[fields.valueField!]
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
    const fields = this.detectChartFields(data, options);
    
    if (!fields.xField || !fields.yField) {
      console.warn('[EChartsAdapter] Could not detect x/y fields for scatter chart');
      return this.getEmptyChartOptions('scatter');
    }

    const scatterData = data.map(point => [
      point.value[fields.xField!],
      point.value[fields.yField!]
    ]);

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
        ...options?.series
      }]
    };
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
        console.log(`[EChartsAdapter] Using field hints from config:`, result);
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
      const value = firstPoint.value[field];
      return typeof value === 'string' || (typeof value === 'number' && field.toLowerCase().includes('date'));
    });

    // Find y-axis field (usually numbers)
    result.yField = fields.find(field => {
      const value = firstPoint.value[field];
      return typeof value === 'number' && field !== result.xField;
    });

    // For pie charts, find name and value fields
    result.nameField = fields.find(field => {
      const value = firstPoint.value[field];
      return typeof value === 'string' && field !== result.xField;
    });

    result.valueField = result.yField || fields.find(field => {
      const value = firstPoint.value[field];
      return typeof value === 'number';
    });

    console.log(`[EChartsAdapter] Auto-detected fields:`, result);
    return result;
  }

  private getEmptyChartOptions(chartType: string): any {
    const baseOptions = {
      tooltip: { trigger: 'axis' },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true }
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
