/**
 * Data Aggregation Plugin
 * 
 * Handles data aggregation operations including:
 * - Time series aggregation
 * - Group by aggregation
 * - Window functions
 * - Statistical aggregations
 */

import { UnifiedDataSet, UnifiedDataPoint } from '@/types/data-protocol';
import { BaseDataPreparationPlugin, type DataPreparationConfig, type DataPreparationResult } from '@/plugins/data-preparation/BaseDataPreparationPlugin';
import { PLUGIN_METADATA } from './metadata';

export interface DataAggregationConfig extends DataPreparationConfig {
  /** Group by fields */
  groupBy?: string[];
  
  /** Aggregation operations */
  aggregations?: Array<{
    /** Field to aggregate */
    field: string;
    /** Aggregation type */
    type: 'sum' | 'avg' | 'count' | 'min' | 'max' | 'median' | 'std' | 'first' | 'last';
    /** Output field name */
    as?: string;
  }>;
  
  /** Time series aggregation */
  timeSeries?: {
    /** Time field */
    timeField: string;
    /** Aggregation interval */
    interval: 'second' | 'minute' | 'hour' | 'day' | 'week' | 'month' | 'year';
    /** Aggregation method */
    method: 'sum' | 'avg' | 'count' | 'min' | 'max' | 'first' | 'last';
    /** Value field to aggregate */
    valueField: string;
  };
  
  /** Window functions */
  window?: {
    /** Window size */
    size: number;
    /** Window function */
    function: 'rolling-mean' | 'rolling-sum' | 'rolling-min' | 'rolling-max' | 'rolling-std';
    /** Field to apply window function to */
    field: string;
    /** Output field name */
    as?: string;
  };
}

export default class DataAggregationPlugin extends BaseDataPreparationPlugin {
  readonly metadata = {
    id: PLUGIN_METADATA.id,
    name: PLUGIN_METADATA.name,
    version: PLUGIN_METADATA.version,
    description: PLUGIN_METADATA.description,
    category: 'aggregation' as const
  };
  
  protected defaultConfig: DataAggregationConfig = {
    enabled: true,
    priority: 30, // After transformation
    continueOnError: false
  };
  
  async prepare(data: UnifiedDataSet, config?: DataAggregationConfig): Promise<DataPreparationResult> {
    if (!this.isEnabled(config)) {
      return this.createSuccessResult(data);
    }
    
    const startTime = Date.now();
    const mergedConfig = this.mergeConfig(config) as DataAggregationConfig;
    const warnings: string[] = [];
    let processedData = this.cloneDataSet(data);
    let recordsModified = 0;
    
    try {
      // Time series aggregation
      if (mergedConfig.timeSeries) {
        const result = this.aggregateTimeSeries(processedData, mergedConfig.timeSeries);
        processedData = result.data;
        recordsModified += result.modified;
        if (result.warnings) warnings.push(...result.warnings);
      }
      
      // Group by aggregation
      if (mergedConfig.groupBy && mergedConfig.aggregations) {
        const result = this.groupByAggregation(processedData, mergedConfig);
        processedData = result.data;
        recordsModified += result.modified;
        if (result.warnings) warnings.push(...result.warnings);
      }
      
      // Window functions
      if (mergedConfig.window) {
        const result = this.applyWindowFunction(processedData, mergedConfig.window);
        processedData = result.data;
        recordsModified += result.modified;
        if (result.warnings) warnings.push(...result.warnings);
      }
      
      const result = this.createSuccessResult(processedData, {
        processingTime: Date.now() - startTime,
        recordsProcessed: processedData.data.length,
        recordsModified
      });
      
      // Add warnings if any
      if (warnings.length > 0) {
        result.warnings = warnings;
      }
      
      return result;
    } catch (error) {
      return this.createErrorResult(
        error instanceof Error ? error.message : String(error),
        data,
        warnings
      );
    }
  }
  
