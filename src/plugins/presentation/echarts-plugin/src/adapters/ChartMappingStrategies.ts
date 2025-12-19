/**
 * Chart-Specific Mapping Strategies
 * 
 * Implements different mapping strategies based on data patterns and chart types.
 */

/**
 * Chart-Specific Mapping Strategies
 * 
 * Implements different mapping strategies based on data patterns and chart types.
 * 
 * Moved from core layer to echarts plugin for better plugin encapsulation.
 */

import { UnifiedDataSet } from '@/types/data-protocol';
import { DataPattern, DataPatternDetector, PatternDetectionResult } from './DataPatternDetector';

export interface MappingResult {
  xAxis?: any;
  yAxis?: any;
  series?: any[];
  data?: any;
  metadata?: any;
  [key: string]: any;
}

export class ChartMappingStrategies {
  /**
   * Map data based on detected pattern and chart type
   */
  static mapData(unifiedData: UnifiedDataSet, chartType: string, options?: any): MappingResult {
    const detection = DataPatternDetector.detect(unifiedData);
    const strategy = DataPatternDetector.getMappingStrategy(detection.pattern, chartType);
    
    
    switch (strategy) {
      case 'direct_array_pairing':
        return this.directArrayPairing(unifiedData, detection, options);
      case 'multi_series_extraction':
        return this.multiSeriesExtraction(unifiedData, detection, options);
      case 'object_to_name_value_pairs':
        return this.objectToNameValuePairs(unifiedData, detection, options);
      case 'direct_object_array':
        return this.directObjectArray(unifiedData, detection, options);
      case 'direct_coordinate_array':
        return this.directCoordinateArray(unifiedData, detection, options);
      case 'single_value_display':
        return this.singleValueDisplay(unifiedData, detection, options);
      default:
        return this.defaultMapping(unifiedData, detection, options);
    }
  }

  /**
   * Direct array pairing for simple time series data
   * Pattern: {x: [...], y: [...]}
   * Charts: bar, line, area
   */
  private static directArrayPairing(
    unifiedData: UnifiedDataSet, 
    detection: PatternDetectionResult, 
    options?: any
  ): MappingResult {
    const data = unifiedData.data[0].value as Record<string, any>;
    const xField = options?.dataFormat?.xField || detection.metadata.xField;
    const yField = options?.dataFormat?.yField || detection.metadata.yField;
    
    return {
      xAxis: {
        type: 'category',
        data: data[xField!],
        ...options?.xAxis
      },
      yAxis: {
        type: 'value',
        ...options?.yAxis
      },
      series: [{
        type: options?.chartType || 'bar',
        data: data[yField!],
        ...options?.series?.[0]
      }]
    };
  }

  /**
   * Multi-series extraction for complex time series data
   * Pattern: {x: [...], series: [{name, data: [...]}]}
   * Charts: line, bar
   */
  private static multiSeriesExtraction(
    unifiedData: UnifiedDataSet, 
    detection: PatternDetectionResult, 
    options?: any
  ): MappingResult {
    const data = unifiedData.data[0].value as Record<string, any>;
    const xField = options?.dataFormat?.xField || detection.metadata.xField;
    const seriesField = options?.dataFormat?.seriesField || detection.metadata.seriesField;
    
    // Validate required fields
    if (!seriesField || !data[seriesField] || !Array.isArray(data[seriesField])) {
      console.warn('[ChartMappingStrategies] multiSeriesExtraction: Invalid seriesField', { seriesField, dataKeys: Object.keys(data) });
      return this.getEmptyResult(options?.chartType || 'line');
    }
    
    if (!xField || !data[xField] || !Array.isArray(data[xField])) {
      console.warn('[ChartMappingStrategies] multiSeriesExtraction: Invalid xField', { xField, dataKeys: Object.keys(data) });
      return this.getEmptyResult(options?.chartType || 'line');
    }
    
    // Extract series data
    const seriesData = data[seriesField].map((series: any) => {
      if (!series || typeof series !== 'object') {
        console.warn('[ChartMappingStrategies] multiSeriesExtraction: Invalid series item', series);
        return null;
      }
      
      // Handle both {name, data} and {name, data: [...]} structures
      const seriesName = series.name || series.label || 'Series';
      const seriesDataArray = Array.isArray(series.data) ? series.data : [];
      
      return {
        name: seriesName,
        type: options?.chartType || 'line',
        data: seriesDataArray,
        ...options?.series?.find((s: any) => s.name === seriesName)
      };
    }).filter((s: any) => s !== null); // Remove invalid series

    if (seriesData.length === 0) {
      console.warn('[ChartMappingStrategies] multiSeriesExtraction: No valid series found');
      return this.getEmptyResult(options?.chartType || 'line');
    }

    return {
      xAxis: {
        type: 'category',
        data: data[xField],
        ...options?.xAxis
      },
      yAxis: {
        type: 'value',
        ...options?.yAxis
      },
      series: seriesData
    };
  }
  
