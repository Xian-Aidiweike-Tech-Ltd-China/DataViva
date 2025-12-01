/**
 * Data Pattern Detector
 * 
 * Detects different data patterns and determines the appropriate mapping strategy
 * for each chart type.
 */

import { UnifiedDataSet, UnifiedDataPoint } from '@/types/data-protocol';

export enum DataPattern {
  PAIRED_ARRAYS = 'paired_arrays',           // {x: [...], y: [...]}
  MULTI_SERIES = 'multi_series',             // {x: [...], series: [{name, data: [...]}]}
  KEY_VALUE_OBJECT = 'key_value_object',     // {key1: value1, key2: value2}
  OBJECT_ARRAY = 'object_array',             // [{field1: val1, field2: val2}]
  COORDINATE_ARRAY = 'coordinate_array',     // [[x1, y1], [x2, y2]]
  SINGLE_VALUE = 'single_value',            // Single primitive value
  UNKNOWN = 'unknown'
}

export interface PatternDetectionResult {
  pattern: DataPattern;
  confidence: number;
  metadata: {
    xField?: string;
    yField?: string;
    seriesField?: string;
    nameField?: string;
    valueField?: string;
    coordinateFields?: string[];
    arrayLength?: number;
    objectKeys?: string[];
  };
}

export class DataPatternDetector {
  /**
   * Detect the data pattern from UnifiedDataSet
   */
  static detect(unifiedData: UnifiedDataSet): PatternDetectionResult {
    const { data } = unifiedData;
    
    if (!data || data.length === 0) {
      return {
        pattern: DataPattern.UNKNOWN,
        confidence: 0,
        metadata: {}
      };
    }

    // Handle single data point
    if (data.length === 1) {
      return this.detectSinglePointPattern(data[0]);
    }

    // Handle multiple data points
    return this.detectMultiPointPattern(data);
  }

  /**
   * Detect pattern from a single data point
   */
  private static detectSinglePointPattern(point: UnifiedDataPoint): PatternDetectionResult {
    const value = point.value;

    // Single primitive value
    if (typeof value !== 'object' || value === null) {
      return {
        pattern: DataPattern.SINGLE_VALUE,
        confidence: 1.0,
        metadata: {}
      };
    }

    // Array of coordinates
    if (Array.isArray(value)) {
      if (this.isCoordinateArray(value)) {
        return {
          pattern: DataPattern.COORDINATE_ARRAY,
          confidence: 0.9,
          metadata: {
            coordinateFields: ['x', 'y'],
            arrayLength: value.length
          }
        };
      }
    }

    // Object with various patterns
    if (typeof value === 'object') {
      const keys = Object.keys(value);
      
      // Key-value object (pie chart data)
      if (this.isKeyValueObject(value)) {
        return {
          pattern: DataPattern.KEY_VALUE_OBJECT,
          confidence: 0.9,
          metadata: {
            objectKeys: keys
          }
        };
      }

      // Paired arrays (simple time series)
      if (this.isPairedArrays(value)) {
      const arrayFields = keys.filter(key => Array.isArray((value as any)[key]));
      const xField = arrayFields.find(field => 
        field.toLowerCase().includes('date') || 
        field.toLowerCase().includes('time') ||
        field.toLowerCase().includes('label') ||
        field.toLowerCase().includes('name')
      ) || arrayFields[0];
      
      const yField = arrayFields.find(field => field !== xField);

        return {
          pattern: DataPattern.PAIRED_ARRAYS,
          confidence: 0.8,
          metadata: {
            xField,
            yField,
            arrayLength: (value as any)[xField!]?.length || 0
          }
        };
      }

      // Multi-series data
      if (this.isMultiSeries(value)) {
        const seriesField = keys.find(key => Array.isArray((value as any)[key]) && 
          (value as any)[key].length > 0 && 
          typeof (value as any)[key][0] === 'object' &&
          (value as any)[key][0].name && 
          (value as any)[key][0].data
        );

        // Find xField: look for array fields that contain date/time/label data
        // Must be an array AND (contain date/time/label in name OR be the first non-series array)
        const arrayFields = keys.filter(key => 
          Array.isArray((value as any)[key]) && 
          key !== seriesField
        );
        
        let xField = arrayFields.find(key => {
          const lowerKey = key.toLowerCase();
          return lowerKey.includes('date') || 
                 lowerKey.includes('time') || 
                 lowerKey.includes('label') ||
                 lowerKey.includes('x') ||
                 lowerKey.includes('category');
        });
        
        // Fallback: use first array field that's not the series field
        if (!xField && arrayFields.length > 0) {
          xField = arrayFields[0];
        }

        return {
          pattern: DataPattern.MULTI_SERIES,
          confidence: 0.8,
          metadata: {
            xField,
            seriesField,
            arrayLength: xField ? ((value as any)[xField]?.length || 0) : 0
          }
        };
      }

      // Object array (funnel, pie charts, tables)
      if (this.isObjectArray(value)) {
        const nameField = keys.find(key => 
          typeof (value as any)[key] === 'string' && 
          (key.toLowerCase().includes('name') || key.toLowerCase().includes('label'))
        );
        const valueField = keys.find(key => 
          typeof (value as any)[key] === 'number' && 
          (key.toLowerCase().includes('value') || key.toLowerCase().includes('count'))
        );

        return {
          pattern: DataPattern.OBJECT_ARRAY,
          confidence: 0.9,
          metadata: {
            arrayLength: (value as any).length,
            objectKeys: keys,
            nameField: nameField || 'name',
            valueField: valueField || 'value'
          }
        };
      }
    }

    return {
      pattern: DataPattern.UNKNOWN,
      confidence: 0,
      metadata: {}
    };
  }

