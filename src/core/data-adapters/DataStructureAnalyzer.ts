/**
 * Data Structure Analyzer
 * 
 * Analyzes any data structure and provides intelligent mapping suggestions.
 * This is the core engine for understanding data from any source.
 */

import { UnifiedDataSet, UnifiedDataPoint } from '@/types/data-protocol';

export interface DataStructureAnalysis {
  structure: {
    type: 'primitive' | 'array' | 'object' | 'nested' | 'complex';
    depth: number;
    dimensions: number[];
    totalElements: number;
  };
  fields: Array<{
    path: string;
    name: string;
    type: string;
    nullable: boolean;
    unique: boolean;
    sampleValues: any[];
    statistics?: {
      min?: number;
      max?: number;
      average?: number;
      count?: number;
      nullCount?: number;
    };
  }>;
  patterns: {
    isTimeSeries: boolean;
    isKeyValue: boolean;
    isCoordinate: boolean;
    isHierarchical: boolean;
    isGraph: boolean;
    hasNestedArrays: boolean;
    hasMixedTypes: boolean;
  };
  mappings: Array<{
    source: string;
    target: string;
    confidence: number;
    reason: string;
    transformation?: string;
  }>;
  recommendations: {
    chartTypes: string[];
    dataFormat: {
      xField?: string;
      yField?: string;
      nameField?: string;
      valueField?: string;
      seriesField?: string;
      timeField?: string;
    };
    warnings: string[];
    suggestions: string[];
  };
}

export class DataStructureAnalyzer {
  /**
   * Analyze any data structure comprehensively
   */
  static analyze(unifiedData: UnifiedDataSet): DataStructureAnalysis {
    const { data } = unifiedData;
    
    if (!data || data.length === 0) {
      return this.createEmptyAnalysis();
    }

    // Analyze structure
    const structure = this.analyzeStructure(data);
    
    // Extract and analyze fields
    const fields = this.extractFields(data);
    
    // Detect patterns
    const patterns = this.detectPatterns(data, fields);
    
    // Generate mappings
    const mappings = this.generateMappings(fields, patterns);
    
    // Generate recommendations
    const recommendations = this.generateRecommendations(structure, fields, patterns, mappings);

    return {
      structure,
      fields,
      patterns,
      mappings,
      recommendations
    };
  }

  /**
   * Analyze the overall structure of the data
   */
  private static analyzeStructure(data: UnifiedDataPoint[]): DataStructureAnalysis['structure'] {
    if (data.length === 0) {
      return {
        type: 'primitive',
        depth: 0,
        dimensions: [0],
        totalElements: 0
      };
    }

    const firstValue = data[0].value;
    const analysis = this.analyzeValue(firstValue, 0);
    
    return {
      type: analysis.type,
      depth: analysis.depth,
      dimensions: analysis.dimensions,
      totalElements: this.countTotalElements(data)
    };
  }

  /**
   * Analyze a single value recursively
   */
  private static analyzeValue(value: any, currentDepth: number): {
    type: 'primitive' | 'array' | 'object' | 'nested' | 'complex';
    depth: number;
    dimensions: number[];
  } {
    if (value === null || value === undefined) {
      return { type: 'primitive', depth: currentDepth, dimensions: [1] };
    }

    if (Array.isArray(value)) {
      if (value.length === 0) {
        return { type: 'array', depth: currentDepth + 1, dimensions: [0] };
      }

      const subAnalysis = this.analyzeValue(value[0], currentDepth + 1);
      return {
        type: subAnalysis.type === 'primitive' ? 'array' : 'nested',
        depth: Math.max(currentDepth + 1, subAnalysis.depth),
        dimensions: [value.length, ...subAnalysis.dimensions]
      };
    }

    if (typeof value === 'object') {
      const keys = Object.keys(value);
      if (keys.length === 0) {
        return { type: 'object', depth: currentDepth + 1, dimensions: [0] };
      }

      const subAnalyses = keys.map(key => this.analyzeValue(value[key], currentDepth + 1));
      const maxDepth = Math.max(...subAnalyses.map(a => a.depth));
      const hasNestedStructures = subAnalyses.some(a => a.type !== 'primitive');

      return {
        type: hasNestedStructures ? 'complex' : 'object',
        depth: maxDepth,
        dimensions: [keys.length]
      };
    }

    return { type: 'primitive', depth: currentDepth, dimensions: [1] };
  }

