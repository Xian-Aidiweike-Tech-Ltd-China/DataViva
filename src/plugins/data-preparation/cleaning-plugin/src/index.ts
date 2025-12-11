/**
 * Data Cleaning Plugin
 * 
 * Handles data cleaning operations including:
 * - Missing value handling
 * - Outlier detection and removal
 * - Duplicate removal
 * - Data normalization
 */

import { UnifiedDataSet, UnifiedDataPoint } from '@/types/data-protocol';
import { BaseDataPreparationPlugin, type DataPreparationConfig, type DataPreparationResult } from '@/plugins/data-preparation/BaseDataPreparationPlugin';
import { PLUGIN_METADATA } from './metadata';

export interface DataCleaningConfig extends DataPreparationConfig {
  /** Strategy for handling missing values */
  missingValueStrategy?: 'drop' | 'fill' | 'interpolate';
  
  /** Value to fill missing values with (if strategy is 'fill') */
  fillValue?: any;
  
  /** Field to use for interpolation (if strategy is 'interpolate') */
  interpolationField?: string;
  
  /** Whether to detect and handle outliers */
  detectOutliers?: boolean;
  
  /** Outlier detection method */
  outlierMethod?: 'iqr' | 'z-score' | 'isolation-forest';
  
  /** Z-score threshold (if method is 'z-score') */
  zScoreThreshold?: number;
  
  /** IQR multiplier (if method is 'iqr') */
  iqrMultiplier?: number;
  
  /** Whether to remove outliers or mark them */
  outlierAction?: 'remove' | 'mark';
  
  /** Fields to check for outliers */
  outlierFields?: string[];
  
  /** Whether to remove duplicates */
  removeDuplicates?: boolean;
  
  /** Fields to use for duplicate detection */
  duplicateKeys?: string[];
  
  /** Whether to normalize numeric data */
  normalize?: boolean;
  
  /** Normalization method */
  normalizationMethod?: 'min-max' | 'z-score' | 'decimal-scaling';
  
  /** Fields to normalize */
  normalizeFields?: string[];
}

export default class DataCleaningPlugin extends BaseDataPreparationPlugin {
  readonly metadata = {
    id: PLUGIN_METADATA.id,
    name: PLUGIN_METADATA.name,
    version: PLUGIN_METADATA.version,
    description: PLUGIN_METADATA.description,
    category: 'cleaning' as const
  };
  
  protected defaultConfig: DataCleaningConfig = {
    enabled: true,
    priority: 10, // High priority - cleaning should happen early
    continueOnError: false,
    missingValueStrategy: 'drop',
    detectOutliers: false,
    outlierMethod: 'iqr',
    zScoreThreshold: 3,
    iqrMultiplier: 1.5,
    outlierAction: 'remove',
    removeDuplicates: false,
    normalize: false,
    normalizationMethod: 'min-max'
  };
  
