/**
 * Data Extractor
 * 
 * Handles data extraction from UnifiedDataSet format.
 * This abstracts away data format handling boilerplate.
 */

import type { UnifiedDataSet } from '@/types/data-protocol';

export class DataExtractor {
  /**
   * Extract data from UnifiedDataSet or return as-is
   */
  static extract(data: any): any {
    if (!data) {
      console.warn('[DataExtractor] ⚠️ No data provided, returning empty object');
      return {};
    }

    // Check if this is UnifiedDataSet format
    if (this.isUnifiedDataSet(data)) {
      console.log('[DataExtractor] ✅ Detected UnifiedDataSet', {
        dataLength: data.data?.length || 0,
        hasSchema: !!data.schema,
        schemaFields: data.schema?.fields?.map((f: any) => f.name) || []
      });
      // Extract data points
      if (data.data && Array.isArray(data.data) && data.data.length > 0) {
        // If all data points have 'value' property, check if we should merge them
        // This handles cases where DataTransformer created multiple data points from an array
        const allHaveValues = data.data.every((item: any) => item && item.value !== undefined);
        
        if (allHaveValues && data.data.length > 1) {
          // Check if values are objects that should be merged (like {temperature: {...}, noise: {...}})
          const firstValue = data.data[0].value as any;
          const areNestedObjects = typeof firstValue === 'object' && firstValue !== null && 
            !Array.isArray(firstValue) && 
            Object.keys(firstValue).some((key: string) => typeof (firstValue as any)[key] === 'object');
          
          if (areNestedObjects) {
            // Merge all value objects into one (for cases like {temperature: {...}, noise: {...}})
            const merged: any = {};
            data.data.forEach((item: any) => {
              if (item.value && typeof item.value === 'object') {
                Object.assign(merged, item.value);
              }
            });
            return merged;
          }
          
          // Multiple data points with primitive/array values - return array of values for transformation
          return data.data.map((item: any) => item.value);
        }
        
        // Single data point or mixed format - extract first item's value
        const firstItem = data.data[0];
        if (firstItem && firstItem.value !== undefined) {
          // Check if the value is already a nested object structure (like {temperature: {...}, noise: {...}})
          const value = firstItem.value as any;
          if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
            // Check if it looks like a nested metric object structure
            const keys = Object.keys(value);
            const hasMetricStructure = keys.some((key: string) => {
              const nestedValue = (value as any)[key];
              return typeof nestedValue === 'object' && nestedValue !== null && 
                ('value' in nestedValue || 'title' in nestedValue);
            });
            if (hasMetricStructure) {
              // Return the nested object as-is
              return value;
            }
          }
          return value;
        }
        return firstItem;
      }
      return {};
    }

    // Check if it's a UnifiedDataResponse wrapper
    if (data.data && Array.isArray(data.data) && data.data.length > 0) {
      const firstItem = data.data[0];
      if (firstItem && (firstItem.id || firstItem.value !== undefined)) {
        // This might be UnifiedDataPoint array - check if items have 'id' field (UnifiedDataPoint)
        // If all items have 'id' or 'value' fields, treat as UnifiedDataPoint array
        const isUnifiedDataPointArray = data.data.every((item: any) => 
          item && typeof item === 'object' && (item.id !== undefined || item.value !== undefined)
        );
        
        if (isUnifiedDataPointArray) {
          // UnifiedDataPoint array - extract values
          return data.data.map((item: any) => {
            return item.value !== undefined ? item.value : item;
          });
        }
        // Plain object array (like [{metric: '温度', value: '25°C'}, ...])
        // Return the array as-is for transformation
        return data.data;
      }
      // Plain array - return as-is for transformation
      return data.data;
    }

    // Return data as-is
    return data;
  }

  /**
   * Check if data is in UnifiedDataSet format
   */
  static isUnifiedDataSet(data: any): data is UnifiedDataSet {
    return data &&
           typeof data === 'object' &&
           Array.isArray(data.data) &&
           data.schema &&
           data.metadata &&
           typeof data.id === 'string';
  }

  /**
   * Extract specific field from data
   */
  static extractField(data: any, fieldName: string): any {
    const extracted = this.extract(data);
    
    if (typeof extracted === 'object' && extracted !== null) {
      return extracted[fieldName];
    }
    
    return undefined;
  }

  /**
   * Extract multiple fields from data
   */
  static extractFields(data: any, fieldNames: string[]): Record<string, any> {
    const extracted = this.extract(data);
    const result: Record<string, any> = {};
    
    if (typeof extracted === 'object' && extracted !== null) {
      fieldNames.forEach(fieldName => {
        result[fieldName] = extracted[fieldName];
      });
    }
    
    return result;
  }
}

