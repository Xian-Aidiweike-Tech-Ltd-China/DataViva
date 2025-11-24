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
const THEME_KEY_ALIASES: Record<string, string> = {
  echarts: 'chart'
};

export abstract class BasePresentationPlugin extends BasePlugin {
  /** Container manager - handles container setup and resize observation */
  protected containerManager: ContainerManager = new ContainerManager();
  
  /** Lifecycle manager - tracks initialization, rendering, and loading states */
  protected lifecycleManager: LifecycleManager = new LifecycleManager();
  
  /** Theme object - stored for merging with config */
  protected theme: any = null;
  
  /** Parent plugin configuration - stored separately, not merged into config */
  protected parent: any = null;
  
  /**
   * Set the theme for the visualization
   * 
   * @param theme - Theme name or theme object
   * @abstract
   */
  abstract setTheme(theme: string | object): void;
  
  /**
   * Set the parent plugin configuration
   * 
   * Parent config is passed separately and should only be used for style inheritance.
   * Panel-specific properties (title, showHeader, etc.) should NOT be merged into child configs.
   * 
   * @param parent - Parent plugin configuration
   */
  setParent(parent: any): void {
    this.parent = parent;
  }
  
  /**
   * Deep merge two objects, with source overriding target
   * Used for merging nested objects like ECharts options
   * 
   * @param target - Base object (theme defaults)
   * @param source - Override object (plugin config)
   * @returns Deeply merged object
   * @private
   */
  private deepMergeObjects(target: any, source: any): any {
    if (!source || typeof source !== 'object' || Array.isArray(source)) {
      return source !== undefined ? source : target;
    }
    
    if (!target || typeof target !== 'object' || Array.isArray(target)) {
      return { ...source };
    }
    
    const result = { ...target };
    
    Object.keys(source).forEach(key => {
      if (source[key] !== undefined && source[key] !== null) {
        if (
          typeof source[key] === 'object' &&
          !Array.isArray(source[key]) &&
          typeof target[key] === 'object' &&
          !Array.isArray(target[key]) &&
          target[key] !== null
        ) {
          // Recursively merge nested objects
          result[key] = this.deepMergeObjects(target[key], source[key]);
        } else {
          // Override with source value
          result[key] = source[key];
        }
      }
    });
    
    return result;
  }

