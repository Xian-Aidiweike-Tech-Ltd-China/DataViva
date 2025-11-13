/**
 * Data Transformation Pipeline
 * 
 * This module provides centralized data transformation capabilities
 * to convert various data sources into the unified data format.
 */

import { 
  UnifiedDataSet, 
  UnifiedDataPoint, 
  DataTransformation, 
  DataValidationResult, 
  DataQualityMetrics 
} from '@/types/data-protocol';

export class DataTransformer {
  private static transformations: Map<string, DataTransformation> = new Map();
  
  /**
   * Register a new data transformation
   */
  static registerTransformation(transformation: DataTransformation): void {
    this.transformations.set(transformation.id, transformation);
  }
  
  /**
   * Transform data to unified format
   */
  static toUnifiedFormat(
    rawData: any, 
    sourceType: string, 
    options?: {
      dataId?: string;
      dataName?: string;
      source?: string;
      version?: string;
    }
  ): UnifiedDataSet {
    const transformation = this.transformations.get(sourceType);
    
    if (transformation) {
      return transformation.transform(rawData);
    }
    
    // Default transformation for unknown types
    return this.defaultTransform(rawData, sourceType, options);
  }
  
  /**
   * Default transformation for unknown data types
   */
  private static defaultTransform(
    rawData: any, 
    sourceType: string, 
    options?: {
      dataId?: string;
      dataName?: string;
      source?: string;
      version?: string;
    }
  ): UnifiedDataSet {
    const dataPoints: UnifiedDataPoint[] = [];
    const fields: Array<{
      name: string;
      type: 'number' | 'string' | 'boolean' | 'date' | 'object' | 'array';
      required: boolean;
    }> = [];
    
    if (Array.isArray(rawData)) {
      
      // Check if this is a coordinate array (array of coordinate pairs)
      if (this.isCoordinateArray(rawData)) {
        // Handle coordinate array for scatter plots
        fields.push({
          name: 'coordinates',
          type: 'array',
          required: true
        });
        
        dataPoints.push({
          id: `${sourceType}-0`,
          timestamp: Date.now(),
          value: rawData,
          metadata: {
            source: sourceType,
            quality: 'good',
            tags: ['coordinate-array', 'auto-transformed']
          }
        });
      } else if (this.isObjectArray(rawData)) {
        // Handle object array for charts like funnel, pie, etc.
        fields.push({
          name: 'items',
          type: 'array',
          required: true
        });
        
        dataPoints.push({
          id: `${sourceType}-0`,
          timestamp: Date.now(),
          value: rawData,
          metadata: {
            source: sourceType,
            quality: 'good',
            tags: ['object-array', 'auto-transformed']
          }
        });
      } else {
        // Handle regular array data
        rawData.forEach((item, index) => {
          if (typeof item === 'object' && item !== null) {
            // Object array - infer schema from first item
            if (index === 0) {
              Object.keys(item).forEach(key => {
                fields.push({
                  name: key,
                  type: this.inferType(item[key]),
                  required: true
                });
              });
            }
            
            dataPoints.push({
              id: `${sourceType}-${index}`,
              timestamp: Date.now(),
              value: item,
              metadata: {
                source: sourceType,
                quality: 'good',
                tags: ['auto-transformed']
              }
            });
          } else {
            // Primitive array
            if (index === 0) {
              fields.push({
                name: 'value',
                type: this.inferType(item),
                required: true
              });
            }
            
            dataPoints.push({
              id: `${sourceType}-${index}`,
              timestamp: Date.now(),
              value: item,
              metadata: {
                source: sourceType,
                quality: 'good',
                tags: ['auto-transformed']
              }
            });
          }
        });
      }
    } else if (typeof rawData === 'object' && rawData !== null) {
      // Special case: if object has a 'data' property that is an array, extract it
      // This handles API responses like {data: [{metric: '温度', value: '25°C'}, ...]}
      if ('data' in rawData && Array.isArray(rawData.data) && rawData.data.length > 0) {
        // Treat the array as the actual data
        const arrayData = rawData.data;
        
        // Infer schema from first array item
        if (arrayData.length > 0 && typeof arrayData[0] === 'object' && arrayData[0] !== null) {
          Object.keys(arrayData[0]).forEach(key => {
            fields.push({
              name: key,
              type: this.inferType(arrayData[0][key]),
              required: true
            });
          });
        }
        
        // Create data points from array items
        arrayData.forEach((item: any, index: number) => {
          dataPoints.push({
            id: `${sourceType}-${index}`,
            timestamp: Date.now(),
            value: item,
            metadata: {
              source: sourceType,
              quality: 'good',
              tags: ['auto-transformed', 'array-extracted']
            }
          });
        });
      } else {
        // Handle single object
        Object.keys(rawData).forEach(key => {
          fields.push({
            name: key,
            type: this.inferType(rawData[key]),
            required: true
          });
        });
        
        dataPoints.push({
          id: `${sourceType}-0`,
          timestamp: Date.now(),
          value: rawData,
          metadata: {
            source: sourceType,
            quality: 'good',
            tags: ['auto-transformed']
          }
        });
      }
    } else {
      // Handle primitive values
      fields.push({
        name: 'value',
        type: this.inferType(rawData),
        required: true
      });
      
      dataPoints.push({
        id: `${sourceType}-0`,
        timestamp: Date.now(),
        value: rawData,
        metadata: {
          source: sourceType,
          quality: 'good',
          tags: ['auto-transformed']
        }
      });
    }
    
    return {
      id: options?.dataId || `${sourceType}-${Date.now()}`,
      name: options?.dataName || `Data from ${sourceType}`,
      type: this.inferDataSetType(dataPoints),
      data: dataPoints,
      schema: { fields },
      metadata: {
        source: options?.source || sourceType,
        lastUpdated: Date.now(),
        version: options?.version || '1.0.0',
        description: `Auto-transformed data from ${sourceType}`,
        tags: ['auto-transformed']
      }
    };
  }
  
