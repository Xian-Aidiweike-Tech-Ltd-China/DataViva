import { BasePresentationPlugin } from '../../BasePresentationPlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

// Import ECharts types
import type * as echarts from 'echarts';

// Import plugin modules
import { ECHARTS_PLUGIN_SCHEMA, validateEChartsConfig } from './schemas';
import { echartsDefaults } from '@/config/defaults/echarts-defaults';
import {
  convertConfigToOptions,
  setupEventHandlers,
  updateChartData,
  getDefaultTheme,
  getSupportedRenderers
} from './utils';
import { DataAdapterRegistry } from '@/core/data-adapters';
import type { EChartsPluginConfig } from './types';

/**
 * ECharts visualization plugin
 * 
 * Provides chart visualization capabilities using Apache ECharts.
 * Supports various chart types including line, bar, pie, scatter, and more.
 * 
 * @class EchartsPlugin
 * @extends BasePresentationPlugin
 * @example
 * ```typescript
 * const plugin = new EchartsPlugin();
 * await plugin.initialize();
 * await plugin.render(container, data, {
 *   type: 'bar',
 *   dataFormat: { xField: 'category', yField: 'value' }
 * });
 * ```
 */
export default class EchartsPlugin extends BasePresentationPlugin {
  /** Plugin metadata */
  readonly metadata: PluginMetadata = {
    id: 'echarts',
    name: 'ECharts Plugin',
    version: '1.0.0',
    type: 'chart' as PluginType,
    description: 'ECharts-based chart visualization plugin with organized structure',
    author: 'DataViva Team',
    capabilities: ['render', 'update', 'resize', 'interactive', 'export'],
    category: 'presentation',
    configSchema: ECHARTS_PLUGIN_SCHEMA
  };

  // Plugin state
  /** ECharts instance */
  private chart: echarts.ECharts | null = null;
  
  /** ECharts library reference */
  private echarts: typeof echarts | null = null;
  
  /** DOM container element */
  protected container: HTMLElement | undefined = undefined;
  
  /** Plugin configuration */
  private config: EChartsPluginConfig = {
    ...echartsDefaults,
    renderer: 'canvas' as const,
    options: echartsDefaults.options || {}
  } as EChartsPluginConfig;
  
  /** ResizeObserver for container size changes */
  private resizeObserver: ResizeObserver | null = null;
  
  /** Window resize handler */
  private resizeHandler: (() => void) | null = null;
  
  // isInitialized, isRendered, and isLoading are methods in base class, don't declare as properties

  constructor() {
    super();
  }

  /**
   * Show loading animation on the chart
   */
  private showLoadingAnimation(): void {
    if (!this.chart) return;
    
    this.markLoading();
    this.chart.showLoading({
      text: 'Loading Chart...',
      color: '#4299e1',
      textColor: '#e2e8f0',
      maskColor: 'rgba(26, 32, 44, 0.9)',
      zlevel: 0
    });
  }

  /**
   * Hide loading animation
   */
  private hideLoadingAnimation(): void {
    this.markNotLoading();
    if (this.chart) {
      this.chart.hideLoading();
    }
  }

  /**
   * Initialize the plugin with ECharts library
   * 
   * @param _context - Plugin context (not used)
   * @param config - Plugin configuration
   * @returns Promise that resolves when initialization is complete
   * @throws Error if ECharts library cannot be loaded
   */
  async initialize(_context?: any, config?: any): Promise<void> {
    this.config = { 
      ...echartsDefaults, 
      options: echartsDefaults.options || {},
      ...config 
    } as EChartsPluginConfig;
    
    // Dynamically import ECharts
    try {
      this.echarts = await import('echarts');
    } catch (error) {
      throw new Error('ECharts dependency not available');
    }
    
    this.markInitialized();
  }

  /**
   * Render the chart in the given container
   * 
   * @param container - DOM element to render the chart into
   * @param data - Data to display in the chart
   * @param config - Optional configuration override
   * @returns Promise that resolves when rendering is complete
   */
  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    if (!this.echarts) {
      throw new Error('ECharts not initialized');
    }
    
