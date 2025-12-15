/**
 * Render Engine Types and Interfaces
 * 
 * Defines the core types and interfaces for the plugin rendering system
 */

import type { UnifiedDataSet } from '@/types/data-protocol';

/**
 * Rendering options for plugins
 */
export interface RenderOptions {
  /** Plugin configuration (instance config - highest priority) */
  config?: any;
  /** Theme configuration */
  theme?: any;
  /** Parent plugin configuration (passed separately, not merged into config) */
  parent?: any;
  /** Allow pointer events to pass through */
  allowPointerEvents?: boolean;
  /** Additional rendering options */
  [key: string]: any;
}

/**
 * Plugin rendering result
 */
export interface RenderResult {
  /** Success status */
  success: boolean;
  /** Plugin instance */
  instance: any;
  /** Error message if failed */
  error?: string;
  /** Rendering duration in milliseconds */
  duration?: number;
}

/**
 * Container information
 */
export interface ContainerInfo {
  /** Container element */
  element: HTMLElement;
  /** Container dimensions */
  dimensions: {
    width: number;
    height: number;
  };
  /** Container position */
  position: {
    x: number;
    y: number;
  };
}

/**
 * Plugin lifecycle state
 */
export enum PluginLifecycleState {
  /** Not initialized */
  UNINITIALIZED = 'uninitialized',
  /** Initializing */
  INITIALIZING = 'initializing',
  /** Initialized and ready */
  READY = 'ready',
  /** Rendering */
  RENDERING = 'rendering',
  /** Rendered successfully */
  RENDERED = 'rendered',
  /** Updating */
  UPDATING = 'updating',
  /** Error state */
  ERROR = 'error',
  /** Destroyed */
  DESTROYED = 'destroyed'
}

/**
 * Plugin rendering context
 */
export interface RenderContext {
  /** Plugin ID */
  pluginId: string;
  /** Container element */
  container: HTMLElement;
  /** Data to render */
  data?: UnifiedDataSet | any;
  /** Configuration (instance config) */
  config?: any;
  /** Theme */
  theme?: any;
  /** Additional options (including parentConfig) */
  options?: RenderOptions;
  /** Lifecycle state */
  state: PluginLifecycleState;
  /** Plugin instance (set after successful render) */
  instance?: any;
  /** Metadata */
  metadata?: {
    /** Render start time */
    renderStartTime?: number;
    /** Render end time */
    renderEndTime?: number;
    /** Last update time */
    lastUpdateTime?: number;
    /** Render count */
    renderCount?: number;
  };
}

/**
 * Resize event data
 */
export interface ResizeEvent {
  /** New width */
  width: number;
  /** New height */
  height: number;
  /** Previous width */
  oldWidth?: number;
  /** Previous height */
  oldHeight?: number;
  /** Container element */
  container: HTMLElement;
}

/**
 * Render strategy interface
 */
export interface RenderStrategy {
  /**
   * Render a plugin
   */
  render(context: RenderContext): Promise<RenderResult>;
  
  /**
   * Update a plugin
   */
  update(context: RenderContext, data?: UnifiedDataSet | any, config?: any): Promise<void>;
  
  /**
   * Resize a plugin
   */
  resize(context: RenderContext, dimensions: ResizeEvent): Promise<void>;
  
  /**
   * Destroy a plugin
   */
  destroy(context: RenderContext): Promise<void>;
}

// Legacy type alias for backward compatibility (deprecated)
/** @deprecated Use RenderStrategy instead */
export type IRenderStrategy = RenderStrategy;

/**
 * Render engine configuration
 */
export interface RenderEngineConfig {
  /** Enable caching */
  enableCaching?: boolean;
  /** Cache TTL in milliseconds */
  cacheTTL?: number;
  /** Enable resize debouncing */
  enableResizeDebouncing?: boolean;
  /** Resize debounce delay in milliseconds */
  resizeDebounceDelay?: number;
  /** Enable performance monitoring */
  enablePerformanceMonitoring?: boolean;
  /** Enable error recovery */
  enableErrorRecovery?: boolean;
  /** Maximum retry attempts */
  maxRetryAttempts?: number;
}