  /**
   * Extract all fields from the data
   */
  private static extractFields(data: UnifiedDataPoint[]): DataStructureAnalysis['fields'] {
    const fieldMap = new Map<string, any>();
    
    data.forEach(point => {
      this.extractFieldsFromValue(point.value, '', fieldMap);
    });

    return Array.from(fieldMap.values());
  }

  /**
   * Extract fields from a value recursively
   */
  private static extractFieldsFromValue(value: any, path: string, fieldMap: Map<string, any>): void {
    if (value === null || value === undefined) {
      this.addField(fieldMap, path, 'null', [value], true);
      return;
    }

    if (Array.isArray(value)) {
      this.addField(fieldMap, path, 'array', value.slice(0, 3), false);
      
      value.forEach((item, index) => {
        this.extractFieldsFromValue(item, `${path}[${index}]`, fieldMap);
      });
    } else if (typeof value === 'object') {
      Object.keys(value).forEach(key => {
        const newPath = path ? `${path}.${key}` : key;
        this.extractFieldsFromValue(value[key], newPath, fieldMap);
      });
    } else {
      this.addField(fieldMap, path, typeof value, [value], false);
    }
  }

  /**
   * Add a field to the field map
   */
  private static addField(fieldMap: Map<string, any>, path: string, type: string, sampleValues: any[], nullable: boolean): void {
    if (fieldMap.has(path)) {
      const existing = fieldMap.get(path);
      existing.sampleValues.push(...sampleValues);
      existing.nullable = existing.nullable || nullable;
    } else {
      fieldMap.set(path, {
        path,
        name: path.split('.').pop() || path,
        type,
        nullable,
        unique: false,
        sampleValues: [...sampleValues],
        statistics: this.calculateStatistics(sampleValues, type)
      });
    }
  }

  /**
   * Calculate statistics for a field
   */
  private static calculateStatistics(values: any[], type: string): any {
    if (type !== 'number' && type !== 'integer') {
      return undefined;
    }

    const numericValues = values.filter(v => typeof v === 'number' && !isNaN(v));
    if (numericValues.length === 0) return undefined;

    return {
      min: Math.min(...numericValues),
      max: Math.max(...numericValues),
      average: numericValues.reduce((a, b) => a + b, 0) / numericValues.length,
      count: numericValues.length,
      nullCount: values.length - numericValues.length
    };
  }

  /**
   * Detect patterns in the data
   */
  private static detectPatterns(data: UnifiedDataPoint[], fields: any[]): DataStructureAnalysis['patterns'] {
    return {
      isTimeSeries: this.detectTimeSeriesPattern(data, fields),
      isKeyValue: this.detectKeyValuePattern(data, fields),
      isCoordinate: this.detectCoordinatePattern(data, fields),
      isHierarchical: this.detectHierarchicalPattern(data, fields),
      isGraph: this.detectGraphPattern(data, fields),
      hasNestedArrays: this.detectNestedArraysPattern(data, fields),
      hasMixedTypes: this.detectMixedTypesPattern(data, fields)
    };
  }

  /**
   * Detect time series pattern
   */
  private static detectTimeSeriesPattern(_data: UnifiedDataPoint[], fields: any[]): boolean {
    const timeFields = fields.filter(f => 
      f.type === 'string' && 
      (f.name.toLowerCase().includes('time') || 
       f.name.toLowerCase().includes('date') ||
       f.name.toLowerCase().includes('timestamp'))
    );
    
    const valueFields = fields.filter(f => 
      f.type === 'number' || f.type === 'integer'
    );

    return timeFields.length > 0 && valueFields.length > 0;
  }