  /**
   * Check if array is a coordinate array (for scatter plots)
   */
  private static isCoordinateArray(value: any[]): boolean {
    return value.length > 0 && 
           Array.isArray(value[0]) && 
           value[0].length === 2 && 
           typeof value[0][0] === 'number' && 
           typeof value[0][1] === 'number';
  }

  /**
   * Check if array is an object array (for funnel, pie charts, tables, etc.)
   * This detects arrays of plain objects that should be kept together as a single dataset
   */
  private static isObjectArray(value: any[]): boolean {
    const result = value.length > 0 && 
           typeof value[0] === 'object' && 
           value[0] !== null && 
           !Array.isArray(value[0]) &&
           Object.keys(value[0]).length > 0; // Has at least one property
    return result;
  }
  
  /**
   * Infer data type from value
   */
  private static inferType(value: any): 'number' | 'string' | 'boolean' | 'date' | 'object' | 'array' {
    if (value === null || value === undefined) return 'string';
    if (Array.isArray(value)) return 'array';
    if (typeof value === 'object') return 'object';
    if (typeof value === 'boolean') return 'boolean';
    if (typeof value === 'number') return 'number';
    if (value instanceof Date) return 'date';
    if (typeof value === 'string' && !isNaN(Date.parse(value))) return 'date';
    return 'string';
  }
  
  /**
   * Infer dataset type from data points
   */
  private static inferDataSetType(dataPoints: UnifiedDataPoint[]): 'time-series' | 'categorical' | 'geospatial' | 'tabular' | 'mixed' {
    if (dataPoints.length === 0) return 'tabular';
    
    const hasTimeData = dataPoints.some(point => 
      typeof point.value === 'object' && 
      point.value !== null && 
      'timestamp' in point.value
    );
    
    const hasGeoData = dataPoints.some(point => 
      typeof point.value === 'object' && 
      point.value !== null && 
      ('latitude' in point.value || 'lng' in point.value || 'coordinates' in point.value)
    );
    
    if (hasTimeData) return 'time-series';
    if (hasGeoData) return 'geospatial';
    if (dataPoints.length === 1) return 'categorical';
    return 'tabular';
  }
  
  /**
   * Validate data quality
   */
  static validateData(data: UnifiedDataSet): DataValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    // Check required fields
    if (!data.id) errors.push('Missing required field: id');
    if (!data.name) errors.push('Missing required field: name');
    if (!data.schema || !data.schema.fields) errors.push('Missing required field: schema.fields');
    if (!data.metadata) errors.push('Missing required field: metadata');
    
    // Check data points
    if (!Array.isArray(data.data)) {
      errors.push('Data must be an array');
    } else {
      data.data.forEach((point, index) => {
        if (!point.id) errors.push(`Data point ${index} missing id`);
        if (point.timestamp === undefined || point.timestamp === null) {
          errors.push(`Data point ${index} missing timestamp`);
        }
        if (point.value === undefined || point.value === null) {
          warnings.push(`Data point ${index} has null/undefined value`);
        }
      });
    }
    
    // Calculate quality metrics
    const metrics = this.calculateQualityMetrics(data);
    
    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      metrics
    };
  }
  
  /**
   * Calculate data quality metrics
   */
  private static calculateQualityMetrics(data: UnifiedDataSet): DataQualityMetrics {
    const totalPoints = data.data.length;
    if (totalPoints === 0) {
      return {
        completeness: 0,
        accuracy: 0,
        consistency: 0,
        timeliness: 0,
        validity: 0,
        overall: 0
      };
    }
    
    // Completeness: percentage of non-null values
    const nonNullValues = data.data.filter(point => 
      point.value !== null && point.value !== undefined
    ).length;
    const completeness = nonNullValues / totalPoints;
    
    // Timeliness: how recent the data is (within last 24 hours = 1.0)
    const now = Date.now();
    const recentData = data.data.filter(point => 
      now - point.timestamp < 24 * 60 * 60 * 1000
    ).length;
    const timeliness = recentData / totalPoints;
    
    // Validity: percentage of data points with valid metadata
    const validMetadata = data.data.filter(point => 
      point.metadata && point.metadata.source
    ).length;
    const validity = validMetadata / totalPoints;
    
    // Consistency: based on data type consistency
    const consistentTypes = data.data.filter(point => {
      const expectedType = this.inferType(point.value);
      return typeof point.value === expectedType || 
             (expectedType === 'date' && point.value instanceof Date);
    }).length;
    const consistency = consistentTypes / totalPoints;
    
    // Accuracy: based on metadata quality scores
    const qualityScores = data.data
      .filter(point => point.metadata?.quality)
      .map(point => {
        switch (point.metadata!.quality) {
          case 'good': return 1.0;
          case 'warning': return 0.7;
          case 'error': return 0.3;
          default: return 0.5;
        }
      });
    const accuracy = qualityScores.length > 0 
      ? qualityScores.reduce((sum, score) => sum + score, 0) / qualityScores.length 
      : 0.5;
    
    const overall = (completeness + timeliness + validity + consistency + accuracy) / 5;
    
    return {
      completeness,
      accuracy,
      consistency,
      timeliness,
      validity,
      overall
    };
  }
  
  /**
   * Get available transformations
   */
  static getAvailableTransformations(): DataTransformation[] {
    return Array.from(this.transformations.values());
  }
  
  /**
   * Remove transformation
   */
  static removeTransformation(id: string): boolean {
    return this.transformations.delete(id);
  }
}
