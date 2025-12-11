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
   * Note: In Vite environment, uses import.meta.glob for auto-discovery.
   * In test/Node environments, manually imports known plugins.
   */
  static async enableAutoDiscovery(): Promise<void> {
    if (this.autoDiscoveryEnabled) {
      return;
    }
    
    try {
      // Try to manually import known plugins first (works in all environments)
      // This ensures plugins are available even if Vite glob is not available
      const knownPlugins = [
        { id: 'data-cleaning', path: '@/plugins/data-preparation/cleaning-plugin/src/index' }
        // Add other plugins here as they are migrated
      ];
      
      for (const pluginInfo of knownPlugins) {
        try {
          if (!this.hasPlugin(pluginInfo.id)) {
            const module = await import(/* @vite-ignore */ pluginInfo.path);
            const PluginClass = module.default;
            if (PluginClass) {
              const instance = new PluginClass();
              this.register(instance);
              console.log(`[DataPreparationRegistry] Registered plugin: ${pluginInfo.id}`);
            }
          }
        } catch (error) {
          // Plugin may not exist yet, that's okay
          console.debug(`[DataPreparationRegistry] Could not load plugin ${pluginInfo.id}:`, error);
        }
      }
      
      // In Vite environment, also try to use import.meta.glob for dynamic discovery
      // This is done via a separate function that's only called in Vite context
      if (typeof window !== 'undefined' || process.env.NODE_ENV === 'development') {
        // Try to use Vite's glob if available (runtime check)
        this.tryViteGlobDiscovery();
      }
      
      this.autoDiscoveryEnabled = true;
    } catch (error) {
      console.warn('[DataPreparationRegistry] Auto-discovery failed, using manual registration:', error);
    }
  }
  
  /**
   * Try to use Vite's import.meta.glob for dynamic plugin discovery
   * This is only called in Vite environments
   */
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