  /**
   * Detect key-value pattern
   */
  private static detectKeyValuePattern(data: UnifiedDataPoint[], _fields: any[]): boolean {
    if (data.length !== 1) return false;
    
    const value = data[0].value;
    if (typeof value !== 'object' || Array.isArray(value)) return false;
    
    const values = Object.values(value);
    return values.every(v => typeof v === 'number');
  }

  /**
   * Detect coordinate pattern
   */
  private static detectCoordinatePattern(_data: UnifiedDataPoint[], fields: any[]): boolean {
    const coordFields = fields.filter(f => 
      f.type === 'number' && 
      (f.name.toLowerCase().includes('x') || 
       f.name.toLowerCase().includes('y') ||
       f.name.toLowerCase().includes('lat') ||
       f.name.toLowerCase().includes('lng'))
    );

    return coordFields.length >= 2;
  }

  /**
   * Detect hierarchical pattern
   */
  private static detectHierarchicalPattern(_data: UnifiedDataPoint[], fields: any[]): boolean {
    return fields.some(f => 
      f.path.includes('.') && 
      f.type === 'object'
    );
  }

  /**
   * Detect graph pattern
   */
  private static detectGraphPattern(_data: UnifiedDataPoint[], fields: any[]): boolean {
    const nodeFields = fields.filter(f => 
      f.name.toLowerCase().includes('node') || 
      f.name.toLowerCase().includes('vertex')
    );
    
    const edgeFields = fields.filter(f => 
      f.name.toLowerCase().includes('edge') || 
      f.name.toLowerCase().includes('connection') ||
      f.name.toLowerCase().includes('link')
    );

    return nodeFields.length > 0 && edgeFields.length > 0;
  }

  /**
   * Detect nested arrays pattern
   */
  private static detectNestedArraysPattern(_data: UnifiedDataPoint[], fields: any[]): boolean {
    return fields.some(f => f.type === 'array' && f.path.includes('['));
  }

  /**
   * Detect mixed types pattern
   */
  private static detectMixedTypesPattern(_data: UnifiedDataPoint[], fields: any[]): boolean {
    const typeGroups = new Map<string, number>();
    fields.forEach(f => {
      typeGroups.set(f.type, (typeGroups.get(f.type) || 0) + 1);
    });
    
    return typeGroups.size > 3;
  }

  /**
   * Generate intelligent mappings
   */
  private static generateMappings(fields: any[], _patterns: any): DataStructureAnalysis['mappings'] {
    const mappings: any[] = [];

    fields.forEach(field => {
      // Name field mappings
      if (this.isNameField(field)) {
        mappings.push({
          source: field.path,
          target: 'name',
          confidence: 0.9,
          reason: 'Field name and type suggest name/label data'
        });
      }

      // Value field mappings
      if (this.isValueField(field)) {
        mappings.push({
          source: field.path,
          target: 'value',
          confidence: 0.9,
          reason: 'Field name and type suggest numeric value data'
        });
      }

      // Time field mappings
      if (this.isTimeField(field)) {
        mappings.push({
          source: field.path,
          target: 'x',
          confidence: 0.8,
          reason: 'Field name suggests time/category data'
        });
      }

      // Coordinate field mappings
      if (this.isCoordinateField(field)) {
        mappings.push({
          source: field.path,
          target: field.name.toLowerCase().includes('x') ? 'x' : 'y',
          confidence: 0.8,
          reason: 'Field name suggests coordinate data'
        });
      }
    });

    return mappings;
  }

