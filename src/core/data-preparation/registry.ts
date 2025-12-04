/**
 * Data Preparation Plugin Registry
 * 
 * Manages registration and discovery of data preparation plugins.
 */

import { BaseDataPreparationPlugin } from './base/BaseDataPreparationPlugin';

/**
 * Registry for data preparation plugins
 */
export class DataPreparationRegistry {
  private static plugins: Map<string, BaseDataPreparationPlugin> = new Map();
  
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

