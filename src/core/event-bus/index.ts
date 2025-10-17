type EventCallback = (data?: any) => void | Promise<void>;

export class EventBus {
  private events: Map<string, EventCallback[]> = new Map();
  private onceEvents: Map<string, EventCallback[]> = new Map();
  
  on(event: string, callback: EventCallback): void {
    if (!this.events.has(event)) {
      this.events.set(event, []);
    }
    this.events.get(event)!.push(callback);
  }
  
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
  
  removeAllListeners(event?: string): void {
    if (event) {
      this.events.delete(event);
      this.onceEvents.delete(event);
    } else {
      this.events.clear();
      this.onceEvents.clear();
    }
  }
  
  listenerCount(event: string): number {
    const regularCount = this.events.get(event)?.length || 0;
    const onceCount = this.onceEvents.get(event)?.length || 0;
    return regularCount + onceCount;
  }
}

export const eventBus = new EventBus();
