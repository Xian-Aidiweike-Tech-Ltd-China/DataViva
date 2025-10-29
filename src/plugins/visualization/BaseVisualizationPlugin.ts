import { BasePlugin } from '../base/BasePlugin';
// import type { PluginMetadata } from '@/types/plugin';

/**
 * Base class for all visualization plugins
 * 
 * Provides common functionality for visualization plugins including:
 * - Theme management
 * - Resize handling
 * - Data transformation
 * - Event handling
 * 
 * All visualization plugins should extend this class.
 * 
 * @abstract
 * @class BaseVisualizationPlugin
 * @extends BasePlugin
 * @example
 * ```typescript
 * class MyVisualizationPlugin extends BaseVisualizationPlugin {
 *   async render(container, data) {
 *     // Render implementation
 *   }
 *   
 *   setTheme(theme) {
 *     // Theme management
 *   }
 *   
 *   resize() {
 *     // Resize handling
 *   }
 * }
 * ```
 */
export abstract class BaseVisualizationPlugin extends BasePlugin {
  /**
   * Set the theme for the visualization
   * 
   * @param theme - Theme name or theme object
   * @abstract
   */
  abstract setTheme(theme: string | object): void;
  
  /**
   * Handle container resize
   * 
   * @abstract
   */
  abstract resize(): void;
  
  /**
   * Transform data before rendering
   * 
   * Default implementation returns data unchanged.
   * Can be overridden by specific plugins.
   * 
   * @param data - Raw data to transform
   * @returns Transformed data
   */
  transformData(data: any): any {
    // Default implementation - can be overridden by specific plugins
    return data;
  }
  
  /**
   * Handle errors in the visualization plugin
   * 
   * @param error - Error object
   * @protected
   */
  protected handleError(error: Error) {
    console.error(`[${this.metadata.id}] Error:`, error);
    this.emit('error', { error });
  }

  /**
   * Subscribe to an event
   * 
   * @param event - Event name
   * @param callback - Callback function to execute when event is emitted
   * @public
   */
  onEvent(event: string, callback: (data: any) => void): void {
    // Default implementation - can be overridden by specific plugins
    // Store event handlers for cleanup
    if (!this.eventHandlers) {
      this.eventHandlers = new Map();
    }
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, []);
    }
    this.eventHandlers.get(event)!.push(callback);
  }

  /**
   * Unsubscribe from an event
   * 
   * @param event - Event name
   * @param callback - Callback function to remove
   * @public
   */
  offEvent(event: string, callback: (data: any) => void): void {
    // Default implementation - can be overridden by specific plugins
    if (this.eventHandlers && this.eventHandlers.has(event)) {
      const handlers = this.eventHandlers.get(event)!;
      const index = handlers.indexOf(callback);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }

  /** 
   * Event handler callbacks stored by event name
   * 
   * @protected
   */
  protected eventHandlers?: Map<string, ((data: any) => void)[]>;
}
