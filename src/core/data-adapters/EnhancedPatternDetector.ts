/**
 * Enhanced Pattern Detector
 * 
 * Advanced pattern detection that can handle any data structure from data sources.
 * This extends the basic pattern detection with more sophisticated analysis.
 */

import { UnifiedDataSet, UnifiedDataPoint } from '@/types/data-protocol';
import { DataPattern, DataPatternDetector } from './DataPatternDetector';

export interface EnhancedPatternDetectionResult {
  pattern: DataPattern;
  confidence: number;
  metadata: {
    xField?: string;
    yField?: string;
    seriesField?: string;
    nameField?: string;
    valueField?: string;
    coordinateFields?: string[];
    timeField?: string;
    categoryField?: string;
    arrayLength?: number;
    objectKeys?: string[];
    dataTypes?: Record<string, string>;
    nestedStructures?: string[];
    potentialMappings?: Array<{
      source: string;
      target: string;
      confidence: number;
      reason: string;
    }>;
  };
  analysis: {
    dataComplexity: 'simple' | 'moderate' | 'complex';
    structureType: 'flat' | 'nested' | 'hierarchical' | 'graph';
    recommendedCharts: string[];
    warnings: string[];
    suggestions: string[];
  };
}

export class EnhancedPatternDetector {
  /**
   * Enhanced pattern detection with comprehensive analysis
   */
  static detect(unifiedData: UnifiedDataSet): EnhancedPatternDetectionResult {
    const basicDetection = DataPatternDetector.detect(unifiedData);
    const enhancedAnalysis = this.performEnhancedAnalysis(unifiedData, basicDetection);
    
    return {
      ...basicDetection,
      metadata: {
        ...basicDetection.metadata,
        ...enhancedAnalysis.metadata
      },
      analysis: enhancedAnalysis.analysis
    };
  }

  /**
   * Perform enhanced analysis on the data
   */
  private static performEnhancedAnalysis(
    unifiedData: UnifiedDataSet, 
    basicDetection: any
  ): {
    metadata: any;
    analysis: any;
  } {
    const { data } = unifiedData;
    const analysis = {
      dataComplexity: 'simple' as const,
      structureType: 'flat' as const,
      recommendedCharts: [] as string[],
      warnings: [] as string[],
      suggestions: [] as string[]
    };

    const metadata = {
      dataTypes: {} as Record<string, string>,
      nestedStructures: [] as string[],
      potentialMappings: [] as Array<{
        source: string;
        target: string;
        confidence: number;
        reason: string;
      }>
    };

    if (data.length === 1) {
      const value = data[0].value;
      this.analyzeSingleValue(value, analysis, metadata);
    } else {
      this.analyzeMultipleValues(data, analysis, metadata);
    }

    // Determine recommended charts based on analysis
    this.determineRecommendedCharts(basicDetection.pattern, analysis, metadata);

    return { metadata, analysis };
  }

  /**
   * Analyze single value data
   */
  private static analyzeSingleValue(value: any, analysis: any, metadata: any): void {
    if (Array.isArray(value)) {
      analysis.structureType = 'nested';
      analysis.dataComplexity = value.length > 10 ? 'complex' : 'moderate';
      
      if (value.length > 0) {
        const firstItem = value[0];
        if (typeof firstItem === 'object' && firstItem !== null) {
          // Object array
          metadata.nestedStructures.push('object_array');
          this.analyzeObjectStructure(firstItem, metadata);
          
          // Find potential mappings
          this.findPotentialMappings(value, metadata);
        } else if (Array.isArray(firstItem)) {
          // Array of arrays (coordinates)
          metadata.nestedStructures.push('coordinate_array');
          analysis.recommendedCharts.push('scatter', 'bubble', 'line');
        } else {
          // Primitive array
          analysis.recommendedCharts.push('line', 'bar', 'area');
        }
      }
    } else if (typeof value === 'object' && value !== null) {
      analysis.structureType = 'flat';
      this.analyzeObjectStructure(value, metadata);
      
      // Check for time series patterns
      if (this.isTimeSeriesObject(value)) {
        analysis.recommendedCharts.push('line', 'bar', 'area');
        metadata.timeField = this.findTimeField(value);
      }
      
      // Check for key-value patterns
      if (this.isKeyValueObject(value)) {
        analysis.recommendedCharts.push('pie', 'donut', 'bar');
      }
    } else {
      // Primitive value
      analysis.structureType = 'flat';
      analysis.recommendedCharts.push('gauge', 'kpi', 'number');
    }
  }

