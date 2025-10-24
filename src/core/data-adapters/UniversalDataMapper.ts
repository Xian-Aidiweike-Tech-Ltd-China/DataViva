/**
 * Universal Data Mapper
 * 
 * Handles any data structure from data sources and maps it to visualization-specific formats.
 * This is the core mapping engine that can adapt to any data format.
 */

import { UnifiedDataSet } from '@/types/data-protocol';
import { DataPattern, DataPatternDetector, PatternDetectionResult } from './DataPatternDetector';

export interface UniversalMappingOptions {
  chartType: string;
  dataFormat?: {
    xField?: string;
    yField?: string;
    nameField?: string;
    valueField?: string;
    seriesField?: string;
    coordinateFields?: string[];
    timeField?: string;
    categoryField?: string;
  };
  dataMapping?: Array<{
    sourceField: string;
    targetField: string;
    transformation?: {
      type: 'direct' | 'sum' | 'count' | 'average' | 'max' | 'min' | 'custom';
      config?: any;
    };
  }>;
  validation?: {
    requiredFields?: string[];
    minDataPoints?: number;
    maxDataPoints?: number;
  };
  series?: any[];
  xAxis?: any;
  yAxis?: any;
}

export interface UniversalMappingResult {
  xAxis?: any;
  yAxis?: any;
  series?: any[];
  data?: any;
  metadata?: {
    pattern: DataPattern;
    confidence: number;
    mappingStrategy: string;
    dataQuality: 'excellent' | 'good' | 'fair' | 'poor';
    warnings?: string[];
    suggestions?: string[];
  };
}

export class UniversalDataMapper {
  /**
   * Map any data structure to visualization format
   */
  static mapData(unifiedData: UnifiedDataSet, options: UniversalMappingOptions): UniversalMappingResult {
    const detection = DataPatternDetector.detect(unifiedData);
    const strategy = this.selectMappingStrategy(detection, options);
    
    try {
      const result = this.executeMappingStrategy(unifiedData, detection, options, strategy);
      
      // Validate the result
      const validation = this.validateMappingResult(result, options);
      
      return {
        ...result,
        metadata: {
          pattern: detection.pattern,
          confidence: detection.confidence,
          mappingStrategy: strategy,
          dataQuality: validation.quality,
          warnings: validation.warnings,
          suggestions: validation.suggestions
        }
      };
    } catch (error) {
      console.error('[UniversalDataMapper] Mapping failed:', error);
      return this.createFallbackResult(unifiedData, options, error);
    }
  }

  /**
   * Select the best mapping strategy based on pattern and chart type
   */
  private static selectMappingStrategy(detection: PatternDetectionResult, options: UniversalMappingOptions): string {
    const { pattern } = detection;
    const { chartType } = options;

    // Strategy selection matrix
    const strategies: Record<DataPattern, Record<string, string>> = {
      [DataPattern.PAIRED_ARRAYS]: {
        'bar': 'paired_arrays_to_bar',
        'line': 'paired_arrays_to_line',
        'area': 'paired_arrays_to_area',
        'scatter': 'paired_arrays_to_scatter'
      },
      [DataPattern.MULTI_SERIES]: {
        'line': 'multi_series_to_line',
        'bar': 'multi_series_to_bar',
        'area': 'multi_series_to_area'
      },
      [DataPattern.KEY_VALUE_OBJECT]: {
        'pie': 'key_value_to_pie',
        'donut': 'key_value_to_pie',
        'bar': 'key_value_to_bar',
        'line': 'key_value_to_line'
      },
      [DataPattern.OBJECT_ARRAY]: {
        'table': 'object_array_to_table',
        'funnel': 'object_array_to_funnel',
        'pie': 'object_array_to_pie',
        'bar': 'object_array_to_bar',
        'line': 'object_array_to_line',
        'scatter': 'object_array_to_scatter'
      },
      [DataPattern.COORDINATE_ARRAY]: {
        'scatter': 'coordinate_array_to_scatter',
        'bubble': 'coordinate_array_to_bubble',
        'line': 'coordinate_array_to_line'
      },
      [DataPattern.SINGLE_VALUE]: {
        'gauge': 'single_value_to_gauge',
        'kpi': 'single_value_to_kpi',
        'number': 'single_value_to_number'
      },
      [DataPattern.UNKNOWN]: {}
    };

    return strategies[pattern]?.[chartType] || 'universal_fallback';
  }

