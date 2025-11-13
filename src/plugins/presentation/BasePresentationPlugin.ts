import { BasePlugin } from '../base/BasePlugin';
import { ConfigManager } from './helpers/ConfigManager';
import { ContainerManager } from './helpers/ContainerManager';
import { LifecycleManager } from './helpers/LifecycleManager';
import { DataExtractor } from './helpers/DataExtractor';
import { getNestedValue, setNestedValue, hasNestedValue } from './helpers/DataAccessUtils';
// import type { PluginMetadata } from '@/types/plugin';

/**
 * Base class for all presentation plugins
 * 
 * Provides common functionality for presentation plugins including:
 * - Theme management
 * - Resize handling
 * - Data transformation
 * - Event handling
 * - Config management (with data source defaults)
 * - Container management
 * - Lifecycle state tracking
 * - Data extraction from UnifiedDataSet
 * 
 * Presentation plugins can render data in various formats:
 * - Visual (charts, maps, tables)
 * - Audial (text-to-speech, audio alerts)
 * - Haptic (vibration, tactile feedback)
 * - Other presentation modalities
 * 
 * All presentation plugins should extend this class.
 * 
 * @abstract
 * @class BasePresentationPlugin
 * @extends BasePlugin
 * @example
 * ```typescript
 * class MyPresentationPlugin extends BasePresentationPlugin {
 *   async render(container, data) {
 *     // Just focus on your rendering logic
 *     // Container setup, config merging, data extraction are handled automatically
 *     this.setupContainer(container);
 *     const extractedData = this.extractData(data);
 *     const mergedConfig = this.mergeConfig(config);
 *     // ... your rendering logic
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
export abstract class BasePresentationPlugin extends BasePlugin {
  /** Container manager - handles container setup and resize observation */
  protected containerManager: ContainerManager = new ContainerManager();
  
  /** Lifecycle manager - tracks initialization, rendering, and loading states */
  protected lifecycleManager: LifecycleManager = new LifecycleManager();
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
   * Setup container with default styles and optional custom styles
   * 
   * This is automatically called by the framework, but can be called manually
   * if needed for custom container setup.
   * 
   * @param container - Container element
   * @param customStyles - Optional custom styles to apply
   * @protected
   */
  protected setupContainer(container: HTMLElement, customStyles?: Record<string, string>): void {
    this.containerManager.setup(container, customStyles);
  }

  /**
   * Merge config with data source defaults
   * 
   * Handles merging plugin config with data source defaults automatically.
   * 
   * @param config - Plugin configuration
   * @returns Merged configuration
   * @protected
   */
  protected mergeConfig(config?: any): any {
    return ConfigManager.mergeWithDataSourceDefaults(config || {});
  }

  /**
   * Merge config with style preservation
   * 
   * Ensures style objects are deeply merged, not replaced.
   * 
   * @param baseConfig - Base configuration
   * @param newConfig - New configuration
   * @param styleKeys - Keys that should be treated as style objects
   * @returns Merged configuration with preserved styles
   * @protected
   */
  protected mergeConfigWithStyles(
    baseConfig: any,
    newConfig: any,
    styleKeys: string[] = ['cardStyle', 'titleStyle', 'subtitleStyle', 'valueStyle', 'iconStyle', 'descriptionStyle', 'containerStyle', 'buttonStyle']
  ): any {
    return ConfigManager.mergeConfigWithStylePreservation(baseConfig, newConfig, styleKeys);
  }

  /**
   * Extract data from UnifiedDataSet format
   * 
   * Handles data extraction automatically, so plugins don't need to worry
   * about UnifiedDataSet format.
   * 
   * @param data - Raw data (may be UnifiedDataSet or plain data)
   * @returns Extracted data
   * @protected
   */
  protected extractData(data: any): any {
    return DataExtractor.extract(data);
  }

  /**
   * Get a nested value from an object using dot notation
   * 
   * Supports accessing nested properties like "temperature.value" or "user.profile.name".
   * This is commonly used when mapping data fields in plugin configurations.
   * 
   * @param obj - The object to extract from
   * @param path - Dot-separated path (e.g., "temperature.value", "user.profile.name")
   * @returns The value at the path, or undefined if not found
   * @protected
   * 
   * @example
   * ```typescript
   * const data = { temperature: { value: 25 } };
   * const value = this.getNestedValue(data, 'temperature.value'); // 25
   * ```
   */
  protected getNestedValue(obj: any, path: string): any {
    return getNestedValue(obj, path);
  }

  /**
   * Set a nested value in an object using dot notation
   * 
   * Creates intermediate objects as needed to set nested properties.
   * 
   * @param obj - The object to modify
   * @param path - Dot-separated path (e.g., "temperature.value")
   * @param value - The value to set
   * @returns The modified object
   * @protected
   */
  protected setNestedValue(obj: any, path: string, value: any): any {
    return setNestedValue(obj, path, value);
  }

  /**
   * Check if a nested path exists in an object
   * 
   * @param obj - The object to check
   * @param path - Dot-separated path
   * @returns True if the path exists and has a value
   * @protected
   */
  protected hasNestedValue(obj: any, path: string): boolean {
    return hasNestedValue(obj, path);
  }

  /**
   * Check if config update should preserve existing config
   * 
   * Returns true if config is empty/undefined (data-only update).
   * 
   * @param config - Configuration to check
   * @returns True if config should be preserved
   * @protected
   */
  protected shouldPreserveConfig(config?: any): boolean {
    return ConfigManager.shouldPreserveConfig(config);
  }

  /**
   * Setup resize observer for container
   * 
   * Automatically handles resize observation with debouncing.
   * 
   * @param callback - Callback function called on resize
   * @param debounceMs - Debounce delay in milliseconds
   * @protected
   */
  protected observeResize(callback: (width: number, height: number) => void, debounceMs: number = 150): void {
    this.containerManager.observeResize(callback, debounceMs);
  }

  /**
   * Get container element
   * 
   * @returns Container element or null
   * @protected
   */
  protected getContainer(): HTMLElement | null {
    return this.containerManager.getContainer();
  }

  /**
   * Mark plugin as initialized
   * 
   * @protected
   */
  protected markInitialized(): void {
    this.lifecycleManager.markInitialized();
  }

  /**
   * Mark plugin as rendered
   * 
   * @protected
   */
  protected markRendered(): void {
    this.lifecycleManager.markRendered();
  }

  /**
   * Mark plugin as loading
   * 
   * @protected
   */
  protected markLoading(): void {
    this.lifecycleManager.markLoading();
  }

  /**
   * Mark plugin as not loading
   * 
   * @protected
   */
  protected markNotLoading(): void {
    this.lifecycleManager.markNotLoading();
  }

  /**
   * Check if plugin is initialized
   * 
   * @returns True if initialized
   * @protected
   */
  protected isInitialized(): boolean {
    return this.lifecycleManager.getInitialized();
  }

  /**
   * Check if plugin is rendered
   * 
   * @returns True if rendered
   * @protected
   */
  protected isRendered(): boolean {
    return this.lifecycleManager.getRendered();
  }

  /**
   * Check if plugin is loading
   * 
   * @returns True if loading
   * @protected
   */
  protected isLoading(): boolean {
    return this.lifecycleManager.getLoading();
  }
  
  /**
   * Handle errors in the presentation plugin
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

  /**
   * Destroy the plugin and cleanup resources
   * 
   * Base implementation cleans up container and lifecycle managers.
   * Override to add custom cleanup, but call super.destroy() first.
   */
  async destroy(): Promise<void> {
    // Cleanup container manager
    this.containerManager.destroy();
    
    // Reset lifecycle state
    this.lifecycleManager.reset();
  }
}
