/**
 * Plugin Loader
 * 
 * This file handles plugin loading with both static imports (for Vite compatibility)
 * and dynamic imports (for extensibility).
 */

// Static imports for core plugins (required for Vite)
import EchartsPlugin from '@/plugins/visualization/echarts-plugin/src/index';
import TablePlugin from '@/plugins/visualization/table-plugin/src/index';
import PanelPlugin from '@/plugins/visualization/panel-plugin/src/index';
import GisPlugin from '@/plugins/visualization/gis-plugin/src/index';
import HttpApiPlugin from '@/plugins/data-source/http-api-plugin/src/index';

// Static plugin mapping for Vite compatibility
const staticPluginImports = {
  'echarts': EchartsPlugin,
  'table': TablePlugin,
  'panel': PanelPlugin,
  'gis-plugin': GisPlugin,
  'http-api-plugin': HttpApiPlugin,
};

// Dynamic plugin loader for extensibility
const dynamicPluginCache = new Map<string, any>();

export interface PluginLoader {
  loadPlugin(pluginId: string): Promise<any>;
  isStaticPlugin(pluginId: string): boolean;
  getAvailablePlugins(): string[];
}

class PluginLoaderImpl implements PluginLoader {
  /**
   * Load a plugin class by ID
   * @param pluginId - The plugin ID to load
   * @returns Promise resolving to the plugin class
   */
  async loadPlugin(pluginId: string): Promise<any> {
    console.log(`🔍 [PluginLoader] Loading plugin: ${pluginId}`);
    console.log(`📋 [PluginLoader] Static imports available:`, Object.keys(staticPluginImports));
    
    // First try static imports (for core plugins)
    if (this.isStaticPlugin(pluginId)) {
      console.log(`✅ [PluginLoader] Plugin ${pluginId} found in static imports`);
      const pluginClass = staticPluginImports[pluginId as keyof typeof staticPluginImports];
      console.log(`📦 [PluginLoader] Static plugin class:`, typeof pluginClass, pluginClass);
      return pluginClass;
    }

    console.log(`⚠️ [PluginLoader] Plugin ${pluginId} not found in static imports, trying dynamic load`);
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
      // Try to load from common plugin paths
      const possiblePaths = [
        `@/plugins/visualization/${pluginId}/src/index`,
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
