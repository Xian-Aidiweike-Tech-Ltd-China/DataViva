/**
 * Data Adapters
 * 
 * This module provides data adapters to convert UnifiedDataSet format
 * into various visualization-specific formats.
 * 
 * NOTE: ECharts-specific adapters have been moved to the echarts plugin
 * for better plugin encapsulation. This file now only contains generic
 * interfaces and utilities that may be used by multiple plugins.
 */

import { UnifiedDataSet } from '@/types/data-protocol';
import { DataSourceSchema } from '@/core/schemas/DataSourceSchema';

/**
 * Generic data adapter interface
 * 
 * Plugins should implement their own adapters based on this interface.
 */
export interface DataAdapter {
  adapt(unifiedData: UnifiedDataSet, targetFormat: string, options?: any): any;
  canHandle(targetFormat: string): boolean;
  validateData?(data: any, schema?: DataSourceSchema): boolean;
}

/**
 * Base data adapter with common utilities
 * 
 * Plugins can extend this class to create their own adapters.
 */
export abstract class BaseDataAdapter implements DataAdapter {
  abstract adapt(unifiedData: UnifiedDataSet, targetFormat: string, options?: any): any;
  abstract canHandle(targetFormat: string): boolean;

  /**
   * Extract field values from UnifiedDataPoint array
   */
  protected extractFieldValues(data: any[], fieldName: string): any[] {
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
  protected extractMultipleFields(data: any[], fieldNames: string[]): Record<string, any[]> {
    const result: Record<string, any[]> = {};
    
    fieldNames.forEach(fieldName => {
      result[fieldName] = this.extractFieldValues(data, fieldName);
    });
    
    return result;
  }

  // Backward-compatible helper methods
  // These were previously used by adapters and some unit tests.
  // Plugins may implement richer conversions in their own adapter layer.
  protected toKeyValuePairs(data: any[], keyField: string, valueField: string): Array<[any, any]> {
    const keys = this.extractFieldValues(data, keyField);
    const values = this.extractFieldValues(data, valueField);
    return keys.map((k, idx) => [k, values[idx]]);
  }

  protected toEChartsSeriesData(data: any[], valueField: string): any[] {
    return this.extractFieldValues(data, valueField);
  }

  protected toEChartsCategoryData(data: any[], categoryField: string): any[] {
    return this.extractFieldValues(data, categoryField);
  }
}

// Legacy type alias for backward compatibility (deprecated)
/** @deprecated Use DataAdapter instead */
export type IDataAdapter = DataAdapter;

// NOTE: ECharts-specific adapters (EChartsAdapter, ChartMappingStrategies, etc.)
// have been moved to src/plugins/presentation/echarts-plugin/src/adapters/
// for better plugin encapsulation and architecture compliance.
