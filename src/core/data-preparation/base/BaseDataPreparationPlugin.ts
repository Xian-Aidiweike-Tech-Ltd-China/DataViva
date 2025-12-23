/**
 * Base Data Preparation Plugin
 * 
 * Base class for all data preparation plugins in the DataViva platform.
 * Data preparation plugins handle data cleaning, transformation, aggregation,
 * validation, and other preprocessing tasks before data reaches presentation plugins.
 * 
 * @abstract
 * @class BaseDataPreparationPlugin
 */

import { UnifiedDataSet, DataValidationResult } from '@/types/data-protocol';
import { createSchemaDefaultsGetter, extractSchemaDefaults } from '@/utils/schema-defaults';
import { mergeConfigs } from '@/utils/config-defaults';

/**
 * Configuration for data preparation plugins
 */
export interface DataPreparationConfig {
  /** Plugin-specific configuration */
  [key: string]: any;
  
  /** Whether to enable this preparation step */
  enabled?: boolean;
  
  /** Execution order (lower numbers execute first) */
  priority?: number;
  
  /** Whether to continue processing if this step fails */
  continueOnError?: boolean;
}

/**
 * Result of data preparation operation
 */
export interface DataPreparationResult {
  /** The prepared data */
  data: UnifiedDataSet;
  
  /** Whether the preparation was successful */
  success: boolean;
  
  /** Error message if preparation failed */
  error?: string;
  
  /** Warnings during preparation */
  warnings?: string[];
  
  /** Metadata about the preparation process */
  metadata?: {
    /** Processing time in milliseconds */
    processingTime?: number;
    /** Number of records processed */
    recordsProcessed?: number;
    /** Number of records modified */
    recordsModified?: number;
    /** Quality metrics after preparation */
    qualityMetrics?: any;
  };
}

/**
 * Base class for all data preparation plugins
 */
export abstract class BaseDataPreparationPlugin {
  /** Plugin metadata */
  abstract readonly metadata: {
    id: string;
    name: string;
    version: string;
    description: string;
    category: 'cleaning' | 'transformation' | 'aggregation' | 'validation' | 'caching' | 'other';
    configSchema?: any;
  };
  
  /** Default configuration */
  protected defaultConfig: DataPreparationConfig = {
    enabled: true,
    priority: 100,
    continueOnError: false
  };
  
  /**
   * Prepare data
   * 
   * @param data - Input data to prepare
   * @param config - Plugin configuration
   * @returns Prepared data result
   */
  abstract prepare(
    data: UnifiedDataSet,
    config?: DataPreparationConfig
  ): Promise<DataPreparationResult>;
  
  /**
   * Validate configuration
   * 
   * @param config - Configuration to validate
   * @returns Validation result
   */
  validateConfig(_config?: DataPreparationConfig): DataValidationResult {
    // Base implementation - can be overridden
    return {
      isValid: true,
      errors: [],
      warnings: [],
      metrics: {
        completeness: 1,
        accuracy: 1,
        consistency: 1,
        timeliness: 1,
        validity: 1,
        overall: 1
      }
    };
  }
  
  /**
   * Get default configuration
   */
  getDefaultConfig(): DataPreparationConfig {
    const schema = (this.metadata as any)?.configSchema;
    const schemaDefaults = schema ? (extractSchemaDefaults(schema) ?? {}) : {};
    return mergeConfigs<DataPreparationConfig>(schemaDefaults, this.defaultConfig);
  }
  
  /**
   * Merge configuration with defaults
   */
  protected mergeConfig(config?: DataPreparationConfig): DataPreparationConfig {
    const schema = (this.metadata as any)?.configSchema;
    if (schema) {
      const getDefaults = createSchemaDefaultsGetter<DataPreparationConfig>(schema);
      const mergedSchema = getDefaults(this.defaultConfig);
      return mergeConfigs<DataPreparationConfig>(mergedSchema, config);
    }

    return mergeConfigs<DataPreparationConfig>(this.defaultConfig, config);
  }
  
  /**
   * Check if plugin is enabled
   */
  protected isEnabled(config?: DataPreparationConfig): boolean {
    const mergedConfig = this.mergeConfig(config);
    return mergedConfig.enabled !== false;
  }
  
  /**
   * Create a successful result
   */
  protected createSuccessResult(
    data: UnifiedDataSet,
    metadata?: DataPreparationResult['metadata']
  ): DataPreparationResult {
    return {
      data,
      success: true,
      metadata
    };
  }
  
  /**
   * Create an error result
   */
  protected createErrorResult(
    error: string,
    originalData?: UnifiedDataSet,
    warnings?: string[]
  ): DataPreparationResult {
    return {
      data: originalData || this.createEmptyDataSet(),
      success: false,
      error,
      warnings
    };
  }
  
  /**
   * Create an empty dataset
   */
  protected createEmptyDataSet(): UnifiedDataSet {
    return {
      id: 'empty',
      name: 'Empty Dataset',
      type: 'tabular',
      data: [],
      schema: { fields: [] },
      metadata: {
        source: 'data-preparation',
        lastUpdated: Date.now(),
        version: '0.1.0'
      }
    };
  }
  
  /**
   * Clone a dataset
   */
  protected cloneDataSet(data: UnifiedDataSet): UnifiedDataSet {
    return {
      ...data,
      data: data.data.map(point => ({ ...point })),
      schema: {
        ...data.schema,
        fields: data.schema.fields.map(field => ({ ...field }))
      },
      metadata: { ...data.metadata }
    };
  }
}