  async prepare(data: UnifiedDataSet, config?: DataCleaningConfig): Promise<DataPreparationResult> {
    if (!this.isEnabled(config)) {
      return this.createSuccessResult(data);
    }
    
    const startTime = Date.now();
    const mergedConfig = this.mergeConfig(config) as DataCleaningConfig;
    const warnings: string[] = [];
    let processedData = this.cloneDataSet(data);
    let recordsModified = 0;
    
    try {
      // Handle missing values
      if (mergedConfig.missingValueStrategy && mergedConfig.missingValueStrategy !== 'drop') {
        const result = this.handleMissingValues(processedData, mergedConfig);
        processedData = result.data;
        recordsModified += result.modified;
        if (result.warnings) warnings.push(...result.warnings);
      } else if (mergedConfig.missingValueStrategy === 'drop') {
        const result = this.dropMissingValues(processedData);
        processedData = result.data;
        recordsModified += result.modified;
        if (result.warnings) warnings.push(...result.warnings);
      }
      
      // Detect and handle outliers
      if (mergedConfig.detectOutliers) {
        const result = this.handleOutliers(processedData, mergedConfig);
        processedData = result.data;
        recordsModified += result.modified;
        if (result.warnings) warnings.push(...result.warnings);
      }
      
      // Remove duplicates
      if (mergedConfig.removeDuplicates) {
        const result = this.removeDuplicates(processedData, mergedConfig);
        processedData = result.data;
        recordsModified += result.modified;
        if (result.warnings) warnings.push(...result.warnings);
      }
      
      // Normalize data
      if (mergedConfig.normalize) {
        const result = this.normalizeData(processedData, mergedConfig);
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
  
  private handleMissingValues(data: UnifiedDataSet, config: DataCleaningConfig): {
    data: UnifiedDataSet;
    modified: number;
    warnings?: string[];
  } {
    const warnings: string[] = [];
    let modified = 0;
    const processedData = this.cloneDataSet(data);
    
    if (config.missingValueStrategy === 'fill') {
      processedData.data = processedData.data.map(point => {
        if (this.hasMissingValue(point.value)) {
          modified++;
          return {
            ...point,
            value: config.fillValue !== undefined ? config.fillValue : point.value
          };
        }
        return point;
      });
    } else if (config.missingValueStrategy === 'interpolate') {
      // Simple interpolation - can be enhanced
      warnings.push('Interpolation is not fully implemented, using fill strategy');
      processedData.data = processedData.data.map(point => {
        if (this.hasMissingValue(point.value)) {
          modified++;
          return {
            ...point,
            value: config.fillValue !== undefined ? config.fillValue : point.value
          };
        }
        return point;
      });
    }
    
    return { data: processedData, modified, warnings: warnings.length > 0 ? warnings : undefined };
  }
  
  private dropMissingValues(data: UnifiedDataSet): {
    data: UnifiedDataSet;
    modified: number;
    warnings?: string[];
  } {
    const originalLength = data.data.length;
    const processedData = this.cloneDataSet(data);
    
    processedData.data = processedData.data.filter(point => !this.hasMissingValue(point.value));
    
    const modified = originalLength - processedData.data.length;
    const warnings = modified > 0 ? [`Dropped ${modified} records with missing values`] : undefined;
    
    return { data: processedData, modified, warnings };
  }
  
  private handleOutliers(data: UnifiedDataSet, config: DataCleaningConfig): {
    data: UnifiedDataSet;
    modified: number;
    warnings?: string[];
  } {
    const warnings: string[] = [];
    let modified = 0;
    const processedData = this.cloneDataSet(data);
    const fields = config.outlierFields || this.getNumericFields(data);
    
    if (fields.length === 0) {
      warnings.push('No numeric fields found for outlier detection');
      return { data: processedData, modified, warnings };
    }
    
    // Detect outliers
    const outlierIndices = new Set<number>();
    
    for (const field of fields) {
      const values = this.extractNumericValues(processedData.data, field);
      if (values.length === 0) continue;
      
      let indices: number[];
      
      if (config.outlierMethod === 'z-score') {
        indices = this.detectOutliersZScore(values, config.zScoreThreshold || 3);
      } else if (config.outlierMethod === 'iqr') {
        indices = this.detectOutliersIQR(values, config.iqrMultiplier || 1.5);
      } else {
        warnings.push(`Outlier method ${config.outlierMethod} not implemented, using IQR`);
        indices = this.detectOutliersIQR(values, config.iqrMultiplier || 1.5);
      }
      
      indices.forEach(idx => outlierIndices.add(idx));
    }
    
    if (config.outlierAction === 'remove') {
      const originalLength = processedData.data.length;
      processedData.data = processedData.data.filter((_, idx) => !outlierIndices.has(idx));
      modified = originalLength - processedData.data.length;
      if (modified > 0) {
        warnings.push(`Removed ${modified} outliers`);
      }
    } else if (config.outlierAction === 'mark') {
      processedData.data = processedData.data.map((point, idx) => {
        if (outlierIndices.has(idx)) {
          modified++;
          return {
            ...point,
            metadata: {
              ...point.metadata,
              source: point.metadata?.source || 'unknown',
              quality: 'warning',
              tags: [...(point.metadata?.tags || []), 'outlier']
            }
          } as UnifiedDataPoint;
        }
        return point;
      });
    }
    
    return { data: processedData, modified, warnings: warnings.length > 0 ? warnings : undefined };
  }
  
  private removeDuplicates(data: UnifiedDataSet, config: DataCleaningConfig): {
    data: UnifiedDataSet;
    modified: number;
    warnings?: string[];
  } {
    const originalLength = data.data.length;
    const processedData = this.cloneDataSet(data);
    const keys = config.duplicateKeys || ['id'];
    
    const seen = new Set<string>();
    processedData.data = processedData.data.filter(point => {
      const key = keys.map(k => this.getNestedValue(point.value, k)).join('|');
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
    
    const modified = originalLength - processedData.data.length;
    const warnings = modified > 0 ? [`Removed ${modified} duplicate records`] : undefined;
    
    return { data: processedData, modified, warnings };
  }
  
  private normalizeData(data: UnifiedDataSet, config: DataCleaningConfig): {
    data: UnifiedDataSet;
    modified: number;
    warnings?: string[];
  } {
    const warnings: string[] = [];
    let modified = 0;
    const processedData = this.cloneDataSet(data);
    const fields = config.normalizeFields || this.getNumericFields(data);
    
    if (fields.length === 0) {
      warnings.push('No numeric fields found for normalization');
      return { data: processedData, modified, warnings };
    }
    
    for (const field of fields) {
      const values = this.extractNumericValues(processedData.data, field);
      if (values.length === 0) continue;
      
      let normalizedValues: number[];
      
      if (config.normalizationMethod === 'min-max') {
        const min = Math.min(...values);
        const max = Math.max(...values);
        const range = max - min;
        normalizedValues = range > 0 
          ? values.map(v => (v - min) / range)
          : values.map(() => 0);
      } else if (config.normalizationMethod === 'z-score') {
        const mean = values.reduce((a, b) => a + b, 0) / values.length;
        const std = Math.sqrt(values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length);
        normalizedValues = std > 0
          ? values.map(v => (v - mean) / std)
          : values.map(() => 0);
      } else {
        // decimal-scaling
        const maxAbs = Math.max(...values.map(Math.abs));
        const scale = maxAbs > 0 ? Math.pow(10, Math.ceil(Math.log10(maxAbs))) : 1;
        normalizedValues = values.map(v => v / scale);
      }
      
      // Update data points
      processedData.data = processedData.data.map((point, idx) => {
        if (idx < normalizedValues.length) {
          modified++;
          return {
            ...point,
            value: this.setNestedValue(point.value, field, normalizedValues[idx])
          };
        }
        return point;
      });
    }
    
    return { data: processedData, modified, warnings: warnings.length > 0 ? warnings : undefined };
  }
  
  // Helper methods
  private hasMissingValue(value: any): boolean {
    return value === null || value === undefined || value === '' || 
           (typeof value === 'number' && isNaN(value));
  }
  
  private getNumericFields(data: UnifiedDataSet): string[] {
    return data.schema.fields
      .filter(field => field.type === 'number')
      .map(field => field.name);
  }
  
  private extractNumericValues(data: UnifiedDataPoint[], field: string): number[] {
    return data
      .map(point => {
        const value = this.getNestedValue(point.value, field);
        return typeof value === 'number' && !isNaN(value) ? value : null;
      })
      .filter((v): v is number => v !== null);
  }
  
  private detectOutliersZScore(values: number[], threshold: number): number[] {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const std = Math.sqrt(values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length);
    
    if (std === 0) return [];
    
    return values
      .map((v, idx) => ({ value: v, idx, zScore: Math.abs((v - mean) / std) }))
      .filter(item => item.zScore > threshold)
      .map(item => item.idx);
  }
  
  private detectOutliersIQR(values: number[], multiplier: number): number[] {
    const sorted = [...values].sort((a, b) => a - b);
    const q1Index = Math.floor(sorted.length * 0.25);
    const q3Index = Math.floor(sorted.length * 0.75);
    const q1 = sorted[q1Index];
    const q3 = sorted[q3Index];
    const iqr = q3 - q1;
    const lowerBound = q1 - multiplier * iqr;
    const upperBound = q3 + multiplier * iqr;
    
    return values
      .map((v, idx) => ({ value: v, idx }))
      .filter(item => item.value < lowerBound || item.value > upperBound)
      .map(item => item.idx);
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