  /**
   * Analyze multiple values data
   */
  private static analyzeMultipleValues(data: UnifiedDataPoint[], analysis: any, metadata: any): void {
    analysis.dataComplexity = data.length > 50 ? 'complex' : data.length > 10 ? 'moderate' : 'simple';
    
    if (data.length > 0) {
      const firstValue = data[0].value;
      if (typeof firstValue === 'object' && firstValue !== null) {
        this.analyzeObjectStructure(firstValue, metadata);
        analysis.recommendedCharts.push('table', 'list');
      } else {
        analysis.recommendedCharts.push('line', 'bar');
      }
    }
  }

  /**
   * Analyze object structure
   */
  private static analyzeObjectStructure(obj: any, metadata: any): void {
    const keys = Object.keys(obj);
    metadata.objectKeys = keys;
    
    // Analyze data types
    keys.forEach(key => {
      const value = obj[key];
      metadata.dataTypes[key] = this.inferDetailedType(value);
    });

    // Find potential field mappings
    this.findFieldMappings(keys, metadata);
  }

  /**
   * Find potential mappings for object arrays
   */
  private static findPotentialMappings(data: any[], metadata: any): void {
    if (data.length === 0) return;

    const firstItem = data[0];
    const keys = Object.keys(firstItem);
    
    keys.forEach(key => {
      const value = firstItem[key];
      const type = this.inferDetailedType(value);
      
      // Suggest mappings based on field names and types
      if (this.isNameField(key, type)) {
        metadata.potentialMappings.push({
          source: key,
          target: 'name',
          confidence: 0.9,
          reason: 'Field name suggests name/label data'
        });
      }
      
      if (this.isValueField(key, type)) {
        metadata.potentialMappings.push({
          source: key,
          target: 'value',
          confidence: 0.9,
          reason: 'Field name suggests numeric value data'
        });
      }
      
      if (this.isTimeField(key, type)) {
        metadata.potentialMappings.push({
          source: key,
          target: 'x',
          confidence: 0.8,
          reason: 'Field name suggests time/category data'
        });
      }
      
      if (this.isCoordinateField(key, type)) {
        metadata.potentialMappings.push({
          source: key,
          target: 'y',
          confidence: 0.8,
          reason: 'Field name suggests coordinate/value data'
        });
      }
    });
  }

  /**
   * Find field mappings for single objects
   */
  private static findFieldMappings(keys: string[], metadata: any): void {
    keys.forEach(key => {
      const type = metadata.dataTypes[key];
      
      if (this.isNameField(key, type)) {
        metadata.nameField = key;
      }
      
      if (this.isValueField(key, type)) {
        metadata.valueField = key;
      }
      
      if (this.isTimeField(key, type)) {
        metadata.timeField = key;
        metadata.xField = key;
      }
      
      if (this.isCoordinateField(key, type)) {
        if (!metadata.xField) metadata.xField = key;
        else if (!metadata.yField) metadata.yField = key;
      }
    });
  }