  private aggregateTimeSeries(data: UnifiedDataSet, config: NonNullable<DataAggregationConfig['timeSeries']>): {
    data: UnifiedDataSet;
    modified: number;
    warnings?: string[];
  } {
    const warnings: string[] = [];
    const processedData = this.cloneDataSet(data);
    
    // Group data points by time interval
    const groups = new Map<string, UnifiedDataPoint[]>();
    
    for (const point of processedData.data) {
      const timeValue = this.getNestedValue(point.value, config.timeField);
      if (!timeValue) {
        warnings.push(`Missing time field '${config.timeField}' in data point`);
        continue;
      }
      
      const time = new Date(timeValue);
      if (isNaN(time.getTime())) {
        warnings.push(`Invalid time value: ${timeValue}`);
        continue;
      }
      
      const intervalKey = this.getIntervalKey(time, config.interval);
      if (!groups.has(intervalKey)) {
        groups.set(intervalKey, []);
      }
      groups.get(intervalKey)!.push(point);
    }
    
    // Aggregate each group
    const aggregatedData: UnifiedDataPoint[] = [];
    
    for (const [intervalKey, points] of groups.entries()) {
      const values = points
        .map(p => this.getNestedValue(p.value, config.valueField))
        .filter((v): v is number => typeof v === 'number' && !isNaN(v));
      
      if (values.length === 0) continue;
      
      let aggregatedValue: number;
      
      switch (config.method) {
        case 'sum':
          aggregatedValue = values.reduce((a, b) => a + b, 0);
          break;
        case 'avg':
          aggregatedValue = values.reduce((a, b) => a + b, 0) / values.length;
          break;
        case 'count':
          aggregatedValue = values.length;
          break;
        case 'min':
          aggregatedValue = Math.min(...values);
          break;
        case 'max':
          aggregatedValue = Math.max(...values);
          break;
        case 'first':
          aggregatedValue = values[0];
          break;
        case 'last':
          aggregatedValue = values[values.length - 1];
          break;
        default:
          aggregatedValue = values.reduce((a, b) => a + b, 0) / values.length;
      }
      
      aggregatedData.push({
        id: `aggregated-${intervalKey}`,
        timestamp: new Date(intervalKey).getTime(),
        value: {
          [config.timeField]: intervalKey,
          [config.valueField]: aggregatedValue
        },
        metadata: {
          source: 'time-series-aggregation',
          quality: 'good',
          tags: ['aggregated', config.interval]
        }
      });
    }
    
    processedData.data = aggregatedData.sort((a, b) => a.timestamp - b.timestamp);
    
    return {
      data: processedData,
      modified: processedData.data.length,
      warnings: warnings.length > 0 ? warnings : undefined
    };
  }
  
  private groupByAggregation(data: UnifiedDataSet, config: DataAggregationConfig): {
    data: UnifiedDataSet;
    modified: number;
    warnings?: string[];
  } {
    const warnings: string[] = [];
    const processedData = this.cloneDataSet(data);
    
    if (!config.groupBy || !config.aggregations) {
      return { data: processedData, modified: 0, warnings };
    }
    
    // Group data points
    const groups = new Map<string, UnifiedDataPoint[]>();
    
    for (const point of processedData.data) {
      const groupKey = config.groupBy
        .map(field => String(this.getNestedValue(point.value, field) ?? ''))
        .join('|');
      
      if (!groups.has(groupKey)) {
        groups.set(groupKey, []);
      }
      groups.get(groupKey)!.push(point);
    }
    
    // Aggregate each group
    const aggregatedData: UnifiedDataPoint[] = [];
    
    for (const [groupKey, points] of groups.entries()) {
      const groupValues = groupKey.split('|');
      const aggregated: any = {};
      
      // Add group by fields
      config.groupBy.forEach((field, idx) => {
        aggregated[field] = groupValues[idx];
      });
      
      // Apply aggregations
      for (const agg of config.aggregations) {
        const values = points
          .map(p => this.getNestedValue(p.value, agg.field))
          .filter((v): v is number => typeof v === 'number' && !isNaN(v));
        
        if (values.length === 0) {
          warnings.push(`No valid values for aggregation '${agg.field}' in group '${groupKey}'`);
          continue;
        }
        
        let result: number;
        
        switch (agg.type) {
          case 'sum':
            result = values.reduce((a, b) => a + b, 0);
            break;
          case 'avg':
            result = values.reduce((a, b) => a + b, 0) / values.length;
            break;
          case 'count':
            result = values.length;
            break;
          case 'min':
            result = Math.min(...values);
            break;
          case 'max':
            result = Math.max(...values);
            break;
          case 'median':
            const sorted = [...values].sort((a, b) => a - b);
            result = sorted[Math.floor(sorted.length / 2)];
            break;
          case 'std':
            const mean = values.reduce((a, b) => a + b, 0) / values.length;
            const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
            result = Math.sqrt(variance);
            break;
          case 'first':
            result = values[0];
            break;
          case 'last':
            result = values[values.length - 1];
            break;
          default:
            result = values.reduce((a, b) => a + b, 0) / values.length;
        }
        
        aggregated[agg.as || `${agg.field}_${agg.type}`] = result;
      }
      
      aggregatedData.push({
        id: `grouped-${groupKey}-${Date.now()}`,
        timestamp: points[0]?.timestamp || Date.now(),
        value: aggregated,
        metadata: {
          source: 'group-by-aggregation',
          quality: 'good',
          tags: ['aggregated', 'grouped']
        }
      });
    }
    
    processedData.data = aggregatedData;
    
    return {
      data: processedData,
      modified: processedData.data.length,
      warnings: warnings.length > 0 ? warnings : undefined
    };
  }
  
