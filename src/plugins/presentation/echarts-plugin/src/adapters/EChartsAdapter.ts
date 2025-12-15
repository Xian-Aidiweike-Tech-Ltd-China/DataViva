/**
 * ECharts Data Adapter
 * 
 * Converts UnifiedDataSet format to ECharts chart options.
 * 
 * Moved from core layer to echarts plugin for better plugin encapsulation.
 */

import { UnifiedDataSet, UnifiedDataPoint } from '@/types/data-protocol';
import { DataSourceSchema, DataSourceSchemaValidator } from '@/core/schemas/DataSourceSchema';
import { ChartMappingStrategies } from './ChartMappingStrategies';
import { UniversalDataMapper } from './UniversalDataMapper';
import type { DataAdapter } from '@/core/data-adapters';

/**
 * Base data adapter with common utilities
 */
export abstract class BaseDataAdapter implements DataAdapter {
  abstract adapt(unifiedData: UnifiedDataSet, targetFormat: string, options?: any): any;
  abstract canHandle(targetFormat: string): boolean;

  protected extractFieldValues(data: UnifiedDataPoint[], fieldName: string): any[] {
    return data.map(point => {
      if (typeof point.value === 'object' && point.value !== null) {
        return (point.value as any)[fieldName];
      }
      return point.value;
    });
  }

  protected extractMultipleFields(data: UnifiedDataPoint[], fieldNames: string[]): Record<string, any[]> {
    const result: Record<string, any[]> = {};
    fieldNames.forEach(fieldName => {
      result[fieldName] = this.extractFieldValues(data, fieldName);
    });
    return result;
  }

  protected toKeyValuePairs(data: UnifiedDataPoint[], keyField: string, valueField: string): Array<[string, number]> {
    return data.map(point => {
      const key = (point.value as any)[keyField];
      const value = (point.value as any)[valueField];
      return [key, value];
    });
  }

  protected toEChartsSeriesData(data: UnifiedDataPoint[], valueField: string): number[] {
    return this.extractFieldValues(data, valueField);
  }

  protected toEChartsCategoryData(data: UnifiedDataPoint[], categoryField: string): string[] {
    return this.extractFieldValues(data, categoryField);
  }
}

/**
 * ECharts-specific data adapter
 */
