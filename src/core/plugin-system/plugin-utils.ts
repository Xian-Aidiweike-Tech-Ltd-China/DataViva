/**
 * Plugin Utilities
 * 
 * This module provides utilities and helpers for plugins to easily
 * integrate with the platform's data transformation and communication systems.
 */

import { DataTransformer } from '@/core/data/transformer';
import { pluginCommunicator } from '@/core/plugin-system/communication';
import { eventBus } from '@/core/event-bus';
import { UnifiedDataSet, DataValidationResult } from '@/types/data-protocol';
import { PluginEvent } from '@/core/event-bus/typed-events';

export class PluginUtils {
  /**
   * Transform data to unified format
   */
  static async transformData(
    rawData: any,
    sourceType: string,
    options?: {
      dataId?: string;
      dataName?: string;
      source?: string;
      version?: string;
    }
  ): Promise<UnifiedDataSet> {
    return DataTransformer.toUnifiedFormat(rawData, sourceType, options);
  }

  /**
   * Validate data quality
   */
  static validateData(data: UnifiedDataSet): DataValidationResult {
    return DataTransformer.validateData(data);
  }

  /**
   * Send a request to another plugin
   */
  static async request<T = any>(
    targetPluginId: string,
    method: string,
    parameters?: any[],
    options?: {
      timeout?: number;
      priority?: 'low' | 'normal' | 'high' | 'critical';
    }
  ): Promise<T> {
    return pluginCommunicator.request<T>(targetPluginId, method, parameters, options);
  }

  /**
   * Broadcast a message to other plugins
   */
  static broadcast(
    topic: string,
    payload: any,
    options?: {
      scope?: 'page' | 'dashboard' | 'global';
      priority?: 'low' | 'normal' | 'high' | 'critical';
      ttl?: number;
    }
  ): void {
    pluginCommunicator.broadcast(topic, payload, options);
  }

  /**
   * Subscribe to broadcast messages
   */
  static subscribe(
    topic: string,
    callback: (payload: any, message: any) => void,
    options?: {
      scope?: 'page' | 'dashboard' | 'global';
    }
  ): () => void {
    return pluginCommunicator.subscribe(topic, callback, options);
  }

  /**
   * Emit a typed event
   */
  static emitEvent<T extends PluginEvent>(event: T): void {
    eventBus.emitTyped(event);
  }

  /**
   * Listen to typed events
   */
  static onEvent<T extends keyof import('@/core/event-bus/typed-events').EventTypeMap>(
    eventType: T,
    callback: (event: import('@/core/event-bus/typed-events').EventTypeMap[T]) => void
  ): void {
    eventBus.onTyped(eventType, callback);
  }

  /**
   * Remove typed event listener
   */
  static offEvent<T extends keyof import('@/core/event-bus/typed-events').EventTypeMap>(
    eventType: T,
    callback: (event: import('@/core/event-bus/typed-events').EventTypeMap[T]) => void
  ): void {
    eventBus.offTyped(eventType, callback);
  }

  /**
   * Get event history with optional filtering
   */
  static getEventHistory(filter?: {
    source?: string;
    pluginId?: string;
    correlationId?: string;
    timestampRange?: {
      start: number;
      end: number;
    };
  }): PluginEvent[] {
    return eventBus.getEventHistory(filter);
  }

  /**
   * Get all registered event names (legacy events)
   * 
   * @returns Array of event names that have at least one listener
   */
  static getRegisteredEvents(): string[] {
    return eventBus.getRegisteredEvents();
  }

  /**
   * Get all registered typed event names
   * 
   * @returns Array of typed event type names that have at least one listener
   */
  static getRegisteredTypedEvents(): string[] {
    return eventBus.getRegisteredTypedEvents();
  }

