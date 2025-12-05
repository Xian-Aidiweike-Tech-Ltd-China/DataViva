import { PluginEvent, TypedEventCallback, EventTypeMap, EventFilter } from './typed-events';

type EventCallback = (data?: any) => void | Promise<void>;

/**
 * Central event bus for the DataViva platform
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
  
  /**
   * Emit an event synchronously (for use in Promise constructors where await is not possible)
   * This method executes handlers immediately (synchronously) for immediate execution.
   * Async handlers will execute asynchronously but the call is not awaited.
   * 
   * @param event - Event name
   * @param data - Optional data to pass to callbacks
   */
  emitSync(event: string, data?: any): void {
    // Execute handlers immediately (synchronously)
    // Regular events
    const callbacks = this.events.get(event);
    if (callbacks) {
      // Use slice() to create a copy to avoid issues if handlers modify the array
      const handlers = callbacks.slice();
      for (const callback of handlers) {
        try {
          // Call handler - execute immediately
          // If handler is async, it will start executing but we don't await it
          callback(data);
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
          callback(data);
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

  /**
   * Get all registered event names (legacy events)
   * 
   * @returns Array of event names that have at least one listener
   */
  getRegisteredEvents(): string[] {
    const eventNames = new Set<string>();
    
    // Add legacy events
    for (const eventName of this.events.keys()) {
      if (this.events.get(eventName)!.length > 0) {
        eventNames.add(eventName);
      }
    }
    
    // Add once events
    for (const eventName of this.onceEvents.keys()) {
      if (this.onceEvents.get(eventName)!.length > 0) {
        eventNames.add(eventName);
      }
    }
    
    return Array.from(eventNames);
  }

  /**
   * Get all registered typed event names
   * 
   * @returns Array of typed event type names that have at least one listener
   */
  getRegisteredTypedEvents(): string[] {
    const eventNames: string[] = [];
    
    for (const [eventType, callbacks] of this.typedEvents.entries()) {
      if (callbacks.length > 0) {
        eventNames.push(eventType);
      }
    }
    
    return eventNames;
  }

  /**
   * Get all registered events (both legacy and typed)
   * 
   * @returns Object containing arrays of legacy and typed event names, plus combined list
   */
  getAllRegisteredEvents(): {
    legacy: string[];
    typed: string[];
    all: string[];
    details: Array<{
      name: string;
      type: 'legacy' | 'typed' | 'both';
      listenerCount: number;
    }>;
  } {
    const legacy = this.getRegisteredEvents();
    const typed = this.getRegisteredTypedEvents();
    const all = Array.from(new Set([...legacy, ...typed]));
    
    const details = all.map(eventName => {
      const legacyCount = this.events.get(eventName)?.length || 0;
      const onceCount = this.onceEvents.get(eventName)?.length || 0;
      const typedCount = this.typedEvents.get(eventName)?.length || 0;
      const totalCount = legacyCount + onceCount + typedCount;
      
      let type: 'legacy' | 'typed' | 'both' = 'legacy';
      if (legacyCount + onceCount > 0 && typedCount > 0) {
        type = 'both';
      } else if (typedCount > 0) {
        type = 'typed';
      }
      
      return {
        name: eventName,
        type,
        listenerCount: totalCount
      };
    });
    
    return { legacy, typed, all, details };
  }
}

export const eventBus = new EventBus();
