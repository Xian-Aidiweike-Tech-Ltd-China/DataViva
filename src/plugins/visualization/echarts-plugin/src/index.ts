import { BaseVisualizationPlugin } from '../../BaseVisualizationPlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

// Import ECharts types
import type * as echarts from 'echarts';

// Import plugin modules
import { ECHARTS_PLUGIN_SCHEMA, validateEChartsConfig, DEFAULT_ECHARTS_CONFIG } from './schemas';
import {
  convertConfigToOptions,
  setupEventHandlers,
  updateChartData,
  getDefaultTheme,
  getSupportedRenderers,
  calculateOptimalDimensions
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
 * @extends BaseVisualizationPlugin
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
export default class EchartsPlugin extends BaseVisualizationPlugin {
  /** Plugin metadata */
  readonly metadata: PluginMetadata = {
    id: 'echarts',
    name: 'ECharts Plugin',
    version: '1.0.0',
    type: 'chart' as PluginType,
    description: 'ECharts-based chart visualization plugin with organized structure',
    author: 'Visualization Platform Team',
    capabilities: ['render', 'update', 'resize', 'interactive', 'export'],
    category: 'visualization',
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
    ...DEFAULT_ECHARTS_CONFIG,
    renderer: 'canvas' as const
  };
  
  /** ResizeObserver for container size changes */
  private resizeObserver: ResizeObserver | null = null;
  
  /** Window resize handler */
  private resizeHandler: (() => void) | null = null;
  
  /** Initialization state */
  private isInitialized: boolean = false;
  
  /** Rendering state */
  private isRendered: boolean = false;
  
  /** Loading state */
  private isLoading: boolean = false;

  constructor() {
    super();
  }

  /**
   * Show loading animation on the chart
   */
  private showLoadingAnimation(): void {
    if (!this.chart) return;
    
    this.isLoading = true;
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
    this.isLoading = false;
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
    this.config = { ...DEFAULT_ECHARTS_CONFIG, ...config };
    
    // Dynamically import ECharts
    try {
      this.echarts = await import('echarts');
    } catch (error) {
      console.error('[EChartsPlugin] Failed to load ECharts:', error);
      throw new Error('ECharts dependency not available');
    }
    
    this.isInitialized = true;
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
    
    this.container = container;
    
    // Merge config with data source defaults
    const mergedConfigWithDefaults = this.mergeWithDataSourceDefaults(config || {});
    this.setConfig({ ...this.getConfig(), ...mergedConfigWithDefaults });
    
    // Store data for later retrieval - but we'll use the data parameter directly during render
    // This ensures data is available via getData() for compatibility, but we prioritize the parameter
    if (data) {
      try {
      this.setData(data);
      } catch (err) {
        // If setData fails (e.g., type mismatch), still store it for processing
        console.warn('[EChartsPlugin] setData failed, but will process data parameter directly:', err);
        this.currentData = data as any;
      }
    }
    
    // Set container dimensions
    container.style.width = '100%';
    container.style.height = '100%';
    
    // Check if min-height/min-width are already set (e.g., by PanelPlugin for adaptive height)
    // Only set defaults if not already set - this allows parent containers to control sizing
    const computedStyle = window.getComputedStyle(container);
    const hasMinHeight = container.style.minHeight || 
                         (computedStyle.minHeight && computedStyle.minHeight !== 'auto' && computedStyle.minHeight !== '0px');
    const hasMinWidth = container.style.minWidth || 
                        (computedStyle.minWidth && computedStyle.minWidth !== 'auto' && computedStyle.minWidth !== '0px');
    
    // Only set default minimums if parent hasn't already set them
    // This is especially important for panel children which set min-height: 0 for adaptive behavior
    if (!hasMinHeight) {
      container.style.minHeight = '200px'; // Default minimum for standalone charts
    }
    if (!hasMinWidth) {
      container.style.minWidth = '200px'; // Default minimum for standalone charts
    }

    try {
      const mergedConfig = this.getConfig();
      
      // Calculate optimal dimensions
      const dimensions = calculateOptimalDimensions(container);
      
      this.chart = this.echarts.init(
          container,
        mergedConfig?.theme || this.config.theme,
        {
          renderer: mergedConfig?.renderer || this.config.renderer,
          width: dimensions.width,
          height: dimensions.height
        }
      );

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
      } else {
        chartOptions = convertConfigToOptions(mergedConfig);
      }

      console.log('[EChartsPlugin] ===== INITIAL RENDER DATA PROCESSING =====');
      console.log('[EChartsPlugin] Data parameter:', data);
      console.log('[EChartsPlugin] this.getData():', this.getData());
      console.log('[EChartsPlugin] Using initialData:', initialData);
      console.log('[EChartsPlugin] Config:', mergedConfig);
      
      if (initialData) {
        // Check if this is UnifiedDataSet format (has data array, schema, and metadata)
        isUnifiedDataSet = initialData.data && 
                          Array.isArray(initialData.data) && 
                          initialData.schema && 
                          initialData.metadata &&
                          typeof initialData.id === 'string';
        
        if (isUnifiedDataSet) {
          console.log('[EChartsPlugin] Detected UnifiedDataSet format');
          console.log('[EChartsPlugin] UnifiedDataSet structure:', {
            id: initialData.id,
            name: initialData.name,
            type: initialData.type,
            dataLength: initialData.data.length,
            schemaFields: initialData.schema.fields?.length || 0
          });
          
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
            console.log('[EChartsPlugin] Chart options merged with data from adapter');
          } else {
            // Fallback: updateChartData will be called after setOption
            console.warn('[EChartsPlugin] No adapter found, will use updateChartData after setOption');
          }
        } else {
          // Try to detect if it's a UnifiedDataResponse with nested data
          if (initialData.data && Array.isArray(initialData.data) && initialData.data.length > 0) {
            console.log('[EChartsPlugin] Detected array data, checking UnifiedDataPoint format');
            const firstItem = initialData.data[0];
            // Check if it's UnifiedDataPoint format
            if (firstItem && (firstItem.id || firstItem.value !== undefined)) {
              console.log('[EChartsPlugin] Extracting from UnifiedDataPoint array format');
              // This might be UnifiedDataPoint array - try to wrap it in UnifiedDataSet
              const unifiedDataSet = {
                id: initialData.id || 'chart-data',
                name: initialData.name || 'Chart Data',
                type: initialData.type || 'tabular',
                data: initialData.data,
                schema: initialData.schema || { fields: [] },
                metadata: initialData.metadata || { source: 'unknown', lastUpdated: Date.now(), version: '1.0.0' }
              };
              console.log('[EChartsPlugin] Wrapped as UnifiedDataSet:', unifiedDataSet);
              updateChartData(this.chart, unifiedDataSet, mergedConfig);
              console.log('[EChartsPlugin] Chart data updated with wrapped UnifiedDataSet');
            } else {
              console.log('[EChartsPlugin] Plain array format, extracting values');
              // Plain array - extract values
              const extractedData = initialData.data.map((item: any) => {
                if (typeof item === 'object' && item !== null) {
                  return item.value !== undefined ? item.value : item;
                }
                return item;
              });
              console.log('[EChartsPlugin] Extracted data:', extractedData);
              updateChartData(this.chart, extractedData, mergedConfig);
            }
          } else {
            // Fallback: pass data as-is
            console.log('[EChartsPlugin] Using data as-is (fallback)');
            updateChartData(this.chart, initialData, mergedConfig);
          }
        }
      } else {
        console.warn('[EChartsPlugin] ⚠️ No initial data available during render!');
        console.warn('[EChartsPlugin] Data parameter was:', data);
        console.warn('[EChartsPlugin] this.getData() returned:', this.getData());
        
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
      console.log('[EChartsPlugin] ===== END INITIAL RENDER DATA PROCESSING =====');
      
      // Clean chartOptions to remove any undefined values that might render as "undefined" text
      const cleanOptions = JSON.parse(JSON.stringify(chartOptions)); // Removes undefined values
      
      // Set chart options with data (if processed) - this will render the chart with data immediately
      this.chart.setOption(cleanOptions);
      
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
        console.log('[EChartsPlugin] Chart finished rendering event fired');
        this.hideLoadingAnimation();
        this.isRendered = true;
      });
      
      // Hide loading animation immediately after data processing
      // Don't wait for 'finished' event if we've already processed data
      if (initialData) {
        // Small delay to ensure chart has time to render the data
        setTimeout(() => {
          console.log('[EChartsPlugin] Hiding loading animation after data processing');
          this.hideLoadingAnimation();
          this.isRendered = true;
        }, 100);
      }
      
      // Fallback: hide loading animation after a short delay if finished event doesn't fire
      setTimeout(() => {
        if (this.isLoading) {
          console.log('[EChartsPlugin] Fallback: hiding loading animation after timeout');
          this.hideLoadingAnimation();
          this.isRendered = true;
        }
      }, 1000);
    } catch (error) {
      console.error('Failed to render ECharts chart:', error);
      this.hideLoadingAnimation();
      throw error;
    }
  }

  async update(data: any, config?: any): Promise<void> {
    if (!this.chart) return;
    
    // Merge config with data source defaults
    const mergedConfigWithDefaults = this.mergeWithDataSourceDefaults(config || {});
    this.setConfig({ ...this.getConfig(), ...mergedConfigWithDefaults });
    
    if (data) {
      this.setData(data);
    }
    
    try {
      // No loading animation for updates - only show during initial render
      
      if (mergedConfigWithDefaults?.options) {
        const notMerge = mergedConfigWithDefaults.notMerge !== undefined ? mergedConfigWithDefaults.notMerge : true;
        const lazyUpdate = mergedConfigWithDefaults.lazyUpdate !== undefined ? mergedConfigWithDefaults.lazyUpdate : false;

        this.chart.setOption(mergedConfigWithDefaults.options, notMerge, lazyUpdate);
      } else {
        const currentConfig = this.getConfig();
        const chartOptions = convertConfigToOptions(currentConfig);
        this.chart.setOption(chartOptions);
      }

      // Use data parameter if provided, otherwise fall back to config.data
      const chartData = data || mergedConfigWithDefaults?.data;
      if (chartData) {
        
        // Check if this is UnifiedDataSet format
        if (chartData.data && Array.isArray(chartData.data) && chartData.schema && chartData.metadata) {
          const currentConfig = this.getConfig();
          updateChartData(this.chart, chartData, currentConfig);
        } else {
          // Extract data from unified format if needed
          let extractedData = chartData;
          if (chartData.data && Array.isArray(chartData.data) && chartData.data.length > 0) {
            // This is unified data format, extract the actual data
            extractedData = chartData.data[0].value;
          }
          
          const currentConfig = this.getConfig();
          updateChartData(this.chart, extractedData, currentConfig);
        }
      } else {
      }

      if (mergedConfigWithDefaults?.resize !== false) {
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
      console.warn('[EChartsPlugin] Cannot resize: chart or container not available');
      return;
    }
    
    try {
      // Get container dimensions using multiple methods for reliability
      const width = this.container.clientWidth || this.container.offsetWidth || this.container.getBoundingClientRect().width;
      const height = this.container.clientHeight || this.container.offsetHeight || this.container.getBoundingClientRect().height;
      
      // Only resize if we have valid dimensions
      if (width > 0 && height > 0) {
        console.log(`[EChartsPlugin] Resizing chart to ${width}x${height}`);
                this.chart.resize({ width, height });
      } else {
        console.warn(`[EChartsPlugin] Invalid container dimensions: ${width}x${height}, skipping resize`);
        // Try to resize without explicit dimensions - ECharts will use container size
        this.chart.resize();
      }
    } catch (error) {
      console.error('[EChartsPlugin] Error during resize:', error);
      // Fallback: let ECharts auto-detect size
      try {
        this.chart.resize();
      } catch (fallbackError) {
        console.error('[EChartsPlugin] Fallback resize also failed:', fallbackError);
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
    this.isRendered = false;
    this.isInitialized = false;
    
  }

  setTheme(theme: string | object): void {
    if (this.chart && this.echarts) {
      if (typeof theme === 'string') {
        this.chart.setOption({ theme: theme });
      } else if (typeof theme === 'object') {
        this.chart.setOption({ theme: theme });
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
   * Merge plugin config with data source defaults
   * Data source dataMapping acts as defaults that can be overridden by plugin config
   */
  private mergeWithDataSourceDefaults(pluginConfig: any): any {
    const merged = { ...pluginConfig };
    
    // Check if config has dataSource information
    const dataSourceConfig = pluginConfig.dataSource || pluginConfig.dataSourceConfig;
    
    if (dataSourceConfig && typeof dataSourceConfig === 'object') {
      const dataSourceMapping = dataSourceConfig.dataMapping;
      
      // Merge dataFormat from data source as defaults
      if (dataSourceMapping && !merged.dataFormat) {
        merged.dataFormat = {
          xField: dataSourceMapping.xField,
          yField: dataSourceMapping.yField,
          nameField: dataSourceMapping.nameField,
          valueField: dataSourceMapping.valueField,
        };
      }
      
      // If plugin config has partial dataFormat, merge with data source defaults
      // Plugin config takes priority, but data source fills in missing fields
      if (dataSourceMapping && merged.dataFormat) {
        merged.dataFormat = {
          ...merged.dataFormat,
          xField: merged.dataFormat.xField || dataSourceMapping.xField,
          yField: merged.dataFormat.yField || dataSourceMapping.yField,
          nameField: merged.dataFormat.nameField || dataSourceMapping.nameField,
          valueField: merged.dataFormat.valueField || dataSourceMapping.valueField,
        };
      }
      
      // Also preserve other fields from data source mapping
      if (dataSourceMapping) {
        Object.keys(dataSourceMapping).forEach(key => {
          if (key !== 'xField' && key !== 'yField' && key !== 'nameField' && key !== 'valueField') {
            if (!merged.dataFormat) {
              merged.dataFormat = {};
            }
            if (!(key in merged.dataFormat)) {
              merged.dataFormat[key] = dataSourceMapping[key];
            }
          }
        });
      }
    }
    
    return merged;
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
      console.warn('[EChartsPlugin] Cannot setup resize handler: chart or container not ready');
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
        console.log('[EChartsPlugin] ResizeObserver set up for container');
      }
    } else {
      console.warn('[EChartsPlugin] ResizeObserver not supported, only window resize will work');
    }
    
    console.log('[EChartsPlugin] Resize handlers set up successfully');
  }

  // Getters for plugin state
  get isChartInitialized(): boolean {
    return this.isInitialized;
  }

  get isChartRendered(): boolean {
    return this.isRendered;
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