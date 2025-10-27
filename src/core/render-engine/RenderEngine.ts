/**
 * Render Engine
 * 
 * Centralized rendering engine for managing plugin lifecycle and rendering
 */

import { pluginLoader } from '@/core/plugin-system/plugin-loader';
import { pluginRegistry } from '@/config/plugin-registry';
import { eventBus } from '@/core/event-bus';
import type {
  RenderContext,
  RenderOptions,
  RenderResult,
  ResizeEvent,
  RenderEngineConfig,
  IRenderStrategy
} from './types';
import { PluginLifecycleState } from './types';
import { StandardRenderStrategy } from './strategies/StandardRenderStrategy';
import type { UnifiedDataSet } from '@/types/data-protocol';

/**
 * Render Engine Class
 * 
 * Manages the complete lifecycle of plugin rendering including:
 * - Loading and initialization
 * - Rendering and updates
 * - Resizing
 * - Cleanup and destruction
 */
export class RenderEngine {
  private config: RenderEngineConfig;
  private pluginContexts: Map<string, RenderContext> = new Map();
  private renderStrategies: Map<string, IRenderStrategy> = new Map();
  private resizeTimeouts: Map<string, number> = new Map();

  constructor(config: RenderEngineConfig = {}) {
    this.config = {
      enableCaching: true,
      cacheTTL: 300000, // 5 minutes
      enableResizeDebouncing: true,
      resizeDebounceDelay: 100,
      enablePerformanceMonitoring: true,
      enableErrorRecovery: true,
      maxRetryAttempts: 3,
      ...config
    };

    // Register default render strategy
    this.registerStrategy('standard', new StandardRenderStrategy(this.config));
  }

  /**
   * Register a render strategy
   */
  registerStrategy(name: string, strategy: IRenderStrategy): void {
    this.renderStrategies.set(name, strategy);
  }

  /**
   * Get render strategy for a plugin
   */
  private getRenderStrategy(pluginId: string): IRenderStrategy {
    // Use standard strategy for now
    const strategy = this.renderStrategies.get('standard');
    if (!strategy) {
      console.error('[RenderEngine] No render strategy found!');
      throw new Error('No render strategy registered');
    }
    return strategy;
  }

  /**
   * Render a plugin
   */
  async render(
    pluginId: string,
    container: HTMLElement,
    data?: UnifiedDataSet | any,
    options?: RenderOptions
  ): Promise<RenderResult> {
    const startTime = performance.now();
    
    try {
      // Create or update render context
      const context = this.getOrCreateContext(pluginId, container, options);
      context.state = PluginLifecycleState.INITIALIZING;
      context.data = data;
      
      if (options?.config) {
        context.config = options.config;
      }
      
      if (options?.theme) {
        context.theme = options.theme;
      }

      // Get render strategy
      const strategy = this.getRenderStrategy(pluginId);
      
      // Render the plugin
      context.state = PluginLifecycleState.RENDERING;
      const result = await strategy.render(context);
      
      if (result.success) {
        context.state = PluginLifecycleState.RENDERED;
        context.instance = result.instance;
        
        // Update metadata
        if (!context.metadata) {
          context.metadata = {};
        }
        context.metadata.renderStartTime = startTime;
        context.metadata.renderEndTime = performance.now();
        context.metadata.renderCount = (context.metadata.renderCount || 0) + 1;
      } else {
        context.state = PluginLifecycleState.ERROR;
        throw new Error(result.error || 'Render failed');
      }

      const duration = performance.now() - startTime;
      
      // Emit render success event
      if (this.config.enablePerformanceMonitoring) {
        eventBus.emit('render:success', {
          pluginId,
          duration,
          container: container,
          timestamp: Date.now()
        });
      }

      return {
        ...result,
        duration
      };
    } catch (error) {
      const context = this.pluginContexts.get(pluginId);
      if (context) {
        context.state = PluginLifecycleState.ERROR;
      }

      const errorMessage = error instanceof Error ? error.message : 'Unknown render error';
      
      // Emit render error event
      eventBus.emit('render:error', {
        pluginId,
        error: errorMessage,
        timestamp: Date.now()
      });

      // Retry if error recovery is enabled (TEMPORARILY DISABLED FOR DEBUGGING)
      // if (this.config.enableErrorRecovery && options) {
      //   return this.retryRender(pluginId, container, data, options, 1);
      // }

      return {
        success: false,
        error: errorMessage,
        instance: null
      };
    }
  }