  /**
   * Get all registered events (both legacy and typed) with details
   * 
   * @returns Object containing arrays of legacy and typed event names, plus combined list and details
   */
  static getAllRegisteredEvents(): {
    legacy: string[];
    typed: string[];
    all: string[];
    details: Array<{
      name: string;
      type: 'legacy' | 'typed' | 'both';
      listenerCount: number;
    }>;
  } {
    return eventBus.getAllRegisteredEvents();
  }

  /**
   * Create a data update event
   */
  static createDataUpdateEvent(
    pluginId: string,
    data: UnifiedDataSet,
    previousData?: UnifiedDataSet
  ): PluginEvent {
    return {
      type: 'data:updated',
      timestamp: Date.now(),
      source: pluginId,
      pluginId,
      data,
      previousData
    };
  }

  /**
   * Create a plugin error event
   */
  static createPluginErrorEvent(
    pluginId: string,
    error: Error,
    context?: any,
    severity: 'low' | 'medium' | 'high' | 'critical' = 'medium'
  ): PluginEvent {
    return {
      type: 'plugin:error',
      timestamp: Date.now(),
      source: pluginId,
      pluginId,
      error,
      context,
      severity
    };
  }

  /**
   * Create a plugin interaction event
   */
  static createInteractionEvent(
    pluginId: string,
    interactionType: 'click' | 'hover' | 'select' | 'drag' | 'zoom' | 'pan' | 'input-change' | 'button-click',
    elementId?: string,
    data?: any,
    coordinates?: { x: number; y: number }
  ): PluginEvent {
    return {
      type: 'plugin:interaction',
      timestamp: Date.now(),
      source: pluginId,
      pluginId,
      interactionType,
      elementId,
      data,
      coordinates
    };
  }

  /**
   * Create a plugin resize event
   */
  static createResizeEvent(
    pluginId: string,
    dimensions: {
      width: number;
      height: number;
      x: number;
      y: number;
    }
  ): PluginEvent {
    return {
      type: 'plugin:resize',
      timestamp: Date.now(),
      source: pluginId,
      pluginId,
      dimensions
    };
  }

  /**
   * Generate a unique correlation ID
   */
  static generateCorrelationId(): string {
    return `corr_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Debounce function calls
   */
  static debounce<T extends (...args: any[]) => any>(
    func: T,
    wait: number
  ): (...args: Parameters<T>) => void {
    let timeout: NodeJS.Timeout;
    return (...args: Parameters<T>) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), wait);
    };
  }

  /**
   * Throttle function calls
   */
  static throttle<T extends (...args: any[]) => any>(
    func: T,
    limit: number
  ): (...args: Parameters<T>) => void {
    let inThrottle: boolean;
    return (...args: Parameters<T>) => {
      if (!inThrottle) {
        func(...args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  }

  /**
   * Deep clone an object
   */
  static deepClone<T>(obj: T): T {
    if (obj === null || typeof obj !== 'object') return obj;
    if (obj instanceof Date) return new Date(obj.getTime()) as any;
    if (obj instanceof Array) return obj.map(item => this.deepClone(item)) as any;
    if (typeof obj === 'object') {
      const clonedObj = {} as any;
      for (const key in obj) {
        if (obj.hasOwnProperty(key)) {
          clonedObj[key] = this.deepClone(obj[key]);
        }
      }
      return clonedObj;
    }
    return obj;
  }

  /**
   * Check if two objects are deeply equal
   */
  static deepEqual(obj1: any, obj2: any): boolean {
    if (obj1 === obj2) return true;
    if (obj1 == null || obj2 == null) return false;
    if (typeof obj1 !== typeof obj2) return false;
    
    if (typeof obj1 === 'object') {
      const keys1 = Object.keys(obj1);
      const keys2 = Object.keys(obj2);
      
      if (keys1.length !== keys2.length) return false;
      
      for (const key of keys1) {
        if (!keys2.includes(key)) return false;
        if (!this.deepEqual(obj1[key], obj2[key])) return false;
      }
      
      return true;
    }
    
    return false;
  }
}
