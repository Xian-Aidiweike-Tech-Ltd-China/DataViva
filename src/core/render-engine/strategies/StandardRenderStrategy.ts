/**
 * Standard Render Strategy
 * 
 * Default rendering strategy for plugins
 */

import { pluginLoader } from '@/core/plugin-system/plugin-loader';
import { pluginRegistry } from '@/config/plugin-registry';
import type {
  RenderContext,
  RenderResult,
  ResizeEvent,
  IRenderStrategy,
  RenderEngineConfig
} from '../types';
import type { UnifiedDataSet } from '@/types/data-protocol';

/**
 * Standard Render Strategy
 * 
 * Provides the default rendering implementation for plugins
 */
export class StandardRenderStrategy implements IRenderStrategy {
  private config: RenderEngineConfig;

  constructor(config: RenderEngineConfig) {
    this.config = config;
  }

  /**
   * Extract base plugin type from composite plugin ID
   * 
   * Handles composite IDs like "echarts-panel-child-123" by extracting the base type "echarts"
   * This allows multiple instances of the same plugin type with unique IDs
   */
  private extractBasePluginType(pluginId: string): string {
    // If pluginId contains a dash and looks like a composite ID (e.g., "echarts-panel-child-123"),
    // extract the base plugin type (the part before the first meaningful separator)
    // Common patterns: "echarts-panel-child-123", "table-panel-instance-456", etc.
    const dashIndex = pluginId.indexOf('-');
    if (dashIndex > 0) {
      // Check if it's likely a composite ID (has panel/instance/child keywords after dash)
      const parts = pluginId.split('-');
      if (parts.length > 2 && (parts[1] === 'panel' || parts[1] === 'instance' || parts[1] === 'child')) {
        // Extract base plugin type (first part)
        return parts[0];
      }
    }
    // Not a composite ID, return as-is
    return pluginId;
  }

  /**
   * Render a plugin
   */
  async render(context: RenderContext): Promise<RenderResult> {
    try {
      console.log(`[StandardRenderStrategy] Starting render for ${context.pluginId}`);
      
      // Extract base plugin type for registry lookup (handles composite IDs)
      const basePluginType = this.extractBasePluginType(context.pluginId);
      console.log(`[StandardRenderStrategy] Extracted base plugin type: ${basePluginType} from ${context.pluginId}`);
      
      // Get plugin configuration from registry using base plugin type
      const pluginConfig = pluginRegistry.getPlugin(basePluginType);
      
      if (!pluginConfig) {
        console.error(`[StandardRenderStrategy] Plugin not found in registry: ${basePluginType} (from ${context.pluginId})`);
        throw new Error(`Plugin not found in registry: ${basePluginType} (from ${context.pluginId})`);
      }

      console.log(`[StandardRenderStrategy] Plugin config found:`, pluginConfig);

      // Load plugin class using base plugin type
      const PluginClass = await pluginLoader.loadPlugin(basePluginType);
      
      if (!PluginClass) {
        console.error(`[StandardRenderStrategy] Failed to load plugin class: ${basePluginType} (from ${context.pluginId})`);
        throw new Error(`Failed to load plugin class: ${basePluginType} (from ${context.pluginId})`);
      }

      console.log(`[StandardRenderStrategy] Plugin class loaded successfully for ${basePluginType}`);

      // Create plugin instance
      const instance = new PluginClass();
      
      // Initialize plugin
      console.log(`[StandardRenderStrategy] Initializing plugin instance ${context.pluginId} (type: ${basePluginType}) with config:`, context.config);
      await instance.initialize(context.config || {});
      
      console.log(`[StandardRenderStrategy] Plugin ${context.pluginId} initialized successfully`);
      
      // Set theme if available
      if (context.theme && instance.setTheme) {
        console.log(`[StandardRenderStrategy] Setting theme for plugin ${context.pluginId}`);
        instance.setTheme(context.theme);
      }
      
      // Render plugin
      if (instance.render && context.container) {
        // Validate container
        if (!(context.container instanceof HTMLElement)) {
          throw new Error(`Container is not a valid HTMLElement: ${typeof context.container}`);
        }
        
        // Ensure container has proper sizing for adaptive height
        // This is especially important for panel children
        if (!context.container.style.height && !context.container.style.flex) {
          // If container doesn't have explicit height, set it to 100% for adaptive behavior
          context.container.style.height = '100%';
        }
        if (!context.container.style.width) {
          context.container.style.width = '100%';
        }
        // Ensure box-sizing for proper height calculation
        if (!context.container.style.boxSizing) {
          context.container.style.boxSizing = 'border-box';
        }
        
        console.log(`[StandardRenderStrategy] Rendering plugin ${context.pluginId} into container`);
        await instance.render(context.container, context.data, context.config);
        console.log(`[StandardRenderStrategy] Plugin ${context.pluginId} rendered successfully`);
      } else {
        console.warn(`[StandardRenderStrategy] Plugin ${context.pluginId} has no render method or container`);
      }

      return {
        success: true,
        instance
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        instance: null
      };
    }
  }

  /**
   * Update a plugin
   */
  async update(
    context: RenderContext,
    data?: UnifiedDataSet | any,
    config?: any
  ): Promise<void> {
    if (!context.instance) {
      console.warn(`[StandardRenderStrategy] No instance for plugin: ${context.pluginId}`);
      return;
    }

    if (!context.instance.update) {
      console.warn(`[StandardRenderStrategy] Plugin has no update method: ${context.pluginId}`);
      return;
    }

    try {
      await context.instance.update(data || context.data, config || context.config);
    } catch (error) {
      console.error(`[StandardRenderStrategy] Error updating plugin ${context.pluginId}:`, error);
      throw error;
    }
  }

  /**
   * Resize a plugin
   */
  async resize(context: RenderContext, event: ResizeEvent): Promise<void> {
    if (!context.instance) {
      return;
    }

    if (!context.instance.resize) {
      return;
    }

    try {
      context.instance.resize();
    } catch (error) {
      console.error(`[StandardRenderStrategy] Error resizing plugin ${context.pluginId}:`, error);
    }
  }

  /**
   * Destroy a plugin
   */
  async destroy(context: RenderContext): Promise<void> {
    if (!context.instance) {
      return;
    }

    if (!context.instance.destroy) {
      console.warn(`[StandardRenderStrategy] Plugin has no destroy method: ${context.pluginId}`);
      return;
    }

    try {
      await context.instance.destroy();
    } catch (error) {
      console.error(`[StandardRenderStrategy] Error destroying plugin ${context.pluginId}:`, error);
    }
  }
}

