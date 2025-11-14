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
  // @ts-ignore - Config stored for future use
  private config: RenderEngineConfig;

  constructor(config: RenderEngineConfig) {
    this.config = config;
  }

  /**
   * Extract base plugin type from composite plugin ID
   * 
   * Handles composite IDs like "echarts-panel-child-123" by extracting the base type "echarts"
   * Also handles plugin types with dashes like "button-group-modal-instance-modal-tabs" -> "button-group"
   * This allows multiple instances of the same plugin type with unique IDs
   */
  private extractBasePluginType(pluginId: string): string {
    // If pluginId contains a dash and looks like a composite ID (e.g., "echarts-panel-child-123"),
    // extract the base plugin type (the part before the first meaningful separator)
    // Common patterns: "echarts-panel-child-123", "table-panel-instance-456", "table-modal-instance-789",
    // "button-group-modal-instance-modal-tabs", etc.
    const dashIndex = pluginId.indexOf('-');
    if (dashIndex > 0) {
      // Split into parts to check for composite ID patterns
      const parts = pluginId.split('-');
      
      // Separator keywords that indicate a composite ID
      const separatorKeywords = ['panel', 'modal', 'instance', 'child', 'view'];
      
      // Special case: check for "view-switcher" pattern (view followed by switcher)
      if (parts.length >= 2 && parts[1] === 'view' && parts[2] === 'switcher') {
        // For "table-view-switcher-viewId-..." pattern, extract "table" as base type
        return parts[0];
      }
      
      // Find the first occurrence of a separator keyword
      const separatorIndex = parts.findIndex((part, index) => 
        index > 0 && separatorKeywords.includes(part)
      );
      
      if (separatorIndex > 0) {
        // Extract base plugin type (all parts before the separator)
        // e.g., "button-group-modal-instance-..." -> "button-group"
        // e.g., "echarts-panel-child-..." -> "echarts"
        return parts.slice(0, separatorIndex).join('-');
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
      
      // Extract base plugin type for registry lookup (handles composite IDs)
      const basePluginType = this.extractBasePluginType(context.pluginId);
      
      // Get plugin configuration from registry using base plugin type
      const pluginConfig = pluginRegistry.getPlugin(basePluginType);
      
      if (!pluginConfig) {
        console.error(`[StandardRenderStrategy] Plugin not found in registry: ${basePluginType} (from ${context.pluginId})`);
        throw new Error(`Plugin not found in registry: ${basePluginType} (from ${context.pluginId})`);
      }

      

      // Load plugin class using base plugin type
      const PluginClass = await pluginLoader.loadPlugin(basePluginType);
      
      if (!PluginClass) {
        console.error(`[StandardRenderStrategy] Failed to load plugin class: ${basePluginType} (from ${context.pluginId})`);
        throw new Error(`Failed to load plugin class: ${basePluginType} (from ${context.pluginId})`);
      }

      

      // Create plugin instance
      const instance = new PluginClass();
      
      // Initialize plugin with config (instance config will be merged with parent/theme in mergeConfig)
      await instance.initialize(context.config || {});
      
      // Set theme if available
      if (context.theme && instance.setTheme) {
        instance.setTheme(context.theme);
      }
      
      // Set parent config if available (passed separately, not merged into config)
      // Plugins can use this for style inheritance but should not merge panel-specific properties
      if (context.options?.parent && instance.setParent) {
        instance.setParent(context.options.parent);
      } else if (context.options?.parent) {
        // Store parent for plugins that need it
        (instance as any)._parent = context.options.parent;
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
        
        await instance.render(context.container, context.data, context.config);
        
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
  async resize(context: RenderContext, _event: ResizeEvent): Promise<void> {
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

