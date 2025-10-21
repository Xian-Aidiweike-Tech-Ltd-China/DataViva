import type { 
  IVisualizationPlugin, 
  PluginManifest, 
  PluginContext, 
  ValidationResult
} from 'visualization-platform';
import type { PluginType } from '@/types/dashboard';

// Import ECharts types
import type * as echarts from 'echarts';

export default class EchartsPlugin implements IVisualizationPlugin {
  // Plugin metadata
  id = 'echarts';
  name = 'ECharts Plugin';
  version = '1.0.0';
  type: PluginType = 'chart';
  category = 'visualization' as const;

  // Plugin state
  private chart: echarts.ECharts | null = null;
  private context: PluginContext | null = null;
  private container: HTMLElement | null = null;
  private config: any = {};
  private echarts: typeof echarts | null = null;
  private eventHandlers: Map<string, ((data: any) => void)[]> = new Map();
  private resizeObserver: ResizeObserver | null = null;
  private resizeTimeout: number | null = null;

  // Event handling methods - implementing IVisualizationPlugin interface
  onEvent(event: string, callback: (data: any) => void): void {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, []);
    }
    this.eventHandlers.get(event)?.push(callback);
  }

  offEvent(event: string, callback: (data: any) => void): void {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      const index = handlers.indexOf(callback);
      if (index !== -1) {
        handlers.splice(index, 1);
      }
    }
  }

  
  // Plugin manifest
  manifest: PluginManifest = {
    id: this.id,
    name: this.name,
    version: this.version,
    type: 'chart' as PluginType,
    category: this.category,
    entry: './index.js',
    description: 'ECharts-based chart visualization plugin',
    author: 'Visualization Platform Team',
    capabilities: ['render', 'update', 'resize', 'interactive', 'export'],
    platformVersion: '1.0.0',
    configSchema: {
      type: 'object',
      properties: {
        options: {
          type: 'object',
          description: 'ECharts configuration options'
        },
        theme: {
          type: 'string',
          description: 'Chart theme name',
          default: 'default'
        },
        renderer: {
          type: 'string',
          enum: ['canvas', 'svg'],
          default: 'canvas'
        },
        responsive: {
          type: 'boolean',
          description: 'Enable responsive chart',
          default: true
        },
        events: {
          type: 'object',
          description: 'Event handlers configuration',
          additionalProperties: {
            type: 'string'
          }
        }
      },
      required: ['options']
    },
    defaultConfig: {
      options: {},
      theme: 'default',
      renderer: 'canvas',
      responsive: true,
      events: {}
    }
  };

  async initialize(context: PluginContext, config?: any): Promise<void> {
    this.context = context;
    this.config = { ...this.manifest.defaultConfig, ...config };
    
    // Dynamically import ECharts
    try {
      this.echarts = await import('echarts');
      this.context.logger.info('ECharts loaded successfully');
    } catch (error) {
      this.context.logger.error('Failed to load ECharts:', error);
      throw new Error('ECharts dependency not available');
    }
    
    this.context.logger.info('EchartsPlugin initialized');
  }

  async render(config: any, container: HTMLElement): Promise<void> {
    if (!container) {
      throw new Error('Container element is required');
    }
    
    if (!this.echarts) {
      throw new Error('ECharts not loaded');
    }
    
    this.container = container;
    const echarts = this.echarts;
    
    // Clear container
    container.innerHTML = '';
    
    // Set container dimensions
    container.style.width = '100%';
    container.style.height = '100%';
    
    // Initialize chart
    try {
      this.chart = echarts.init(
        container,
        config.theme || this.config.theme,
        {
          renderer: config.renderer || this.config.renderer,
          width: container.clientWidth,
          height: container.clientHeight
        }
      );
      
      // Set chart options
      let chartOptions;
      if (config.options) {
        // Use options directly if provided
        chartOptions = config.options;
      } else {
        // Convert config structure to ECharts options
        chartOptions = this.convertConfigToOptions(config);
      }
      
      if (chartOptions) {
        this.chart.setOption(chartOptions, true);
      }
      
      // Set up event handlers
      this.setupEventHandlers(config.events || this.config.events);
      
      // Set up resize handler if responsive
      if (config.responsive !== false && this.config.responsive) {
        this.setupResizeHandler();
      }
      
      this.context?.logger.info('ECharts chart rendered successfully');
    } catch (error) {
      this.context?.logger.error('Failed to render ECharts chart:', error);
      throw error;
    }
  }

  async update(data: any): Promise<void> {
    if (!this.chart) return;
    
    try {
      if (data.options) {
        // Update chart options
        const notMerge = data.notMerge !== undefined ? data.notMerge : true;
        const lazyUpdate = data.lazyUpdate !== undefined ? data.lazyUpdate : false;
        
        this.chart.setOption(data.options, notMerge, lazyUpdate);
      }
      
      if (data.data) {
        // Update specific data series
        this.updateChartData(data.data);
      }
      
      if (data.resize !== false) {
        this.chart.resize();
      }
      
      this.context?.logger.info('ECharts chart updated');
    } catch (error) {
      this.context?.logger.error('Failed to update ECharts chart:', error);
      throw error;
    }
  }

  resize(): void {
    console.log('[EChartsPlugin] Resize method called');
    if (this.chart) {
      console.log('[EChartsPlugin] Calling chart.resize()');
      this.chart.resize();
      console.log('[EChartsPlugin] Chart resize completed');
    } else {
      console.log('[EChartsPlugin] Chart instance not available for resize');
    }
  }

  destroy(): void {
    if (this.chart) {
      this.chart.dispose();
      this.chart = null;
    }
    
    // Clean up resize observer
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    
    // Clean up resize timeout
    if (this.resizeTimeout) {
      clearTimeout(this.resizeTimeout);
      this.resizeTimeout = null;
    }
    
    // Clean up resize handler
    if (this.container) {
      window.removeEventListener('resize', this.handleResize.bind(this));
    }
  }

  getContainer(): HTMLElement | null {
    return this.container;
  }

  async execute(data?: any): Promise<any> {
    if (data) {
      await this.update(data);
    }
    return this.chart;
  }

  async terminate(): Promise<void> {
    this.destroy();
    this.context = null;
    this.echarts = null;
  }

  getConfig(): any {
    return this.config;
  }

  setConfig(config: any): void {
    this.config = { ...this.config, ...config };
  }

  validateConfig(config: any): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    if (!config.options) {
      errors.push('Chart options are required');
    } else if (typeof config.options !== 'object') {
      errors.push('Chart options must be an object');
    }
    
    if (config.theme && typeof config.theme !== 'string') {
      errors.push('Theme must be a string');
    }
    
    if (config.renderer && !['canvas', 'svg'].includes(config.renderer)) {
      errors.push('Renderer must be either "canvas" or "svg"');
    }
    
    if (config.responsive !== undefined && typeof config.responsive !== 'boolean') {
      errors.push('Responsive must be a boolean');
    }
    
    if (config.events && typeof config.events !== 'object') {
      errors.push('Events must be an object');
    }
    
    // Validate ECharts options structure
    if (config.options) {
      const optionErrors = this.validateEChartsOptions(config.options);
      errors.push(...optionErrors);
    }
    
    return {
      isValid: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined,
      warnings: warnings.length > 0 ? warnings : undefined
    };
  }

  private convertConfigToOptions(config: any): any {
    // Convert simplified config structure to ECharts options format
    const options: any = {};
    
    // Add title if provided
    if (config.title) {
      options.title = {
        text: config.title,
        left: 'center'
      };
    }
    
    // Add tooltip
    options.tooltip = {
      trigger: 'axis'
    };
    
    // Add legend if there are multiple series
    if (config.series && config.series.length > 1) {
      options.legend = {
        data: config.series.map((s: any) => s.name),
        top: config.title ? 30 : 10
      };
    }
    
    // Add grid for better spacing
    options.grid = {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    };
    
    // Add axes
    if (config.xAxis) {
      options.xAxis = config.xAxis;
    }
    if (config.yAxis) {
      options.yAxis = config.yAxis;
    }
    
    // Add series
    if (config.series) {
      options.series = config.series;
    }
    
    // Add any other options directly
    Object.keys(config).forEach(key => {
      if (!['title', 'xAxis', 'yAxis', 'series', 'chartType', 'theme', 'renderer', 'responsive', 'events'].includes(key)) {
        options[key] = config[key];
      }
    });
    
    return options;
  }

  private setupEventHandlers(events: Record<string, string>): void {
    if (!this.chart || !this.context) return;
    
    Object.entries(events).forEach(([eventName, handlerName]) => {
      this.chart?.on(eventName, (params: any) => {
        this.context?.eventBus.emit(handlerName, {
          event: eventName,
          params: params,
          chart: this.chart
        });
      });
    });
  }

  private setupResizeHandler(): void {
    if (!this.container) return;
    
    // Clean up existing resize observer
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    
    // Use debounced resize to improve performance
    const handleResize = () => {
      if (this.resizeTimeout) {
        clearTimeout(this.resizeTimeout);
      }
      this.resizeTimeout = window.setTimeout(() => {
        if (this.chart) {
          this.chart.resize();
        }
      }, 150);
    };
    
    window.addEventListener('resize', handleResize);
    
    // Also observe container size changes
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(handleResize);
      this.resizeObserver.observe(this.container);
    }
  }

  private handleResize(): void {
    if (this.chart) {
      this.chart.resize();
    }
  }

  private updateChartData(data: any): void {
    if (!this.chart) return;
    
    if (data.series && Array.isArray(data.series)) {
      // Update series data
      data.series.forEach((seriesUpdate: any) => {
        if (seriesUpdate.id !== undefined) {
          // Update by series index
          this.chart?.setOption({
            series: [{
              id: seriesUpdate.id,
              data: seriesUpdate.data
            }]
          });
        } else if (seriesUpdate.name !== undefined) {
          // Update by series name
          this.chart?.setOption({
            series: [{
              name: seriesUpdate.name,
              data: seriesUpdate.data
            }]
          });
        }
      });
    }
    
    if (data.dataset) {
      // Update dataset
      this.chart?.setOption({
        dataset: data.dataset
      });
    }
  }

  private validateEChartsOptions(options: any): string[] {
    const errors: string[] = [];
    
    // Basic ECharts options validation
    if (options.series && !Array.isArray(options.series)) {
      errors.push('Series must be an array');
    }
    
    if (options.xAxis && !Array.isArray(options.xAxis) && typeof options.xAxis !== 'object') {
      errors.push('xAxis must be an array or object');
    }
    
    if (options.yAxis && !Array.isArray(options.yAxis) && typeof options.yAxis !== 'object') {
      errors.push('yAxis must be an array or object');
    }
    
    // Validate series types
    if (options.series && Array.isArray(options.series)) {
      options.series.forEach((series: any, index: number) => {
        if (!series.type) {
          errors.push(`Series at index ${index} must have a type`);
        }
        
        const validTypes = [
          'line', 'bar', 'pie', 'scatter', 'effectScatter', 'radar', 'tree',
          'treemap', 'sunburst', 'boxplot', 'candlestick', 'heatmap', 'map',
          'parallel', 'lines', 'graph', 'sankey', 'funnel', 'gauge', 'pictorialBar',
          'themeRiver', 'custom'
        ];
        
        if (series.type && !validTypes.includes(series.type)) {
          errors.push(`Invalid series type "${series.type}" at index ${index}`);
        }
        
        // Validate data format based on series type
        if (series.data !== undefined) {
          const dataError = this.validateSeriesData(series.type, series.data, index);
          if (dataError) {
            errors.push(dataError);
          }
        }
      });
    }
    
    return errors;
  }

  private validateSeriesData(seriesType: string, data: any, seriesIndex: number): string | null {
    if (seriesType === 'pie' || seriesType === 'funnel') {
      if (!Array.isArray(data)) {
        return `Pie/funnel series data at index ${seriesIndex} must be an array`;
      }
      
      data.forEach((item: any, index: number) => {
        if (typeof item !== 'object' || item.value === undefined) {
          return `Pie/funnel data item at index ${index} must have a value property`;
        }
      });
    }
    
    if (seriesType === 'line' || seriesType === 'bar') {
      if (!Array.isArray(data)) {
        return `Line/bar series data at index ${seriesIndex} must be an array`;
      }
    }
    
    return null;
  }

  // Public methods for chart interaction
  public getChartInstance(): echarts.ECharts | null {
    return this.chart;
  }

  public showLoading(type?: string, opts?: any): void {
    this.chart?.showLoading(type, opts);
  }

  public hideLoading(): void {
    this.chart?.hideLoading();
  }

  public getDataURL(opts?: any): string {
    return this.chart?.getDataURL(opts) || '';
  }

  public getConnectedDataURL(opts?: any): string {
    return this.chart?.getConnectedDataURL(opts) || '';
  }

  public clear(): void {
    this.chart?.clear();
  }

  public dispose(): void {
    this.destroy();
  }
}