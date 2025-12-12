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

// Debug: Log discovered plugins (only in development)
// Use try-catch to handle environments where import.meta is not available (e.g., Jest)
try {
  if (typeof (globalThis as any).import?.meta !== 'undefined' && (globalThis as any).import.meta.env?.DEV) {
    console.log('[PluginLoader] Discovered static plugins:', Object.keys(staticPluginImports));
    console.log('[PluginLoader] Total plugin lists:', pluginLists.length);
  }
} catch (e) {
  // Ignore errors in test environments
}

// Fallback: Direct imports for core plugins if auto-discovery fails
// This ensures critical plugins are always available
let fallbackPluginsLoaded = false;
const loadFallbackPlugins = async () => {
  if (fallbackPluginsLoaded) return;
  
  try {
    // Try to load card plugin directly if not in static imports
    if (!('card' in staticPluginImports)) {
      try {
        const cardModule = await import('@/plugins/presentation/card-plugin/src/index');
        if (cardModule.default) {
          staticPluginImports['card'] = cardModule.default;
          console.log('[PluginLoader] ✅ Loaded card plugin via fallback');
        } else {
          console.warn('[PluginLoader] ⚠️ Card plugin module loaded but default export is undefined');
        }
      } catch (err) {
        console.warn('[PluginLoader] ⚠️ Failed to load card plugin via fallback:', err);
      }
    }
  } catch (err) {
    console.warn('[PluginLoader] Error loading fallback plugins:', err);
  }
  
  fallbackPluginsLoaded = true;
};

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
    // Load fallback plugins if needed (for core plugins that might not be discovered)
    await loadFallbackPlugins();
    
    // First try static imports (for core plugins)
    if (this.isStaticPlugin(pluginId)) {
      const pluginClass = staticPluginImports[pluginId as keyof typeof staticPluginImports];
      if (pluginClass) {
        return pluginClass;
      }
      // If pluginClass is undefined, log a warning but continue to dynamic loading
      console.warn(`[PluginLoader] Plugin ${pluginId} found in static imports but pluginClass is undefined`);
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

      const errors: string[] = [];
      for (const path of possiblePaths) {
        try {
          const module = await import(/* @vite-ignore */ path);
          const PluginClass = module.default;
          if (PluginClass) {
            dynamicPluginCache.set(pluginId, PluginClass);
            return PluginClass;
          }
          errors.push(`${path}: module.default is undefined`);
        } catch (err) {
          const errorMsg = err instanceof Error ? err.message : String(err);
          errors.push(`${path}: ${errorMsg}`);
          // Continue to next path
          continue;
        }
      }

      // Log all attempted paths for debugging
      console.error(`[PluginLoader] Failed to load plugin ${pluginId}. Attempted paths:`, possiblePaths);
      console.error(`[PluginLoader] Errors:`, errors);
      console.error(`[PluginLoader] Available static plugins:`, Object.keys(staticPluginImports));
      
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