  /**
   * Execute the selected mapping strategy
   */
  private static executeMappingStrategy(
    unifiedData: UnifiedDataSet, 
    detection: PatternDetectionResult, 
    options: UniversalMappingOptions, 
    strategy: string
  ): UniversalMappingResult {
    switch (strategy) {
      case 'paired_arrays_to_bar':
      case 'paired_arrays_to_line':
      case 'paired_arrays_to_area':
        return this.mapPairedArrays(unifiedData, detection, options);
      
      case 'multi_series_to_line':
      case 'multi_series_to_bar':
      case 'multi_series_to_area':
        return this.mapMultiSeries(unifiedData, detection, options);
      
      case 'key_value_to_pie':
        return this.mapKeyValueToPie(unifiedData, detection, options);
      
      case 'object_array_to_table':
        return this.mapObjectArrayToTable(unifiedData, detection, options);
      
      case 'object_array_to_funnel':
        return this.mapObjectArrayToFunnel(unifiedData, detection, options);
      
      case 'object_array_to_pie':
        return this.mapObjectArrayToPie(unifiedData, detection, options);
      
      case 'object_array_to_bar':
      case 'object_array_to_line':
        return this.mapObjectArrayToBarLine(unifiedData, detection, options);
      
      case 'object_array_to_scatter':
        return this.mapObjectArrayToScatter(unifiedData, detection, options);
      
      case 'coordinate_array_to_scatter':
        return this.mapCoordinateArrayToScatter(unifiedData, detection, options);
      
      case 'single_value_to_gauge':
      case 'single_value_to_kpi':
        return this.mapSingleValue(unifiedData, detection, options);
      
      default:
        return this.mapUniversalFallback(unifiedData, detection, options);
    }
  }

  /**
   * Map paired arrays (e.g., {x: [...], y: [...]}) to bar/line/area charts
   */
  private static mapPairedArrays(
    unifiedData: UnifiedDataSet, 
    detection: PatternDetectionResult, 
    options: UniversalMappingOptions
  ): UniversalMappingResult {
    const data = unifiedData.data[0].value as Record<string, any>;
    const { xField, yField } = this.resolveFieldNames(detection, options);
    
    return {
      xAxis: {
        type: 'category',
        data: data[xField] || [],
        ...options.xAxis
      },
      yAxis: {
        type: 'value',
        ...options.yAxis
      },
      series: [{
        type: options.chartType,
        data: data[yField] || [],
        ...options.series?.[0]
      }]
    };
  }

  /**
   * Map multi-series data to line/bar/area charts
   */
  private static mapMultiSeries(
    unifiedData: UnifiedDataSet, 
    detection: PatternDetectionResult, 
    options: UniversalMappingOptions
  ): UniversalMappingResult {
    const data = unifiedData.data[0].value as Record<string, any>;
    const { xField, seriesField } = this.resolveFieldNames(detection, options);
    
    const series = data[seriesField]?.map((s: any) => ({
      name: s.name,
      type: options.chartType,
      data: s.data || [],
      ...options.series?.[0]
    })) || [];

    return {
      xAxis: {
        type: 'category',
        data: data[xField] || [],
        ...options.xAxis
      },
      yAxis: {
        type: 'value',
        ...options.yAxis
      },
      series
    };
  }

  /**
   * Map key-value object to pie chart
   */
  private static mapKeyValueToPie(
    unifiedData: UnifiedDataSet, 
    _detection: PatternDetectionResult, 
    options: UniversalMappingOptions
  ): UniversalMappingResult {
    const data = unifiedData.data[0].value as Record<string, any>;
    const pieData = Object.entries(data)
      .filter(([_, value]) => typeof value === 'number')
      .map(([name, value]) => ({ name, value }));

    return {
      series: [{
        type: 'pie',
        data: pieData,
        ...options.series?.[0]
      }]
    };
  }

  /**
   * Map object array to table
   */
  private static mapObjectArrayToTable(
    unifiedData: UnifiedDataSet, 
    detection: PatternDetectionResult, 
    _options: UniversalMappingOptions
  ): UniversalMappingResult {
    const data = unifiedData.data[0].value as any[];
    
    return {
      data: data,
      metadata: {
        pattern: detection.pattern,
        confidence: detection.confidence,
        mappingStrategy: 'object_array_to_table',
        dataQuality: 'good' as const,
        // columns: detection.metadata.objectKeys,
        // rowCount: data.length
      }
    };
  }