  /**
   * Retry render with error recovery
   */
  private async retryRender(
    pluginId: string,
    container: HTMLElement,
    data: UnifiedDataSet | any,
    options: RenderOptions,
    attempt: number
  ): Promise<RenderResult> {
    if (attempt >= (this.config.maxRetryAttempts || 3)) {
      return {
        success: false,
        error: `Render failed after ${attempt} attempts`,
        instance: null
      };
    }

    // Wait before retry with exponential backoff
    const delay = Math.pow(2, attempt) * 100;
    await new Promise(resolve => setTimeout(resolve, delay));

    console.log(`[RenderEngine] Retrying render for ${pluginId} (attempt ${attempt + 1}/${this.config.maxRetryAttempts})`);
    
    // Call render again but without retry - disable error recovery for inner call
    const startTime = performance.now();
    
    try {
      // Create or update render context
      const context = this.getOrCreateContext(pluginId, container, options);
      context.state = PluginLifecycleState.INITIALIZING;
      context.data = data;
      
      if (options?.config) {
        context.config = options.config;
      }
      
      if (options?.theme) {
        context.theme = options.theme;
      }

      // Get render strategy
      const strategy = this.getRenderStrategy(pluginId);
      
      // Render the plugin
      context.state = PluginLifecycleState.RENDERING;
      const result = await strategy.render(context);
      
      if (result.success) {
        context.state = PluginLifecycleState.RENDERED;
        context.instance = result.instance;
        
        // Update metadata
        if (!context.metadata) {
          context.metadata = {};
        }
        context.metadata.renderStartTime = startTime;
        context.metadata.renderEndTime = performance.now();
        context.metadata.renderCount = (context.metadata.renderCount || 0) + 1;
        
        const duration = performance.now() - startTime;
        return {
          ...result,
          duration
        };
      } else {
        context.state = PluginLifecycleState.ERROR;
        // If this retry fails, try again
        return this.retryRender(pluginId, container, data, options, attempt + 1);
      }
    } catch (error) {
      const context = this.pluginContexts.get(pluginId);
      if (context) {
        context.state = PluginLifecycleState.ERROR;
      }

      const errorMessage = error instanceof Error ? error.message : 'Unknown render error';
      
      // If this retry fails, try again
      return this.retryRender(pluginId, container, data, options, attempt + 1);
    }
  }

  /**
   * Update a plugin
   */
  async update(
    pluginId: string,
    data?: UnifiedDataSet | any,
    config?: any
  ): Promise<void> {
    const context = this.pluginContexts.get(pluginId);
    
    if (!context) {
      console.warn(`[RenderEngine] No context found for plugin: ${pluginId}`);
      return;
    }

    if (context.state === PluginLifecycleState.DESTROYED) {
      console.warn(`[RenderEngine] Cannot update destroyed plugin: ${pluginId}`);
      return;
    }

    try {
      context.state = PluginLifecycleState.UPDATING;
      
      if (data !== undefined) {
        context.data = data;
      }
      
      if (config !== undefined) {
        context.config = config;
      }

      const strategy = this.getRenderStrategy(pluginId);
      await strategy.update(context, context.data, context.config);
      
      context.state = PluginLifecycleState.RENDERED;
      
      if (context.metadata) {
        context.metadata.lastUpdateTime = Date.now();
      }

      // Emit update success event
      eventBus.emit('render:update', {
        pluginId,
        timestamp: Date.now()
      });
    } catch (error) {
      context.state = PluginLifecycleState.ERROR;
      console.error(`[RenderEngine] Error updating plugin ${pluginId}:`, error);
      
      // Emit update error event
      eventBus.emit('render:update:error', {
        pluginId,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: Date.now()
      });
    }
  }