  /**
   * Get empty result for failed mapping
   */
  private static getEmptyResult(chartType: string): MappingResult {
    return {
      xAxis: {
        type: 'category',
        data: []
      },
      yAxis: {
        type: 'value'
      },
      series: [{
        type: chartType,
        data: []
      }]
    };
  }

  /**
   * Object to name-value pairs for pie charts
   * Pattern: {key1: value1, key2: value2}
   * Charts: pie, donut
   */
  private static objectToNameValuePairs(
    unifiedData: UnifiedDataSet, 
    _detection: PatternDetectionResult, 
    options?: any
  ): MappingResult {
    const data = unifiedData.data[0].value as Record<string, any>;
    const pieData: Array<{name: string, value: number, itemStyle?: any}> = [];
    
    // Use data mapping if provided
    if (options?.dataMapping && Array.isArray(options.dataMapping)) {
      for (const mapping of options.dataMapping) {
        if (data[mapping.sourceField] !== undefined) {
          pieData.push({
            name: mapping.transformation?.config?.name || mapping.sourceField,
            value: data[mapping.sourceField],
            itemStyle: mapping.transformation?.config?.color ? 
              { color: mapping.transformation.config.color } : undefined
          });
        }
      }
    } else {
      // Auto-generate from object keys
      for (const [key, value] of Object.entries(data)) {
        if (typeof value === 'number') {
          pieData.push({
            name: key,
            value: value
          });
        }
      }
    }

    return {
      series: [{
        type: options?.chartType || 'pie',
        data: pieData,
        ...options?.series?.[0]
      }]
    };
  }

  /**
   * Direct object array for table data
   * Pattern: [{field1: val1, field2: val2}]
   * Charts: table, list
   */
  private static directObjectArray(
    unifiedData: UnifiedDataSet, 
    detection: PatternDetectionResult, 
    options?: any
  ): MappingResult {
    const data = unifiedData.data[0].value as any[];
    
    // Handle funnel charts specifically
    if (options?.chartType === 'funnel') {
      const { nameField, valueField } = detection.metadata;
      const funnelData = data.map((item: any) => ({
        name: item[nameField || 'name'],
        value: item[valueField || 'value']
      }));
      
      return {
        series: [{
          type: 'funnel',
          data: funnelData,
          ...options?.series?.[0]
        }]
      };
    }
    
    // Default behavior for other chart types
    return {
      data: data,
      metadata: {
        columns: detection.metadata.objectKeys,
        rowCount: detection.metadata.arrayLength
      }
    };
  }

