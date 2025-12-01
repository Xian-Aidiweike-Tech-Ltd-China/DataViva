import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
import type { PluginCategory, PluginManifest } from '@/types/plugin-manifest';
import { PluginUtils } from '@/core/plugin-system/plugin-utils';
import { UnifiedDataSet, DataValidationResult } from '@/types/data-protocol';
import { PluginEvent } from '@/core/event-bus/typed-events';

/**
 * Base class for all plugins in the DataViva platform
 * 
 * Provides core functionality for plugin lifecycle management, data handling,
 * event communication, and utility methods. All plugins should extend this class.
 * 
 * @abstract
 * @class BasePlugin
 * @example
 * ```typescript
 * class MyPlugin extends BasePlugin {
 *   readonly metadata = { id: 'my-plugin', ... };
 *   
 *   async initialize(context, config) { ... }
 *   async render(container, data, config) { ... }
 *   async update(data, config) { ... }
 *   async destroy() { ... }
 * }
 * ```
 */
export abstract class BasePlugin {
  /** Plugin metadata containing id, name, version, type, and capabilities */
  abstract readonly metadata: PluginMetadata;
  
  /** DOM container element where the plugin renders */
  protected container?: HTMLElement;
  
  /** Current data stored by the plugin */
  protected currentData?: UnifiedDataSet;
  
  /** Current configuration stored by the plugin */
  protected currentConfig?: any;

  // Implement IPlugin interface properties
  get id(): string {
    return this.metadata.id;
  }

  get name(): string {
    return this.metadata.name;
  }

  get version(): string {
    return this.metadata.version;
  }

  get type(): PluginType {
    return this.metadata.type;
  }

  get category(): PluginCategory {
    return (this.metadata.category || 'presentation') as PluginCategory;
  }

  get manifest(): PluginManifest {
    return {
      id: this.metadata.id,
      name: this.metadata.name,
      version: this.metadata.version,
      type: this.metadata.type,
      category: this.metadata.category || 'presentation',
      entry: `src/index.ts`,
      description: this.metadata.description,
      author: this.metadata.author,
      dependencies: this.metadata.dependencies ? Object.fromEntries(this.metadata.dependencies.map(dep => [dep, 'latest'])) : undefined,
      configSchema: this.metadata.configSchema,
      capabilities: this.metadata.capabilities,
      platformVersion: '0.1.0'
    };
  }
  
  // Lifecycle methods
  /**
   * Initialize the plugin with context and configuration
   * 
   * @param context - Plugin context containing environment information
   * @param config - Plugin configuration object
   * @returns Promise that resolves when initialization is complete
   */
  abstract initialize(context?: any, config?: any): Promise<void>;
  
  /**
   * Render the plugin in the given container with data
   * 
   * @param container - DOM element to render the plugin into
   * @param data - Data to display
   * @param config - Optional configuration override
   * @returns Promise that resolves when rendering is complete
   */
  abstract render(container: HTMLElement, data: any, config?: any): Promise<void>;
  
  /**
   * Update the plugin with new data or configuration
   * 
   * @param data - New data to display
   * @param config - Optional configuration changes
   * @returns Promise that resolves when update is complete
   */
  abstract update(data: any, config?: any): Promise<void>;
  
  /**
   * Destroy the plugin and cleanup resources
   * 
   * @returns Promise that resolves when cleanup is complete
   */
  abstract destroy(): Promise<void>;
  
  // Enhanced helper methods using the new systems
  /**
   * Emit an event
   * 
   * @param _event - Event name
   * @param _payload - Optional event payload
   */
  protected emit(_event: string, _payload?: any): void {
    // Base implementation - to be overridden by plugins
  }

  /**
   * Emit a typed event through the event bus
   * 
   * @param event - Typed event object
   * @template T - Event type extending PluginEvent
   */
  protected emitTypedEvent<T extends PluginEvent>(event: T): void {
    PluginUtils.emitEvent(event);
  }

