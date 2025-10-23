import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
import type { PluginCategory, PluginManifest } from '@/types/plugin-manifest';
import { PluginUtils } from '@/core/plugin-system/plugin-utils';
import { UnifiedDataSet, DataValidationResult } from '@/types/data-protocol';
import { PluginEvent } from '@/core/event-bus/typed-events';

export abstract class BasePlugin {
  abstract readonly metadata: PluginMetadata;
  protected container?: HTMLElement;
  protected currentData?: UnifiedDataSet;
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
    return this.metadata.category || 'visualization';
  }

  get manifest(): PluginManifest {
    return {
      id: this.metadata.id,
      name: this.metadata.name,
      version: this.metadata.version,
      type: this.metadata.type,
      category: this.metadata.category || 'visualization',
      entry: `src/index.ts`,
      description: this.metadata.description,
      author: this.metadata.author,
      dependencies: this.metadata.dependencies ? Object.fromEntries(this.metadata.dependencies.map(dep => [dep, 'latest'])) : undefined,
      configSchema: this.metadata.configSchema,
      capabilities: this.metadata.capabilities,
      platformVersion: '1.0.0'
    };
  }
  
  // Lifecycle methods
  abstract initialize(context?: any, config?: any): Promise<void>;
  abstract render(container: HTMLElement, data: any, config?: any): Promise<void>;
  abstract update(data: any, config?: any): Promise<void>;
  abstract destroy(): Promise<void>;
  
  // Enhanced helper methods using the new systems
  protected emit(event: string, payload?: any): void {
    console.log(`[${this.metadata.id}] ${event}`, payload);
  }

  protected emitTypedEvent<T extends PluginEvent>(event: T): void {
    PluginUtils.emitEvent(event);
  }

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

  protected validateData(data: UnifiedDataSet): DataValidationResult {
    return PluginUtils.validateData(data);
  }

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
  protected setData(data: UnifiedDataSet): void {
    this.currentData = data;
    this.emitTypedEvent(PluginUtils.createDataUpdateEvent(this.metadata.id, data));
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
    console.log(`[${this.metadata.id}] Execute called with data:`, data);
    return data;
  }

  async terminate(): Promise<void> {
    // Default implementation - cleanup resources
    console.log(`[${this.metadata.id}] Terminating plugin`);
    await this.destroy();
  }

  // Data source specific methods (for IDataSourcePlugin)
  onDataUpdate(callback: (data: any) => void): void {
    // Default implementation - can be overridden by data source plugins
    console.log(`[${this.metadata.id}] Registering data update callback`);
    if (!this.dataUpdateCallbacks) {
      this.dataUpdateCallbacks = new Set();
    }
    this.dataUpdateCallbacks.add(callback);
  }

  offDataUpdate(callback: (data: any) => void): void {
    // Default implementation - can be overridden by data source plugins
    console.log(`[${this.metadata.id}] Removing data update callback`);
    if (this.dataUpdateCallbacks) {
      this.dataUpdateCallbacks.delete(callback);
    }
  }

  // Add dataUpdateCallbacks property
  protected dataUpdateCallbacks?: Set<(data: any) => void>;
}
