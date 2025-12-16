/**
 * Data Preparation Plugin Registry
 * 
 * Manages registration and discovery of data preparation plugins.
 * Now supports automatic discovery from plugin layer.
 */

import { BaseDataPreparationPlugin } from './base/BaseDataPreparationPlugin';

/**
 * Registry for data preparation plugins
 */
export class DataPreparationRegistry {
  private static plugins: Map<string, BaseDataPreparationPlugin> = new Map();
  private static autoDiscoveryEnabled = false;
  
  /**
   * Enable automatic discovery from plugin layer
   * This will automatically load plugins from src/plugins/data-preparation/
   * 
   * Note: Plugins are registered via registerFromGlob() called from src/plugins/index.ts
   * This method ensures plugins are available even if glob registration hasn't happened yet.
   */
  static async enableAutoDiscovery(): Promise<void> {
    if (this.autoDiscoveryEnabled) {
      return;
    }
    
    try {
      // Try to manually import known plugins using static imports (works in all environments)
      // This ensures plugins are available even if Vite glob is not available
      // Using static imports instead of dynamic imports to avoid path alias resolution issues
      try {
        if (!this.hasPlugin('data-cleaning')) {
          const { default: DataCleaningPlugin } = await import('../../plugins/data-preparation/cleaning-plugin/src/index');
          if (DataCleaningPlugin) {
            const instance = new DataCleaningPlugin();
            this.register(instance);
            console.log(`[DataPreparationRegistry] Registered plugin: data-cleaning`);
          }
        }
      } catch (error) {
        console.debug(`[DataPreparationRegistry] Could not load plugin data-cleaning:`, error);
      }
      
      try {
        if (!this.hasPlugin('data-transformation')) {
          const { default: DataTransformationPlugin } = await import('../../plugins/data-preparation/transformation-plugin/src/index');
          if (DataTransformationPlugin) {
            const instance = new DataTransformationPlugin();
            this.register(instance);
            console.log(`[DataPreparationRegistry] Registered plugin: data-transformation`);
          }
        }
      } catch (error) {
        console.debug(`[DataPreparationRegistry] Could not load plugin data-transformation:`, error);
      }
      
      try {
        if (!this.hasPlugin('data-aggregation')) {
          const { default: DataAggregationPlugin } = await import('../../plugins/data-preparation/aggregation-plugin/src/index');
          if (DataAggregationPlugin) {
            const instance = new DataAggregationPlugin();
            this.register(instance);
            console.log(`[DataPreparationRegistry] Registered plugin: data-aggregation`);
          }
        }
      } catch (error) {
        console.debug(`[DataPreparationRegistry] Could not load plugin data-aggregation:`, error);
      }
      
      try {
        if (!this.hasPlugin('data-validation')) {
          const { default: DataValidationPlugin } = await import('../../plugins/data-preparation/validation-plugin/src/index');
          if (DataValidationPlugin) {
            const instance = new DataValidationPlugin();
            this.register(instance);
            console.log(`[DataPreparationRegistry] Registered plugin: data-validation`);
          }
        }
      } catch (error) {
        console.debug(`[DataPreparationRegistry] Could not load plugin data-validation:`, error);
      }
      
      try {
        if (!this.hasPlugin('data-cache')) {
          const { default: DataCachePlugin } = await import('../../plugins/data-preparation/caching-plugin/src/index');
          if (DataCachePlugin) {
            const instance = new DataCachePlugin();
            this.register(instance);
            console.log(`[DataPreparationRegistry] Registered plugin: data-cache`);
          }
        }
      } catch (error) {
        console.debug(`[DataPreparationRegistry] Could not load plugin data-cache:`, error);
      }
      
      this.autoDiscoveryEnabled = true;
    } catch (error) {
      console.warn('[DataPreparationRegistry] Auto-discovery failed, using manual registration:', error);
    }
  }
  
  /**
   * Try to use Vite's import.meta.glob for dynamic plugin discovery
   * This is only called in Vite environments
   * @deprecated This method is not used directly, plugins are registered via registerFromGlob
   */
  // @ts-ignore - Method kept for future use
  // eslint-disable-next-line @typescript-eslint/no-unused-vars, @typescript-eslint/no-empty-function
  private static tryViteGlobDiscovery(): void {
    // This will be implemented via a separate loader in the application entry point
    // For now, we rely on manual imports above
    // The application can call this with the glob result if needed
  }
  
  /**
   * Register plugins discovered via Vite glob
   * Called from application entry point with glob results
   */
  static registerFromGlob(pluginListModules: Record<string, { default: { pluginList: any; pluginClass: any } }>): void {
    for (const module of Object.values(pluginListModules)) {
      const pluginList = module.default?.pluginList;
      const pluginClass = module.default?.pluginClass;
      
      if (pluginList && pluginClass && pluginList.type === 'data-preparation') {
        try {
          if (!this.hasPlugin(pluginList.id)) {
            const instance = new pluginClass();
            this.register(instance);
            console.log(`[DataPreparationRegistry] Auto-registered plugin: ${pluginList.id}`);
          }
        } catch (error) {
          console.warn(`[DataPreparationRegistry] Failed to instantiate plugin ${pluginList.id}:`, error);
        }
      }
    }
  }
  
  /**
   * Register a data preparation plugin
   */
  static register(plugin: BaseDataPreparationPlugin): boolean {
    const id = plugin.metadata.id;
    
    if (this.plugins.has(id)) {
      console.warn(`[DataPreparationRegistry] Plugin ${id} is already registered, overwriting`);
    }
    
    this.plugins.set(id, plugin);
    return true;
  }
  
  /**
   * Unregister a plugin
   */
  static unregister(pluginId: string): boolean {
    return this.plugins.delete(pluginId);
  }
  
  /**
   * Get a plugin by ID
   */
  static getPlugin(pluginId: string): BaseDataPreparationPlugin | undefined {
    return this.plugins.get(pluginId);
  }
  
  /**
   * Get all registered plugins
   */
  static getAllPlugins(): BaseDataPreparationPlugin[] {
    return Array.from(this.plugins.values());
  }
  
  /**
   * Get plugins by category
   */
  static getPluginsByCategory(category: BaseDataPreparationPlugin['metadata']['category']): BaseDataPreparationPlugin[] {
    return Array.from(this.plugins.values()).filter(
      plugin => plugin.metadata.category === category
    );
  }
  
  /**
   * Check if a plugin is registered
   */
  static hasPlugin(pluginId: string): boolean {
    return this.plugins.has(pluginId);
  }
  
  /**
   * Clear all registered plugins
   */
  static clear(): void {
    this.plugins.clear();
  }
  
  /**
   * Get registry statistics
   */
  static getStats(): {
    total: number;
    byCategory: Record<string, number>;
  } {
    const byCategory: Record<string, number> = {};
    
    this.plugins.forEach(plugin => {
      const category = plugin.metadata.category;
      byCategory[category] = (byCategory[category] || 0) + 1;
    });
    
    return {
      total: this.plugins.size,
      byCategory
    };
  }
}