export class EChartsAdapter extends BaseDataAdapter {
  canHandle(targetFormat: string): boolean {
    // Support all 21 ECharts chart types
    const supportedTypes = [
      'line', 'bar', 'pie', 'scatter', 'radar', 'gauge', 'funnel', 
      'sankey', 'treemap', 'sunburst', 'parallel', 'candlestick', 
      'heatmap', 'map', 'lines', 'graph', 'boxplot', 'effectScatter', 
      'pictorialBar', 'themeRiver', 'custom'
    ];
    return supportedTypes.includes(targetFormat);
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
        return this.adaptToBarChart(data, options);
    }
  }

  validateData(data: any, schema?: DataSourceSchema): boolean {
    if (!schema) return true;
    const validation = DataSourceSchemaValidator.validate(data, schema);
    return validation.isValid;
  }

  private adaptToBarChart(data: UnifiedDataPoint[], options?: any): any {
    const fields = this.detectChartFields(data, options);
    
    if (!fields.xField || !fields.yField) {
      console.warn('[EChartsAdapter] Could not detect x/y fields for bar chart');
      return this.getEmptyChartOptions('bar');
    }

    if (data.length === 1 && typeof data[0].value === 'object' && !Array.isArray(data[0].value)) {
      const objData = data[0].value;
      if (Array.isArray((objData as any)[fields.xField]) && Array.isArray((objData as any)[fields.yField])) {
        const xData = (objData as any)[fields.xField];
        const yData = (objData as any)[fields.yField];
        return {
          xAxis: { type: 'category', data: xData, ...options?.xAxis },
          yAxis: { type: 'value', ...options?.yAxis },
          series: [{ type: 'bar', data: yData, ...options?.series }]
        };
      }
    }

    const xData = this.toEChartsCategoryData(data, fields.xField);
    const yData = this.toEChartsSeriesData(data, fields.yField);

    return {
      xAxis: { type: 'category', data: xData, ...options?.xAxis },
      yAxis: { type: 'value', ...options?.yAxis },
      series: [{ type: 'bar', data: yData, ...options?.series }]
    };
  }

  private adaptToLineChart(data: UnifiedDataPoint[], options?: any): any {
    const fields = this.detectChartFields(data, options);
    
    if (!fields.xField || !fields.yField) {
      console.warn('[EChartsAdapter] Could not detect x/y fields for line chart');
      return this.getEmptyChartOptions('line');
    }

    if (data.length === 1 && typeof data[0].value === 'object' && !Array.isArray(data[0].value)) {
      const objData = data[0].value;
      if (Array.isArray((objData as any)[fields.xField]) && Array.isArray((objData as any)[fields.yField])) {
        const xData = (objData as any)[fields.xField];
        const yData = (objData as any)[fields.yField];
        return {
          xAxis: { type: 'category', data: xData, ...options?.xAxis },
          yAxis: { type: 'value', ...options?.yAxis },
          series: [{ type: 'line', data: yData, ...options?.series }]
        };
      }
    }

    const xData = this.toEChartsCategoryData(data, fields.xField);
    const yData = this.toEChartsSeriesData(data, fields.yField);

    return {
      xAxis: { type: 'category', data: xData, ...options?.xAxis },
      yAxis: { type: 'value', ...options?.yAxis },
      series: [{ type: 'line', data: yData, ...options?.series }]
    };
  }

  private adaptToPieChart(data: UnifiedDataPoint[], options?: any): any {
    const fields = this.detectChartFields(data, options);
    
    if (data.length === 1 && typeof data[0].value === 'object' && !Array.isArray(data[0].value)) {
      const objData = data[0].value;
      const pieData: Array<{name: string, value: number, itemStyle?: {color: string}}> = [];
      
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
        for (const [key, value] of Object.entries(objData)) {
          if (typeof value === 'number') {
            pieData.push({ name: key, value: value });
          }
        }
      }
      
      if (pieData.length > 0) {
        return {
          series: [{ type: 'pie', data: pieData, ...options?.series }]
        };
      }
    }
    
    if (!fields.nameField || !fields.valueField) {
      console.warn('[EChartsAdapter] Could not detect name/value fields for pie chart');
      return this.getEmptyChartOptions('pie');
    }

    const pieData = data.map(point => ({
      name: (point.value as any)[fields.nameField!],
      value: (point.value as any)[fields.valueField!]
    }));

    return {
      series: [{ type: 'pie', data: pieData, ...options?.series }]
    };
  }

  private adaptToScatterChart(data: UnifiedDataPoint[], options?: any): any {
    if (data.length === 1 && Array.isArray(data[0].value)) {
      const coordinateData = data[0].value;
      return {
        xAxis: { type: 'value', ...options?.xAxis },
        yAxis: { type: 'value', ...options?.yAxis },
        series: [{ type: 'scatter', data: coordinateData, ...(options?.series?.[0] || {}) }]
      };
    }
    
    const fields = this.detectChartFields(data, options);
    
    if (!fields.xField || !fields.yField) {
      console.warn('[EChartsAdapter] Could not detect x/y fields for scatter chart');
      return this.getEmptyChartOptions('scatter');
    }

    const scatterData = data.map(point => [
      (point.value as any)[fields.xField!],
      (point.value as any)[fields.yField!]
    ]);

    const seriesConfig = options?.series?.[0] || {};
    const { data: _, ...seriesConfigWithoutData } = seriesConfig;

    return {
      xAxis: { type: 'value', ...options?.xAxis },
      yAxis: { type: 'value', ...options?.yAxis },
      series: [{ type: 'scatter', data: scatterData, ...seriesConfigWithoutData }]
    };
  }

  private adaptToFunnelChart(data: UnifiedDataPoint[], options?: any): any {
    if (data.length === 1 && Array.isArray(data[0].value)) {
      const funnelData = data[0].value.map((item: any) => ({
        name: item.name || item.label || 'Unknown',
        value: item.value || item.count || 0
      }));
      return {
        series: [{ type: 'funnel', data: funnelData, ...options?.series?.[0] }]
      };
    }
    
    if (data.length > 0 && typeof data[0].value === 'object' && !Array.isArray(data[0].value)) {
      const funnelData = data.map(point => ({
        name: (point.value as any).name || (point.value as any).label || 'Unknown',
        value: (point.value as any).value || (point.value as any).count || 0
      }));
      return {
        series: [{ type: 'funnel', data: funnelData, ...options?.series?.[0] }]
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
      xAxis: { type: 'category', data: xData, ...options?.xAxis },
      yAxis: { type: 'value', ...options?.yAxis },
      series: [{ type: 'line', areaStyle: {}, data: yData, ...options?.series }]
    };
  }

  private detectChartFields(data: UnifiedDataPoint[], options?: any): {
    xField?: string;
    yField?: string;
    nameField?: string;
    valueField?: string;
  } {
    if (data.length === 0) return {};

    if (options) {
      const result: any = {};
      if (options.xField) result.xField = options.xField;
      if (options.yField) result.yField = options.yField;
      if (options.nameField) result.nameField = options.nameField;
      if (options.valueField) result.valueField = options.valueField;
      if (Object.keys(result).length > 0) {
        return result;
      }
    }

    const firstPoint = data[0];
    if (typeof firstPoint.value !== 'object' || firstPoint.value === null) {
      return {};
    }

    const fields = Object.keys(firstPoint.value);
    const result: any = {};

    result.xField = fields.find(field => {
      const value = (firstPoint.value as any)[field];
      return typeof value === 'string' || (typeof value === 'number' && field.toLowerCase().includes('date'));
    });

    result.yField = fields.find(field => {
      const value = (firstPoint.value as any)[field];
      return typeof value === 'number' && field !== result.xField;
    });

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
      // Basic charts
      case 'bar':
        return { ...baseOptions, xAxis: { type: 'category', data: [] }, yAxis: { type: 'value' }, series: [{ type: 'bar', data: [] }] };
      case 'line':
        return { ...baseOptions, xAxis: { type: 'category', data: [] }, yAxis: { type: 'value' }, series: [{ type: 'line', data: [] }] };
      case 'pie':
        return { ...baseOptions, tooltip: { trigger: 'item' }, series: [{ type: 'pie', data: [] }] };
      case 'scatter':
        return { ...baseOptions, xAxis: { type: 'value' }, yAxis: { type: 'value' }, series: [{ type: 'scatter', data: [] }] };
      case 'area':
        return { ...baseOptions, xAxis: { type: 'category', data: [] }, yAxis: { type: 'value' }, series: [{ type: 'line', areaStyle: {}, data: [] }] };
      
      // Special charts
      case 'radar':
        return { ...baseOptions, radar: { indicator: [] }, series: [{ type: 'radar', data: [] }] };
      case 'gauge':
        return { ...baseOptions, series: [{ type: 'gauge', data: [{ value: 0 }] }] };
      case 'funnel':
        return { ...baseOptions, series: [{ type: 'funnel', data: [] }] };
      case 'heatmap':
        return { ...baseOptions, xAxis: { type: 'category', data: [] }, yAxis: { type: 'category', data: [] }, series: [{ type: 'heatmap', data: [] }] };
      case 'candlestick':
        return { ...baseOptions, xAxis: { type: 'category', data: [] }, yAxis: { type: 'value' }, series: [{ type: 'candlestick', data: [] }] };
      case 'boxplot':
        return { ...baseOptions, xAxis: { type: 'category', data: [] }, yAxis: { type: 'value' }, series: [{ type: 'boxplot', data: [] }] };
      
      // Relationship charts
      case 'graph':
        return { ...baseOptions, series: [{ type: 'graph', data: [], links: [] }] };
      case 'sankey':
        return { ...baseOptions, series: [{ type: 'sankey', data: [], links: [] }] };
      case 'lines':
        return { ...baseOptions, geo: {}, series: [{ type: 'lines', data: [] }] };
      
      // Tree charts
      case 'treemap':
        return { ...baseOptions, series: [{ type: 'treemap', data: [] }] };
      case 'sunburst':
        return { ...baseOptions, series: [{ type: 'sunburst', data: [] }] };
      
      // Geographic charts
      case 'map':
        return { ...baseOptions, geo: {}, series: [{ type: 'map', data: [] }] };
      
      // Advanced charts
      case 'parallel':
        return { ...baseOptions, parallelAxis: [], series: [{ type: 'parallel', data: [] }] };
      case 'effectScatter':
        return { ...baseOptions, xAxis: { type: 'value' }, yAxis: { type: 'value' }, series: [{ type: 'effectScatter', data: [] }] };
      case 'pictorialBar':
        return { ...baseOptions, xAxis: { type: 'category', data: [] }, yAxis: { type: 'value' }, series: [{ type: 'pictorialBar', data: [] }] };
      case 'themeRiver':
        return { ...baseOptions, singleAxis: { type: 'time' }, series: [{ type: 'themeRiver', data: [] }] };
      
      // Custom
      case 'custom':
        return { ...baseOptions, series: [{ type: 'custom', data: [] }] };
      
      default:
        return baseOptions;
    }
  }
}

/**
 * Simple adapter registry for echarts plugin
 */
export class EChartsAdapterRegistry {
  private static adapter: EChartsAdapter | null = null;

  static getAdapter(): EChartsAdapter {
    if (!this.adapter) {
      this.adapter = new EChartsAdapter();
    }
    return this.adapter;
  }

  static getAdapterForFormat(targetFormat: string): EChartsAdapter | undefined {
    const adapter = this.getAdapter();
    if (adapter.canHandle(targetFormat)) {
      return adapter;
    }
    return undefined;
  }
}
