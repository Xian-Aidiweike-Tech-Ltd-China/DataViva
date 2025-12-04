/**
 * Data Preparation Pipeline
 * 
 * Orchestrates multiple data preparation plugins in a pipeline.
 * Plugins are executed in priority order, and results are passed
 * sequentially through the pipeline.
 */

import { UnifiedDataSet, DataValidationResult } from '@/types/data-protocol';
import { BaseDataPreparationPlugin, DataPreparationConfig, DataPreparationResult } from '../base/BaseDataPreparationPlugin';

/**
 * Pipeline configuration
 */
export interface PipelineConfig {
  /** Whether to stop on first error */
  stopOnError?: boolean;
  
  /** Whether to continue processing if a plugin fails */
  continueOnError?: boolean;
  
  /** Maximum execution time in milliseconds */
  timeout?: number;
  
  /** Whether to validate data between steps */
  validateBetweenSteps?: boolean;
}

/**
 * Pipeline execution result
 */
export interface PipelineResult {
  /** Final prepared data */
  data: UnifiedDataSet;
  
  /** Whether pipeline execution was successful */
  success: boolean;
  
  /** Overall error message if pipeline failed */
  error?: string;
  
  /** Results from each plugin step */
  stepResults: Array<{
    pluginId: string;
    pluginName: string;
    result: DataPreparationResult;
    executionTime: number;
  }>;
  
  /** Total execution time */
  totalExecutionTime: number;
  
  /** Warnings from all steps */
  warnings: string[];
}

/**
 * Data Preparation Pipeline
 */
export class DataPreparationPipeline {
  private plugins: Array<{
    plugin: BaseDataPreparationPlugin;
    config: DataPreparationConfig;
  }> = [];
  
  private pipelineConfig: PipelineConfig = {
    stopOnError: false,
    continueOnError: true,
    validateBetweenSteps: false
  };
  
  /**
   * Create a new pipeline
   */
  constructor(config?: PipelineConfig) {
    if (config) {
      this.pipelineConfig = { ...this.pipelineConfig, ...config };
    }
  }
  
  /**
   * Add a plugin to the pipeline
   */
  addPlugin(plugin: BaseDataPreparationPlugin, config?: DataPreparationConfig): this {
    // Merge plugin's default config with provided config
    // Use protected method access through a helper
    const defaultConfig = plugin.getDefaultConfig();
    const mergedConfig = { ...defaultConfig, ...config };
    
    this.plugins.push({
      plugin,
      config: mergedConfig
    });
    
    // Sort by priority (lower priority numbers execute first)
    this.plugins.sort((a, b) => {
      const priorityA = a.config.priority || 100;
      const priorityB = b.config.priority || 100;
      return priorityA - priorityB;
    });
    
    return this;
  }
  
  /**
   * Remove a plugin from the pipeline
   */
  removePlugin(pluginId: string): boolean {
    const index = this.plugins.findIndex(p => p.plugin.metadata.id === pluginId);
    if (index !== -1) {
      this.plugins.splice(index, 1);
      return true;
    }
    return false;
  }
  
  /**
   * Clear all plugins from the pipeline
   */
  clear(): void {
    this.plugins = [];
  }
  
  /**
   * Execute the pipeline
   */
  async execute(data: UnifiedDataSet): Promise<PipelineResult> {
    const startTime = Date.now();
    const stepResults: PipelineResult['stepResults'] = [];
    const warnings: string[] = [];
    let currentData = data;
    let pipelineError: string | undefined;
    
    // Filter enabled plugins
    const enabledPlugins = this.plugins.filter(p => {
      const isEnabled = p.config.enabled !== false;
      if (!isEnabled) {
        warnings.push(`Plugin ${p.plugin.metadata.id} is disabled, skipping`);
      }
      return isEnabled;
    });
    
    if (enabledPlugins.length === 0) {
      return {
        data: currentData,
        success: true,
        stepResults: [],
        totalExecutionTime: Date.now() - startTime,
        warnings: ['No enabled plugins in pipeline']
      };
    }
    
    // Execute each plugin in sequence
    for (const { plugin, config } of enabledPlugins) {
      const stepStartTime = Date.now();
      
      try {
        // Validate configuration if needed
        if (this.pipelineConfig.validateBetweenSteps) {
          const validation = plugin.validateConfig(config);
          if (!validation.isValid && validation.errors.length > 0) {
            const errorMsg = `Configuration validation failed for ${plugin.metadata.id}: ${validation.errors.join(', ')}`;
            warnings.push(errorMsg);
            
            if (config.continueOnError !== false && this.pipelineConfig.continueOnError) {
              stepResults.push({
                pluginId: plugin.metadata.id,
                pluginName: plugin.metadata.name,
                result: {
                  data: currentData,
                  success: false,
                  error: errorMsg,
                  warnings: validation.warnings
                },
                executionTime: Date.now() - stepStartTime
              });
              continue;
            } else {
              pipelineError = errorMsg;
              break;
            }
          }
        }
        
        // Execute plugin
        const result = await plugin.prepare(currentData, config);
        const executionTime = Date.now() - stepStartTime;
        
        stepResults.push({
          pluginId: plugin.metadata.id,
          pluginName: plugin.metadata.name,
          result,
          executionTime
        });
        
        // Collect warnings
        if (result.warnings) {
          warnings.push(...result.warnings);
        }
        
        // Handle result
        if (result.success) {
          currentData = result.data;
        } else {
          // Plugin failed
          if (config.continueOnError !== false && this.pipelineConfig.continueOnError) {
            warnings.push(`Plugin ${plugin.metadata.id} failed but continuing: ${result.error}`);
            // Use original data or plugin's fallback data
            currentData = result.data;
          } else if (this.pipelineConfig.stopOnError) {
            pipelineError = result.error || `Plugin ${plugin.metadata.id} failed`;
            break;
          } else {
            warnings.push(`Plugin ${plugin.metadata.id} failed: ${result.error}`);
            currentData = result.data;
          }
        }
      } catch (error) {
        const executionTime = Date.now() - stepStartTime;
        const errorMsg = error instanceof Error ? error.message : String(error);
        
        stepResults.push({
          pluginId: plugin.metadata.id,
          pluginName: plugin.metadata.name,
          result: {
            data: currentData,
            success: false,
            error: errorMsg
          },
          executionTime
        });
        
        if (config.continueOnError !== false && this.pipelineConfig.continueOnError) {
          warnings.push(`Plugin ${plugin.metadata.id} threw error but continuing: ${errorMsg}`);
        } else if (this.pipelineConfig.stopOnError) {
          pipelineError = errorMsg;
          break;
        } else {
          warnings.push(`Plugin ${plugin.metadata.id} threw error: ${errorMsg}`);
        }
      }
    }
    
    const totalExecutionTime = Date.now() - startTime;
    
    return {
      data: currentData,
      success: !pipelineError,
      error: pipelineError,
      stepResults,
      totalExecutionTime,
      warnings
    };
  }
  
  /**
   * Get pipeline information
   */
  getInfo(): {
    pluginCount: number;
    enabledCount: number;
    plugins: Array<{
      id: string;
      name: string;
      category: string;
      priority: number;
      enabled: boolean;
    }>;
  } {
    return {
      pluginCount: this.plugins.length,
      enabledCount: this.plugins.filter(p => p.config.enabled !== false).length,
      plugins: this.plugins.map(p => ({
        id: p.plugin.metadata.id,
        name: p.plugin.metadata.name,
        category: p.plugin.metadata.category,
        priority: p.config.priority || 100,
        enabled: p.config.enabled !== false
      }))
    };
  }
}

