import { h } from 'vue';
import { BasePresentationPlugin } from '../../BasePresentationPlugin';
import type { UnifiedDataSet } from '@/types/data-protocol';
// import { NCard, NButton, NSpace, NInput, NSelect } from 'naive-ui';

// Import default configuration
import { panelDefaults } from './config/defaults';
import { PLUGIN_METADATA } from './metadata';

// Panel configuration interfaces
export interface PanelPosition {
    x?: number;
    y?: number;
    w?: number;
    h?: number;
}

export interface PanelBackground {
  type?: 'solid' | 'gradient' | 'image' | 'pattern';
  color?: string;
  gradient?: {
    type?: 'linear' | 'radial';
    colors?: string[];
    angle?: number; // For linear gradients
    position?: string; // For radial gradients
  };
  image?: {
    url: string;
    position?: string;
    size?: 'cover' | 'contain' | 'auto';
    repeat?: 'no-repeat' | 'repeat' | 'repeat-x' | 'repeat-y';
    opacity?: number;
  };
  pattern?: {
    type: 'dots' | 'lines' | 'grid' | 'diagonal';
    color?: string;
    size?: number;
    opacity?: number;
  };
  opacity?: number; // Overall background opacity
}

export interface PanelLayout {
  type?: 'flex' | 'grid' | 'absolute';
  direction?: 'row' | 'column';
  gap?: number;
  justifyContent?: 'start' | 'end' | 'center' | 'space-between' | 'space-around' | 'space-evenly';
  alignItems?: 'start' | 'end' | 'center' | 'stretch' | 'baseline';
  // Simplified grid system similar to page layout
  gridColumns?: number;
  gridRows?: number;
}

export interface ChildPluginConfig {
  id: string;
  pluginId: string;
  config?: any;
  dataSource?: any; // Add dataSource property
  position?: PanelPosition;
  // Simplified grid positioning similar to page layout
  gridColumn?: { start: number; end: number };
  gridRow?: { start: number; end: number };
  // Absolute positioning for absolute layout
  absolute?: {
    top?: string | number;
    left?: string | number;
    right?: string | number;
    bottom?: string | number;
    width?: string | number;
    height?: string | number;
    zIndex?: number;
  };
  // Event-based visibility control
  showEvent?: string; // Event name that shows this child
  hideEvent?: string; // Event name that hides this child
  visible?: boolean; // Default visibility state
}

export interface PanelConfig {
  title: string;
  showHeader?: boolean;
  subtitle?: string;
  position?: PanelPosition;
  background?: PanelBackground;
  layout?: PanelLayout;
  children?: ChildPluginConfig[];
  cardStyle?: {
    background?: string;
    backgroundColor?: string;
    borderRadius?: string;
    border?: string;
    boxShadow?: string;
    padding?: string;
    margin?: string;
    width?: string;
    height?: string;
    overflow?: string;
  };
  headerStyle?: {
    padding?: string;
    paddingBottom?: string;
    background?: string;
    backgroundColor?: string;
    borderBottom?: string;
    fontWeight?: string | number;
    fontSize?: string;
    color?: string;
    textAlign?: 'left' | 'center' | 'right';
    borderRadius?: string;
  };
  contentStyle?: {
    padding?: string;
    background?: string;
    backgroundColor?: string;
    color?: string;
    borderRadius?: string;
    overflow?: string;
    flex?: string;
  };
  styles?: {
    padding?: string;
    margin?: string;
    borderRadius?: string;
    border?: string;
    boxShadow?: string;
    zIndex?: number;
  };
  interactions?: {
    draggable?: boolean;
    resizable?: boolean;
    selectable?: boolean;
    collapsible?: boolean;
    collapsed?: boolean;
  };
  events?: Record<string, string>;
}

// Child plugin instance interface
interface ChildPluginInstance {
  pluginId: string; // Composite plugin ID for RenderEngine operations (e.g., "echarts-panel-child-123")
  instanceId: string; // Unique ID for this specific child instance (for tracking/identifying)
  basePluginType?: string; // Base plugin type (e.g., 'echarts') for reference
  instance: any; // Plugin instance from RenderEngine
  config: ChildPluginConfig;
  container: HTMLElement;
  dataSourceCallback?: () => void; // Callback cleanup function
  visible: boolean; // Current visibility state
}

// Vue component for panel rendering
const PanelComponent = {
  props: {
    config: {
      type: Object as () => PanelConfig,
      default: (): PanelConfig => ({
        title: 'My Panel',
        showHeader: true,
        background: {
          type: 'solid',
          color: '#ffffff',
          opacity: 1
        },
        children: []
      })
    }
  },
  setup(props: { config: PanelConfig }) {
    return () => h('div', {
      class: 'panel-container',
      style: {
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column'
      }
    }, [
      props.config.showHeader ? h('div', {
        class: 'panel-header',
        style: {
          padding: '12px 16px',
          borderBottom: '1px solid #e0e0e0',
          backgroundColor: '#f5f5f5'
        }
      }, props.config.title) : null,
      h('div', { 
        class: 'panel-content',
        style: {
          flex: 1,
          padding: '16px',
          overflow: 'auto'
        }
      }, 'Panel content will be rendered here')
    ]);
  }
};

/**
 * Panel Plugin - Container for organizing and managing child plugins
 * 
 * This plugin provides a flexible container system with comprehensive styling options.
 * All visual aspects of the panel can be customized through JSON configuration.
 * 
 * @example
 * ```json
 * {
 *   "title": "My Panel",
 *   "showHeader": true,
 *   "contentStyle": {
 *     "padding": "20px",
 *     "paddingTop": "24px",
 *     "paddingBottom": "12px",
 *     "background": "rgba(255, 255, 255, 0.05)",
 *     "borderRadius": "8px"
 *   },
 *   "layout": {
 *     "type": "grid",
 *     "gridColumns": 2,
 *     "gridRows": 2,
 *     "gap": 16
 *   },
 *   "children": [
 *     {
 *       "id": "chart1",
 *       "pluginId": "echarts",
 *       "gridColumn": { "start": 1, "end": 2 },
 *       "gridRow": { "start": 1, "end": 2 },
 *       "config": { "chartType": "line" }
 *     },
 *     {
 *       "id": "chart2", 
 *       "pluginId": "echarts",
 *       "gridColumn": { "start": 2, "end": 3 },
 *       "gridRow": { "start": 1, "end": 2 },
 *       "config": { "chartType": "line" }
 *     },
 *     {
 *       "id": "table1",
 *       "pluginId": "table",
 *       "gridColumn": { "start": 1, "end": 3 },
 *       "gridRow": { "start": 2, "end": 3 },
 *       "config": { "columns": [], "data": [] }
 *     }
 *   ]
 * }
 * ```
 */