  /**
   * Detect pattern from multiple data points
   */
  private static detectMultiPointPattern(data: UnifiedDataPoint[]): PatternDetectionResult {
    const firstPoint = data[0];
    const value = firstPoint.value;

    // Array of objects (table data)
    if (Array.isArray(value)) {
      if (value.length > 0 && typeof value[0] === 'object') {
        return {
          pattern: DataPattern.OBJECT_ARRAY,
          confidence: 0.9,
          metadata: {
            arrayLength: value.length,
            objectKeys: Object.keys(value[0])
          }
        };
      }
    }

    // Object with fields
    if (typeof value === 'object' && value !== null) {
      const keys = Object.keys(value);
      
      // Check if it's a single object with array fields
      if (keys.some(key => Array.isArray((value as any)[key]))) {
        return this.detectSinglePointPattern(firstPoint);
      }
    }

    return {
      pattern: DataPattern.UNKNOWN,
      confidence: 0,
      metadata: {}
    };
  }

  /**
   * Check if value is a coordinate array
   */
  private static isCoordinateArray(value: any[]): boolean {
    return value.length > 0 && 
           Array.isArray(value[0]) && 
           value[0].length === 2 && 
           typeof value[0][0] === 'number' && 
           typeof value[0][1] === 'number';
  }

  /**
   * Check if value is a key-value object (for pie charts)
   */
  private static isKeyValueObject(value: any): boolean {
    const keys = Object.keys(value);
    return keys.length > 0 && 
           keys.every(key => typeof value[key] === 'number') &&
           keys.length <= 10; // Reasonable limit for pie chart segments
  }

  /**
   * Check if value contains paired arrays
   */
  private static isPairedArrays(value: any): boolean {
    const keys = Object.keys(value);
    const arrayFields = keys.filter(key => Array.isArray(value[key]));
    
    return arrayFields.length >= 2 && 
           arrayFields.every(field => value[field].length > 0) &&
           arrayFields.every(field => value[field].length === value[arrayFields[0]].length);
  }

  /**
   * Check if value contains multi-series data
   */
  private static isMultiSeries(value: any): boolean {
    const keys = Object.keys(value);
    
    // Look for a field that contains an array of objects with name and data
    const seriesField = keys.find(key => 
      Array.isArray(value[key]) && 
      value[key].length > 0 && 
      typeof value[key][0] === 'object' &&
      value[key][0].name && 
      Array.isArray(value[key][0].data)
    );

    return !!seriesField;
  }

  /**
   * Get recommended chart types for a data pattern
   */
  static getRecommendedChartTypes(pattern: DataPattern): string[] {
    switch (pattern) {
      case DataPattern.PAIRED_ARRAYS:
        return ['bar', 'line', 'area'];
      case DataPattern.MULTI_SERIES:
        return ['line', 'bar'];
      case DataPattern.KEY_VALUE_OBJECT:
        return ['pie', 'donut'];
      case DataPattern.OBJECT_ARRAY:
        return ['table', 'list'];
      case DataPattern.COORDINATE_ARRAY:
        return ['scatter', 'bubble'];
      case DataPattern.SINGLE_VALUE:
        return ['gauge', 'kpi'];
      default:
        return ['bar']; // Default fallback
    }
  }

  /**
   * Get mapping strategy for a pattern and chart type
   */
  static getMappingStrategy(pattern: DataPattern, chartType: string): string {
    const strategies = {
      [DataPattern.PAIRED_ARRAYS]: {
        'bar': 'direct_array_pairing',
        'line': 'direct_array_pairing',
        'area': 'direct_array_pairing'
      },
      [DataPattern.MULTI_SERIES]: {
        'line': 'multi_series_extraction',
        'bar': 'multi_series_extraction'
      },
      [DataPattern.KEY_VALUE_OBJECT]: {
        'pie': 'object_to_name_value_pairs',
        'donut': 'object_to_name_value_pairs'
      },
      [DataPattern.OBJECT_ARRAY]: {
        'table': 'direct_object_array',
        'list': 'direct_object_array',
        'funnel': 'direct_object_array'
      },
      [DataPattern.COORDINATE_ARRAY]: {
        'scatter': 'direct_coordinate_array',
        'bubble': 'direct_coordinate_array'
      },
      [DataPattern.SINGLE_VALUE]: {
        'gauge': 'single_value_display',
        'kpi': 'single_value_display'
      }
    };

    return (strategies as any)[pattern]?.[chartType] || 'default_mapping';
  }

  /**
   * Check if value is an object array (for funnel, pie charts, tables, etc.)
   */
  private static isObjectArray(value: any): boolean {
    return Array.isArray(value) && 
           value.length > 0 && 
           typeof value[0] === 'object' && 
           value[0] !== null && 
           !Array.isArray(value[0]) &&
           Object.keys(value[0]).length > 0;
  }
}
