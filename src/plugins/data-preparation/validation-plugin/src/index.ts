/**
 * Data Validation Plugin
 * 
 * Handles data validation including:
 * - Schema validation
 * - Business rules validation
 * - Data quality assessment
 */

import { UnifiedDataSet, UnifiedDataPoint, DataValidationResult, DataQualityMetrics } from '@/types/data-protocol';
import { BaseDataPreparationPlugin, type DataPreparationConfig, type DataPreparationResult } from '@/plugins/data-preparation/BaseDataPreparationPlugin';
import { PLUGIN_METADATA } from './metadata';

export interface DataValidationConfig extends DataPreparationConfig {
  /** Schema to validate against */
  schema?: {
    fields: Array<{
      name: string;
      type: 'number' | 'string' | 'boolean' | 'date' | 'object' | 'array';
      required?: boolean;
      constraints?: {
        min?: number;
        max?: number;
        pattern?: string;
        enum?: any[];
      };
    }>;
  };
  
  /** Business rules to validate */
  businessRules?: Array<{
    /** Rule name */
    name: string;
    /** Field to validate */
    field: string;
    /** Validation function or expression */
    rule: 'required' | 'range' | 'pattern' | 'custom';
    /** Rule configuration */
    config?: any;
  }>;
  
  /** Whether to remove invalid records */
  removeInvalid?: boolean;
  
  /** Whether to mark invalid records */
  markInvalid?: boolean;
  
  /** Calculate quality metrics */
  calculateQuality?: boolean;
}

export default class DataValidationPlugin extends BaseDataPreparationPlugin {
  readonly metadata = {
    id: PLUGIN_METADATA.id,
    name: PLUGIN_METADATA.name,
    version: PLUGIN_METADATA.version,
    description: PLUGIN_METADATA.description,
    category: 'validation' as const
  };
  
  protected defaultConfig: DataValidationConfig = {
    enabled: true,
    priority: 40, // After aggregation
    continueOnError: false,
    removeInvalid: false,
    markInvalid: true,
    calculateQuality: true
  };
  