  private applyWindowFunction(data: UnifiedDataSet, config: NonNullable<DataAggregationConfig['window']>): {
    data: UnifiedDataSet;
    modified: number;
    warnings?: string[];
  } {
    const warnings: string[] = [];
    const processedData = this.cloneDataSet(data);
    
    const windowSize = config.size;
    const field = config.field;
    const outputField = config.as || `${field}_${config.function}`;
    
    // Extract values
    const values = processedData.data.map(p => {
      const val = this.getNestedValue(p.value, field);
      return typeof val === 'number' && !isNaN(val) ? val : null;
    });
    
    // Apply window function
    const windowValues: number[] = [];
    
    for (let i = 0; i < values.length; i++) {
      const windowStart = Math.max(0, i - windowSize + 1);
      const windowEnd = i + 1;
      const windowData = values.slice(windowStart, windowEnd).filter((v): v is number => v !== null);
      
      if (windowData.length === 0) {
        windowValues.push(0);
        continue;
      }
      
      let result: number;
      
      switch (config.function) {
        case 'rolling-mean':
          result = windowData.reduce((a, b) => a + b, 0) / windowData.length;
          break;
        case 'rolling-sum':
          result = windowData.reduce((a, b) => a + b, 0);
          break;
        case 'rolling-min':
          result = Math.min(...windowData);
          break;
        case 'rolling-max':
          result = Math.max(...windowData);
          break;
        case 'rolling-std':
          const mean = windowData.reduce((a, b) => a + b, 0) / windowData.length;
          const variance = windowData.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / windowData.length;
          result = Math.sqrt(variance);
          break;
        default:
          result = windowData.reduce((a, b) => a + b, 0) / windowData.length;
      }
      
      windowValues.push(result);
    }
    
    // Update data points
    processedData.data = processedData.data.map((point, idx) => ({
      ...point,
      value: this.setNestedValue(point.value, outputField, windowValues[idx])
    }));
    
    return {
      data: processedData,
      modified: processedData.data.length,
      warnings: warnings.length > 0 ? warnings : undefined
    };
  }
  
  private getIntervalKey(time: Date, interval: string): string {
    const year = time.getFullYear();
    const month = time.getMonth();
    const date = time.getDate();
    const hour = time.getHours();
    const minute = time.getMinutes();
    const second = time.getSeconds();
    
    switch (interval) {
      case 'year':
        return `${year}-01-01T00:00:00`;
      case 'month':
        return `${year}-${String(month + 1).padStart(2, '0')}-01T00:00:00`;
      case 'week':
        const weekStart = new Date(time);
        weekStart.setDate(date - time.getDay());
        return weekStart.toISOString().split('T')[0] + 'T00:00:00';
      case 'day':
        return `${year}-${String(month + 1).padStart(2, '0')}-${String(date).padStart(2, '0')}T00:00:00`;
      case 'hour':
        return `${year}-${String(month + 1).padStart(2, '0')}-${String(date).padStart(2, '0')}T${String(hour).padStart(2, '0')}:00:00`;
      case 'minute':
        return `${year}-${String(month + 1).padStart(2, '0')}-${String(date).padStart(2, '0')}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00`;
      case 'second':
        return `${year}-${String(month + 1).padStart(2, '0')}-${String(date).padStart(2, '0')}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;
      default:
        return time.toISOString();
    }
  }
  
  private getNestedValue(obj: any, path: string): any {
    if (!obj || !path) return undefined;
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }
  
  private setNestedValue(obj: any, path: string, value: any): any {
    if (!obj || !path) return obj;
    const keys = path.split('.');
    const lastKey = keys.pop()!;
    const target = keys.reduce((current, key) => {
      if (current[key] === undefined || current[key] === null) {
        current[key] = {};
      }
      return current[key];
    }, obj);
    target[lastKey] = value;
    return obj;
  }
}

