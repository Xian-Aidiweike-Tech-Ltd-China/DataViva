/**
 * Standard Render Strategy
 * 
 * Default rendering strategy for plugins
 */

import { pluginLoader } from '@/core/plugin-system/plugin-loader';
import { pluginRegistry } from '@/config/plugin-registry';
import { PluginUtils } from '@/core/plugin-system/plugin-utils';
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
   * Also handles plugins with "-plugin" suffix like "panel-instance-..." -> "panel-plugin"
   * This allows multiple instances of the same plugin type with unique IDs
   */
  private extractBasePluginType(pluginId: string): string {
    // If pluginId contains a dash and looks like a composite ID (e.g., "echarts-panel-child-123"),
    // extract the base plugin type (the part before the first meaningful separator)
    // Common patterns: "echarts-panel-child-123", "table-panel-instance-456", "table-modal-instance-789",
    // "button-group-modal-instance-modal-tabs", "panel-instance-energy-consumption-panel", etc.
    const dashIndex = pluginId.indexOf('-');
    if (dashIndex > 0) {
      // Split into parts to check for composite ID patterns
      const parts = pluginId.split('-');
      
      // Separator keywords that indicate a composite ID
      const separatorKeywords = ['panel', 'modal', 'instance', 'child', 'view'];
      
      // Special case: check for "view-switcher" pattern (view followed by switcher)
      if (parts.length >= 2 && parts[1] === 'view' && parts[2] === 'switcher') {
        // For "table-view-switcher-viewId-..." pattern, extract "table" as base type
        const baseType = parts[0];
        // Try to find in registry with common variations
        return this.resolvePluginId(baseType);
      }
      
      // Find the first occurrence of a separator keyword
      const separatorIndex = parts.findIndex((part, index) => 
        index > 0 && separatorKeywords.includes(part)
      );
      
      if (separatorIndex > 0) {
        // Extract base plugin type (all parts before the separator)
        // e.g., "button-group-modal-instance-..." -> "button-group"
        // e.g., "echarts-panel-child-..." -> "echarts"
        // e.g., "panel-instance-..." -> "panel"
        const baseType = parts.slice(0, separatorIndex).join('-');
        // Try to find in registry with common variations
        return this.resolvePluginId(baseType);
      }
    }
    // Not a composite ID, return as-is (but still try to resolve variations)
    return this.resolvePluginId(pluginId);
  }

  /**
   * Resolve plugin ID by checking registry with common variations
   * 
   * Tries the base ID first, then common variations like "-plugin" suffix
   * This handles cases where plugin IDs have suffixes (e.g., "panel-plugin" vs "panel")
   */
  private resolvePluginId(baseType: string): string {
    // First, try the base type as-is
    if (pluginRegistry.hasPlugin(baseType)) {
      return baseType;
    }
    
    // Try common variations
    const variations = [
      `${baseType}-plugin`,  // e.g., "panel" -> "panel-plugin"
      `${baseType}-plugin-plugin`, // unlikely but handle it
    ];
    
    for (const variation of variations) {
      if (pluginRegistry.hasPlugin(variation)) {
        return variation;
      }
    }
    
    // If no variation found, return the base type (will fail later with a clearer error)
    return baseType;
  }

  /**
   * Render a plugin
   */
  async render(context: RenderContext): Promise<RenderResult> {
    try {
      
      // Extract base plugin type for registry lookup (handles composite IDs)
      const basePluginType = this.extractBasePluginType(context.pluginId);
      
      // Check if plugin exists in registry (for metadata/validation)
      // But don't fail if not found - pluginLoader will handle dynamic plugins
      const pluginConfig = pluginRegistry.getPlugin(basePluginType);
      
      if (!pluginConfig) {
        // Plugin not in config registry, but might be loadable via pluginLoader
        // (e.g., dynamic plugins or plugins not yet discovered)
        console.warn(`[StandardRenderStrategy] Plugin not found in config registry: ${basePluginType} (from ${context.pluginId}), attempting to load via pluginLoader...`);
      }

      // Load plugin class using base plugin type
      // This will work for both static and dynamic plugins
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
        // NOTE: plugin-renderer should be display: flex, so we don't set height/width here
        // Instead, we rely on CSS flex properties to handle sizing
        // Only set these if container is NOT a plugin-renderer (e.g., child containers in panels)
        const isPluginRenderer = context.container.classList?.contains('plugin-renderer');
        
        if (!isPluginRenderer) {
          // For non-plugin-renderer containers (e.g., panel children), set sizing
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
        } else {
          // For plugin-renderer, ALWAYS ensure it's display: flex (override any block setting)
          // This is critical because some plugins or ContainerManager may set display: block
          context.container.style.display = 'flex';
          // Ensure flex-direction is column
          context.container.style.flexDirection = 'column';
          // Ensure min-height and min-width for flex shrinking
          context.container.style.minHeight = '0';
          context.container.style.minWidth = '0';
        }
        
        await instance.render(context.container, context.data, context.config);
        
        // AFTER plugin render, ensure plugin-renderer still has display: flex
        // This is critical because ContainerManager.setup() may have set display: block
        if (isPluginRenderer) {
          context.container.style.display = 'flex';
          context.container.style.flexDirection = 'column';
        }
        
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
   * 
   * Optimized to separate data updates from config updates.
   * Only updates config if it has actually changed.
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

    // Check if plugin supports separated update methods (BasePresentationPlugin)
    const hasUpdateData = typeof context.instance.updateData === 'function';
    const hasUpdateConfig = typeof context.instance.updateConfig === 'function';

    try {
      // OPTIMIZATION: Use separated update methods if available
      if (hasUpdateData && hasUpdateConfig) {
        // Separate data and config updates for better performance
        
        // Update data if provided
        if (data !== undefined) {
          await context.instance.updateData(data);
          // Update context.data after successful update
          context.data = data;
        }
        
        // Update config only if provided AND changed
        if (config !== undefined) {
          // Compare with current config to avoid unnecessary updates
          const currentConfig = context.config;
          
          // Quick reference check
          if (config !== currentConfig) {
            // Deep comparison to detect actual changes
            const configChanged = !PluginUtils.deepEqual(config, currentConfig);
            
            if (configChanged) {
              await context.instance.updateConfig(config);
              // Update context.config after successful update
              context.config = config;
            }
            // If config hasn't changed, skip updateConfig() entirely
          }
          // If same reference, skip updateConfig() entirely
        }
      } else {
        // Fallback to unified update() method for plugins without separated methods
    if (!context.instance.update) {
      console.warn(`[StandardRenderStrategy] Plugin has no update method: ${context.pluginId}`);
      return;
    }

        const dataToUpdate = data !== undefined ? data : context.data;
        // CRITICAL: Only pass config if explicitly provided (not undefined)
        // This prevents data-only updates from triggering config merging
        const configToUpdate = config !== undefined ? config : undefined;
        
        await context.instance.update(dataToUpdate, configToUpdate);
        
        // Update context if values were provided
        if (config !== undefined) {
          context.config = config;
        }
        if (data !== undefined) {
          context.data = data;
        }
      }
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