    if (!(container instanceof HTMLElement)) {
      throw new Error(`Container must be an HTMLElement, got: ${typeof container}`);
    }
    
    // Setup container with custom styles (simplified approach)
    this.setupContainer(container, {
      display: 'block', // Use block instead of flex to avoid conflicts
      minHeight: '0', // Critical: allow container to shrink in flex layouts
      minWidth: '0' // Critical: allow container to shrink in flex layouts
    });
    container.className = (container.className ? container.className + ' ' : '') + 'echarts-container';
    this.container = container;
    
    // Merge config with proper priority: Defaults < Theme < Dashboard JSON
    const mergedConfigWithDefaults = this.mergeEChartsConfig(config);
    this.setConfig({ ...this.getConfig(), ...mergedConfigWithDefaults });
    
    // Store data for later retrieval - but we'll use the data parameter directly during render
    // This ensures data is available via getData() for compatibility, but we prioritize the parameter
    if (data) {
      try {
      this.setData(data);
      } catch (err) {
        // If setData fails (e.g., type mismatch), still store it for processing
        this.currentData = data as any;
      }
    }

    try {
      const mergedConfig = this.getConfig();
      
      // Don't set explicit dimensions - let ECharts auto-size based on container
      // This ensures charts properly fill their containers, especially in panels
      this.chart = this.echarts.init(
          container,
        mergedConfig?.theme || this.config.theme,
        {
          renderer: mergedConfig?.renderer || this.config.renderer
          // Removed explicit width/height to allow auto-sizing
        }
      );
      
      // Force initial resize after a delay to ensure container has proper dimensions
      // This is critical for charts in panels where parent containers need time to calculate sizes
      const performInitialResize = () => {
        if (!this.chart || !container) return;
        
        const width = container.clientWidth || container.offsetWidth || container.getBoundingClientRect().width;
        const height = container.clientHeight || container.offsetHeight || container.getBoundingClientRect().height;
        
        if (width > 0 && height > 0) {
          this.chart.resize({ width, height });
          // Call resize again without parameters to ensure ECharts recalculates everything
          requestAnimationFrame(() => {
            if (this.chart) {
              this.chart.resize();
            }
          });
        } else {
          // Retry if dimensions are still invalid (up to 5 times = 500ms max)
          const retryCount = (performInitialResize as any).retryCount || 0;
          if (retryCount < 5) {
            (performInitialResize as any).retryCount = retryCount + 1;
            setTimeout(performInitialResize, 100);
          }
        }
      };
      
      // Use multiple requestAnimationFrame calls and setTimeout to ensure DOM has proper dimensions
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setTimeout(performInitialResize, 100);
        });
      });

      // Show loading animation after chart is initialized
      this.showLoadingAnimation();

      // Process data FIRST before building chart options to avoid showing "undefined"
      // IMPORTANT: Use the data parameter directly (don't rely on this.getData() which might not be set yet)
      // The data parameter is what was passed from PluginRenderer/RenderEngine
      const initialData = data || this.getData();
      let isUnifiedDataSet = false;
      
      // Build initial chart options structure
      let chartOptions: any;
      if (mergedConfigWithDefaults?.options) {
        chartOptions = { ...mergedConfigWithDefaults.options };
        // Handle empty title in options object
        if (chartOptions.title !== undefined) {
          if (typeof chartOptions.title === 'string' && chartOptions.title.trim() === '') {
            chartOptions.title = { show: false };
          } else if (typeof chartOptions.title === 'object' && (!chartOptions.title.text || chartOptions.title.text.trim() === '')) {
            chartOptions.title = { ...chartOptions.title, show: false };
          }
        }
      } else {
        chartOptions = convertConfigToOptions(mergedConfig);
      }
      
      // Also check if title is set at the top level of config and handle it
      if (mergedConfig?.title !== undefined && !chartOptions.title) {
        if (typeof mergedConfig.title === 'string' && mergedConfig.title.trim() === '') {
          chartOptions.title = { show: false };
        }
      }

      
      
      if (initialData) {
        // Check if this is UnifiedDataSet format (has data array, schema, and metadata)
        isUnifiedDataSet = initialData.data && 
                          Array.isArray(initialData.data) && 
                          initialData.schema && 
                          initialData.metadata &&
                          typeof initialData.id === 'string';
        
        if (isUnifiedDataSet) {
          
          
          // Process data and merge into chart options BEFORE setting option
          const chartType = mergedConfig?.chartType || 'bar';
          const adapter = DataAdapterRegistry.getAdapterForFormat(chartType);
          
          if (adapter) {
            const adapterOptions = {
              chartType: chartType,
              ...(mergedConfig?.dataFormat ? {
                xField: mergedConfig.dataFormat.xField,
                yField: mergedConfig.dataFormat.yField,
                nameField: mergedConfig.dataFormat.nameField,
                valueField: mergedConfig.dataFormat.valueField,
                ...mergedConfig.dataFormat
              } : {}),
              ...(mergedConfig?.dataMapping ? { dataMapping: mergedConfig.dataMapping } : {}),
              ...(mergedConfig?.validation ? { validation: mergedConfig.validation } : {}),
              ...(mergedConfig?.series ? { series: mergedConfig.series } : {})
            };
            
            const dataOptions = adapter.adapt(initialData, chartType, adapterOptions);
            // Merge data options into chart options BEFORE setting option
            chartOptions = { ...chartOptions, ...dataOptions };
            
            // Preserve title configuration from config if available (especially for empty titles)
            if (mergedConfig?.title !== undefined) {
              if (typeof mergedConfig.title === 'string' && mergedConfig.title.trim() === '') {
                chartOptions.title = { show: false };
              } else if (typeof mergedConfig.title === 'string' && mergedConfig.title.trim() !== '') {
                chartOptions.title = {
                  text: mergedConfig.title,
                  left: 'center',
                  ...chartOptions.title // Merge with any existing title settings
                };
              } else if (typeof mergedConfig.title === 'object') {
                chartOptions.title = {
                  ...chartOptions.title, // Keep any title settings from adapter
                  ...mergedConfig.title // Override with user's title config
                };
              }
            } else if (chartOptions.title && typeof chartOptions.title === 'string' && chartOptions.title.trim() === '') {
              // Handle empty title from adapter
              chartOptions.title = { show: false };
            }
            
            // Preserve grid configuration from config if available
            // This is critical because adapters may create default grid settings that override user config
            if (mergedConfig?.grid) {
              chartOptions.grid = {
                ...chartOptions.grid, // Keep any grid settings from adapter
                ...mergedConfig.grid // Override with user's grid config (takes priority)
              };
            }
            
            // Preserve legend configuration from config if available
            // This ensures legends are shown even when adapters don't include them
            if (mergedConfig?.legend) {
              chartOptions.legend = {
                ...chartOptions.legend, // Keep any legend settings from adapter
                ...mergedConfig.legend, // Override with user's legend config (takes priority)
                show: mergedConfig.legend.show !== false // Ensure show is true unless explicitly false
              };
            } else if (mergedConfig?.series && mergedConfig.series.length > 1 && !chartOptions.legend) {
              // Auto-create legend if multiple series but no legend config
              chartOptions.legend = {
                show: true,
                data: mergedConfig.series.map((s: any) => s.name || 'Series')
              };
            }
            
          } else {
            // Fallback: updateChartData will be called after setOption
          }
        } else {
          // Try to detect if it's a UnifiedDataResponse with nested data
          if (initialData.data && Array.isArray(initialData.data) && initialData.data.length > 0) {
            
            const firstItem = initialData.data[0];
            // Check if it's UnifiedDataPoint format
            if (firstItem && (firstItem.id || firstItem.value !== undefined)) {
              
              // This might be UnifiedDataPoint array - try to wrap it in UnifiedDataSet
              const unifiedDataSet = {
                id: initialData.id || 'chart-data',
                name: initialData.name || 'Chart Data',
                type: initialData.type || 'tabular',
                data: initialData.data,
                schema: initialData.schema || { fields: [] },
                metadata: initialData.metadata || { source: 'unknown', lastUpdated: Date.now(), version: '1.0.0' }
              };
              updateChartData(this.chart, unifiedDataSet, mergedConfig);
              
            } else {
              
              // Plain array - extract values
              const extractedData = initialData.data.map((item: any) => {
                if (typeof item === 'object' && item !== null) {
                  return item.value !== undefined ? item.value : item;
                }
                return item;
              });
              updateChartData(this.chart, extractedData, mergedConfig);
            }
          } else {
            // Fallback: pass data as-is
            
            updateChartData(this.chart, initialData, mergedConfig);
          }
        }
      } else {
        // Only warn if a data source is configured but no data was provided
        // This avoids false warnings for plugins that will receive data asynchronously
        // Data will be available via updates if data source is configured
        
        // Ensure chartOptions doesn't contain any undefined values that could render as "undefined" text
        // Set empty series/data to show an empty chart instead of "undefined"
        if (!chartOptions.series) {
          chartOptions.series = [{ type: 'bar', data: [] }];
        }
        if (!chartOptions.xAxis) {
          chartOptions.xAxis = { type: 'category', data: [] };
        }
        if (!chartOptions.yAxis) {
          chartOptions.yAxis = { type: 'value' };
        }
      }
      
      
      // Clean chartOptions to remove any undefined values that might render as "undefined" text
      const cleanOptions = JSON.parse(JSON.stringify(chartOptions)); // Removes undefined values
      
      // CRITICAL: Enable smooth animation for initial render by default
      // ECharts supports animationDuration and animationEasing as top-level options
      // Only override if animation is explicitly disabled in config
      if (mergedConfig?.animation !== false) {
        // Set global animation configuration using top-level properties
        const animationDuration = mergedConfig?.animation?.duration ?? mergedConfig?.animationDuration ?? 1000; // Slightly longer for initial render
        const animationEasing = mergedConfig?.animation?.easing ?? mergedConfig?.animationEasing ?? 'cubicOut';
        
        // Use ECharts top-level animation properties
        cleanOptions.animationDuration = animationDuration;
        cleanOptions.animationEasing = animationEasing;
        
        // Also support nested animation object format for compatibility
        if (mergedConfig?.animation && typeof mergedConfig.animation === 'object') {
          cleanOptions.animation = {
            duration: animationDuration,
            easing: animationEasing,
            delay: mergedConfig.animation.delay ?? 0
          };
        }
      } else {
        // Explicitly disable animation if config says so
        cleanOptions.animationDuration = 0;
        cleanOptions.animation = false;
      }
      
      // Set chart options with data (if processed) - this will render the chart with data immediately
      // Use notMerge: false to ensure grid is properly set (not merged with existing)
      this.chart.setOption(cleanOptions, false);
      
      // Resize chart after setting options to ensure proper layout
      // Use multiple resize calls to ensure ECharts properly recalculates grid percentages
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setTimeout(() => {
            if (this.chart && container) {
              const width = container.clientWidth || container.offsetWidth || container.getBoundingClientRect().width;
              const height = container.clientHeight || container.offsetHeight || container.getBoundingClientRect().height;
              if (width > 0 && height > 0) {
                // First resize with explicit dimensions
                this.chart.resize({ width, height });
                // Then call resize again without parameters to force ECharts to recalculate grid
                requestAnimationFrame(() => {
                  if (this.chart) {
                    this.chart.resize();
                    // One more resize to ensure grid percentages are properly applied
                    requestAnimationFrame(() => {
                      if (this.chart) {
                        this.chart.resize();
                      }
                    });
                  }
                });
              } else {
                this.chart.resize();
              }
            }
          }, 100); // Increased delay to ensure all layout calculations are complete
        });
      });
      
      // If data was UnifiedDataSet but adapter wasn't used, use updateChartData as fallback
      if (initialData && isUnifiedDataSet) {
        const chartType = mergedConfig?.chartType || 'bar';
        const adapter = DataAdapterRegistry.getAdapterForFormat(chartType);
        if (!adapter) {
          updateChartData(this.chart, initialData, mergedConfig);
        }
      }
      
      this.setupEventHandlers(config?.events || mergedConfig?.events);
      
      // Always set up resize handler for window and container resize
      // This ensures charts resize properly when window or container size changes
      this.setupResizeHandler();
      
      // Hide loading animation when chart rendering is finished
      this.chart.on('finished', () => {
        this.hideLoadingAnimation();
        this.markRendered();
      });
      
      // Hide loading animation immediately after data processing
      // Don't wait for 'finished' event if we've already processed data
      if (initialData) {
        // Small delay to ensure chart has time to render the data
        setTimeout(() => {
          this.hideLoadingAnimation();
          this.markRendered();
        }, 100);
      }
      
      // Fallback: hide loading animation after a short delay if finished event doesn't fire
      setTimeout(() => {
        if (this.isLoading()) {
          this.hideLoadingAnimation();
          this.markRendered();
        }
      }, 1000);
    } catch (error) {
      this.hideLoadingAnimation();
      throw error;
    }
  }

  async update(data: any, config?: any): Promise<void> {
    if (!this.chart) return;
    
    // Only update config if explicitly provided - preserve existing styling during data-only refreshes (simplified approach)
    let mergedConfigWithDefaults: any = null;
    if (!this.shouldPreserveConfig(config)) {
      // Merge config with proper priority: Defaults < Theme < Dashboard JSON
      mergedConfigWithDefaults = this.mergeEChartsConfig(config);
      this.setConfig({ ...this.getConfig(), ...mergedConfigWithDefaults });
    }
    
    if (data) {
      this.setData(data);
    }
    
    try {
      // No loading animation for updates - only show during initial render
      
      // Only process config-based updates if config was provided
      const currentConfig = this.getConfig();
      
      if (mergedConfigWithDefaults?.options) {
        const notMerge = mergedConfigWithDefaults.notMerge !== undefined ? mergedConfigWithDefaults.notMerge : true;
        const lazyUpdate = mergedConfigWithDefaults.lazyUpdate !== undefined ? mergedConfigWithDefaults.lazyUpdate : false;

        this.chart.setOption(mergedConfigWithDefaults.options, notMerge, lazyUpdate);
      } else if (mergedConfigWithDefaults) {
        // Only update chart options if config was provided
        const chartOptions = convertConfigToOptions(currentConfig);
        
        // Get existing grid to preserve it if config doesn't have one
        const existingOptions = this.chart.getOption();
        const existingGrid = (existingOptions.grid as any) || {};
        
        // Preserve existing grid if config doesn't explicitly provide one
        if (!currentConfig.grid && existingGrid && Object.keys(existingGrid).length > 0) {
          chartOptions.grid = existingGrid;
        }
        
        // Preserve legend configuration from config if available
        const existingLegend = (existingOptions.legend as any);
        if (currentConfig.legend) {
          chartOptions.legend = {
            ...existingLegend, // Preserve existing legend settings
            ...chartOptions.legend, // Keep any legend from convertConfigToOptions
            ...currentConfig.legend, // Override with user's legend config (takes priority)
            show: currentConfig.legend.show !== false // Ensure show is true unless explicitly false
          };
        } else if (existingLegend && existingLegend.show !== false) {
          // Preserve existing legend if config doesn't explicitly provide one
          chartOptions.legend = {
            ...existingLegend,
            ...chartOptions.legend // Merge but existing takes priority
          };
        }
        
        // Use merge mode to preserve existing series types during updates
        // Grid and legend are included in chartOptions so they will be merged properly
        // CRITICAL: Use merge mode (false) to prevent full re-render and blinking
        this.chart.setOption(chartOptions, false);
      }
      // If no config provided, skip chart option updates (preserve existing styling)

      // Use data parameter if provided, otherwise fall back to config.data
      const chartData = data || (mergedConfigWithDefaults?.data);
      if (chartData) {
        // CRITICAL: For data updates, only update the series data, not the entire chart
        // This ensures smooth animation instead of full re-render
        const currentConfig = this.getConfig();
        
        // Check if this is UnifiedDataSet format
        if (chartData.data && Array.isArray(chartData.data) && chartData.schema && chartData.metadata) {
          updateChartData(this.chart, chartData, currentConfig);
        } else {
          // Extract data from unified format if needed
          let extractedData = chartData;
          if (chartData.data && Array.isArray(chartData.data) && chartData.data.length > 0) {
            // This is unified data format, extract the actual data
            extractedData = chartData.data[0].value;
          }
          
          updateChartData(this.chart, extractedData, currentConfig);
        }
      }

      // CRITICAL: Do NOT call resize() on data-only updates - it can cause re-render and blinking
      // Only resize if config was explicitly provided (layout changes)
      // For data-only updates (no config), skip resize to prevent blinking
      if (mergedConfigWithDefaults && mergedConfigWithDefaults?.resize !== false && config !== undefined) {
        this.chart.resize();
      }

    } catch (error) {
      console.error('Failed to update ECharts chart:', error);
      throw error;
    }
  }

  /**
   * Resize the chart to match container dimensions
   * Called by RenderEngine or when container/window size changes
   */
  resize(): void {
    if (!this.chart || !this.container) {
      return;
    }
    
    try {
      // Get container dimensions using multiple methods for reliability
      const width = this.container.clientWidth || this.container.offsetWidth || this.container.getBoundingClientRect().width;
      const height = this.container.clientHeight || this.container.offsetHeight || this.container.getBoundingClientRect().height;
      
      // Only resize if we have valid dimensions
      if (width > 0 && height > 0) {
        // First resize with explicit dimensions
        this.chart.resize({ width, height });
        // Then call resize again without parameters to ensure ECharts recalculates grid and layout
        // This is important because grid percentages need to be recalculated based on the new size
        requestAnimationFrame(() => {
          if (this.chart) {
            this.chart.resize();
          }
        });
      } else {
        // Try to resize without explicit dimensions - ECharts will use container size
        this.chart.resize();
      }
    } catch (error) {
      // Fallback: let ECharts auto-detect size
      try {
        this.chart.resize();
      } catch (fallbackError) {
        // Fallback resize failed, ignore
      }
    }
  }

  async destroy(): Promise<void> {
    if (this.chart) {
      this.chart.dispose();
      this.chart = null;
    }
    
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }

    this.container = undefined;
    // Lifecycle state is managed by base class
    
  }

  setTheme(theme: string | object): void {
    // Store theme object for use in mergeEChartsConfig
    // This is critical for applying theme.commonStyles.echarts configuration
    this.theme = theme;
    
    // Also apply ECharts theme if chart is already initialized
    if (this.chart && this.echarts) {
      if (typeof theme === 'string') {
        this.chart.setOption({ theme: theme });
      } else if (typeof theme === 'object' && theme !== null) {
        // If theme is an object, it might contain ECharts theme name
        // Check if it has a theme property or use it directly
        const echartsThemeName = (theme as any).theme || (theme as any).name || 'default';
        this.chart.setOption({ theme: echartsThemeName });
      }
    }
  }

  getContainer(): HTMLElement | null {
    return this.container || null;
  }

  async refresh(): Promise<void> {
    if (this.chart && this.container) {
      this.chart.resize();
    }
  }

  validateConfig(config: any): boolean {
    const result = validateEChartsConfig(config);
    return result.isValid;
  }

  // Private methods
  private setupEventHandlers(events: Record<string, string>): void {
    if (!this.chart || !events) return;
    
    setupEventHandlers(this.chart, events, (eventName: string, data: any) => {
      this.emit(eventName, data);
    });
  }

  /**
   * Deep merge objects (helper method for ECharts config merging)
   * 
   * @param target - Target object (base)
   * @param source - Source object (overrides)
   * @returns Deeply merged object
   * @private
   */
  private deepMergeEChartsObjects(target: any, source: any): any {
    if (!source || typeof source !== 'object' || Array.isArray(source)) {
      return source;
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
          result[key] = this.deepMergeEChartsObjects(target[key], source[key]);
        } else {
          // Override with source value
          result[key] = source[key];
        }
      }
    });
    
    return result;
  }

  /**
   * Merge ECharts configuration with proper priority:
   * 1. Default values (echartsDefaults) - lowest priority
   * 2. Built-in theme (theme.commonStyles.echarts) - medium priority
   * 3. Dashboard JSON schema (config) - highest priority
   * 
   * This ensures that dashboard JSON schema overrides built-in theme and default values,
   * and built-in theme overrides default values.
   * 
   * IMPORTANT: Dashboard JSON config can have ECharts options at two levels:
   * - Top level: xAxis, yAxis, grid, series, legend, etc. (simplified format)
   * - In options: config.options.xAxis, config.options.yAxis, etc. (full ECharts format)
   * 
   * Both formats are supported and will be merged correctly with theme options.
   * 
   * @param config - Dashboard JSON schema configuration (highest priority)
   * @returns Merged configuration with proper priority applied
   * @protected
   */
  protected mergeEChartsConfig(config?: any): any {
    // Step 1: Start with default values (lowest priority)
    const merged: any = {
      ...echartsDefaults,
      options: echartsDefaults.options ? { ...echartsDefaults.options } : {}
    };
    
    // Step 2: Merge with built-in theme (medium priority)
    // Theme overrides defaults
    if (this.theme && typeof this.theme === 'object' && 'commonStyles' in this.theme) {
      const themeECharts = (this.theme as any).commonStyles?.echarts;
      if (themeECharts && typeof themeECharts === 'object') {
        // Merge theme properties
        Object.keys(themeECharts).forEach(key => {
          if (key === 'options' && typeof themeECharts[key] === 'object' && typeof merged[key] === 'object') {
            // Deep merge options: theme options override defaults
            merged[key] = this.deepMergeEChartsObjects(merged[key], themeECharts[key]);
          } else if (themeECharts[key] !== undefined) {
            // Simple override for other properties: theme overrides defaults
            merged[key] = themeECharts[key];
          }
        });
      }
    }
    
    // Step 3: Merge with dashboard JSON schema (highest priority)
    // Dashboard config overrides both theme and defaults
    if (config && typeof config === 'object') {
      // List of ECharts option keys that can be at top level of config
      // These need to be merged into options object
      // Reference: https://echarts.apache.org/en/option.html
      // This list includes ALL ECharts top-level options to ensure complete support
      const echartsOptionKeys = [
        // Component options (坐标轴、组件)
        'title', 'tooltip', 'legend', 'grid', 'xAxis', 'yAxis', 'series',
        'polar', 'radiusAxis', 'angleAxis', // Polar coordinate system (极坐标系)
        'radar', // Radar coordinate system (雷达图坐标系)
        'dataZoom', 'visualMap', 'toolbox', 'timeline', 'graphic',
        'brush', 'geo', // Geographic coordinate system (地理坐标系)
        'parallel', 'parallelAxis', // Parallel coordinate system (平行坐标系)
        'singleAxis', // Single axis (单轴)
        'calendar', // Calendar coordinate system (日历坐标系)
        'axisPointer', // Axis pointer (坐标轴指示器)
        'dataset', // Dataset (数据集) - IMPORTANT for data-driven charts
        
        // Series types (图表类型 - 这些通常只在 series 中使用，但为了完整性也列出)
        'graph', 'gauge', 'funnel', 'sankey', 'tree', 'treemap', 'sunburst',
        'themeRiver', 'candlestick', 'boxplot', 'heatmap', 'lines', 'effectScatter',
        'pictorialBar', 'bar3D', 'line3D', 'scatter3D', 'map', 'map3D',
        'globe', // 3D globe
        
        // Global options (全局配置)
        'color', 'backgroundColor', 'textStyle', 
        'animation', 'animationThreshold', 'animationDuration', 'animationEasing', 
        'animationDelay', 'animationDurationUpdate', 'animationEasingUpdate', 
        'animationDelayUpdate', 'stateAnimation', 'blendMode',
        'hoverLayerThreshold', 'useUTC', 
        'media', // Media query (媒体查询)
        'aria', // Accessibility (无障碍)
        'darkMode', // Dark mode support
        'optionToContent', 'contentToOption', // Custom tooltip/content
        'progressive', 'progressiveThreshold', 'progressiveChunkMode' // Progressive rendering
      ];
      
      // Separate config into:
      // 1. ECharts options at top level (need to merge into options)
      // 2. config.options (already in options format)
      // 3. Plugin-level properties (theme, renderer, responsive, etc.)
      const topLevelOptions: any = {};
      const pluginLevelProperties: any = {};
      
      Object.keys(config).forEach(key => {
        if (key === 'options') {
          // config.options - already in options format, will be merged separately
          // Do nothing here, will handle below
        } else if (echartsOptionKeys.includes(key)) {
          // ECharts option at top level - collect for merging into options
          topLevelOptions[key] = config[key];
        } else {
          // Plugin-level property (theme, renderer, responsive, etc.)
          pluginLevelProperties[key] = config[key];
        }
      });
      
      // Merge top-level ECharts options into merged.options
      // These override theme options (dashboard config has highest priority)
      if (Object.keys(topLevelOptions).length > 0) {
        merged.options = this.deepMergeEChartsObjects(merged.options, topLevelOptions);
      }
      
      // Merge config.options if it exists
      // This also overrides theme options (dashboard config has highest priority)
      if (config.options && typeof config.options === 'object') {
        merged.options = this.deepMergeEChartsObjects(merged.options, config.options);
      }
      
      // Merge plugin-level properties (simple override)
      Object.keys(pluginLevelProperties).forEach(key => {
        if (pluginLevelProperties[key] !== undefined) {
          merged[key] = pluginLevelProperties[key];
        }
      });
    }
    
    return merged;
  }

  // NOTE: mergeWithDataSourceDefaults is now handled by BasePresentationPlugin.mergeConfig()
  // This method is kept for backward compatibility but delegates to the base class
  // Developers should use this.mergeEChartsConfig() instead for ECharts-specific merging
  // @ts-ignore - Method kept for backward compatibility
  private mergeWithDataSourceDefaults(_pluginConfig: any): any {
    // Delegate to base class helper
    return this.mergeConfig(_pluginConfig);
  }

  /**
   * Set up resize handlers for both window resize and container size changes
   * This ensures the chart automatically resizes when:
   * - Browser window is resized
   * - Container element size changes (via ResizeObserver)
   */
  private setupResizeHandler(): void {
    // Clean up existing handlers
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }
    
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }

    // Don't set up handlers if chart or container not ready
    if (!this.chart || !this.container) {
      return;
    }

    // Create a debounced resize handler to avoid excessive resize calls
    let resizeTimeout: number | null = null;
    const debouncedResize = () => {
      if (resizeTimeout) {
        clearTimeout(resizeTimeout);
      }
      resizeTimeout = window.setTimeout(() => {
        this.resize();
      }, 150); // Debounce for 150ms
    };

    // Set up window resize listener
    this.resizeHandler = debouncedResize;
    window.addEventListener('resize', this.resizeHandler);

    // Set up ResizeObserver for container size changes (more accurate than window resize)
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver((entries) => {
        // Only resize if container dimensions actually changed
        for (const entry of entries) {
          const { width, height } = entry.contentRect;
          if (width > 0 && height > 0) {
            debouncedResize();
            break;
          }
        }
      });
      
      if (this.container) {
      this.resizeObserver.observe(this.container);
      }
    }
    
  }

  // Getters for plugin state
  get isChartInitialized(): boolean {
    return this.isInitialized();
  }

  get isChartRendered(): boolean {
    return this.isRendered();
  }

  get chartInstance(): echarts.ECharts | null {
    return this.chart;
  }

  get supportedRenderers(): string[] {
    return getSupportedRenderers();
  }

  get defaultTheme(): string {
    return getDefaultTheme();
  }
}