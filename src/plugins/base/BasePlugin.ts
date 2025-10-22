import type { PluginMetadata } from '@/types/plugin';
import { PluginUtils } from '@/core/plugin-system/plugin-utils';
import { UnifiedDataSet, DataValidationResult } from '@/types/data-protocol';
import { PluginEvent } from '@/core/event-bus/typed-events';

export abstract class BasePlugin {
  abstract readonly metadata: PluginMetadata;
  protected container?: HTMLElement;
  protected currentData?: UnifiedDataSet;
  protected currentConfig?: any;
  
  // Lifecycle methods
  abstract initialize(config?: any): Promise<void>;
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

  protected setConfig(config: any): void {
    this.currentConfig = config;
  }

  protected getConfig(): any {
    return this.currentConfig;
  }

  // Error handling
  protected handleError(error: Error, context?: any): void {
    console.error(`[${this.metadata.id}] Error:`, error, context);
    this.emitTypedEvent(PluginUtils.createPluginErrorEvent(this.metadata.id, error, context));
  }

  // Interaction handling
  protected handleInteraction(
    interactionType: 'click' | 'hover' | 'select' | 'drag' | 'zoom' | 'pan',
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
}
