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

export default class EchartsPlugin extends BaseVisualizationPlugin {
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
  private chart: echarts.ECharts | null = null;
  private echarts: typeof echarts | null = null;
  protected container: HTMLElement | undefined = undefined;
  private config: EChartsPluginConfig = {
    ...DEFAULT_ECHARTS_CONFIG,
    renderer: 'canvas' as const
  };
  private resizeObserver: ResizeObserver | null = null;
  private resizeHandler: (() => void) | null = null;
  private isInitialized: boolean = false;
  private isRendered: boolean = false;

  constructor() {
    super();
  }

  async initialize(_context?: any, config?: any): Promise<void> {
    console.log(`[${this.metadata.id}] Initializing with config:`, config);
    this.config = { ...DEFAULT_ECHARTS_CONFIG, ...config };
    
    // Dynamically import ECharts
    try {
      this.echarts = await import('echarts');
      console.log('[EChartsPlugin] ECharts loaded successfully');
    } catch (error) {
      console.error('[EChartsPlugin] Failed to load ECharts:', error);
      throw new Error('ECharts dependency not available');
    }
    
    this.isInitialized = true;
    console.log('EchartsPlugin initialized');
  }

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    if (!this.echarts) {
      throw new Error('ECharts not initialized');
    }
    
    if (!(container instanceof HTMLElement)) {
      throw new Error(`Container must be an HTMLElement, got: ${typeof container}`);
    }
    
    this.container = container;
    this.setConfig({ ...this.getConfig(), ...config });
    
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
      
      console.log(`[EChartsPlugin] Initializing chart with dimensions: ${dimensions.width}x${dimensions.height}`);
      this.chart = this.echarts.init(
          container,
        mergedConfig?.theme || this.config.theme,
        {
          renderer: mergedConfig?.renderer || this.config.renderer,
          width: dimensions.width,
          height: dimensions.height
        }
      );
      console.log(`[EChartsPlugin] Chart instance created:`, this.chart);

      let chartOptions: any;
      if (config?.options) {
        chartOptions = config.options;
      } else {
        const mergedConfig = { ...this.getConfig(), ...config };
        chartOptions = convertConfigToOptions(mergedConfig);
      }

      console.log(`[EChartsPlugin] Chart options:`, chartOptions);
      this.chart.setOption(chartOptions);
      console.log(`[EChartsPlugin] Chart initialized with options`);
      this.setupEventHandlers(config?.events || mergedConfig?.events);
      
      // Set up resize handler if responsive
      if (config?.responsive !== false && this.config.responsive) {
      this.setupResizeHandler();
      }
      
      this.isRendered = true;
      console.log('ECharts chart rendered successfully');
    } catch (error) {
      console.error('Failed to render ECharts chart:', error);
      throw error;
    }
  }

  async update(data: any, config?: any): Promise<void> {
    if (!this.chart) return;
    
    console.log(`[EChartsPlugin] Update called with data:`, data);
    console.log(`[EChartsPlugin] Update called with config:`, config);
    
    this.setConfig({ ...this.getConfig(), ...config });
    
    if (data) {
      this.setData(data);
    }
    
    try {
      if (config?.options) {
        const notMerge = config.notMerge !== undefined ? config.notMerge : true;
        const lazyUpdate = config.lazyUpdate !== undefined ? config.lazyUpdate : false;

        this.chart.setOption(config.options, notMerge, lazyUpdate);
      } else {
        const chartOptions = convertConfigToOptions(config);
        this.chart.setOption(chartOptions);
      }

      // Use data parameter if provided, otherwise fall back to config.data
      const chartData = data || config?.data;
      if (chartData) {
        console.log(`[EChartsPlugin] Updating chart with data:`, chartData);
        
        // Check if this is UnifiedDataSet format
        if (chartData.data && Array.isArray(chartData.data) && chartData.schema && chartData.metadata) {
          console.log(`[EChartsPlugin] Detected UnifiedDataSet format, passing to data adapter`);
          const currentConfig = this.getConfig();
          updateChartData(this.chart, chartData, currentConfig);
        } else {
          // Extract data from unified format if needed
          let extractedData = chartData;
          if (chartData.data && Array.isArray(chartData.data) && chartData.data.length > 0) {
            // This is unified data format, extract the actual data
            extractedData = chartData.data[0].value;
            console.log(`[EChartsPlugin] Extracted data from unified format:`, extractedData);
          }
          
          const currentConfig = this.getConfig();
          updateChartData(this.chart, extractedData, currentConfig);
        }
      } else {
        console.log(`[EChartsPlugin] No data provided for chart update`);
      }

      if (config?.resize !== false) {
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
          console.log(`[EChartsPlugin] Resizing to container dimensions: ${width}x${height}`);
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
    
    console.log('EChartsPlugin destroyed');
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