  /**
   * Generate recommendations based on analysis
   */
  private static generateRecommendations(
    structure: any, 
    _fields: any[], 
    patterns: any, 
    mappings: any[]
  ): DataStructureAnalysis['recommendations'] {
    const chartTypes: string[] = [];
    const warnings: string[] = [];
    const suggestions: string[] = [];

    // Recommend charts based on patterns
    if (patterns.isTimeSeries) {
      chartTypes.push('line', 'bar', 'area');
    }
    
    if (patterns.isKeyValue) {
      chartTypes.push('pie', 'donut', 'bar');
    }
    
    if (patterns.isCoordinate) {
      chartTypes.push('scatter', 'bubble');
    }
    
    if (patterns.isHierarchical) {
      chartTypes.push('treemap', 'sunburst');
    }
    
    if (patterns.isGraph) {
      chartTypes.push('graph', 'sankey');
    }

    // Recommend charts based on structure
    if (structure.type === 'array') {
      chartTypes.push('line', 'bar', 'area');
    }
    
    if (structure.type === 'object') {
      chartTypes.push('table', 'list');
    }

    // Generate data format recommendations
    const dataFormat: any = {};
    mappings.forEach(mapping => {
      if (mapping.confidence > 0.7) {
        dataFormat[`${mapping.target}Field`] = mapping.source;
      }
    });

    // Generate warnings and suggestions
    if (patterns.hasMixedTypes) {
      warnings.push('Data contains mixed types which may cause mapping issues');
      suggestions.push('Consider normalizing data types before mapping');
    }
    
    if (mappings.length === 0) {
      warnings.push('No automatic field mappings could be determined');
      suggestions.push('Consider providing explicit field mappings in configuration');
    }
    
    if (structure.depth > 3) {
      warnings.push('Data structure is deeply nested which may complicate mapping');
      suggestions.push('Consider flattening the data structure if possible');
    }

    return {
      chartTypes: [...new Set(chartTypes)],
      dataFormat,
      warnings,
      suggestions
    };
  }

  /**
   * Helper methods for field type detection
   */
  private static isNameField(field: any): boolean {
    const namePatterns = ['name', 'label', 'title', 'category', 'type', 'id'];
    return namePatterns.some(pattern => 
      field.name.toLowerCase().includes(pattern)
    ) && field.type === 'string';
  }

  private static isValueField(field: any): boolean {
    const valuePatterns = ['value', 'count', 'amount', 'total', 'sum', 'number'];
    return valuePatterns.some(pattern => 
      field.name.toLowerCase().includes(pattern)
    ) && (field.type === 'number' || field.type === 'integer');
  }

  private static isTimeField(field: any): boolean {
    const timePatterns = ['time', 'date', 'timestamp', 'created', 'updated'];
    return timePatterns.some(pattern => 
      field.name.toLowerCase().includes(pattern)
    );
  }

  private static isCoordinateField(field: any): boolean {
    const coordPatterns = ['x', 'y', 'lat', 'lng', 'longitude', 'latitude'];
    return coordPatterns.some(pattern => 
      field.name.toLowerCase().includes(pattern)
    ) && field.type === 'number';
  }

  /**
   * Count total elements in data
   */
  private static countTotalElements(data: UnifiedDataPoint[]): number {
    return data.reduce((total, point) => {
      return total + this.countElementsInValue(point.value);
    }, 0);
  }

  /**
   * Count elements in a value recursively
   */
  private static countElementsInValue(value: any): number {
    if (value === null || value === undefined) return 1;
    if (Array.isArray(value)) {
      return value.reduce((sum, item) => sum + this.countElementsInValue(item), 0);
    }
    if (typeof value === 'object') {
      return Object.values(value).reduce((sum: number, item) => sum + this.countElementsInValue(item), 0);
    }
    return 1;
  }

  /**
   * Create empty analysis for empty data
   */
  private static createEmptyAnalysis(): DataStructureAnalysis {
    return {
      structure: {
        type: 'primitive',
        depth: 0,
        dimensions: [0],
        totalElements: 0
      },
      fields: [],
      patterns: {
        isTimeSeries: false,
        isKeyValue: false,
        isCoordinate: false,
        isHierarchical: false,
        isGraph: false,
        hasNestedArrays: false,
        hasMixedTypes: false
      },
      mappings: [],
      recommendations: {
        chartTypes: [],
        dataFormat: {},
        warnings: ['No data available for analysis'],
        suggestions: ['Ensure data source is providing data']
      }
    };
  }
}