  /**
   * Direct coordinate array for scatter plots
   * Pattern: [[x1, y1], [x2, y2]]
   * Charts: scatter, bubble
   */
  private static directCoordinateArray(
    unifiedData: UnifiedDataSet, 
    _detection: PatternDetectionResult, 
    options?: any
  ): MappingResult {
    const data = unifiedData.data[0].value as number[][];
    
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
        type: options?.chartType || 'scatter',
        data: data,
        ...options?.series?.[0]
      }]
    };
  }

  /**
   * Single value display for gauges and KPIs
   * Pattern: Single primitive value
   * Charts: gauge, kpi
   */
  private static singleValueDisplay(
    unifiedData: UnifiedDataSet, 
    _detection: PatternDetectionResult, 
    options?: any
  ): MappingResult {
    const value = unifiedData.data[0].value;
    
    return {
      series: [{
        type: options?.chartType || 'gauge',
        data: [{ value }],
        ...options?.series?.[0]
      }]
    };
  }

  /**
   * Default mapping fallback
   */
  private static defaultMapping(
    unifiedData: UnifiedDataSet, 
    _detection: PatternDetectionResult, 
    options?: any
  ): MappingResult {
    console.warn('[ChartMappingStrategies] Using default mapping for unknown pattern');

    // Special-case radar: attempt to map common radar payload shapes into valid radar options.
    // This prevents returning empty series data which will always fail validation.
    if (options?.chartType === 'radar') {
      const value = unifiedData?.data?.[0]?.value as any;

      // Shape A: value already looks like an ECharts radar option fragment
      // { radar: { indicator: [...] }, series: [{ data: [{ name, value: [...] }, ...] }] }
      const embeddedIndicator = value?.radar?.indicator;
      const embeddedSeriesData = value?.series?.[0]?.data;
      if (Array.isArray(embeddedIndicator) && embeddedIndicator.length > 0 && Array.isArray(embeddedSeriesData) && embeddedSeriesData.length > 0) {
        return {
          radar: {
            ...(value.radar || {}),
            ...(options?.radar || {})
          },
          series: [
            {
              ...(value.series?.[0] || {}),
              type: 'radar',
              ...(options?.series?.[0] || {})
            }
          ]
        };
      }

      // Shape B: value provides indicator + series arrays directly
      // { indicator: [...], series: [{ name, value: [...] }, ...] }
      const directIndicator = value?.indicator;
      const directSeries = value?.series;
      if (Array.isArray(directIndicator) && directIndicator.length > 0 && Array.isArray(directSeries) && directSeries.length > 0) {
        return {
          radar: {
            indicator: directIndicator,
            ...(options?.radar || {})
          },
          series: [
            {
              type: 'radar',
              data: directSeries,
              ...(options?.series?.[0] || {})
            }
          ]
        };
      }

      // Shape C: value provides indicators + data
      // { indicators: [{name,max}, ...], data: [{name, value:[...]}, ...] }
      const directIndicators = value?.indicators;
      const directRadarData = value?.data;
      if (Array.isArray(directIndicators) && directIndicators.length > 0 && Array.isArray(directRadarData) && directRadarData.length > 0) {
        return {
          radar: {
            indicator: directIndicators,
            ...(options?.radar || {})
          },
          series: [
            {
              type: 'radar',
              data: directRadarData,
              ...(options?.series?.[0] || {})
            }
          ]
        };
      }

      console.warn('[ChartMappingStrategies] Radar default mapping could not infer indicator/series from data. Expected value to include either {radar:{indicator}, series:[{data:[{name,value:[]}]}]} or {indicator:[...], series:[{name,value:[]}, ...]}.');
      try {
        const keys = value && typeof value === 'object' ? Object.keys(value) : [];
        console.warn('[ChartMappingStrategies] Radar data value keys', keys);
        if (value?.radar && typeof value.radar === 'object') {
          console.warn('[ChartMappingStrategies] Radar value.radar keys', Object.keys(value.radar));
        }
        if (Array.isArray(value?.series)) {
          console.warn('[ChartMappingStrategies] Radar value.series[0] keys', value.series[0] ? Object.keys(value.series[0]) : []);
        }
      } catch (_e) {
        // ignore
      }
    }
    
    return {
      series: [{
        type: options?.chartType || 'bar',
        data: [],
        ...options?.series?.[0]
      }]
    };
  }

  /**
   * Validate mapping result
   */
  static validateMappingResult(result: MappingResult, chartType: string): boolean {
    if (!result.series || result.series.length === 0) {
      console.warn(`[ChartMappingStrategies] No series data for ${chartType} chart`);
      return false;
    }

    const firstSeries = result.series[0];
    if (!firstSeries.data || firstSeries.data.length === 0) {
      console.warn(`[ChartMappingStrategies] No data in series for ${chartType} chart`);
      return false;
    }

    return true;
  }

  /**
   * Get mapping hints for configuration
   */
  static getMappingHints(pattern: DataPattern, chartType: string): any {
    const hints = {
      [DataPattern.PAIRED_ARRAYS]: {
        'bar': {
          requiredFields: ['xField', 'yField'],
          optionalFields: ['series'],
          description: 'Requires x-axis and y-axis field names'
        },
        'line': {
          requiredFields: ['xField', 'yField'],
          optionalFields: ['series'],
          description: 'Requires x-axis and y-axis field names'
        }
      },
      [DataPattern.MULTI_SERIES]: {
        'line': {
          requiredFields: ['xField', 'seriesField'],
          optionalFields: ['series'],
          description: 'Requires x-axis field and series field containing name/data objects'
        }
      },
      [DataPattern.KEY_VALUE_OBJECT]: {
        'pie': {
          requiredFields: [],
          optionalFields: ['dataMapping'],
          description: 'Can use dataMapping for custom names and colors'
        }
      },
      [DataPattern.OBJECT_ARRAY]: {
        'table': {
          requiredFields: [],
          optionalFields: ['columns'],
          description: 'Direct object array, can specify column configuration'
        }
      },
      [DataPattern.COORDINATE_ARRAY]: {
        'scatter': {
          requiredFields: [],
          optionalFields: ['series'],
          description: 'Direct coordinate array [[x,y], [x,y]]'
        }
      }
    };

    return (hints as any)[pattern]?.[chartType] || {};
  }
}
