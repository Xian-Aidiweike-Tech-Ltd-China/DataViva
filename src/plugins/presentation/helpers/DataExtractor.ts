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
      return {};
    }

    // Check if this is UnifiedDataSet format
    if (this.isUnifiedDataSet(data)) {
      // Extract first data point's value
      if (data.data && Array.isArray(data.data) && data.data.length > 0) {
        const firstItem = data.data[0];
        if (firstItem && firstItem.value !== undefined) {
          return firstItem.value;
        }
        return firstItem;
      }
      return {};
    }

    // Check if it's a UnifiedDataResponse wrapper
    if (data.data && Array.isArray(data.data) && data.data.length > 0) {
      const firstItem = data.data[0];
      if (firstItem && (firstItem.id || firstItem.value !== undefined)) {
        // This might be UnifiedDataPoint array - return as-is or extract
        return firstItem.value !== undefined ? firstItem.value : firstItem;
      }
      // Plain array - extract values
      return data.data.map((item: any) => {
        if (typeof item === 'object' && item !== null) {
          return item.value !== undefined ? item.value : item;
        }
        return item;
      });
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

