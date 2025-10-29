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
  createResizeHandler,
  getDefaultTheme,
  getSupportedRenderers,
  calculateOptimalDimensions
} from './utils';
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
    
    // Use data parameter to avoid unused variable warning
    if (data) {
      this.setData(data);
    }
    
    // Set container dimensions
    container.style.width = '100%';
    container.style.height = '100%';
    container.style.minHeight = '200px';
    container.style.minWidth = '200px';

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

      let chartOptions: any;
      if (mergedConfigWithDefaults?.options) {
        chartOptions = mergedConfigWithDefaults.options;
      } else {
        chartOptions = convertConfigToOptions(mergedConfig);
      }

      this.chart.setOption(chartOptions);
      this.setupEventHandlers(config?.events || mergedConfig?.events);
      
      // Process data if available during initial render
      const initialData = this.getData();
      console.log('[EChartsPlugin] Initial data during render:', initialData);
      if (initialData) {
        // Check if this is UnifiedDataSet format
        if (initialData.data && Array.isArray(initialData.data) && initialData.schema && initialData.metadata) {
          console.log('[EChartsPlugin] Processing UnifiedDataSet format');
          updateChartData(this.chart, initialData, mergedConfig);
        } else {
          // Extract data from unified format if needed
          let extractedData: any = initialData;
          if (initialData.data && Array.isArray(initialData.data) && initialData.data.length > 0) {
            console.log('[EChartsPlugin] Extracting from unified format, data:', initialData.data);
            // This is unified data format, extract the actual data
            const firstItem = initialData.data[0];
            if (firstItem && firstItem.value) {
              extractedData = firstItem.value;
            }
          }
          console.log('[EChartsPlugin] Calling updateChartData with:', extractedData);
          updateChartData(this.chart, extractedData, mergedConfig);
        }
      } else {
        console.warn('[EChartsPlugin] No initial data available during render');
      }
      
      // Set up resize handler if responsive
      if (config?.responsive !== false && this.config.responsive) {
      this.setupResizeHandler();
      }
      
      // Hide loading animation when chart rendering is finished
      this.chart.on('finished', () => {
        this.hideLoadingAnimation();
        this.isRendered = true;
      });
      
      // Fallback: hide loading animation after a short delay if finished event doesn't fire
      setTimeout(() => {
        if (this.isLoading) {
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

  resize(): void {
    if (this.chart && this.container) {
        const width = this.container.offsetWidth;
        const height = this.container.offsetHeight;
                this.chart.resize({ width, height });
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

  private setupResizeHandler(): void {
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
    }

    this.resizeHandler = createResizeHandler(this.chart, this.container || null);
    window.addEventListener('resize', this.resizeHandler);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(this.resizeHandler);
      if (this.container) {
      this.resizeObserver.observe(this.container);
      }
    }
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