  /**
   * Merge theme styles with plugin config and normalize structure
   * 
   * This method:
   * 1. Merges theme.commonStyles[pluginType] with plugin config
   * 2. Normalizes the structure so all style properties are at the top level
   * 3. Ensures Vue components can access properties directly without checking nested locations
   * 
   * Priority: Common/Theme < Parent Config < Instance Config
   * 
   * - Common/Theme styles act as defaults
   * - Parent config (if provided) overrides common/theme
   * - Instance config (plugin-specific) overrides both parent and common/theme
   * 
   * @param pluginConfig - Plugin configuration from dashboard JSON (instance config - highest priority)
   * @param pluginType - Plugin type (e.g., 'table', 'card', 'panel') - used to access theme.commonStyles[pluginType]
   * @returns Normalized merged configuration with all styles at top level
   * @protected
   */
  protected mergeThemeStyles(pluginConfig: any, pluginType: string): any {
    const themeKey = THEME_KEY_ALIASES[pluginType] || pluginType;
    
    if (!this.theme || typeof this.theme !== 'object' || !('commonStyles' in this.theme)) {
      console.warn(`[BasePresentationPlugin] ⚠️ No theme available for ${pluginType}`);
      return pluginConfig;
    }
    
    const themeStyles = (this.theme as any).commonStyles?.[themeKey];
    if (!themeStyles || Object.keys(themeStyles).length === 0) {
      console.warn(`[BasePresentationPlugin] ⚠️ No theme.commonStyles.${pluginType} found`);
      return pluginConfig;
    }
    
    // DEBUG: Log theme styles being merged
    console.log(`[BasePresentationPlugin] 🎨 Merging theme styles for ${pluginType}:`, {
      themeStyles: {
        striped: themeStyles.striped,
        compact: themeStyles.compact,
        backgroundColor: themeStyles.backgroundColor,
        hasHeaderStyle: !!themeStyles.headerStyle,
        headerStyle: themeStyles.headerStyle,
        hasRowStyle: !!themeStyles.rowStyle,
        rowStyle: themeStyles.rowStyle
      },
      pluginConfig: {
        striped: pluginConfig.striped,
        hasHeaderStyle: !!pluginConfig.headerStyle,
        headerStyle: pluginConfig.headerStyle
      }
    });
    
    // Deep merge style objects (headerStyle, rowStyle, etc.)
    const styleKeys = ['headerStyle', 'rowStyle', 'cardStyle', 'titleStyle', 'subtitleStyle', 'valueStyle', 'iconStyle', 'descriptionStyle', 'containerStyle', 'buttonStyle'];
    
    // List of keys that should not be merged from theme (plugin-specific)
    // CRITICAL: title, icon, subtitle should ONLY come from plugin config, never from theme
    // This ensures dashboard JSON configuration takes precedence over theme defaults
    const excludeKeys = ['columns', 'data', 'pagination', 'selection', 'id', 'type', 'title', 'icon', 'subtitle'];
    
    // Start with theme styles as base (theme provides defaults)
    // Extract properties from both themeStyles and themeStyles.styles
    const merged: any = {};
    
    // First, copy all top-level theme properties (excluding styles object, style keys, and excluded keys)
    // CRITICAL: Do NOT copy title, icon, subtitle from theme - they should ONLY come from plugin config
    Object.keys(themeStyles).forEach(key => {
      if (key !== 'styles' && !styleKeys.includes(key) && !excludeKeys.includes(key)) {
        merged[key] = themeStyles[key];
      }
    });
    
    // Then, extract properties from themeStyles.styles and add to top level
    if (themeStyles.styles && typeof themeStyles.styles === 'object') {
      Object.keys(themeStyles.styles).forEach(key => {
        // Only add if not already set at top level (top-level theme takes precedence)
        if (merged[key] === undefined && !styleKeys.includes(key) && !excludeKeys.includes(key)) {
          merged[key] = themeStyles.styles[key];
        }
      });
    }
    
    // Deep merge style objects from theme
    styleKeys.forEach(key => {
      if (themeStyles[key] && typeof themeStyles[key] === 'object') {
        merged[key] = { ...themeStyles[key] };
      }
    });
    
    // Initialize styles object from theme (for backward compatibility)
    merged.styles = { ...(themeStyles.styles || {}) };
    
    // NOTE: Parent config is NOT merged here - it's passed separately via this.parent
    // Plugins can explicitly merge parent styles if needed: { ...parent?.cardStyle, ...config.cardStyle }
    // This ensures clear separation and prevents unintended inheritance
    
    // Step 2: Override with instance config (instance config takes highest precedence)
    // Instance config overrides both parent config and common/theme
    Object.keys(pluginConfig).forEach(key => {
      if (excludeKeys.includes(key)) {
        // Preserve plugin-specific keys from plugin config
        merged[key] = pluginConfig[key];
        return;
      }
      
      if (styleKeys.includes(key)) {
        // Deep merge style objects - theme as base, plugin config overrides
        merged[key] = {
          ...(merged[key] || {}),
          ...(pluginConfig[key] || {})
        };
      } else if (key === 'styles') {
        // Deep merge styles object - merge into both top level and styles object
        if (pluginConfig.styles && typeof pluginConfig.styles === 'object') {
          Object.keys(pluginConfig.styles).forEach(styleKey => {
            // Add to top level for easy access
            if (!styleKeys.includes(styleKey) && !excludeKeys.includes(styleKey)) {
              merged[styleKey] = pluginConfig.styles[styleKey];
            }
            // Also add to styles object for backward compatibility
            merged.styles[styleKey] = pluginConfig.styles[styleKey];
          });
        }
      } else {
        // Special handling for nested objects that should be deep merged (like ECharts options)
        // For 'options' (ECharts), deep merge to preserve theme defaults while allowing plugin overrides
        if (key === 'options' && typeof pluginConfig[key] === 'object' && typeof merged[key] === 'object' && merged[key] !== null) {
          // Deep merge options object: theme as base, plugin config overrides
          merged[key] = this.deepMergeObjects(merged[key], pluginConfig[key]);
        } else {
          // Simple override for other properties - plugin config overrides theme
          merged[key] = pluginConfig[key];
        }
        // Also add to styles object for backward compatibility (if not a style key)
        if (!styleKeys.includes(key) && !excludeKeys.includes(key)) {
          merged.styles[key] = merged[key];
        }
      }
    });
    
    // Ensure styles object is fully populated with all top-level style properties
    // This ensures backward compatibility while maintaining normalized top-level structure
    Object.keys(merged).forEach(key => {
      if (!styleKeys.includes(key) && key !== 'styles' && !excludeKeys.includes(key)) {
        // Ensure styles object has this property (for backward compatibility)
        if (merged.styles[key] === undefined) {
        merged.styles[key] = merged[key];
        }
      }
    });
    
    // DEBUG: Log final merged result with full details
    console.log(`[BasePresentationPlugin] ✅ Final merged config for ${pluginType}:`, {
      title: merged.title,
      hasParentConfig: !!this.parent,
      parentConfigTitle: this.parent?.title,
      instanceConfigTitle: pluginConfig?.title,
      striped: merged.striped ?? merged.styles?.striped,
      bordered: merged.bordered ?? merged.styles?.bordered,
      size: merged.size ?? merged.styles?.size,
      loading: merged.loading ?? merged.styles?.loading,
      compact: merged.compact,
      backgroundColor: merged.backgroundColor,
      hasHeaderStyle: !!merged.headerStyle,
      headerStyle: merged.headerStyle ? {
        backgroundColor: merged.headerStyle.backgroundColor,
        color: merged.headerStyle.color,
        fontSize: merged.headerStyle.fontSize,
        fontWeight: merged.headerStyle.fontWeight,
        letterSpacing: merged.headerStyle.letterSpacing,
        borderBottom: merged.headerStyle.borderBottom
      } : null,
      hasRowStyle: !!merged.rowStyle,
      rowStyle: merged.rowStyle ? {
        color: merged.rowStyle.color,
        fontSize: merged.rowStyle.fontSize,
        backgroundColor: merged.rowStyle.backgroundColor
      } : null,
      hoverBackgroundColor: merged.hoverBackgroundColor,
      stripedBackgroundColor: merged.stripedBackgroundColor,
      scrollbarThumbColor: merged.scrollbarThumbColor
    });
    
    return merged;
  }
  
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
   * Merge config with data source defaults and theme styles
   * 
   * Handles merging plugin config with:
   * 1. Data source defaults (from data source dataMapping)
   * 2. Common/Theme styles (from theme.commonStyles[pluginType])
   * 3. Instance config (from dashboard JSON pages - specific component instance)
   * 
   * Priority: Data source defaults < Common/Theme < Instance Config
   * 
   * NOTE: Parent config is NOT merged here - it's passed separately via this.parent
   * Plugins can explicitly merge parent styles if needed: { ...parent?.cardStyle, ...config.cardStyle }
   * This ensures clear separation and prevents unintended inheritance.
   * 
   * Events are also NOT merged - they are instance-specific. Parent events can be accessed via this.parent.events
   * if needed, but plugins should explicitly decide whether to inherit them.
   * 
   * This is fully abstracted - plugins don't need to think about theme merging.
   * 
   * @param config - Plugin configuration from dashboard JSON (instance config - highest priority)
   * @returns Merged configuration with data source defaults and theme styles applied
   * @protected
   */
  protected mergeConfig(config?: any): any {
    // Step 1: Merge with data source defaults
    const mergedWithDefaults = ConfigManager.mergeWithDataSourceDefaults(config || {});
    
    // Step 2: Automatically merge theme styles if available
    // Use metadata.id as the plugin type (e.g., 'table', 'panel', 'card')
    // This maps to theme.commonStyles[pluginType]
    // Priority: Theme < Instance Config
    if (this.theme && this.metadata?.id) {
      return this.mergeThemeStyles(mergedWithDefaults, this.metadata.id);
    }
    
    // NOTE: Parent config is NOT merged here - it's passed separately via this.parent
    // Plugins can explicitly merge parent styles if needed: { ...parent?.cardStyle, ...config.cardStyle }
    // This ensures clear separation and prevents unintended inheritance
    
    return mergedWithDefaults;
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