  /**
   * Map object array to funnel chart
   */
  private static mapObjectArrayToFunnel(
    unifiedData: UnifiedDataSet, 
    detection: PatternDetectionResult, 
    options: UniversalMappingOptions
  ): UniversalMappingResult {
    const data = unifiedData.data[0].value as any[];
    const { nameField, valueField } = this.resolveFieldNames(detection, options);
    
    const funnelData = data.map((item: any) => ({
      name: item[nameField] || item.name,
      value: item[valueField] || item.value
    }));

    return {
      series: [{
        type: 'funnel',
        data: funnelData,
        ...options.series?.[0]
      }]
    };
  }

  /**
   * Map object array to pie chart
   */
  private static mapObjectArrayToPie(
    unifiedData: UnifiedDataSet, 
    detection: PatternDetectionResult, 
    options: UniversalMappingOptions
  ): UniversalMappingResult {
    const data = unifiedData.data[0].value as any[];
    const { nameField, valueField } = this.resolveFieldNames(detection, options);
    
    const pieData = data.map((item: any) => ({
      name: item[nameField] || item.name,
      value: item[valueField] || item.value
    }));

    return {
      series: [{
        type: 'pie',
        data: pieData,
        ...options.series?.[0]
      }]
    };
  }

  /**
   * Map object array to bar/line chart
   */
  private static mapObjectArrayToBarLine(
    unifiedData: UnifiedDataSet, 
    detection: PatternDetectionResult, 
    options: UniversalMappingOptions
  ): UniversalMappingResult {
    const data = unifiedData.data[0].value as any[];
    const { nameField, valueField } = this.resolveFieldNames(detection, options);
    
    const categories = data.map((item: any) => item[nameField] || item.name);
    const values = data.map((item: any) => item[valueField] || item.value);

    return {
      xAxis: {
        type: 'category',
        data: categories,
        ...options.xAxis
      },
      yAxis: {
        type: 'value',
        ...options.yAxis
      },
      series: [{
        type: options.chartType,
        data: values,
        ...options.series?.[0]
      }]
    };
  }

  /**
   * Map object array to scatter chart
   */
  private static mapObjectArrayToScatter(
    unifiedData: UnifiedDataSet, 
    detection: PatternDetectionResult, 
    options: UniversalMappingOptions
  ): UniversalMappingResult {
    const data = unifiedData.data[0].value as any[];
    const { xField, yField } = this.resolveFieldNames(detection, options);
    
    const scatterData = data.map((item: any) => [
      item[xField] || item.x,
      item[yField] || item.y
    ]);

    return {
      xAxis: {
        type: 'value',
        ...options.xAxis
      },
      yAxis: {
        type: 'value',
        ...options.yAxis
      },
      series: [{
        type: 'scatter',
        data: scatterData,
        ...options.series?.[0]
      }]
    };
  }

  /**
   * Map coordinate array to scatter chart
   */
  private static mapCoordinateArrayToScatter(
    unifiedData: UnifiedDataSet, 
    _detection: PatternDetectionResult, 
    options: UniversalMappingOptions
  ): UniversalMappingResult {
    const data = unifiedData.data[0].value as number[][];

    return {
      xAxis: {
        type: 'value',
        ...options.xAxis
      },
      yAxis: {
        type: 'value',
        ...options.yAxis
      },
      series: [{
        type: 'scatter',
        data: data,
        ...options.series?.[0]
      }]
    };
  }

  /**
   * Map single value to gauge/KPI
   */
  private static mapSingleValue(
    unifiedData: UnifiedDataSet, 
    _detection: PatternDetectionResult, 
    options: UniversalMappingOptions
  ): UniversalMappingResult {
    const value = unifiedData.data[0].value as number;

    return {
      series: [{
        type: options.chartType,
        data: [{ value }],
        ...options.series?.[0]
      }]
    };
  }