export default class PanelPlugin extends BasePresentationPlugin {
  readonly metadata = PLUGIN_METADATA;

  /**
   * Get plugin-specific default values
   * 
   * Returns default configuration values for the Panel plugin.
   * These defaults are the base layer that everything else builds upon.
   * 
   * Priority order:
   * 1. Dashboard JSON schema (highest priority)
   * 2. Built-in theme (theme.commonStyles.panel)
   * 3. Plugin defaults (lowest priority, this method)
   * 
   * @returns Default Panel plugin configuration
   * @protected
   */
  protected getPluginDefaults(): any {
    return { ...panelDefaults };
  }

  // Plugin state
  private childPlugins: ChildPluginInstance[] = [];
  
  // ResizeObserver for panel container size changes
  private resizeObserver: ResizeObserver | null = null;

  constructor() {
    super();
  }

  /**
   * Deep merge helper for nested objects
   * @private
   */
  private deepMergePanelObjects(target: any, source: any): any {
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
          result[key] = this.deepMergePanelObjects(target[key], source[key]);
        } else {
          // Override with source value
          result[key] = source[key];
        }
      }
    });
    
    return result;
  }

  /**
   * @deprecated This method is no longer needed.
   * BasePresentationPlugin.mergeConfig() now handles all merging with correct priority:
   * Plugin Defaults < Data Source Defaults < Built-in Theme < Dashboard JSON Schema
   * 
   * Plugins should override getPluginDefaults() instead to provide their defaults.
   */
  protected mergePanelConfig(config?: any): any {
    // Base class mergeConfig already handles everything correctly
    // This method is kept for backward compatibility but just returns the config as-is
    return config;
  }

  // Default configuration (kept for backward compatibility, uses panelDefaults)
  defaultConfig() {
    return { ...panelDefaults };
  }

  // Vue component to render
  component() {
    return PanelComponent;
  }

  // Initialize the plugin
  async initialize(_context?: any, config?: any): Promise<void> {
    this.setConfig(config || {});
  }

  // Render the panel
  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    if (!container) {
      throw new Error('Container element is required');
    }

    // Setup container (simplified approach)
    this.setupContainer(container);
    this.container = container;
    
    // Merge config with proper priority: plugin defaults < data source defaults < theme < dashboard JSON
    // BasePresentationPlugin.mergeConfig() now handles all merging automatically
    const mergedConfig = this.mergeConfig(config);
    this.setConfig(mergedConfig);
    if (data) {
      this.setData(data);
    }

      container.innerHTML = '';

    // Use mergedConfig which already has correct priority: defaults < theme < dashboard JSON
    // mergedConfig.background already contains the correctly merged background from mergePanelConfig
    const currentConfig = mergedConfig;
    const headerStyle = { ...(panelDefaults.headerStyle || {}), ...(currentConfig.headerStyle || {}) };
    const cardStyle = { ...(panelDefaults.cardStyle || {}), ...(currentConfig.cardStyle || {}) };
    const contentStyle = { ...(panelDefaults.contentStyle || {}), ...(currentConfig.contentStyle || {}) };

    // Build panel styles with background support
    let panelStyles: Record<string, any> = {};
    
    // Check if background is a reference to theme.backgrounds section
    const resolveBackgroundReference = (bgRef: any): any => {
      if (!bgRef) return null;
      
      // If it's a string, try to resolve from theme.backgrounds
      if (typeof bgRef === 'string' && this.theme?.backgrounds?.[bgRef]) {
        return this.theme.backgrounds[bgRef];
      }
      
      // If it's already an object, return as-is
      if (typeof bgRef === 'object') {
        return bgRef;
      }
      
      return null;
    };
    
    // Resolve background reference from merged config (already has correct priority)
    // mergedConfig.background already contains the correct merged value from:
    // defaults < theme.commonStyles.panel.background < dashboard JSON.background
    const resolvedBackground = resolveBackgroundReference(currentConfig.background);
    
    // Check if cardStyle has a transparent background that should be ignored
    const cardBackground = cardStyle.background;
    const isCardBackgroundTransparent = !cardBackground || 
      cardBackground === 'transparent' || 
      cardBackground === 'rgba(0, 0, 0, 0)';
    
    // Use resolved background from merged config (already has correct priority)
    const mergedBackground = resolvedBackground || currentConfig.background;
    
    // Handle panel background from config or theme
    if (mergedBackground) {
      // Remove background from cardStyle to avoid conflict
      const { background, ...cardStyleWithoutBg } = cardStyle;
      const backgroundStyles = this.generateBackgroundStyles(mergedBackground);
      
      panelStyles = { 
        ...cardStyleWithoutBg,
        display: 'flex',
        flexDirection: 'column',
        ...backgroundStyles
      };
    } else {
      // Use cardStyle, but if background is transparent, remove it so theme/default can apply
      const { background: cardBg, ...cardStyleRest } = cardStyle;
      panelStyles = {
        display: 'flex',
        flexDirection: 'column',
        ...cardStyleRest
      };
      
      // Only apply cardStyle background if it's not transparent
      // This allows theme backgrounds or defaults to show through
      if (!isCardBackgroundTransparent) {
        // If it's a simple color string, use backgroundColor
        if (typeof cardBg === 'string' && (cardBg.startsWith('#') || cardBg.startsWith('rgb'))) {
          panelStyles.backgroundColor = cardBg;
        } else {
          // Otherwise, try to use it as-is (might be a CSS value)
          panelStyles.background = cardBg;
        }
      }
    }
    
    // Create panel structure
      const panelDiv = document.createElement('div');
    panelDiv.className = 'panel-container';
    
    // Ensure panel div fills container and uses flexbox for proper child distribution
    const panelDivFinalStyles = {
      ...panelStyles,
      width: '100%',
      height: '100%',
      minHeight: '0',
      boxSizing: 'border-box',
      position: 'relative',
      display: 'flex',
      flexDirection: 'column'
    };
    
    const cssText = this.generateStyleCSS(panelDivFinalStyles);
    panelDiv.style.cssText = cssText;

    // Create header if enabled
    if (currentConfig.showHeader) {
      const header = document.createElement('div');
        header.className = 'panel-header';
      
      // Ensure header doesn't interfere with flex layout (should not grow/shrink)
      const headerFinalStyles = {
        ...headerStyle,
        flexShrink: '0', // Don't shrink header
        flexGrow: '0', // Don't grow header
        flexBasis: 'auto' // Use natural height
      };
      
      header.style.cssText = this.generateStyleCSS(headerFinalStyles);
      header.textContent = currentConfig.title || 'My Panel';
        panelDiv.appendChild(header);
      }

      // Create content area
      const contentDiv = document.createElement('div');
      contentDiv.className = 'panel-content';
      
      // Ensure content area uses flexbox and fills available space for child adaptivity
      // Note: If contentStyle has padding, it will be applied but won't interfere with flex
      const contentDivStyles = {
        ...contentStyle,
        display: 'flex',
        flexDirection: 'column',
        flex: '1 1 auto', // Use auto basis for better flex distribution
        minHeight: '0', // Important for flex children to shrink properly
        overflow: 'hidden', // Changed from 'auto' to 'hidden' to prevent scrolling issues with flex
        position: 'relative', // Establish positioning context
        boxSizing: 'border-box', // Ensure padding is included in height calculation
        height: '100%', // Explicitly set height to fill available space
        width: '100%' // Explicitly set width to fill available space
      };
      
      contentDiv.style.cssText = this.generateStyleCSS(contentDivStyles);

    // IMPORTANT: Mount parent elements to DOM FIRST before rendering children
    // This ensures child plugins can correctly measure parent container dimensions
    panelDiv.appendChild(contentDiv);
    container.appendChild(panelDiv);

    // Render child plugins AFTER parent is mounted to DOM
    // This allows child plugins to correctly calculate layout based on parent dimensions
    if (currentConfig.children && currentConfig.children.length > 0) {
      await this.renderChildPlugins(contentDiv);
    } else {
      contentDiv.textContent = 'No child plugins configured';
    }
      
      // Set up ResizeObserver to watch for panel container size changes
      // This ensures child plugins resize when the panel container changes size
      this.setupContainerResizeObserver();
  }
  
  /**
   * Set up ResizeObserver for panel container to handle size changes
   * When the panel container resizes, trigger resize on all child plugins
   */
  private setupContainerResizeObserver(): void {
    // Clean up existing observer
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    
    if (!this.container) {
      return;
    }
    
    // Set up ResizeObserver if supported
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const { width, height } = entry.contentRect;
          if (width > 0 && height > 0) {
            // Container size changed, trigger resize on all children
            this.resize();
            break;
          }
        }
      });
      
      this.resizeObserver.observe(this.container);
      
    }
  }

  /**
   * Update plugin configuration with panel-specific merging
   * 
   * Overrides base updateConfig() to use mergePanelConfig() for proper panel config merging.
   * Only updates if config actually changed to avoid unnecessary operations.
   * 
   * @param config - New configuration to merge and apply
   * @protected
   */
  protected async updateConfig(config: any): Promise<void> {
    if (!config || this.shouldPreserveConfig(config)) {
      return;
    }

    // Check if container is ready
    if (!this.container) {
      console.warn('[PanelPlugin] updateConfig() called but container is not ready. Skipping update.');
      return;
    }

    const currentConfig = this.getConfig();
    
    // Quick path: same reference, skip update
    if (config === currentConfig) {
      return;
    }

        // Merge config with proper priority: plugin defaults < data source defaults < theme < dashboard JSON
        // BasePresentationPlugin.mergeConfig() now handles all merging automatically
        const mergedConfig = this.mergeConfig(config);
    
    // Only update if merged config is actually different from current
    if (!this.deepEqual(mergedConfig, currentConfig)) {
        this.setConfig(mergedConfig);
      }
  }

  /**
   * Update plugin data and child plugins
   * 
   * Overrides base updateData() to also update child plugins.
   * 
   * @param data - New data to set
   * @protected
   */
  protected async updateData(data: any): Promise<void> {
    // Check if container is ready
    if (!this.container) {
      console.warn('[PanelPlugin] updateData() called but container is not ready. Skipping update.');
      return;
    }

    // Update data using base implementation
    await super.updateData(data);
    
    // Update child plugins with new data
      for (const child of this.childPlugins) {
        try {
          if (child.instance && child.instance.update) {
          // Pass data only, preserve child's existing config
          await child.instance.update(data, undefined);
          }
        } catch (error) {
        // Error updating child plugin, log but continue with others
        console.warn(`[PanelPlugin] Error updating child plugin ${child.config.id}:`, error);
      }
    }
  }

  /**
   * Update the panel
   * Uses separated updateData() and updateConfig() methods for better performance
   */
  async update(data: any, config?: any): Promise<void> {
    try {
      // Check if container is ready
      if (!this.container) {
        console.warn('[PanelPlugin] update() called but container is not ready. Skipping update.');
        return;
      }

      // Update config first if provided (will check for changes internally)
      if (config !== undefined) {
        await this.updateConfig(config);
      }
      
      // Update data if provided (will also update child plugins)
      if (data !== undefined) {
        await this.updateData(data);
      }
      
      // If config was provided, also update child plugins with config
      // (but only if config actually changed - handled by updateConfig)
      if (config !== undefined && !this.shouldPreserveConfig(config)) {
        for (const child of this.childPlugins) {
          try {
            if (child.instance && child.instance.update) {
              // Pass child's config to preserve its specific configuration
              await child.instance.update(undefined, child.config.config);
      }
    } catch (error) {
            // Error updating child plugin, log but continue with others
            console.warn(`[PanelPlugin] Error updating child plugin ${child.config.id} config:`, error);
          }
        }
      }
    } catch (error) {
      // Log error but don't throw to prevent unhandled promise rejections
      console.error('[PanelPlugin] Error in update():', error);
      // Re-throw only if it's a critical error that should be handled upstream
      if (error instanceof Error && error.message.includes('Container')) {
        // Container errors are non-critical, just log
        return;
      }
      // For other errors, re-throw but wrap to ensure it's handled
      throw error;
    }
  }

  /**
   * Resize the panel and child plugins
   * Triggers resize on all child plugin instances when panel container size changes
   */
  resize(): void {
    if (!this.container) {
      return;
    }
    
    // Get current container dimensions
    // Container dimensions calculated but not used in current logic
    void (this.container.clientWidth || this.container.offsetWidth);
    void (this.container.clientHeight || this.container.offsetHeight);
    
    
    
    // Resize all child plugins
    for (const child of this.childPlugins) {
      try {
        if (child.instance && child.instance.resize) {
          // Child's resize method will get dimensions from its container
          child.instance.resize();
        }
      } catch (error) {
        // Error resizing child plugin, continue with others
      }
    }
  }

  /**
   * Set theme for panel and child plugins
   * Uses plugin instances directly for theme updates (RenderEngine doesn't expose setTheme)
   */
  setTheme(theme: string | object): void {
    // Store theme for later use
    this.theme = theme;
    
    // Apply theme to panel and child plugins
    for (const child of this.childPlugins) {
      if (child.instance && child.instance.setTheme) {
        child.instance.setTheme(theme);
      }
    }
  }

  /**
   * Destroy the panel and child plugins
   * Uses plugin instances directly for destroy (RenderEngine doesn't support multiple instances)
   * Note: RenderEngine is still used for initial render to benefit from lifecycle management
   */
  async destroy(): Promise<void> {
    // Clean up ResizeObserver
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    
    // Destroy child plugins using stored instances directly
    for (const child of this.childPlugins) {
      try {
        if (child.instance && child.instance.destroy) {
          await child.instance.destroy();
        }
      } catch (error) {
        // Error destroying child plugin, continue with others
      }
      
      // Clean up data source callbacks if any
      if (child.dataSourceCallback) {
        child.dataSourceCallback();
      }
    }
    
    this.childPlugins = [];
    
    if (this.container) {
      this.container.innerHTML = '';
    }
  }

  /**
   * Render child plugins using RenderEngine for consistency
   * 
   * This method uses the centralized RenderEngine to manage child plugin lifecycle,
   * ensuring consistency with the rest of the platform architecture.
   */
  private async renderChildPlugins(container: HTMLElement): Promise<void> {
    const currentConfig = this.getConfig();
    const layout = currentConfig.layout || { type: 'flex', direction: 'column', gap: 16 };
    
    // Set up container layout (preserve existing styles)
    const existingStyles = container.style.cssText;
    if (layout.type === 'grid') {
      container.style.cssText = existingStyles + `
        display: grid;
        grid-template-columns: repeat(${layout.gridColumns || 2}, 1fr);
        grid-template-rows: repeat(${layout.gridRows || 2}, 1fr);
        gap: ${layout.gap || 16}px;
        height: 100%;
        width: 100%;
      `;
    } else if (layout.type === 'absolute') {
      container.style.cssText = existingStyles + `
        position: relative;
        height: 100%;
        width: 100%;
      `;
    } else if (layout.type === 'flex') {
      // Use calculateFlexLayoutStyles to automatically calculate padding from gap
      const { calculateFlexLayoutStyles } = await import('@/core/layout/utils/layout-calculator');
      // Map layout properties to FlexLayoutConfig format
      // Note: PanelLayout uses 'start'/'end' instead of 'flex-start'/'flex-end'
      const mapJustifyContent = (value?: string): 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly' | undefined => {
        if (!value) return undefined;
        if (value === 'start') return 'flex-start';
        if (value === 'end') return 'flex-end';
        return value as 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly';
      };
      const mapAlignItems = (value?: string): 'flex-start' | 'center' | 'flex-end' | 'stretch' | 'baseline' | undefined => {
        if (!value) return undefined;
        if (value === 'start') return 'flex-start';
        if (value === 'end') return 'flex-end';
        return value as 'flex-start' | 'center' | 'flex-end' | 'stretch' | 'baseline';
      };
      const flexConfig = {
        type: 'flex' as const,
        direction: layout.direction,
        gap: layout.gap,
        justifyContent: mapJustifyContent(layout.justifyContent),
        alignItems: mapAlignItems(layout.alignItems),
        wrap: layout.wrap as 'nowrap' | 'wrap' | 'wrap-reverse' | undefined
      };
      const flexStyles = calculateFlexLayoutStyles(flexConfig);
      
      // Merge flex styles with existing container styles
      // Preserve existing padding and merge with gap-calculated padding
      const existingPaddingTop = container.style.paddingTop;
      const existingPaddingBottom = container.style.paddingBottom;
      const existingPaddingLeft = container.style.paddingLeft;
      const existingPaddingRight = container.style.paddingRight;
      
      // Apply flex styles (this will set gap-calculated padding)
      Object.assign(container.style, flexStyles);
      
      // Merge padding: if container already has padding, add gap padding to it
      const flexDirection = layout.direction || 'column';
      if (flexDirection === 'column') {
        // For column direction, merge top/bottom padding
        if (existingPaddingTop) {
          const existingTop = parseFloat(existingPaddingTop) || 0;
          const gapPadding = parseFloat(String(flexStyles.paddingTop || '0').replace('px', '')) || 0;
          container.style.paddingTop = `${existingTop + gapPadding}px`;
        }
        if (existingPaddingBottom) {
          const existingBottom = parseFloat(existingPaddingBottom) || 0;
          const gapPadding = parseFloat(String(flexStyles.paddingBottom || '0').replace('px', '')) || 0;
          container.style.paddingBottom = `${existingBottom + gapPadding}px`;
        }
        // Preserve left/right padding if they exist
        if (existingPaddingLeft) container.style.paddingLeft = existingPaddingLeft;
        if (existingPaddingRight) container.style.paddingRight = existingPaddingRight;
      } else {
        // For row direction, merge left/right padding
        if (existingPaddingLeft) {
          const existingLeft = parseFloat(existingPaddingLeft) || 0;
          const gapPadding = parseFloat(String(flexStyles.paddingLeft || '0').replace('px', '')) || 0;
          container.style.paddingLeft = `${existingLeft + gapPadding}px`;
        }
        if (existingPaddingRight) {
          const existingRight = parseFloat(existingPaddingRight) || 0;
          const gapPadding = parseFloat(String(flexStyles.paddingRight || '0').replace('px', '')) || 0;
          container.style.paddingRight = `${existingRight + gapPadding}px`;
        }
        // Preserve top/bottom padding if they exist
        if (existingPaddingTop) container.style.paddingTop = existingPaddingTop;
        if (existingPaddingBottom) container.style.paddingBottom = existingPaddingBottom;
      }
      
      container.style.height = '100%';
      container.style.width = '100%';
    }

    // Import RenderEngine
    const { renderEngine } = await import('@/core/render-engine');

    const childRenderTasks = (currentConfig.children || []).map(async (childConfig: ChildPluginConfig) => {
      // Create container for child plugin and append immediately to maintain layout order
      const childContainer = document.createElement('div');
      childContainer.className = 'child-plugin-container';
      container.appendChild(childContainer);

      try {
        // Apply positioning styles based on layout type
        let positioningStyles = '';
        let sizingStyles = '';
        let minHeightValue = '0';
        let minWidthValue = '0';
        
        if (layout.type === 'absolute') {
          const absPos = childConfig.absolute || {};
          positioningStyles = `
            position: absolute;
            ${absPos.top !== undefined ? `top: ${typeof absPos.top === 'number' ? absPos.top + 'px' : absPos.top};` : ''}
            ${absPos.left !== undefined ? `left: ${typeof absPos.left === 'number' ? absPos.left + 'px' : absPos.left};` : ''}
            ${absPos.right !== undefined ? `right: ${typeof absPos.right === 'number' ? absPos.right + 'px' : absPos.right};` : ''}
            ${absPos.bottom !== undefined ? `bottom: ${typeof absPos.bottom === 'number' ? absPos.bottom + 'px' : absPos.bottom};` : ''}
            ${absPos.width !== undefined ? `width: ${typeof absPos.width === 'number' ? absPos.width + 'px' : absPos.width};` : ''}
            ${absPos.height !== undefined ? `height: ${typeof absPos.height === 'number' ? absPos.height + 'px' : absPos.height};` : ''}
            ${absPos.zIndex !== undefined ? `z-index: ${absPos.zIndex};` : ''}
          `;
          sizingStyles = '';
        } else if (layout.type === 'grid') {
          let gridStyles = '';
          if (childConfig.gridColumn && childConfig.gridRow) {
            gridStyles = `
              grid-column: ${childConfig.gridColumn.start} / ${childConfig.gridColumn.end};
              grid-row: ${childConfig.gridRow.start} / ${childConfig.gridRow.end};
            `;
          }
          positioningStyles = gridStyles;
          sizingStyles = `
            width: 100%;
            height: 100%;
            max-height: 100%;
            max-width: 100%;
          `;
          minHeightValue = '100px';
          minWidthValue = '100px';
        } else {
          // Flex layout: apply margin for gap spacing
          const flexDirection = layout.direction || 'column';
          // Note: Use isNaN check instead of || to preserve explicit gap: 0 values
          const gapValue = layout.gap !== undefined 
            ? (typeof layout.gap === 'number' 
                ? layout.gap 
                : (() => {
                    const parsed = parseFloat(String(layout.gap).replace('px', ''));
                    return isNaN(parsed) ? 16 : parsed; // Use default only if parsing fails
                  })())
            : 16;
          const gapHalf = gapValue / 2;
          
          // Apply margin based on flex direction
          let marginStyles = '';
          if (flexDirection === 'column') {
            marginStyles = `margin-top: ${gapHalf}px; margin-bottom: ${gapHalf}px;`;
          } else {
            marginStyles = `margin-left: ${gapHalf}px; margin-right: ${gapHalf}px;`;
          }
          
          if (flexDirection === 'column') {
            sizingStyles = `
              flex: 1 1 auto;
              width: 100%;
              height: 100%;
              min-height: 0;
              max-height: 100%;
              align-self: stretch;
              ${marginStyles}
            `;
          } else {
            sizingStyles = `
              flex: 1 1 auto;
              height: 100%;
              width: 100%;
              min-width: 0;
              max-width: 100%;
              align-self: stretch;
              ${marginStyles}
            `;
          }
          minHeightValue = '0';
          minWidthValue = '0';
        }
        
        childContainer.style.cssText = `
          border-radius: 4px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          box-sizing: border-box;
          position: ${layout.type === 'absolute' ? 'absolute' : 'relative'};
          ${positioningStyles}
          ${sizingStyles}
          min-width: ${minWidthValue} !important;
          min-height: ${minHeightValue} !important;
        `;

        const uniqueInstanceId = childConfig.id || `${this.metadata.id}-child-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const pluginType = childConfig.pluginId;
        
        if (!pluginType) {
          throw new Error(`Child plugin config missing pluginId for child: ${childConfig.id || 'unknown'}`);
        }
        
        const compositePluginId = `${pluginType}-panel-child-${uniqueInstanceId}`;
        
        let childData: any = childConfig.config?.data ?? childConfig.config?.initialData ?? undefined;
        let dataSourceConfig = childConfig.dataSource || null;
        let dataSourceCallbackCleanup: (() => void) | undefined;
        
        if (childConfig.dataSource) {
          try {
            const { dataSourceManager } = await import('@/core/data-sources/DataSourceManager');
            
            // Resolve data source reference if it's a string
            dataSourceConfig = childConfig.dataSource;
            if (typeof childConfig.dataSource === 'string') {
              // Try to get the dashboard data sources from the global store
              const dashboardStore = await import('@/stores/dashboard');
              const dashboard = dashboardStore.useDashboardStore().currentDashboard;
              if (dashboard && (dashboard as any).dataSources) {
                const dataSources = (dashboard as any).dataSources;
                if (dataSources[childConfig.dataSource]) {
                  dataSourceConfig = dataSources[childConfig.dataSource];
                } else {
                  dataSourceConfig = null;
                }
              } else {
                dataSourceConfig = null;
              }
            }
            
            // FULLY EVENT-DRIVEN: Render immediately without data, data will arrive via events
            // Both initial fetch and periodic updates use the same event-driven mechanism
            childData = undefined;
            
            // Set up event listener FIRST (before triggering initial fetch)
            // This ensures we catch the initial data event when it's emitted
            if (dataSourceConfig) {
              // Store references for the event handler closure
              const eventInstanceId = uniqueInstanceId;
              const eventChildId = childConfig.id;
              const eventPluginType = childConfig.pluginId;
              
              // Set up event listener for data updates (handles both initial and periodic updates)
              const { eventBus } = await import('@/core/event-bus');
              const { DataTransformer } = await import('@/core/data/transformer');
              const handleChildDataUpdate = async (event: any) => {
                if (event.pluginId === dataSourceConfig.id) {
                  // Check if event.data is already in UnifiedDataSet format
                  // If it has the structure {data: [...], metadata: {...}}, use it directly
                  let unifiedData: UnifiedDataSet;
                  if (event.data && typeof event.data === 'object' && 'data' in event.data && Array.isArray(event.data.data)) {
                    // Already in UnifiedDataSet format
                    unifiedData = event.data;
                  } else {
                    // Transform raw event data to UnifiedDataSet format (same as DataSourceManager does)
                    // The event contains raw data, we need to transform it to UnifiedDataSet
                    try {
                      unifiedData = DataTransformer.toUnifiedFormat(event.data, dataSourceConfig.type, {
                        dataId: dataSourceConfig.id,
                        dataName: dataSourceConfig.id,
                        source: dataSourceConfig.endpoint || 'unknown',
                        version: '0.1.0'
                      });
                    } catch (error) {
                      return; // Skip update if transformation fails
                    }
                  }
                  
                  // For ECharts plugins, pass the full UnifiedDataSet to work with data adapters
                  let extractedData;
                  if (eventPluginType === 'echarts') {
                    extractedData = unifiedData; // Pass full UnifiedDataSet for ECharts
                  } else {
                    extractedData = this.extractDataFromUnifiedDataSet(unifiedData, childConfig);
                  }
                  
                  // Use RenderEngine to update the plugin with the composite plugin ID
                  // This ensures we're updating the correct unique instance
                  const { renderEngine } = await import('@/core/render-engine');
                  const { transformDataForPlugin } = await import('@/plugins/presentation/helpers/PluginDataTransformer');
                  const childInstance = this.childPlugins.find(c => 
                    c.instanceId === eventInstanceId || 
                    (c.config.id === eventChildId && c.config.pluginId === eventPluginType)
                  );
                  if (childInstance) {
                    // Transform data using PluginDataTransformer to apply dataFormat configuration
                    // This ensures nested field paths like "temperature.title" work correctly
                    const transformedData = childInstance.config.config?.dataFormat || childInstance.config.config?.dataMapping
                      ? transformDataForPlugin(extractedData, {
                          dataFormat: childInstance.config.config.dataFormat,
                          dataMapping: childInstance.config.config.dataMapping
                        })
                      : extractedData;
                    
                    // CRITICAL: Only pass data, NOT config, during data-only updates
                    // This ensures the plugin's internal config (with styles) is preserved
                    // The plugin's update() method will preserve styles when no config is provided
                    await renderEngine.update(childInstance.pluginId, transformedData, undefined);
                  }
                }
              };
              
              // Register event listener FIRST (before triggering fetch)
              // This ensures we catch the event even if fetch completes immediately (cached data)
              eventBus.onTyped('data:updated', handleChildDataUpdate);
              
              // Store cleanup function
              dataSourceCallbackCleanup = () => {
                eventBus.offTyped('data:updated', handleChildDataUpdate);
              };
              
              // Trigger initial fetch AFTER listener is registered
              // Use setTimeout to defer fetch to next tick, ensuring listener is fully registered
              // This prevents race condition where fetch completes before listener is ready
              // Defer fetch to next event loop tick to ensure listener is registered
              setTimeout(async () => {
                try {
                  // Call fetchData - it will emit an event that our listener will catch
                  // Even if it returns immediately (cached), the event will be emitted asynchronously
                  await dataSourceManager.fetchData(dataSourceConfig);
                  // Note: We don't use the return value - events handle all updates for consistency
                } catch (error) {
                  // Failed to trigger initial fetch, continue without data
                }
              }, 0);
            }
          } catch (error) {
            // Continue to render without data
            childData = undefined;
          }
        }
        
        // Build final config with data source info
        // CRITICAL: Child config should override parent config, so we pass childConfig.config as instance config
        // The child plugin's mergeConfig will handle merging with parent config if needed
        const finalConfig = {
          ...childConfig.config,
          dataSource: dataSourceConfig,  // Pass full data source config including dataMapping
          _isChildPlugin: true, // Mark as child plugin to suppress unnecessary warnings
        };

        // Filter panel config to only include properties that should be inherited by child plugins
        // Panel-specific properties (title, showHeader, headerStyle, contentStyle, layout, children)
        // should NOT be passed to child plugins - they are only for the panel itself
        const panelConfig = this.getConfig();
        // Use base class constant to ensure consistency
        const panelSpecificKeys = this.PANEL_SPECIFIC_KEYS;
        const filteredParentConfig: any = {};
        if (panelConfig && typeof panelConfig === 'object') {
          Object.keys(panelConfig).forEach(key => {
            // CRITICAL: Exclude ALL panel-specific properties
            // Only pass style-related properties that child plugins might inherit
            if (!panelSpecificKeys.includes(key)) {
              // Only include style objects (ending with 'Style') and the 'styles' object
              // Do NOT include cardStyle as it's panel-specific
              if (key === 'styles' || (key.endsWith('Style') && key !== 'cardStyle' && key !== 'headerStyle' && key !== 'contentStyle')) {
                filteredParentConfig[key] = panelConfig[key];
              }
            }
          });
        }
        
        // Extract parent events separately (if any) - events are NOT merged, passed separately
        // Child plugins can explicitly decide whether to inherit parent events
        const parentEvents = panelConfig?.events || undefined;

        // Use RenderEngine to render the child plugin with unique composite plugin ID
        // Composite ID format: "echarts-panel-child-123" allows each child to have a unique instance
        // StandardRenderStrategy extracts base plugin type ("echarts") for registry lookup
        // 
        // NOTE: Parent config is passed separately - NOT merged into child config
        // - Parent styles are in filteredParentConfig (for explicit merging if needed)
        // - Parent events are in parentEvents (for explicit inheritance if needed)
        // - Panel-specific properties (title, showHeader, etc.) are NOT passed to children at all
        // - Child plugins can explicitly merge parent styles: { ...parent?.cardStyle, ...config.cardStyle }
        // - Child plugins can explicitly inherit parent events: config.onClick || parent?.events?.onClick
        const renderResult = await renderEngine.render(
          compositePluginId,
          childContainer,
          childData ?? undefined,
          {
            config: finalConfig,  // Instance config (child config) - highest priority
            theme: this.theme,
            parent: Object.keys(filteredParentConfig).length > 0 || parentEvents 
              ? { ...filteredParentConfig, events: parentEvents } 
              : undefined  // Parent config (styles + events only) - passed separately, NOT merged
          }
        );

        if (!renderResult.success) {
          throw new Error(renderResult.error || 'Failed to render child plugin');
        }

        // Set initial visibility
        const defaultVisible = childConfig.visible !== undefined ? childConfig.visible : true;
        childContainer.style.display = defaultVisible ? 'block' : 'none';

        // Store child plugin instance reference
        // Note: We store compositePluginId for RenderEngine operations (e.g., update, destroy)
        const childInstance: ChildPluginInstance = {
          pluginId: compositePluginId, // Composite ID for RenderEngine operations (e.g., "echarts-panel-child-123")
          instanceId: uniqueInstanceId, // Unique ID for this specific child instance (for tracking/identifying)
          basePluginType: pluginType, // Base plugin type (e.g., 'echarts') for reference
          instance: renderResult.instance,
          config: childConfig,
          container: childContainer,
          dataSourceCallback: dataSourceCallbackCleanup,
          visible: defaultVisible
        };
        this.childPlugins.push(childInstance);

        // Setup visibility event listeners if configured
        if (childConfig.showEvent || childConfig.hideEvent) {
          this.setupChildVisibilityListeners(childInstance);
        }

      } catch (error) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'child-plugin-error';
        errorDiv.style.cssText = `
          width: 100%;
          height: 200px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #ffebee;
          color: #c62828;
          border: 1px solid #ffcdd2;
          border-radius: 4px;
          margin-bottom: 16px;
        `;
        errorDiv.textContent = `Error loading plugin: ${childConfig.pluginId}`;
        childContainer.innerHTML = '';
        childContainer.appendChild(errorDiv);
      }
    });
    
    await Promise.all(childRenderTasks);
    
    // After all children are rendered, setup button-group content switching
    this.setupButtonGroupContentSwitching();
  }

  /**
   * Setup visibility event listeners for a child plugin
   */
  private setupChildVisibilityListeners(childInstance: ChildPluginInstance): void {
    const { showEvent, hideEvent } = childInstance.config;

    // Handle show events
    if (showEvent) {
      this.subscribeToBroadcasts(showEvent, () => {
        this.showChild(childInstance);
      }, { scope: 'dashboard' });
    }

    // Handle hide events
    if (hideEvent) {
      this.subscribeToBroadcasts(hideEvent, () => {
        this.hideChild(childInstance);
      }, { scope: 'dashboard' });
    }
  }

  /**
   * Show a child plugin
   */
  private showChild(childInstance: ChildPluginInstance): void {
    if (!childInstance.container) return;
    childInstance.container.style.display = 'block';
    childInstance.visible = true;
    
    // Resize the plugin if it has a resize method
    if (childInstance.instance && typeof childInstance.instance.resize === 'function') {
      try {
        childInstance.instance.resize();
      } catch (error) {
        // Error resizing child plugin, continue with others
      }
    }
  }

  /**
   * Hide a child plugin
   */
  private hideChild(childInstance: ChildPluginInstance): void {
    if (!childInstance.container) return;
    childInstance.container.style.display = 'none';
    childInstance.visible = false;
  }

  /**
   * Setup automatic content switching for button-group children
   * When a button-group child emits an event, automatically show/hide content children
   * that listen to that event via their showEvent/hideEvent properties
   */
  private setupButtonGroupContentSwitching(): void {
    const currentConfig = this.getConfig();
    if (!currentConfig.children || currentConfig.children.length === 0) {
      return;
    }

    // Find all button-group children and extract their button event names
    const buttonGroupChildren = currentConfig.children.filter((child: any) => child.pluginId === 'button-group');
    
    if (buttonGroupChildren.length === 0) {
      return;
    }

    // Collect all unique event names from button-group buttons
    const buttonEventNames = new Set<string>();
    
    for (const buttonGroupChild of buttonGroupChildren) {
      const buttons = buttonGroupChild.config?.buttons || [];
      for (const button of (buttons as any[])) {
        if (button.action === 'event' && button.eventName) {
          buttonEventNames.add(button.eventName);
        }
      }
    }

    // For each button event, subscribe to it and switch content accordingly
    for (const eventName of buttonEventNames) {
      this.subscribeToBroadcasts(eventName, () => {
        this.handleButtonContentSwitch(eventName);
      }, { scope: 'dashboard' });
    }
  }

  /**
   * Handle content switching when a button event is triggered
   * Shows children that have this event as their showEvent
   * Hides children that have this event as their hideEvent
   * Also hides all other content views (except button-groups) to ensure only one view is visible at a time
   */
  private handleButtonContentSwitch(eventName: string): void {
    // First, hide all content children (except button-groups) that should be hidden
    for (const childInstance of this.childPlugins) {
      // Skip button-group children themselves
      if (childInstance.basePluginType === 'button-group') {
        continue;
      }

      // Hide child if event matches hideEvent
      if (childInstance.config.hideEvent === eventName) {
        this.hideChild(childInstance);
      }
    }

    // Then show the child that matches the showEvent
    // And hide all other content children to ensure only one view is visible
    for (const childInstance of this.childPlugins) {
      // Skip button-group children themselves
      if (childInstance.basePluginType === 'button-group') {
        continue;
      }

      // Show child if event matches showEvent
      if (childInstance.config.showEvent === eventName) {
        this.showChild(childInstance);
      } else if (childInstance.visible) {
        // Hide other visible content children that don't match the showEvent
        // This ensures only the selected view is visible
        this.hideChild(childInstance);
      }
    }
  }

  // Extract data from UnifiedDataSet to plugin-specific format
  private extractDataFromUnifiedDataSet(unifiedData: any, childConfig: ChildPluginConfig): any {
    if (!unifiedData || !unifiedData.data) {
      return null;
    }


    // For table plugins, extract data array and create columns
    if (childConfig.pluginId === 'table') {
      // Get the original data from the first data point's value
      const originalData = unifiedData.data[0]?.value;

      // Check if originalData is already an array of objects (correct format)
      if (Array.isArray(originalData)) {
        // Data is already in the correct format for tables
        const dataArray = originalData;
        
        // Create columns from the first object's keys (or use existing columns from config)
        let columns;
        if (childConfig.config?.columns && Array.isArray(childConfig.config.columns) && childConfig.config.columns.length > 0) {
          // Use columns from config if provided
          columns = childConfig.config.columns;
        } else if (dataArray.length > 0) {
          // Auto-generate columns from data
          columns = Object.keys(dataArray[0]).map(key => ({
            key: key,
            title: key,
            type: typeof dataArray[0][key] === 'number' ? 'number' : 'string'
          }));
        } else {
          columns = [];
        }

        return {
          data: dataArray,
          columns: columns
        };
      }
      
      // If originalData is null/undefined, return empty structure
      if (!originalData) {
        return {
          data: [],
          columns: childConfig.config?.columns || []
        };
      }

      // Legacy format: Convert object data to array format for table
      const dataArray: any[] = [];
      const keys = Object.keys(originalData);
      
      if (keys.length > 0) {
        // Find the array with the most elements to determine row count
        const arrayKeys = keys.filter(key => Array.isArray(originalData[key]));
        if (arrayKeys.length > 0) {
          const maxLength = Math.max(...arrayKeys.map(key => originalData[key].length));
          
          for (let i = 0; i < maxLength; i++) {
            const row: any = {};
            keys.forEach(key => {
              if (Array.isArray(originalData[key])) {
                row[key] = originalData[key][i] || '';
              } else {
                row[key] = originalData[key];
              }
            });
            dataArray.push(row);
          }
        } else {
          // Single row with all values
          dataArray.push(originalData);
        }
      }

      // Create columns from the keys
      const columns = keys.map(key => ({
        key: key,
        title: key,
        type: Array.isArray(originalData[key]) ? 'array' : 'string'
      }));

      return {
        data: dataArray,
        columns: columns
      };
    }

    // For echarts plugins, extract data for chart visualization
    if (childConfig.pluginId === 'echarts') {
      // Get the original data from the first data point's value
      const originalData = unifiedData.data[0]?.value || {};

      // For echarts, we need to structure the data based on the chart type
      // This is a simplified approach - in a real implementation, you'd want more sophisticated mapping
      const chartData = {
        ...originalData,
        // Add any additional processing needed for echarts
      };


      return chartData;
    }

    // For card plugins, return the full UnifiedDataSet so PluginDataTransformer can apply dataFormat
    // The PluginDataTransformer will extract the specific fields based on dataFormat configuration
    // This allows cards to use nested paths like "temperature.title", "temperature.value", etc.
    if (childConfig.pluginId === 'card') {
      // Return the full UnifiedDataSet - PluginDataTransformer will handle extraction based on dataFormat
      // This ensures dataFormat configuration (like nameField: "temperature.title") works correctly
      return unifiedData;
    }

    // For other plugins, return the raw data
    return unifiedData.data;
  }

  // Generate CSS from style object
  private generateStyleCSS(styleObj: any): string {
    if (!styleObj) return '';
    
    return Object.entries(styleObj)
      .map(([key, value]) => {
        // Convert camelCase to kebab-case
        const cssProperty = key.replace(/([A-Z])/g, '-$1').toLowerCase();
        return `${cssProperty}: ${value}`;
      })
      .join('; ');
  }

  // Generate background styles based on background type
  private generateBackgroundStyles(background: any): Record<string, any> {
    const styles: Record<string, any> = {};
    
    if (!background) return styles;
    
    // Ensure background extends into border area
    styles.backgroundOrigin = 'border-box';
    
    // Array to store multiple background layers (in order: color, pattern, gradient, image)
    const backgroundLayers: string[] = [];
    const backgroundSizes: string[] = [];
    const backgroundPositions: string[] = [];
    const backgroundRepeats: string[] = [];
    
    // 1. Solid color (bottom layer)
    if (background.color && (!background.type || background.type === 'solid')) {
      styles.backgroundColor = background.color;
    }
    
    // 2. Pattern (second layer)
    if (background.pattern) {
      const pattern = background.pattern;
      if (pattern.type === 'grid') {
        backgroundLayers.push(`linear-gradient(${pattern.color || 'rgba(255,255,255,0.1)'} 1px, transparent 1px), linear-gradient(90deg, ${pattern.color || 'rgba(255,255,255,0.1)'} 1px, transparent 1px)`);
        backgroundSizes.push(`${pattern.size || 30}px ${pattern.size || 30}px`);
        backgroundPositions.push('center');
        backgroundRepeats.push('repeat');
      } else if (pattern.type === 'dots') {
        backgroundLayers.push(`radial-gradient(circle, ${pattern.color || 'rgba(255,255,255,0.1)'} 1px, transparent 1px)`);
        backgroundSizes.push(`${pattern.size || 30}px ${pattern.size || 30}px`);
        backgroundPositions.push('center');
        backgroundRepeats.push('repeat');
      }
    }
    
    // 3. Gradient (third layer)
    if (background.gradient) {
      const gradient = background.gradient;
      const colors = gradient.colors.join(', ');
      if (gradient.type === 'linear') {
        const angle = gradient.angle || 0;
        backgroundLayers.push(`linear-gradient(${angle}deg, ${colors})`);
      } else {
        const position = gradient.position || 'center';
        backgroundLayers.push(`radial-gradient(${position}, ${colors})`);
      }
      backgroundSizes.push('100% 100%');
      backgroundPositions.push('center');
      backgroundRepeats.push('no-repeat');
    }
    
    // 4. Image (top layer)
    if (background.image && background.image.url) {
      // Handle image opacity by wrapping in a pseudo-element or using rgba
      // For now, we'll use the image opacity if specified, otherwise use default
      let imageUrl = background.image.url;
      
      // Validate image URL
      if (imageUrl && imageUrl.trim() !== '') {
        let isValidImage = true;
        
        if (imageUrl.startsWith('data:image')) {
        // Validate base64 data URL format
        const base64Match = imageUrl.match(/data:image\/[^;]+;base64,(.+)/);
        if (!base64Match || base64Match[1].length < 100) {
            isValidImage = false;
        }
      }
      
        if (isValidImage) {
      // Note: CSS doesn't support opacity on individual background layers directly
      // The image.opacity would need to be handled via a wrapper element or rgba conversion
      // For now, we'll use the top-level opacity which applies to the entire element
      backgroundLayers.push(`url(${imageUrl})`);
      
      // Use the size from config, with proper fallback
      // Valid CSS values: 'cover', 'contain', 'auto', or specific dimensions like '100% 100%'
      const imageSize = background.image.size || 'cover';
      backgroundSizes.push(imageSize);
      
      const imagePosition = background.image.position || 'center';
      backgroundPositions.push(imagePosition);
      
      const imageRepeat = background.image.repeat || 'no-repeat';
      backgroundRepeats.push(imageRepeat);
        }
      }
    }
    
    // Apply combined backgrounds
    if (backgroundLayers.length > 0) {
      styles.backgroundImage = backgroundLayers.join(', ');
      const finalBackgroundSize = backgroundSizes.join(', ');
      styles.backgroundSize = finalBackgroundSize;
      styles.backgroundPosition = backgroundPositions.join(', ');
      styles.backgroundRepeat = backgroundRepeats.join(', ');
    }
    
    // Apply opacity if specified at top level
    // Note: opacity applies to the entire element including content
    // For background-only opacity, we'd need to use rgba colors or a pseudo-element
    // For now, we'll apply it but it will affect the whole panel
    if (background.opacity !== undefined && background.opacity !== 1) {
      // Only apply opacity if it's not 1 (fully opaque)
      // This prevents unnecessary opacity application
      styles.opacity = background.opacity;
    }
    
    // Ensure background is visible by setting a fallback color if image fails
    if (background.image && !styles.backgroundColor) {
      // Set a semi-transparent dark background as fallback
      styles.backgroundColor = 'rgba(0, 0, 0, 0.1)';
    }
    
    return styles;
  }

}

