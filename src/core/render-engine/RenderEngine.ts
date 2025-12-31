/**
 * Render Engine
 * 
 * Centralized rendering engine for managing plugin lifecycle and rendering
 */

import { eventBus } from '@/core/event-bus';
import type {
  RenderContext,
  RenderOptions,
  RenderResult,
  ResizeEvent,
  RenderEngineConfig,
  RenderStrategy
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
  private renderStrategies: Map<string, RenderStrategy> = new Map();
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
  registerStrategy(name: string, strategy: RenderStrategy): void {
    this.renderStrategies.set(name, strategy);
  }

  /**
   * Get render strategy for a plugin
   */
  private getRenderStrategy(_pluginId: string): RenderStrategy {
    // Use standard strategy for now
    const strategy = this.renderStrategies.get('standard');
    if (!strategy) {
      console.error('[RenderEngine] No render strategy found!');
      throw new Error('No render strategy registered');
    }
    console.log('[RenderEngine] 🎨 RenderEngine initialized with standard strategy');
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
    console.log(`[RenderEngine] 🚀 Rendering plugin: ${pluginId}`);
    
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

      // Store all options (including parentConfig) in context for use by render strategy
      if (options) {
        context.options = { ...options };
      }

      // Get render strategy
      const strategy = this.getRenderStrategy(pluginId);
      
      // Render the plugin
      context.state = PluginLifecycleState.RENDERING;
      const result = await strategy.render(context);
      
      if (result.success) {
        context.state = PluginLifecycleState.RENDERED;
        context.instance = result.instance;
        
        // Update metadata - safely handle cases where metadata might be non-configurable
        try {
          // Use helper to get metadata (checks both metadata and _renderMetadata)
          const meta = this.getMetadata(context);
          if (!meta) {
            // Try to create metadata safely
            this.safelySetMetadata(context, {});
          }
          const finalMeta = this.getMetadata(context);
          if (finalMeta) {
            finalMeta.renderStartTime = startTime;
            finalMeta.renderEndTime = performance.now();
            finalMeta.renderCount = (finalMeta.renderCount || 0) + 1;
          }
        } catch (error) {
          // Silently fail if we can't set metadata - it's not critical
          console.warn('[RenderEngine] Could not update metadata:', error);
        }
      } else {
        context.state = PluginLifecycleState.ERROR;
        throw new Error(result.error || 'Render failed');
      }

      const duration = performance.now() - startTime;
      console.log(`[RenderEngine] ✅ Plugin rendered successfully: ${pluginId} (${duration.toFixed(2)}ms)`);
      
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
  // @ts-ignore - Method is used internally but TypeScript doesn't detect it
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
      
      // Store all options (including parentConfig) in context for use by render strategy
      if (options) {
        context.options = { ...options };
      }

      // Get render strategy
      const strategy = this.getRenderStrategy(pluginId);
      
      // Render the plugin
      context.state = PluginLifecycleState.RENDERING;
      const result = await strategy.render(context);
      
      if (result.success) {
        context.state = PluginLifecycleState.RENDERED;
        context.instance = result.instance;
        
        // Update metadata - safely handle cases where metadata might be non-configurable
        try {
          // Use helper to get metadata (checks both metadata and _renderMetadata)
          const meta = this.getMetadata(context);
          if (!meta) {
            // Try to create metadata safely
            this.safelySetMetadata(context, {});
          }
          const finalMeta = this.getMetadata(context);
          if (finalMeta) {
            finalMeta.renderStartTime = startTime;
            finalMeta.renderEndTime = performance.now();
            finalMeta.renderCount = (finalMeta.renderCount || 0) + 1;
          }
        } catch (error) {
          // Silently fail if we can't set metadata - it's not critical
          console.warn('[RenderEngine] Could not update metadata:', error);
        }
        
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

    // Check if container still exists in DOM
    if (!context.container || !context.container.parentNode) {
      console.warn(`[RenderEngine] Container no longer exists for plugin: ${pluginId}`);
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
      // IMPORTANT: Pass the explicit update arguments to the strategy.
      // Passing context.data/context.config here makes it impossible for callers to perform
      // config-only or data-only updates (undefined gets replaced by existing context values).
      await strategy.update(context, data, config);
      
      context.state = PluginLifecycleState.RENDERED;
      
      // Safely update metadata
      try {
        const meta = this.getMetadata(context);
        if (meta) {
          meta.lastUpdateTime = Date.now();
        }
      } catch (error) {
        // Silently fail if metadata is non-configurable - it's not critical
        console.warn('[RenderEngine] Could not update metadata lastUpdateTime:', error);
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
      // Create context object - check if metadata property descriptor exists
      const contextObj: any = {
        pluginId,
        container,
        state: PluginLifecycleState.UNINITIALIZED,
        config: options?.config,
        theme: options?.theme,
        options: options ? { ...options } : undefined
      };
      
      // Safely set metadata - handle cases where metadata might be reserved by external scripts
      // Browser extensions or page scripts may define metadata as non-configurable
      try {
        // Check if metadata is already defined
        const existingDescriptor = Object.getOwnPropertyDescriptor(contextObj, 'metadata');
        if (existingDescriptor) {
          if (!existingDescriptor.configurable) {
            // Metadata is non-configurable (likely from browser extension), use alternative
          contextObj._renderMetadata = {
            renderCount: 0
          };
        } else {
            // Metadata exists but is configurable, we can update it
            try {
          contextObj.metadata = {
            renderCount: 0
          };
            } catch (e) {
              // If update fails, use alternative
          contextObj._renderMetadata = {
            renderCount: 0
          };
            }
          }
        } else {
          // Metadata doesn't exist, define it
          try {
            Object.defineProperty(contextObj, 'metadata', {
              value: { renderCount: 0 },
              writable: true,
              enumerable: true,
              configurable: true
            });
          } catch (e) {
            // If defineProperty fails, use alternative property
            contextObj._renderMetadata = {
            renderCount: 0
          };
        }
        }
      } catch (error) {
        // If anything goes wrong, use alternative property name
        contextObj._renderMetadata = {
          renderCount: 0
        };
      }
      
      context = contextObj as RenderContext;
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

  /**
   * Safely get metadata from context, handling both metadata and _renderMetadata
   * @private
   */
  private getMetadata(context: RenderContext): any {
    try {
      // Try to access metadata normally
      if (context.metadata) {
        return context.metadata;
      }
      // Fallback to _renderMetadata if metadata is not available
      return (context as any)._renderMetadata;
    } catch (error) {
      // If accessing metadata throws, try _renderMetadata
      try {
        return (context as any)._renderMetadata;
      } catch (e) {
        return undefined;
      }
    }
  }

  /**
   * Safely set metadata on context, handling cases where metadata is non-configurable
   * @private
   */
  private safelySetMetadata(context: RenderContext, value: any): void {
    try {
      const existingDescriptor = Object.getOwnPropertyDescriptor(context, 'metadata');
      if (existingDescriptor) {
        if (!existingDescriptor.configurable) {
          // Metadata is non-configurable (likely from browser extension), use alternative
          (context as any)._renderMetadata = value;
        } else {
          // Metadata exists but is configurable, we can update it
          try {
            (context as any).metadata = value;
          } catch (e) {
            // If update fails, use alternative
            (context as any)._renderMetadata = value;
          }
        }
      } else {
        // Metadata doesn't exist, define it
        try {
          Object.defineProperty(context, 'metadata', {
            value: value,
            writable: true,
            enumerable: true,
            configurable: true
          });
        } catch (e) {
          // If defineProperty fails, use alternative property
          (context as any)._renderMetadata = value;
        }
      }
    } catch (error) {
      // If anything goes wrong, use alternative property name
      (context as any)._renderMetadata = value;
    }
  }
}

/**
 * Singleton instance
 */
export const renderEngine = new RenderEngine();