  async prepare(data: UnifiedDataSet, config?: DataValidationConfig): Promise<DataPreparationResult> {
    if (!this.isEnabled(config)) {
      return this.createSuccessResult(data);
    }
    
    const startTime = Date.now();
    const mergedConfig = this.mergeConfig(config) as DataValidationConfig;
    const warnings: string[] = [];
    let processedData = this.cloneDataSet(data);
    let recordsModified = 0;
    
    try {
      const validationResults: DataValidationResult[] = [];
      
      // Schema validation
      if (mergedConfig.schema) {
        const result = this.validateSchema(processedData, mergedConfig.schema);
        validationResults.push(result);
        
        if (!result.isValid) {
          warnings.push(`Schema validation failed: ${result.errors.join(', ')}`);
        }
        
        if (result.warnings.length > 0) {
          warnings.push(...result.warnings);
        }
      }
      
      // Business rules validation
      if (mergedConfig.businessRules && mergedConfig.businessRules.length > 0) {
        const result = this.validateBusinessRules(processedData, mergedConfig.businessRules);
        validationResults.push(result);
        
        if (!result.isValid) {
          warnings.push(`Business rules validation failed: ${result.errors.join(', ')}`);
        }
        
        if (result.warnings.length > 0) {
          warnings.push(...result.warnings);
        }
      }
      
      // Calculate quality metrics
      let qualityMetrics: DataQualityMetrics | undefined;
      if (mergedConfig.calculateQuality) {
        qualityMetrics = this.calculateQualityMetrics(processedData);
      }
      
      // Handle invalid records
      if (mergedConfig.removeInvalid || mergedConfig.markInvalid) {
        const invalidIndices = this.getInvalidIndices(processedData, validationResults);
        
        if (mergedConfig.removeInvalid && invalidIndices.size > 0) {
          const originalLength = processedData.data.length;
          processedData.data = processedData.data.filter((_, idx) => !invalidIndices.has(idx));
          recordsModified = originalLength - processedData.data.length;
          warnings.push(`Removed ${recordsModified} invalid records`);
        } else if (mergedConfig.markInvalid && invalidIndices.size > 0) {
          processedData.data = processedData.data.map((point, idx) => {
            if (invalidIndices.has(idx)) {
              recordsModified++;
              return {
                ...point,
                metadata: {
                  ...point.metadata,
                  source: point.metadata?.source || 'unknown',
                  quality: 'error',
                  tags: [...(point.metadata?.tags || []), 'invalid']
                }
              } as UnifiedDataPoint;
            }
            return point;
          });
          warnings.push(`Marked ${recordsModified} records as invalid`);
        }
      }
      
      const result = this.createSuccessResult(processedData, {
        processingTime: Date.now() - startTime,
        recordsProcessed: processedData.data.length,
        recordsModified,
        qualityMetrics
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
  
  private validateSchema(data: UnifiedDataSet, schema: NonNullable<DataValidationConfig['schema']>): DataValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    if (!schema || !schema.fields) {
      return {
        isValid: true,
        errors: [],
        warnings: ['No schema provided'],
        metrics: this.getDefaultMetrics()
      };
    }
    
    // Check required fields
    for (const field of schema.fields) {
      if (field.required) {
        const missingCount = data.data.filter(point => {
          const value = this.getNestedValue(point.value, field.name);
          return value === undefined || value === null;
        }).length;
        
        if (missingCount > 0) {
          errors.push(`Field '${field.name}' is required but missing in ${missingCount} records`);
        }
      }
    }
    
    // Validate field types and constraints
    for (const field of schema.fields) {
      for (const point of data.data) {
        const value = this.getNestedValue(point.value, field.name);
        
        if (value === undefined || value === null) {
          continue; // Already checked for required
        }
        
        // Type validation
        if (!this.validateType(value, field.type)) {
          warnings.push(`Field '${field.name}' has incorrect type: expected ${field.type}, got ${typeof value}`);
        }
        
        // Constraint validation
        if (field.constraints) {
          if (field.constraints.min !== undefined && typeof value === 'number' && value < field.constraints.min) {
            warnings.push(`Field '${field.name}' value ${value} is below minimum ${field.constraints.min}`);
          }
          
          if (field.constraints.max !== undefined && typeof value === 'number' && value > field.constraints.max) {
            warnings.push(`Field '${field.name}' value ${value} is above maximum ${field.constraints.max}`);
          }
          
          if (field.constraints.pattern && typeof value === 'string') {
            const regex = new RegExp(field.constraints.pattern);
            if (!regex.test(value)) {
              warnings.push(`Field '${field.name}' value '${value}' does not match pattern '${field.constraints.pattern}'`);
            }
          }
          
          if (field.constraints.enum && !field.constraints.enum.includes(value)) {
            warnings.push(`Field '${field.name}' value '${value}' is not in allowed enum values`);
          }
        }
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      metrics: this.calculateQualityMetrics(data)
    };
  }
  
  private validateBusinessRules(data: UnifiedDataSet, rules: NonNullable<DataValidationConfig['businessRules']>): DataValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    if (!rules || rules.length === 0) {
      return {
        isValid: true,
        errors: [],
        warnings: [],
        metrics: this.getDefaultMetrics()
      };
    }
    
    for (const rule of rules) {
      const invalidCount = data.data.filter(point => {
        const value = this.getNestedValue(point.value, rule.field);
        
        switch (rule.rule) {
          case 'required':
            return value === undefined || value === null || value === '';
          case 'range':
            if (typeof value !== 'number') return true;
            const min = rule.config?.min;
            const max = rule.config?.max;
            if (min !== undefined && value < min) return true;
            if (max !== undefined && value > max) return true;
            return false;
          case 'pattern':
            if (typeof value !== 'string') return true;
            const pattern = rule.config?.pattern;
            if (!pattern) return false;
            return !new RegExp(pattern).test(value);
          case 'custom':
            // Custom validation function
            if (rule.config?.validate && typeof rule.config.validate === 'function') {
              return !rule.config.validate(value, point);
            }
            return false;
          default:
            return false;
        }
      }).length;
      
      if (invalidCount > 0) {
        errors.push(`Business rule '${rule.name}' failed for ${invalidCount} records`);
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      metrics: this.calculateQualityMetrics(data)
    };
  }
  
  private getInvalidIndices(data: UnifiedDataSet, _validationResults: DataValidationResult[]): Set<number> {
    const invalidIndices = new Set<number>();
    
    // This is a simplified implementation
    // In a real scenario, you'd track which specific records failed which validations
    for (let i = 0; i < data.data.length; i++) {
      const point = data.data[i];
      
      // Check if point has invalid metadata
      if (point.metadata?.quality === 'error') {
        invalidIndices.add(i);
      }
    }
    
    return invalidIndices;
  }
  
  private validateType(value: any, expectedType: string): boolean {
    switch (expectedType) {
      case 'number':
        return typeof value === 'number' && !isNaN(value);
      case 'string':
        return typeof value === 'string';
      case 'boolean':
        return typeof value === 'boolean';
      case 'date':
        return value instanceof Date || (typeof value === 'string' && !isNaN(Date.parse(value)));
      case 'object':
        return typeof value === 'object' && value !== null && !Array.isArray(value);
      case 'array':
        return Array.isArray(value);
      default:
        return true;
    }
  }
  
  private calculateQualityMetrics(data: UnifiedDataSet): DataQualityMetrics {
    const totalPoints = data.data.length;
    if (totalPoints === 0) {
      return this.getDefaultMetrics();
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
  
  private inferType(value: any): string {
    if (value === null || value === undefined) return 'string';
    if (Array.isArray(value)) return 'array';
    if (typeof value === 'object') return 'object';
    if (typeof value === 'boolean') return 'boolean';
    if (typeof value === 'number') return 'number';
    if (value instanceof Date) return 'date';
    if (typeof value === 'string' && !isNaN(Date.parse(value))) return 'date';
    return 'string';
  }
  
  private getNestedValue(obj: any, path: string): any {
    if (!obj || !path) return undefined;
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }
  
  private getDefaultMetrics(): DataQualityMetrics {
    return {
      completeness: 0,
      accuracy: 0,
      consistency: 0,
      timeliness: 0,
      validity: 0,
      overall: 0
    };
  }
}

