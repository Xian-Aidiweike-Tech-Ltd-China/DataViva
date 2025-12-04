/**
 * Plugin Loader
 * 
 * This file handles plugin loading with auto-discovered plugins from plugin lists.
 * Plugins are automatically registered via their plugin-list.ts files.
 */

// Import auto-discovered plugins from the plugins index
import { pluginClasses, pluginLists } from '@/plugins/index';

// Static plugin mapping is now auto-discovered from plugin lists
const staticPluginImports = pluginClasses;

// Dynamic plugin loader for extensibility
const dynamicPluginCache = new Map<string, any>();

export interface PluginLoader {
  loadPlugin(pluginId: string): Promise<any>;
  isStaticPlugin(pluginId: string): boolean;
  getAvailablePlugins(): string[];
  getPluginLists(): typeof pluginLists;
  addStaticPlugin(pluginId: string, pluginClass: any): void;
  clearCache(): void;
}

class PluginLoaderImpl implements PluginLoader {
  /**
   * Load a plugin class by ID
   * @param pluginId - The plugin ID to load
   * @returns Promise resolving to the plugin class
   */
  async loadPlugin(pluginId: string): Promise<any> {
    // First try static imports (for core plugins)
    if (this.isStaticPlugin(pluginId)) {
      const pluginClass = staticPluginImports[pluginId as keyof typeof staticPluginImports];
      return pluginClass;
    }

    // Then try dynamic imports (for extensible plugins)
    return this.loadDynamicPlugin(pluginId);
  }

  /**
   * Check if a plugin is statically imported
   * @param pluginId - The plugin ID to check
   * @returns True if the plugin is statically imported
   */
  isStaticPlugin(pluginId: string): boolean {
    return pluginId in staticPluginImports;
  }

  /**
   * Load a plugin dynamically
   * @param pluginId - The plugin ID to load
   * @returns Promise resolving to the plugin class
   */
  private async loadDynamicPlugin(pluginId: string): Promise<any> {
    // Check cache first
    if (dynamicPluginCache.has(pluginId)) {
      return dynamicPluginCache.get(pluginId);
    }

    try {
      // Map plugin IDs to directory names (handle plugins without -plugin suffix)
      // Directory names still use -plugin suffix, but plugin IDs don't
      const directoryName = pluginId.endsWith('-plugin') ? pluginId : `${pluginId}-plugin`;
      
      // Try to load from common plugin paths
      // First try with directory name (with -plugin suffix)
      const possiblePaths = [
        `@/plugins/presentation/${directoryName}/src/index`,
        `@/plugins/data-source/${directoryName}/src/index`,
        `@/plugins/utility/${directoryName}/src/index`,
        `@/plugins/${directoryName}/src/index`,
        // Also try without -plugin suffix (for plugins that match directory names)
        `@/plugins/presentation/${pluginId}/src/index`,
        `@/plugins/data-source/${pluginId}/src/index`,
        `@/plugins/utility/${pluginId}/src/index`,
        `@/plugins/${pluginId}/src/index`,
        `@/plugins/${pluginId}`,
      ];

      for (const path of possiblePaths) {
        try {
          const PluginClass = (await import(/* @vite-ignore */ path)).default;
          dynamicPluginCache.set(pluginId, PluginClass);
          return PluginClass;
        } catch (err) {
          // Continue to next path
          continue;
        }
      }

      throw new Error(`Plugin not found: ${pluginId}`);
    } catch (error) {
      console.error(`Failed to load dynamic plugin ${pluginId}:`, error);
      throw error;
    }
  }

  /**
   * Get all available plugin IDs
   * @returns Array of available plugin IDs
   */
  getAvailablePlugins(): string[] {
    return Object.keys(staticPluginImports);
  }

  /**
   * Get all plugin lists
   * @returns Array of plugin configurations
   */
  getPluginLists(): typeof pluginLists {
    return pluginLists;
  }

  /**
   * Add a static plugin import (for build-time registration)
   * @param pluginId - The plugin ID
   * @param pluginClass - The plugin class
   */
  addStaticPlugin(pluginId: string, pluginClass: any): void {
    (staticPluginImports as any)[pluginId] = pluginClass;
  }

  /**
   * Clear dynamic plugin cache
   */
  clearCache(): void {
    dynamicPluginCache.clear();
  }
}

export const pluginLoader = new PluginLoaderImpl();

export default pluginLoader;
