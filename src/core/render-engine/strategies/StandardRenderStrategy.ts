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
   * Render a plugin
   */
  async render(context: RenderContext): Promise<RenderResult> {
    try {
      console.log(`[StandardRenderStrategy] Starting render for ${context.pluginId}`);
      
      // Get plugin configuration from registry
      const pluginConfig = pluginRegistry.getPlugin(context.pluginId);
      
      if (!pluginConfig) {
        console.error(`[StandardRenderStrategy] Plugin not found in registry: ${context.pluginId}`);
        throw new Error(`Plugin not found in registry: ${context.pluginId}`);
      }

      console.log(`[StandardRenderStrategy] Plugin config found:`, pluginConfig);

      // Load plugin class
      const PluginClass = await pluginLoader.loadPlugin(context.pluginId);
      
      if (!PluginClass) {
        console.error(`[StandardRenderStrategy] Failed to load plugin class: ${context.pluginId}`);
        throw new Error(`Failed to load plugin class: ${context.pluginId}`);
      }

      console.log(`[StandardRenderStrategy] Plugin class loaded successfully`);

      // Create plugin instance
      const instance = new PluginClass();
      
      // Initialize plugin
      console.log(`[StandardRenderStrategy] Initializing plugin ${context.pluginId} with config:`, context.config);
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

