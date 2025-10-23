import { BasePlugin } from '../base/BasePlugin';
// import type { PluginMetadata } from '@/types/plugin';

export abstract class BaseVisualizationPlugin extends BasePlugin {
  // Common visualization-specific methods
  abstract setTheme(theme: string | object): void;
  abstract resize(): void;
  
  // Data transformation hooks
  transformData(data: any): any {
    // Default implementation - can be overridden by specific plugins
    return data;
  }
  
  // Common error handling
  protected handleError(error: Error) {
    console.error(`[${this.metadata.id}] Error:`, error);
    this.emit('error', { error });
  }

  // Implement missing interface methods for IVisualizationPlugin
  onEvent(event: string, callback: (data: any) => void): void {
    // Default implementation - can be overridden by specific plugins
    console.log(`[${this.metadata.id}] Registering event listener for: ${event}`);
    // Store event handlers for cleanup
    if (!this.eventHandlers) {
      this.eventHandlers = new Map();
    }
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, []);
    }
    this.eventHandlers.get(event)!.push(callback);
  }

  offEvent(event: string, callback: (data: any) => void): void {
    // Default implementation - can be overridden by specific plugins
    console.log(`[${this.metadata.id}] Removing event listener for: ${event}`);
    if (this.eventHandlers && this.eventHandlers.has(event)) {
      const handlers = this.eventHandlers.get(event)!;
      const index = handlers.indexOf(callback);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }

  // Add eventHandlers property
  protected eventHandlers?: Map<string, ((data: any) => void)[]>;
}