  /**
   * Determine recommended charts based on analysis
   */
  private static determineRecommendedCharts(pattern: DataPattern, analysis: any, _metadata: any): void {
    const charts = new Set(analysis.recommendedCharts);
    
    // Add charts based on pattern
    switch (pattern) {
      case DataPattern.PAIRED_ARRAYS:
        charts.add('bar').add('line').add('area');
        break;
      case DataPattern.MULTI_SERIES:
        charts.add('line').add('bar').add('area');
        break;
      case DataPattern.KEY_VALUE_OBJECT:
        charts.add('pie').add('donut').add('bar');
        break;
      case DataPattern.OBJECT_ARRAY:
        charts.add('table').add('funnel').add('pie').add('bar').add('line').add('scatter');
        break;
      case DataPattern.COORDINATE_ARRAY:
        charts.add('scatter').add('bubble').add('line');
        break;
      case DataPattern.SINGLE_VALUE:
        charts.add('gauge').add('kpi').add('number');
        break;
    }
    
    // Add charts based on data complexity
    if (analysis.dataComplexity === 'complex') {
      charts.add('table').add('heatmap').add('treemap');
    }
    
    // Add charts based on structure type
    if (analysis.structureType === 'hierarchical') {
      charts.add('treemap').add('sunburst').add('sankey');
    }
    
    analysis.recommendedCharts = Array.from(charts);
  }

  /**
   * Check if object is a time series
   */
  private static isTimeSeriesObject(obj: any): boolean {
    const keys = Object.keys(obj);
    const hasTimeField = keys.some(key => this.isTimeField(key, typeof obj[key]));
    const hasValueField = keys.some(key => this.isValueField(key, typeof obj[key]));
    return hasTimeField && hasValueField;
  }

  /**
   * Check if object is key-value
   */
  private static isKeyValueObject(obj: any): boolean {
    const values = Object.values(obj);
    return values.every(value => typeof value === 'number');
  }

  /**
   * Find time field in object
   */
  private static findTimeField(obj: any): string | undefined {
    const keys = Object.keys(obj);
    return keys.find(key => this.isTimeField(key, typeof obj[key]));
  }

  /**
   * Check if field is a name field
   */
  private static isNameField(fieldName: string, type: string): boolean {
    const namePatterns = ['name', 'label', 'title', 'category', 'type', 'id'];
    return namePatterns.some(pattern => 
      fieldName.toLowerCase().includes(pattern)
    ) && type === 'string';
  }

  /**
   * Check if field is a value field
   */
  private static isValueField(fieldName: string, type: string): boolean {
    const valuePatterns = ['value', 'count', 'amount', 'total', 'sum', 'number'];
    return valuePatterns.some(pattern => 
      fieldName.toLowerCase().includes(pattern)
    ) && (type === 'number' || type === 'integer');
  }

  /**
   * Check if field is a time field
   */
  private static isTimeField(fieldName: string, _type: string): boolean {
    const timePatterns = ['time', 'date', 'timestamp', 'created', 'updated', 'year', 'month', 'day'];
    return timePatterns.some(pattern => 
      fieldName.toLowerCase().includes(pattern)
    );
  }

  /**
   * Check if field is a coordinate field
   */
  private static isCoordinateField(fieldName: string, type: string): boolean {
    const coordPatterns = ['x', 'y', 'lat', 'lng', 'longitude', 'latitude', 'coord'];
    return coordPatterns.some(pattern => 
      fieldName.toLowerCase().includes(pattern)
    ) && type === 'number';
  }

  /**
   * Infer detailed data type
   */
  private static inferDetailedType(value: any): string {
    if (value === null || value === undefined) return 'null';
    if (Array.isArray(value)) return 'array';
    if (typeof value === 'object') return 'object';
    if (typeof value === 'number') {
      return Number.isInteger(value) ? 'integer' : 'number';
    }
    if (typeof value === 'string') {
      // Check if it's a date
      if (!isNaN(Date.parse(value))) return 'date';
      // Check if it's a number string
      if (!isNaN(Number(value))) return 'number_string';
      return 'string';
    }
    if (typeof value === 'boolean') return 'boolean';
    return 'unknown';
  }
}