  /**
   * Transform raw data to unified format
   * 
   * @param rawData - Raw data from source
   * @param sourceType - Type of data source
   * @param options - Transformation options
   * @param options.dataId - Unique identifier for the data
   * @param options.dataName - Name of the data
   * @param options.source - Source system identifier
   * @param options.version - Data version
   * @returns Promise resolving to unified data set
   */
  protected async transformData(
    rawData: any,
    sourceType: string,
    options?: {
      dataId?: string;
      dataName?: string;
      source?: string;
      version?: string;
    }
  ): Promise<UnifiedDataSet> {
    return PluginUtils.transformData(rawData, sourceType, options);
  }

  /**
   * Validate data quality
   * 
   * @param data - Data to validate
   * @returns Validation result with errors and warnings
   */
  protected validateData(data: UnifiedDataSet): DataValidationResult {
    return PluginUtils.validateData(data);
  }

  /**
   * Request data or action from another plugin
   * 
   * @param targetPluginId - ID of the target plugin
   * @param method - Method name to call on the target plugin
   * @param parameters - Parameters to pass to the method
   * @param options - Request options
   * @param options.timeout - Request timeout in milliseconds
   * @param options.priority - Request priority level
   * @returns Promise resolving to the response from the target plugin
   * @template T - Expected return type
   */
  protected async requestFromPlugin<T = any>(
    targetPluginId: string,
    method: string,
    parameters?: any[],
    options?: {
      timeout?: number;
      priority?: 'low' | 'normal' | 'high' | 'critical';
    }
  ): Promise<T> {
    return PluginUtils.request<T>(targetPluginId, method, parameters, options);
  }

  /**
   * Broadcast a message to other plugins
   * 
   * @param topic - Message topic
   * @param payload - Message payload
   * @param options - Broadcast options
   * @param options.scope - Scope of the broadcast
   * @param options.priority - Message priority
   * @param options.ttl - Time to live in milliseconds
   */
  protected broadcastToPlugins(
    topic: string,
    payload: any,
    options?: {
      scope?: 'page' | 'dashboard' | 'global';
      priority?: 'low' | 'normal' | 'high' | 'critical';
      ttl?: number;
    }
  ): void {
    PluginUtils.broadcast(topic, payload, options);
  }

  /**
   * Subscribe to broadcasts from other plugins
   * 
   * @param topic - Topic to subscribe to
   * @param callback - Callback function when message is received
   * @param options - Subscription options
   * @param options.scope - Scope of the subscription
   * @returns Unsubscribe function
   */
  protected subscribeToBroadcasts(
    topic: string,
    callback: (payload: any, message: any) => void,
    options?: {
      scope?: 'page' | 'dashboard' | 'global';
    }
  ): () => void {
    return PluginUtils.subscribe(topic, callback, options);
  }

  protected onTypedEvent<T extends keyof import('@/core/event-bus/typed-events').EventTypeMap>(
    eventType: T,
    callback: (event: import('@/core/event-bus/typed-events').EventTypeMap[T]) => void
  ): void {
    PluginUtils.onEvent(eventType, callback);
  }

  protected offTypedEvent<T extends keyof import('@/core/event-bus/typed-events').EventTypeMap>(
    eventType: T,
    callback: (event: import('@/core/event-bus/typed-events').EventTypeMap[T]) => void
  ): void {
    PluginUtils.offEvent(eventType, callback);
  }

  // Data management helpers
  /**
   * Set internal data storage
   * 
   * **Direct Data Flow**: This method only stores data internally.
   * It does NOT emit events - visualization plugins are data consumers, not producers.
   * 
   * Only data source plugins should emit `data:updated` events (during polling operations).
   * Visualization plugins receive data directly via `render()` and `update()` method parameters.
   * 
   * @param data - Unified data set to store
   * @see docs/DATA_EVENT_SEPARATION.md for data flow vs event flow separation
   */
  protected setData(data: UnifiedDataSet): void {
    this.currentData = data;
    // Do NOT emit data:updated events here - visualization plugins are consumers
    // Events are only emitted by data source plugins during polling (see HttpApiPlugin)
  }