  /**
   * Universal fallback mapping for unknown patterns
   */
  private static mapUniversalFallback(
    unifiedData: UnifiedDataSet, 
    _detection: PatternDetectionResult, 
    _options: UniversalMappingOptions
  ): UniversalMappingResult {
    const data = unifiedData.data[0].value;
    
    // Try to intelligently map based on data structure
    if (Array.isArray(data)) {
      if (data.length > 0 && typeof data[0] === 'object') {
        // Object array - try to map to table or bar chart
        const keys = Object.keys(data[0]);
        const numericKeys = keys.filter(key => 
          data.some((item: any) => typeof item[key] === 'number')
        );
        const stringKeys = keys.filter(key => 
          data.some((item: any) => typeof item[key] === 'string')
        );

        if (numericKeys.length > 0 && stringKeys.length > 0) {
          // Map to bar chart
          const categoryField = stringKeys[0];
          const valueField = numericKeys[0];
          
          return {
            xAxis: {
              type: 'category',
              data: data.map((item: any) => item[categoryField])
            },
            yAxis: { type: 'value' },
            series: [{
              type: 'bar',
              data: data.map((item: any) => item[valueField])
            }]
          };
        } else {
          // Map to table
          return {
            data: data,
            metadata: {
              pattern: DataPattern.UNKNOWN,
              confidence: 0,
              mappingStrategy: 'fallback',
              dataQuality: 'poor' as const
            }
          };
        }
      } else {
        // Primitive array - map to line chart
        return {
          xAxis: {
            type: 'category',
            data: data.map((_, index) => index.toString())
          },
          yAxis: { type: 'value' },
          series: [{
            type: 'line',
            data: data
          }]
        };
      }
    } else if (typeof data === 'object') {
      // Object - try to map to pie chart
      const entries = Object.entries(data).filter(([_, value]) => typeof value === 'number');
      if (entries.length > 0) {
        return {
          series: [{
            type: 'pie',
            data: entries.map(([name, value]) => ({ name, value }))
          }]
        };
      }
    }

    // Ultimate fallback - return raw data
    return {
      data: data,
      metadata: {
        pattern: _detection.pattern,
        confidence: _detection.confidence,
        mappingStrategy: 'universal_fallback',
        dataQuality: 'poor' as const,
        warnings: ['Unable to determine appropriate mapping strategy'],
        suggestions: ['Consider providing explicit dataFormat configuration']
      }
    };
  }

  /**
   * Resolve field names from detection metadata and options
   */
  private static resolveFieldNames(detection: PatternDetectionResult, options: UniversalMappingOptions): {
    xField: string;
    yField: string;
    nameField: string;
    valueField: string;
    seriesField: string;
  } {
    return {
      xField: options.dataFormat?.xField || detection.metadata.xField || 'x',
      yField: options.dataFormat?.yField || detection.metadata.yField || 'y',
      nameField: options.dataFormat?.nameField || detection.metadata.nameField || 'name',
      valueField: options.dataFormat?.valueField || detection.metadata.valueField || 'value',
      seriesField: options.dataFormat?.seriesField || detection.metadata.seriesField || 'series'
    };
  }

  /**
   * Validate mapping result
   */
  private static validateMappingResult(result: any, options: UniversalMappingOptions): {
    quality: 'excellent' | 'good' | 'fair' | 'poor';
    warnings: string[];
    suggestions: string[];
  } {
    const warnings: string[] = [];
    const suggestions: string[] = [];
    let quality: 'excellent' | 'good' | 'fair' | 'poor' = 'excellent';

    // Check if series data exists
    if (result.series && result.series.length > 0) {
      const hasData = result.series.some((s: any) => s.data && s.data.length > 0);
      if (!hasData) {
        warnings.push('No data found in series');
        quality = 'poor';
      }
    }

    // Check data quality
    if (result.series) {
      result.series.forEach((s: any, index: number) => {
        if (s.data && s.data.length === 0) {
          warnings.push(`Series ${index} has no data`);
          quality = 'poor';
        } else if (s.data && s.data.length < 3) {
          warnings.push(`Series ${index} has very little data (${s.data.length} points)`);
          if (quality === 'excellent') quality = 'good';
        }
      });
    }

    // Check for missing axes
    if (['bar', 'line', 'area', 'scatter'].includes(options.chartType)) {
      if (!result.xAxis) {
        warnings.push('Missing x-axis configuration');
        quality = 'fair';
      }
      if (!result.yAxis) {
        warnings.push('Missing y-axis configuration');
        quality = 'fair';
      }
    }

    // Add suggestions based on warnings
    if (warnings.length > 0) {
      suggestions.push('Consider providing explicit dataFormat configuration');
      suggestions.push('Check data source format and field mappings');
    }

    return { quality, warnings, suggestions };
  }

  /**
   * Create fallback result when mapping fails
   */
  private static createFallbackResult(
    unifiedData: UnifiedDataSet, 
    _options: UniversalMappingOptions, 
    error: any
  ): UniversalMappingResult {
    return {
      data: unifiedData.data[0]?.value || {},
      metadata: {
        pattern: DataPattern.UNKNOWN,
        confidence: 0,
        mappingStrategy: 'error_fallback',
        dataQuality: 'poor' as const,
        warnings: [`Mapping failed: ${error.message}`],
        suggestions: [
          'Check data format compatibility',
          'Verify field mappings',
          'Consider using a different chart type'
        ]
      }
    };
  }
}
