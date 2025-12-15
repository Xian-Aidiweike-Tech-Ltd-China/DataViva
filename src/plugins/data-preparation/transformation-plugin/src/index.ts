/**
 * Data Transformation Plugin
 * 
 * Handles data transformation operations including:
 * - Type conversions
 * - Unit conversions
 * - Format conversions
 * - Expression evaluation
 */

import { UnifiedDataSet } from '@/types/data-protocol';
import { BaseDataPreparationPlugin, type DataPreparationConfig, type DataPreparationResult } from '@/plugins/data-preparation/BaseDataPreparationPlugin';
import { TransformationRegistry } from '@/core/data/transformation-registry';
import { ExpressionEngine } from '@/core/data/expression-engine';
import { PLUGIN_METADATA } from './metadata';

export interface DataTransformationConfig extends DataPreparationConfig {
  /** Transformations to apply */
  transformations?: Array<{
    /** Field to transform */
    field: string;
    /** Transformation type */
    type: string;
    /** Transformation configuration */
    config?: any;
  }>;
  
  /** Expression to evaluate (JSONata) */
  expression?: string;
  
  /** Expression language */
  expressionLanguage?: 'jsonata';
}

export default class DataTransformationPlugin extends BaseDataPreparationPlugin {
  readonly metadata = {
    id: PLUGIN_METADATA.id,
    name: PLUGIN_METADATA.name,
    version: PLUGIN_METADATA.version,
    description: PLUGIN_METADATA.description,
    category: 'transformation' as const
  };
  
  protected defaultConfig: DataTransformationConfig = {
    enabled: true,
    priority: 20, // After cleaning
    continueOnError: false
  };
  
  async prepare(data: UnifiedDataSet, config?: DataTransformationConfig): Promise<DataPreparationResult> {
    if (!this.isEnabled(config)) {
      return this.createSuccessResult(data);
    }
    
    const startTime = Date.now();
    const mergedConfig = this.mergeConfig(config) as DataTransformationConfig;
    const warnings: string[] = [];
    let processedData = this.cloneDataSet(data);
    let recordsModified = 0;
    
    try {
      // Apply field transformations
      if (mergedConfig.transformations && mergedConfig.transformations.length > 0) {
        for (const transformation of mergedConfig.transformations) {
          const result = this.applyTransformation(processedData, transformation);
          processedData = result.data;
          recordsModified += result.modified;
          if (result.warnings) warnings.push(...result.warnings);
        }
      }
      
      // Apply expression transformation
      if (mergedConfig.expression) {
        const result = await this.applyExpression(processedData, mergedConfig);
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
  
  private applyTransformation(data: UnifiedDataSet, transformation: {
    field: string;
    type: string;
    config?: any;
  }): {
    data: UnifiedDataSet;
    modified: number;
    warnings?: string[];
  } {
    const warnings: string[] = [];
    let modified = 0;
    const processedData = this.cloneDataSet(data);
    
    // Get transformation function from registry
    const transformFn = TransformationRegistry.get(transformation.type);
    
    if (!transformFn) {
      warnings.push(`Transformation type '${transformation.type}' not found in registry`);
      return { data: processedData, modified, warnings };
    }
    
    // Apply transformation to each data point
    processedData.data = processedData.data.map(point => {
      const fieldValue = this.getNestedValue(point.value, transformation.field);
      
      if (fieldValue === undefined || fieldValue === null) {
        return point;
      }
      
      try {
        const transformedValue = transformFn(fieldValue, transformation.config);
        modified++;
        
        return {
          ...point,
          value: this.setNestedValue(point.value, transformation.field, transformedValue)
        };
      } catch (error) {
        warnings.push(`Failed to transform field '${transformation.field}': ${error instanceof Error ? error.message : String(error)}`);
        return point;
      }
    });
    
    return { data: processedData, modified, warnings: warnings.length > 0 ? warnings : undefined };
  }
  
  private async applyExpression(data: UnifiedDataSet, config: DataTransformationConfig): Promise<{
    data: UnifiedDataSet;
    modified: number;
    warnings?: string[];
  }> {
    const warnings: string[] = [];
    let modified = 0;
    const processedData = this.cloneDataSet(data);
    
    if (!config.expression) {
      return { data: processedData, modified, warnings };
    }
    
    const language = config.expressionLanguage || 'jsonata';
    
    // Evaluate expression for each data point
    for (let i = 0; i < processedData.data.length; i++) {
      const point = processedData.data[i];
      
      try {
        const result = await ExpressionEngine.evaluate(
          config.expression,
          { $: point.value, value: point.value, data: point.value, index: i },
          language
        );
        
        if (result.success && result.value !== undefined) {
          processedData.data[i] = {
            ...point,
            value: result.value
          };
          modified++;
        } else if (result.error) {
          warnings.push(`Expression evaluation failed for point ${i}: ${result.error}`);
        }
      } catch (error) {
        warnings.push(`Expression evaluation error for point ${i}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    
    return { data: processedData, modified, warnings: warnings.length > 0 ? warnings : undefined };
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