  /**
   * Resize a plugin
   */
  async resize(pluginId: string, event: ResizeEvent): Promise<void> {
    const context = this.pluginContexts.get(pluginId);
    
    if (!context) {
      return;
    }

    if (context.state === PluginLifecycleState.DESTROYED) {
      return;
    }

    // Clear existing timeout
    const existingTimeout = this.resizeTimeouts.get(pluginId);
    if (existingTimeout) {
      clearTimeout(existingTimeout);
    }

    const performResize = async () => {
      try {
        const strategy = this.getRenderStrategy(pluginId);
        await strategy.resize(context, event);
        
        // Emit resize success event
        eventBus.emit('render:resize', {
          pluginId,
          dimensions: event,
          timestamp: Date.now()
        });
      } catch (error) {
        console.error(`[RenderEngine] Error resizing plugin ${pluginId}:`, error);
        
        // Emit resize error event
        eventBus.emit('render:resize:error', {
          pluginId,
          error: error instanceof Error ? error.message : 'Unknown error',
          timestamp: Date.now()
        });
      }
    };

    if (this.config.enableResizeDebouncing) {
      const timeout = window.setTimeout(
        performResize,
        this.config.resizeDebounceDelay
      );
      this.resizeTimeouts.set(pluginId, timeout);
    } else {
      await performResize();
    }
  }

  /**
   * Destroy a plugin
   */
  async destroy(pluginId: string): Promise<void> {
    const context = this.pluginContexts.get(pluginId);
    
    if (!context) {
      return;
    }

    try {
      const strategy = this.getRenderStrategy(pluginId);
      await strategy.destroy(context);
      
      context.state = PluginLifecycleState.DESTROYED;
      
      // Clean up resize timeout
      const timeout = this.resizeTimeouts.get(pluginId);
      if (timeout) {
        clearTimeout(timeout);
        this.resizeTimeouts.delete(pluginId);
      }

      // Remove context after a delay to allow cleanup
      setTimeout(() => {
        this.pluginContexts.delete(pluginId);
      }, 1000);

      // Emit destroy event
      eventBus.emit('render:destroy', {
        pluginId,
        timestamp: Date.now()
      });
    } catch (error) {
      console.error(`[RenderEngine] Error destroying plugin ${pluginId}:`, error);
    }
  }

  /**
   * Get or create render context
   */
  private getOrCreateContext(
    pluginId: string,
    container: HTMLElement,
    options?: RenderOptions
  ): RenderContext {
    let context = this.pluginContexts.get(pluginId);
    
    if (!context) {
      context = {
        pluginId,
        container,
        state: PluginLifecycleState.UNINITIALIZED,
        config: options?.config,
        theme: options?.theme,
        metadata: {
          renderCount: 0
        }
      };
      
      this.pluginContexts.set(pluginId, context);
    } else {
      // Update container reference if changed
      if (context.container !== container) {
        context.container = container;
      }
    }
    
    return context;
  }

  /**
   * Get plugin context
   */
  getContext(pluginId: string): RenderContext | undefined {
    return this.pluginContexts.get(pluginId);
  }

  /**
   * Check if plugin is rendered
   */
  isRendered(pluginId: string): boolean {
    const context = this.pluginContexts.get(pluginId);
    return context?.state === PluginLifecycleState.RENDERED;
  }

  /**
   * Get plugin instance
   */
  getInstance(pluginId: string): any {
    const context = this.pluginContexts.get(pluginId);
    return context?.instance;
  }
}

/**
 * Singleton instance
 */
export const renderEngine = new RenderEngine();

console.log('[RenderEngine] Singleton instance created');