  protected getData(): UnifiedDataSet | undefined {
    return this.currentData;
  }

  setConfig(config: any): void {
    this.currentConfig = config;
  }

  getConfig(): any {
    return this.currentConfig;
  }

  // Error handling
  protected handleError(error: Error, context?: any): void {
    console.error(`[${this.metadata.id}] Error:`, error, context);
    this.emitTypedEvent(PluginUtils.createPluginErrorEvent(this.metadata.id, error, context));
  }

  // Interaction handling
  protected handleInteraction(
    interactionType: 'click' | 'hover' | 'select' | 'drag' | 'zoom' | 'pan' | 'input-change' | 'button-click',
    elementId?: string,
    data?: any,
    coordinates?: { x: number; y: number }
  ): void {
    this.emitTypedEvent(PluginUtils.createInteractionEvent(
      this.metadata.id,
      interactionType,
      elementId,
      data,
      coordinates
    ));
  }

  // Resize handling
  protected handleResize(dimensions: {
    width: number;
    height: number;
    x: number;
    y: number;
  }): void {
    this.emitTypedEvent(PluginUtils.createResizeEvent(this.metadata.id, dimensions));
  }

  // Utility methods
  protected generateId(): string {
    return `${this.metadata.id}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  protected debounce<T extends (...args: any[]) => any>(
    func: T,
    wait: number
  ): (...args: Parameters<T>) => void {
    return PluginUtils.debounce(func, wait);
  }

  protected throttle<T extends (...args: any[]) => any>(
    func: T,
    limit: number
  ): (...args: Parameters<T>) => void {
    return PluginUtils.throttle(func, limit);
  }

  protected deepClone<T>(obj: T): T {
    return PluginUtils.deepClone(obj);
  }

  protected deepEqual(obj1: any, obj2: any): boolean {
    return PluginUtils.deepEqual(obj1, obj2);
  }

  /**
   * Get all registered events in the system
   * 
   * Useful for debugging, documentation, or plugins that need to know
   * what events are available (e.g., audio command plugins).
   * 
   * @returns Object containing arrays of legacy and typed event names, plus combined list and details
   * @example
   * ```typescript
   * const events = this.getAllRegisteredEvents();
   * console.log('Available events:', events.all);
   * // ['data:updated', 'gis:camera:flyTo', 'open-modal-1', ...]
   * ```
   */
  protected getAllRegisteredEvents(): {
    legacy: string[];
    typed: string[];
    all: string[];
    details: Array<{
      name: string;
      type: 'legacy' | 'typed' | 'both';
      listenerCount: number;
    }>;
  } {
    return PluginUtils.getAllRegisteredEvents();
  }
  
  // Default configuration
  getDefaultConfig(): any {
    return {};
  }
  
  // Validation
  validateConfig(config: any): boolean {
    // Basic validation - should be overridden by plugins
    return typeof config === 'object' && config !== null;
  }

  // Implement missing interface methods for IPlugin
  async execute(data?: any): Promise<any> {
    // Default implementation - can be overridden by specific plugins
    return data;
  }

  async terminate(): Promise<void> {
    // Default implementation - cleanup resources
    await this.destroy();
  }

  // Data source specific methods (for IDataSourcePlugin)
  onDataUpdate(callback: (data: any) => void): void {
    // Default implementation - can be overridden by data source plugins
    if (!this.dataUpdateCallbacks) {
      this.dataUpdateCallbacks = new Set();
    }
    this.dataUpdateCallbacks.add(callback);
  }

  offDataUpdate(callback: (data: any) => void): void {
    // Default implementation - can be overridden by data source plugins
    if (this.dataUpdateCallbacks) {
      this.dataUpdateCallbacks.delete(callback);
    }
  }

  // Add dataUpdateCallbacks property
  protected dataUpdateCallbacks?: Set<(data: any) => void>;
}
