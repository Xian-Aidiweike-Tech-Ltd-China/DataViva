import { PluginEvent, TypedEventCallback, EventTypeMap, EventFilter } from './typed-events';

type EventCallback = (data?: any) => void | Promise<void>;

/**
 * Central event bus for the visualization platform
 * 
 * Provides a pub-sub mechanism for plugins and components to communicate
 * through typed and untyped events. Maintains event history for debugging
 * and audit purposes.
 * 
 * @class EventBus
 * @example
 * ```typescript
 * // Subscribe to an event
 * eventBus.onTyped('data:updated', (event) => {
 *   console.log('Data updated:', event.data);
 * });
 * 
 * // Emit an event
 * await eventBus.emitTyped({
 *   type: 'data:updated',
 *   timestamp: Date.now(),
 *   pluginId: 'my-plugin',
 *   data: { value: 123 }
 * });
 * ```
 */
export class EventBus {
  /** Map of event names to registered callbacks */
  private events: Map<string, EventCallback[]> = new Map();
  
  /** Map of one-time event callbacks that are removed after execution */
  private onceEvents: Map<string, EventCallback[]> = new Map();
  
  /** Map of typed event callbacks */
  private typedEvents: Map<string, TypedEventCallback[]> = new Map();
  
  /** History of all events for debugging and audit */
  private eventHistory: PluginEvent[] = [];
  
  /** Maximum number of events to keep in history */
  private maxHistorySize = 1000;
  
  // Legacy methods for backward compatibility
  /**
   * Subscribe to an event (legacy method)
   * 
   * @param event - Event name
   * @param callback - Callback function to execute when event is emitted
   */
  on(event: string, callback: EventCallback): void {
    if (!this.events.has(event)) {
      this.events.set(event, []);
    }
    this.events.get(event)!.push(callback);
  }
  
  /**
   * Unsubscribe from an event (legacy method)
   * 
   * @param event - Event name
   * @param callback - Callback function to remove
   */
  off(event: string, callback: EventCallback): void {
    const callbacks = this.events.get(event);
    if (callbacks) {
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
    
    const onceCallbacks = this.onceEvents.get(event);
    if (onceCallbacks) {
      const index = onceCallbacks.indexOf(callback);
      if (index > -1) {
        onceCallbacks.splice(index, 1);
      }
    }
  }
  
  /**
   * Emit an event to all subscribers (legacy method)
   * 
   * @param event - Event name
   * @param data - Optional data to pass to callbacks
   * @returns Promise that resolves when all callbacks have executed
   */
  async emit(event: string, data?: any): Promise<void> {
    // Regular events
    const callbacks = this.events.get(event);
    if (callbacks) {
      for (const callback of callbacks.slice()) {
        try {
          await callback(data);
        } catch (error) {
          console.error(`Error in event handler for ${event}:`, error);
        }
      }
    }
    
    // Once events
    const onceCallbacks = this.onceEvents.get(event);
    if (onceCallbacks) {
      this.onceEvents.delete(event);
      for (const callback of onceCallbacks) {
        try {
          await callback(data);
        } catch (error) {
          console.error(`Error in once event handler for ${event}:`, error);
        }
      }
    }
  }
  
  once(event: string, callback: EventCallback): void {
    if (!this.onceEvents.has(event)) {
      this.onceEvents.set(event, []);
    }
    this.onceEvents.get(event)!.push(callback);
  }
  
  // New typed event methods
  onTyped<T extends keyof EventTypeMap>(
    eventType: T, 
    callback: TypedEventCallback<EventTypeMap[T]>
  ): void {
    if (!this.typedEvents.has(eventType)) {
      this.typedEvents.set(eventType, []);
    }
    this.typedEvents.get(eventType)!.push(callback as TypedEventCallback);
  }
  
  offTyped<T extends keyof EventTypeMap>(
    eventType: T, 
    callback: TypedEventCallback<EventTypeMap[T]>
  ): void {
    const callbacks = this.typedEvents.get(eventType);
    if (callbacks) {
      const index = callbacks.indexOf(callback as TypedEventCallback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }
  
  async emitTyped<T extends PluginEvent>(event: T): Promise<void> {
    // Add to history
    this.addToHistory(event);
    
    // Emit to typed listeners
    const callbacks = this.typedEvents.get(event.type);
    if (callbacks) {
      for (const callback of callbacks.slice()) {
        try {
          await callback(event);
        } catch (error) {
          console.error(`Error in typed event handler for ${event.type}:`, error);
        }
      }
    }
    
    // Also emit to legacy listeners for backward compatibility
    await this.emit(event.type, event);
  }
  
  // Event history and filtering
  private addToHistory(event: PluginEvent): void {
    this.eventHistory.push(event);
    if (this.eventHistory.length > this.maxHistorySize) {
      this.eventHistory.shift();
    }
  }
  
  getEventHistory(filter?: EventFilter): PluginEvent[] {
    if (!filter) return [...this.eventHistory];
    
    return this.eventHistory.filter(event => {
      if (filter.source && event.source !== filter.source) return false;
      if (filter.pluginId && 'pluginId' in event && event.pluginId !== filter.pluginId) return false;
      if (filter.correlationId && event.correlationId !== filter.correlationId) return false;
      if (filter.timestampRange) {
        const { start, end } = filter.timestampRange;
        if (event.timestamp < start || event.timestamp > end) return false;
      }
      return true;
    });
  }
  
  clearHistory(): void {
    this.eventHistory = [];
  }
  
  removeAllListeners(event?: string): void {
    if (event) {
      this.events.delete(event);
      this.onceEvents.delete(event);
      this.typedEvents.delete(event);
    } else {
      this.events.clear();
      this.onceEvents.clear();
      this.typedEvents.clear();
    }
  }
  
  listenerCount(event: string): number {
    const regularCount = this.events.get(event)?.length || 0;
    const onceCount = this.onceEvents.get(event)?.length || 0;
    const typedCount = this.typedEvents.get(event)?.length || 0;
    return regularCount + onceCount + typedCount;
  }
}

export const eventBus = new EventBus();
