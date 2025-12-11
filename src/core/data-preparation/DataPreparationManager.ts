/**
 * Data Preparation Manager
 * 
 * Manages data preparation pipelines and integrates with the data flow.
 * This is the main entry point for using the data preparation layer.
 */

import { UnifiedDataSet } from '@/types/data-protocol';
import { DataPreparationPipeline, PipelineConfig } from './pipeline/DataPreparationPipeline';
import { BaseDataPreparationPlugin } from './base/BaseDataPreparationPlugin';
import { DataPreparationRegistry } from './registry';

/**
 * Configuration for data preparation
 */
export interface DataPreparationManagerConfig {
  /** Whether to enable data preparation */
  enabled?: boolean;
  
  /** Pipeline configuration */
  pipelineConfig?: PipelineConfig;
  
  /** Plugins to use (by ID) */
  plugins?: string[];
  
  /** Plugin configurations */
  pluginConfigs?: Record<string, any>;
  
  /** Auto-register built-in plugins */
  autoRegisterBuiltIn?: boolean;
}

/**
 * Data Preparation Manager
 */
export class DataPreparationManager {
  private static instance: DataPreparationManager;
  private pipeline: DataPreparationPipeline;
  private config: DataPreparationManagerConfig;
  private initialized = false;
  
  private constructor(config: DataPreparationManagerConfig = {}) {
    this.config = {
      enabled: true,
      autoRegisterBuiltIn: true,
      ...config
    };
    
    this.pipeline = new DataPreparationPipeline(this.config.pipelineConfig);
    
    // Note: Built-in plugins will be registered during initialize() (async)
    // This allows auto-discovery from plugin layer
  }
  
  /**
   * Get singleton instance
   */
  static getInstance(config?: DataPreparationManagerConfig): DataPreparationManager {
    if (!DataPreparationManager.instance) {
      DataPreparationManager.instance = new DataPreparationManager(config);
    }
    return DataPreparationManager.instance;
  }
  
  /**
   * Initialize the manager
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }
    
    // Register built-in plugins if not already done
    if (this.config.autoRegisterBuiltIn) {
      await this.registerBuiltInPlugins();
    }
    
    // Setup pipeline with configured plugins
    if (this.config.plugins && this.config.plugins.length > 0) {
      this.setupPipeline();
    }
    
    this.initialized = true;
  }
  
  /**
   * Register built-in plugins
   * Now uses auto-discovery from plugin layer
   */
  private async registerBuiltInPlugins(): Promise<void> {
    // Enable auto-discovery to load plugins from plugin layer
    await DataPreparationRegistry.enableAutoDiscovery();
    
    // Fallback: Manually register core plugins if auto-discovery didn't find them
    // This ensures backward compatibility
    try {
      // Try to import from plugin layer
      const { default: DataCleaningPlugin } = await import('@/plugins/data-preparation/cleaning-plugin/src/index');
      if (!DataPreparationRegistry.hasPlugin('data-cleaning')) {
        DataPreparationRegistry.register(new DataCleaningPlugin());
      }
    } catch (error) {
      console.warn('[DataPreparationManager] Failed to load cleaning plugin from plugin layer, using core fallback');
    }
    
    // Note: Other plugins (transformation, aggregation, validation, caching) 
    // will be loaded via auto-discovery or can be manually registered
  }
  
  /**
   * Setup pipeline with configured plugins
   */
  private setupPipeline(): void {
    if (!this.config.plugins) return;
    
    for (const pluginId of this.config.plugins) {
      const plugin = DataPreparationRegistry.getPlugin(pluginId);
      if (plugin) {
        const pluginConfig = this.config.pluginConfigs?.[pluginId];
        this.pipeline.addPlugin(plugin, pluginConfig);
      }
    }
  }
  
  /**
   * Prepare data using the configured pipeline
   */
  async prepareData(data: UnifiedDataSet): Promise<UnifiedDataSet> {
    if (!this.config.enabled) {
      return data;
    }
    
    if (!this.initialized) {
      await this.initialize();
    }
    
    const result = await this.pipeline.execute(data);
    
    if (!result.success && result.error) {
      console.warn('[DataPreparationManager] Pipeline execution failed:', result.error);
      // Return original data on failure
      return data;
    }
    
    return result.data;
  }
  
  /**
   * Add a plugin to the pipeline
   */
  addPlugin(plugin: BaseDataPreparationPlugin, config?: any): void {
    this.pipeline.addPlugin(plugin, config);
  }
  
  /**
   * Remove a plugin from the pipeline
   */
  removePlugin(pluginId: string): boolean {
    return this.pipeline.removePlugin(pluginId);
  }
  
  /**
   * Clear all plugins from the pipeline
   */
  clearPipeline(): void {
    this.pipeline.clear();
  }
  
  /**
   * Get pipeline information
   */
  getPipelineInfo() {
    return this.pipeline.getInfo();
  }
  
  /**
   * Create a custom pipeline
   */
  createPipeline(config?: PipelineConfig): DataPreparationPipeline {
    return new DataPreparationPipeline(config);
  }
  
  /**
   * Get all available plugins
   */
  getAvailablePlugins(): BaseDataPreparationPlugin[] {
    return DataPreparationRegistry.getAllPlugins();
  }
  
  /**
   * Get plugins by category
   */
  getPluginsByCategory(category: BaseDataPreparationPlugin['metadata']['category']) {
    return DataPreparationRegistry.getPluginsByCategory(category);
  }
  
  /**
   * Update configuration
   */
  updateConfig(config: Partial<DataPreparationManagerConfig>): void {
    this.config = { ...this.config, ...config };
    
    if (config.enabled !== undefined) {
      // Configuration changed, may need to reinitialize
    }
  }
  
  /**
   * Get current configuration
   */
  getConfig(): DataPreparationManagerConfig {
    return { ...this.config };
  }
}

// Export singleton instance getter
export const dataPreparationManager = DataPreparationManager.getInstance();

