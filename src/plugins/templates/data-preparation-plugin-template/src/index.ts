/**
 * Template for creating a new data preparation plugin
 * 
 * This template provides a complete structure for third-party developers
 * to create data preparation plugins that conform to the platform standards.
 * 
 * Instructions:
 * 1. Replace 'MyDataPreparationPlugin' with your plugin class name
 * 2. Update metadata in src/metadata.ts (single source of truth)
 * 3. Implement the prepare() method with your data preparation logic
 * 4. Update package.json with your plugin information
 */

import { UnifiedDataSet } from '@/types/data-protocol';
import { BaseDataPreparationPlugin, type DataPreparationConfig, type DataPreparationResult } from '@/plugins/data-preparation/BaseDataPreparationPlugin';
import { PLUGIN_METADATA } from './metadata';

/**
 * Configuration interface for your plugin
 * Extend DataPreparationConfig with your specific configuration options
 */
export interface MyDataPreparationConfig extends DataPreparationConfig {
  // Add your plugin-specific configuration options here
  // Example:
  // customOption?: string;
  // threshold?: number;
}

/**
 * Your Data Preparation Plugin
 * 
 * Extends BaseDataPreparationPlugin and implements the prepare() method
 */
export default class MyDataPreparationPlugin extends BaseDataPreparationPlugin {
  /** Plugin metadata - imported from metadata.ts (single source of truth) */
  readonly metadata = {
    id: PLUGIN_METADATA.id,
    name: PLUGIN_METADATA.name,
    version: PLUGIN_METADATA.version,
    description: PLUGIN_METADATA.description,
    category: 'other' as const // Change to 'cleaning', 'transformation', 'aggregation', 'validation', 'caching', or 'other'
  };

  /** Default configuration */
  protected defaultConfig: MyDataPreparationConfig = {
    enabled: true,
    priority: 100, // Lower numbers execute first
    continueOnError: false,
    // Add your default configuration values here
  };

  /**
   * Prepare data
   * 
   * This is the main method that performs data preparation.
   * 
   * @param data - Input data to prepare
   * @param config - Plugin configuration
   * @returns Prepared data result
   */
  async prepare(
    data: UnifiedDataSet,
    config?: MyDataPreparationConfig
  ): Promise<DataPreparationResult> {
    // Check if plugin is enabled
    if (!this.isEnabled(config)) {
      return this.createSuccessResult(data);
    }

    const startTime = Date.now();
    const mergedConfig = this.mergeConfig(config) as MyDataPreparationConfig;
    const warnings: string[] = [];
    let processedData = this.cloneDataSet(data);
    let recordsModified = 0;

    try {
      // ============================================
      // 🎯 YOUR DATA PREPARATION LOGIC STARTS HERE
      // ============================================
      
      // Example: Process each data point
      processedData.data = processedData.data.map((point, _index) => {
        // Your processing logic here
        // Example: Transform point.value
        const processedValue = this.processDataPoint(point.value, mergedConfig);
        
        if (processedValue !== point.value) {
          recordsModified++;
        }
        
        return {
          ...point,
          value: processedValue
        };
      });

      // ============================================
      // 🎯 YOUR DATA PREPARATION LOGIC ENDS HERE
      // ============================================

      // Return success result with metadata
      return this.createSuccessResult(processedData, {
        processingTime: Date.now() - startTime,
        recordsProcessed: processedData.data.length,
        recordsModified,
        qualityMetrics: {
          // Add quality metrics if applicable
        }
      });
    } catch (error) {
      // Return error result
      return this.createErrorResult(
        error instanceof Error ? error.message : String(error),
        data,
        warnings
      );
    }
  }

  /**
   * Process a single data point
   * 
   * @param value - Data point value
   * @param config - Plugin configuration
   * @returns Processed value
   */
  private processDataPoint(value: any, _config: MyDataPreparationConfig): any {
    // Implement your data processing logic here
    // This is just an example
    return value;
  }

  /**
   * Validate configuration
   * 
   * Override this method to add custom validation logic
   */
  validateConfig(config?: MyDataPreparationConfig): import('@/types/data-protocol').DataValidationResult {
    const baseValidation = super.validateConfig(config);
    
    // Add your custom validation logic here
    // Example:
    // if (config?.threshold && config.threshold < 0) {
    //   baseValidation.errors.push('Threshold must be non-negative');
    //   baseValidation.isValid = false;
    // }
    
    return baseValidation;
  }
}
