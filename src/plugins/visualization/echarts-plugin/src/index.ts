import { BaseVisualizationPlugin } from '../../BaseVisualizationPlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

// Import ECharts types
import type * as echarts from 'echarts';

export default class EchartsPlugin extends BaseVisualizationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'echarts',
    name: 'ECharts Plugin',
    version: '1.0.0',
    type: 'chart' as PluginType,
    description: 'ECharts-based chart visualization plugin',
    author: 'Visualization Platform Team',
    capabilities: ['render', 'update', 'resize', 'interactive', 'export'],
    category: 'visualization',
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
        }
      },
      required: ['options']
    }
  };

  // Plugin state
  private chart: echarts.ECharts | null = null;
  private echarts: typeof echarts | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private resizeTimeout: number | null = null;
  private lastWidth: number = 0;
  private lastHeight: number = 0;
  private resizeCheckInterval: number | null = null;
  private forceResizeInterval: number | null = null;
  private heightMonitorInterval: number | null = null;
  private config: any = {};
  private resizeDebounceTimeout: number | null = null;
  private initialWidth: number = 0;
  private initialHeight: number = 0;
  private windowResizeHandler: (() => void) | null = null;

  constructor() {
    super();
  }

  async initialize(context?: any, config?: any): Promise<void> {
    console.log(`[${this.metadata.id}] Initializing with config:`, config);
    this.setConfig(config || {});
    
    // Dynamically import ECharts with better error handling
    try {
      console.log('[EChartsPlugin] Attempting to import ECharts...');
      
      // Try different import strategies
      let echartsModule;
      try {
        // First try: standard dynamic import
        echartsModule = await import('echarts');
      } catch (firstError) {
        console.warn('[EChartsPlugin] Standard import failed, trying alternative...', firstError);
        // Second try: import with explicit path
        echartsModule = await import('echarts');
      }
      
      this.echarts = echartsModule;
      console.log('[EChartsPlugin] ECharts loaded successfully:', this.echarts);
      
      // Verify ECharts has required methods
      if (!this.echarts || typeof this.echarts.init !== 'function') {
        throw new Error('ECharts module is invalid - missing init method');
      }
      
    } catch (error) {
      console.error('[EChartsPlugin] Failed to load ECharts:', error);
      const errorObj = error as Error;
      console.error('[EChartsPlugin] Error details:', {
        name: errorObj.name,
        message: errorObj.message,
        stack: errorObj.stack
      });
      throw new Error(`ECharts dependency not available: ${errorObj.message}`);
    }
    
    console.log('EchartsPlugin initialized');
  }

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    if (!container) {
      throw new Error('Container element is required');
    }
    
    if (!(container instanceof HTMLElement)) {
      throw new Error(`Container must be an HTMLElement, got: ${typeof container}`);
    }
    
    if (!this.echarts) {
      throw new Error('ECharts not loaded');
    }
    
    this.container = container;
    this.setConfig({ ...this.getConfig(), ...config });
    
    // Use data parameter to avoid unused variable warning
    if (data) {
      this.setData(data);
    }
    
    const echarts = this.echarts;
    
    // Clear container
    container.innerHTML = '';
    
    // Set container dimensions with more explicit sizing
    container.style.width = '100%';
    container.style.height = '100%';
    container.style.minHeight = '200px'; // Ensure minimum height
    container.style.minWidth = '200px'; // Ensure minimum width
    container.style.maxWidth = '100%';
    container.style.maxHeight = '100%';
    container.style.boxSizing = 'border-box';
    container.style.display = 'block';
    
    // Ensure container has dimensions - try multiple methods with more robust detection
    let containerWidth = container.clientWidth || container.offsetWidth;
    let containerHeight = container.clientHeight || container.offsetHeight;
    
    console.log('[EChartsPlugin] Initial container dimensions:', {
      clientWidth: container.clientWidth,
      clientHeight: container.clientHeight,
      offsetWidth: container.offsetWidth,
      offsetHeight: container.offsetHeight,
      scrollWidth: container.scrollWidth,
      scrollHeight: container.scrollHeight
    });
    
    // If container doesn't have dimensions, try to get them from parent
    if (!containerWidth || !containerHeight || containerWidth < 100 || containerHeight < 100) {
      console.log('[EChartsPlugin] Container dimensions too small, trying parent dimensions');
      const parent = container.parentElement;
      if (parent) {
        const parentWidth = parent.clientWidth || parent.offsetWidth;
        const parentHeight = parent.clientHeight || parent.offsetHeight;
        console.log('[EChartsPlugin] Parent dimensions:', {
          clientWidth: parent.clientWidth,
          clientHeight: parent.clientHeight,
          offsetWidth: parent.offsetWidth,
          offsetHeight: parent.offsetHeight
        });
        
        if (parentWidth && parentHeight && parentWidth > 100 && parentHeight > 100) {
          containerWidth = parentWidth;
          containerHeight = parentHeight;
          console.log('[EChartsPlugin] Using parent dimensions:', containerWidth, containerHeight);
        } else {
          // Try to get dimensions from grandparent
          const grandparent = parent.parentElement;
          if (grandparent) {
            const grandparentWidth = grandparent.clientWidth || grandparent.offsetWidth;
            const grandparentHeight = grandparent.clientHeight || grandparent.offsetHeight;
            console.log('[EChartsPlugin] Grandparent dimensions:', {
              clientWidth: grandparent.clientWidth,
              clientHeight: grandparent.clientHeight,
              offsetWidth: grandparent.offsetWidth,
              offsetHeight: grandparent.offsetHeight
            });
            
            if (grandparentWidth && grandparentHeight && grandparentWidth > 100 && grandparentHeight > 100) {
              containerWidth = grandparentWidth;
              containerHeight = grandparentHeight;
              console.log('[EChartsPlugin] Using grandparent dimensions:', containerWidth, containerHeight);
            } else {
              containerWidth = containerWidth || 400;
              containerHeight = containerHeight || 300;
              console.log('[EChartsPlugin] Using fallback dimensions:', containerWidth, containerHeight);
            }
          } else {
            containerWidth = containerWidth || 400;
            containerHeight = containerHeight || 300;
            console.log('[EChartsPlugin] Using fallback dimensions:', containerWidth, containerHeight);
          }
        }
      } else {
        containerWidth = containerWidth || 400;
        containerHeight = containerHeight || 300;
        console.log('[EChartsPlugin] Using fallback dimensions:', containerWidth, containerHeight);
      }
    }
    
    // Ensure minimum dimensions
    containerWidth = Math.max(containerWidth || 400, 200);
    containerHeight = Math.max(containerHeight || 300, 200);
    
    // Store initial dimensions for comparison
    this.initialWidth = containerWidth;
    this.initialHeight = containerHeight;
    
    // Set adaptive container dimensions - don't force explicit pixel dimensions
    // Let the container be adaptive to its parent
    container.style.width = '100%';
    container.style.height = '100%';
    container.style.minWidth = '200px';
    container.style.minHeight = '200px';
    container.style.maxWidth = '100%';
    container.style.maxHeight = '100%';
    
    // Also try to get dimensions from the grid layout if available
    const gridContainer = container.closest('.grid-layout') as HTMLElement;
    if (gridContainer) {
      const gridWidth = gridContainer.clientWidth || gridContainer.offsetWidth;
      const gridHeight = gridContainer.clientHeight || gridContainer.offsetHeight;
      console.log('[EChartsPlugin] Grid container dimensions:', {
        clientWidth: gridContainer.clientWidth,
        clientHeight: gridContainer.clientHeight,
        offsetWidth: gridContainer.offsetWidth,
        offsetHeight: gridContainer.offsetHeight
      });
      
      // If grid has proper dimensions, use them as a reference
      if (gridWidth > 100 && gridHeight > 100) {
        // Calculate approximate dimensions based on grid span
        const gridItem = container.closest('.grid-item');
        if (gridItem) {
          const computedStyle = window.getComputedStyle(gridItem);
          const gridColumnSpan = computedStyle.gridColumnEnd ? 
            parseInt(computedStyle.gridColumnEnd) - parseInt(computedStyle.gridColumnStart || '1') : 1;
          const gridRowSpan = computedStyle.gridRowEnd ? 
            parseInt(computedStyle.gridRowEnd) - parseInt(computedStyle.gridRowStart || '1') : 1;
          
          console.log('[EChartsPlugin] Grid item span:', {
            gridColumnSpan,
            gridRowSpan,
            gridColumnStart: computedStyle.gridColumnStart,
            gridColumnEnd: computedStyle.gridColumnEnd,
            gridRowStart: computedStyle.gridRowStart,
            gridRowEnd: computedStyle.gridRowEnd
          });
          
          // Estimate dimensions based on grid span
          const estimatedWidth = Math.floor(gridWidth / 12) * gridColumnSpan;
          const estimatedHeight = Math.floor(gridHeight / 9) * gridRowSpan;
          
          if (estimatedWidth > 100 && estimatedHeight > 100) {
            containerWidth = estimatedWidth;
            containerHeight = estimatedHeight;
            console.log('[EChartsPlugin] Using estimated grid dimensions for chart initialization:', containerWidth, containerHeight);
            // Don't update container dimensions - let it be adaptive
          }
        }
      }
    }
    
    console.log('[EChartsPlugin] Final container dimensions:', {
      width: container.style.width,
      height: container.style.height,
      minWidth: container.style.minWidth,
      minHeight: container.style.minHeight,
      maxWidth: container.style.maxWidth,
      maxHeight: container.style.maxHeight,
      finalWidth: containerWidth,
      finalHeight: containerHeight
    });
    
    console.log('[EChartsPlugin] Container dimensions:', {
      clientWidth: container.clientWidth,
      clientHeight: container.clientHeight,
      offsetWidth: container.offsetWidth,
      offsetHeight: container.offsetHeight,
      finalWidth: containerWidth,
      finalHeight: containerHeight,
      parentWidth: container.parentElement?.clientWidth,
      parentHeight: container.parentElement?.clientHeight
    });
    
    // If container still doesn't have proper dimensions, wait a bit and try again
    if (containerWidth < 200 || containerHeight < 200) {
      console.warn('[EChartsPlugin] Container dimensions too small, waiting for proper sizing...');
      
      // Wait for multiple frames to allow CSS to apply
      for (let i = 0; i < 5; i++) {
        await new Promise(resolve => requestAnimationFrame(resolve));
        
        // Re-check dimensions
        const newWidth = container.clientWidth || container.offsetWidth;
        const newHeight = container.clientHeight || container.offsetHeight;
        
        console.log(`[EChartsPlugin] Attempt ${i + 1}: Container dimensions:`, {
          clientWidth: container.clientWidth,
          clientHeight: container.clientHeight,
          offsetWidth: container.offsetWidth,
          offsetHeight: container.offsetHeight,
          newWidth,
          newHeight
        });
        
        if (newWidth > 100 && newHeight > 100) {
          containerWidth = newWidth;
          containerHeight = newHeight;
          console.log('[EChartsPlugin] Found proper dimensions after waiting:', containerWidth, containerHeight);
          break;
        }
      }
      
      if (containerWidth < 200 || containerHeight < 200) {
        console.warn('[EChartsPlugin] Still no proper dimensions after waiting, using fallback');
        containerWidth = 400;
        containerHeight = 300;
      }
    }
    
    // Initialize chart
    try {
        const mergedConfig = this.getConfig();
        
        // Ensure container has proper dimensions before initializing ECharts
        // Wait for container to have proper dimensions
        let attempts = 0;
        while (attempts < 10 && (container.clientWidth < 100 || container.clientHeight < 100)) {
          console.log(`[EChartsPlugin] Waiting for container dimensions, attempt ${attempts + 1}`);
          await new Promise(resolve => setTimeout(resolve, 50));
          attempts++;
        }
        
        console.log('[EChartsPlugin] Final container dimensions before ECharts init:', {
          clientWidth: container.clientWidth,
          clientHeight: container.clientHeight,
          offsetWidth: container.offsetWidth,
          offsetHeight: container.offsetHeight
        });
        
        this.chart = echarts.init(
          container,
          config?.theme || mergedConfig?.theme,
          {
            renderer: config?.renderer || mergedConfig?.renderer
            // Don't pass width/height - let ECharts detect container dimensions automatically
          }
        );
      
      // Force a resize after initialization to ensure proper dimensions
      setTimeout(() => {
        if (this.chart) {
          console.log('[EChartsPlugin] Forcing resize after initialization');
          this.chart.resize();
        }
      }, 100);
      
      // Set chart options
      let chartOptions;
      if (config?.options) {
        // Use options directly if provided
        chartOptions = config.options;
        console.log('[EChartsPlugin] Using direct options:', chartOptions);
      } else {
        // Convert config structure to ECharts options
        chartOptions = this.convertConfigToOptions(config || {});
        console.log('[EChartsPlugin] Converted config to options:', chartOptions);
      }
      
      if (chartOptions) {
        console.log('[EChartsPlugin] Setting chart options...');
        this.chart.setOption(chartOptions, true);
        console.log('[EChartsPlugin] Chart options set successfully');
      } else {
        console.warn('[EChartsPlugin] No chart options available');
      }
      
      // Set up event handlers
      this.setupEventHandlers(config?.events || mergedConfig?.events);
      
      // Set up resize handler - always enable for proper window resize handling
      console.log('[EChartsPlugin] Setting up resize handler - always enabled');
      this.setupResizeHandler();
      
      console.log('ECharts chart rendered successfully');
    } catch (error) {
      console.error('Failed to render ECharts chart:', error);
      throw error;
    }
  }

  async update(data: any, config?: any): Promise<void> {
    if (!this.chart) return;
    
    this.setConfig({ ...this.getConfig(), ...config });
    
    if (data) {
      this.setData(data);
    }
    
    try {
      if (config?.options) {
        // Update chart options
        const notMerge = config.notMerge !== undefined ? config.notMerge : true;
        const lazyUpdate = config.lazyUpdate !== undefined ? config.lazyUpdate : false;

        this.chart.setOption(config.options, notMerge, lazyUpdate);
      }

      if (config?.data) {
        // Update specific data series
        this.updateChartData(config.data);
      }

      if (config?.resize !== false) {
        this.chart.resize();
      }

      console.log('ECharts chart updated');
    } catch (error) {
      console.error('Failed to update ECharts chart:', error);
      throw error;
    }
  }

  resize(): void {
    console.log('[EChartsPlugin] Resize method called');
    console.log('[EChartsPlugin] Chart available:', !!this.chart);
    console.log('[EChartsPlugin] Container available:', !!this.container);
    
    if (this.container) {
      console.log('[EChartsPlugin] Container dimensions:', {
        clientWidth: this.container.clientWidth,
        clientHeight: this.container.clientHeight,
        offsetWidth: this.container.offsetWidth,
        offsetHeight: this.container.offsetHeight
      });
    }
    
    // Debounce resize calls to prevent excessive updates
    if (this.resizeDebounceTimeout) {
      clearTimeout(this.resizeDebounceTimeout);
    }
    
    this.resizeDebounceTimeout = window.setTimeout(() => {
      this.performResize();
    }, 50);
  }

  private async performResize(): Promise<void> {
    console.log('[EChartsPlugin] Performing resize');
    console.log('[EChartsPlugin] Chart instance available:', !!this.chart);
    console.log('[EChartsPlugin] Container available:', !!this.container);
    
    if (this.container) {
      console.log('[EChartsPlugin] Container current dimensions:', {
        clientWidth: this.container.clientWidth,
        clientHeight: this.container.clientHeight,
        offsetWidth: this.container.offsetWidth,
        offsetHeight: this.container.offsetHeight,
        scrollWidth: this.container.scrollWidth,
        scrollHeight: this.container.scrollHeight,
        computedStyle: {
          width: window.getComputedStyle(this.container).width,
          height: window.getComputedStyle(this.container).height
        }
      });
    }
    
    if (this.chart) {
      console.log('[EChartsPlugin] Calling chart.resize()');
      // Get container dimensions
      if (this.container) {
        const width = this.container.offsetWidth;
        const height = this.container.offsetHeight;
        const x = this.container.offsetLeft;
        const y = this.container.offsetTop;
        console.log(`[EChartsPlugin] Container dimensions: ${width}x${height} at (${x}, ${y})`);
        
        // Note: handleResize method call removed due to TypeScript signature mismatch
        // The base class method signature may need to be updated
        
        // Check if dimensions are valid
        if (width > 0 && height > 0) {
          console.log(`[EChartsPlugin] Resizing to container dimensions: ${width}x${height}`);
          
          // Check if dimensions have changed significantly (more than 50% change)
          const widthChange = Math.abs(width - this.initialWidth) / this.initialWidth;
          const heightChange = Math.abs(height - this.initialHeight) / this.initialHeight;
          
          if (widthChange > 0.5 || heightChange > 0.5) {
            console.log('[EChartsPlugin] Significant dimension change detected, re-initializing chart');
            console.log(`[EChartsPlugin] Width change: ${(widthChange * 100).toFixed(1)}%, Height change: ${(heightChange * 100).toFixed(1)}%`);
            
            // Re-initialize the chart with new dimensions
            try {
              if (this.chart) {
                this.chart.dispose();
                this.chart = null;
              }
              
              // Wait a bit for disposal to complete
              await new Promise(resolve => setTimeout(resolve, 100));
              
              // Re-initialize with new dimensions
              const mergedConfig = this.getConfig();
              if (this.echarts) {
                this.chart = this.echarts.init(
                  this.container,
                  mergedConfig?.theme,
                  {
                    renderer: mergedConfig?.renderer
                    // Don't pass width/height - let ECharts detect container dimensions automatically
                  }
                );
                
                // Apply the chart options
                if (mergedConfig?.options) {
                  this.chart.setOption(mergedConfig.options);
                }
                
                // Update initial dimensions
                this.initialWidth = width;
                this.initialHeight = height;
                
                console.log('[EChartsPlugin] Chart re-initialized successfully');
                return;
              } else {
                console.error('[EChartsPlugin] ECharts module not available for re-initialization');
              }
            } catch (error) {
              console.error('[EChartsPlugin] Failed to re-initialize chart:', error);
              // Fall back to normal resize
            }
          }
          // Don't force container dimensions - let it be adaptive
          // Only resize the chart, not the container
          
          // Resize chart with explicit dimensions
          console.log('[EChartsPlugin] Calling chart.resize with dimensions:', { width, height });
          
          // Try multiple resize approaches
          try {
            // Method 1: Resize with explicit dimensions
            if (this.chart) {
              this.chart.resize({ width, height });
              console.log('[EChartsPlugin] Resize method 1 completed');
            }
          } catch (error) {
            console.warn('[EChartsPlugin] Resize method 1 failed:', error);
          }
          
          // Method 2: Resize without parameters (let ECharts detect dimensions)
          setTimeout(() => {
            if (this.chart) {
              try {
                this.chart.resize();
                console.log('[EChartsPlugin] Resize method 2 completed');
              } catch (error) {
                console.warn('[EChartsPlugin] Resize method 2 failed:', error);
              }
            }
          }, 10);
          
          // Method 3: Force a second resize with explicit dimensions
          setTimeout(() => {
            if (this.chart) {
              try {
                this.chart.resize({ width, height });
                console.log('[EChartsPlugin] Resize method 3 completed');
              } catch (error) {
                console.warn('[EChartsPlugin] Resize method 3 failed:', error);
              }
            }
          }, 50);
        } else {
          console.warn('[EChartsPlugin] Invalid container dimensions, using default resize');
          // Try to get dimensions from parent or use a fallback
          const parentWidth = this.container.parentElement?.offsetWidth || 400;
          const parentHeight = this.container.parentElement?.offsetHeight || 300;
          console.log(`[EChartsPlugin] Using parent dimensions as fallback: ${parentWidth}x${parentHeight}`);
          
          // Don't force container dimensions - let it be adaptive
          // Only resize the chart, not the container
          
          console.log('[EChartsPlugin] Calling chart.resize with fallback dimensions:', { width: parentWidth, height: parentHeight });
          
          // Try multiple resize approaches for fallback
          try {
            // Method 1: Resize with explicit dimensions
            this.chart.resize({ width: parentWidth, height: parentHeight });
            console.log('[EChartsPlugin] Fallback resize method 1 completed');
          } catch (error) {
            console.warn('[EChartsPlugin] Fallback resize method 1 failed:', error);
          }
          
          // Method 2: Resize without parameters (let ECharts detect dimensions)
          setTimeout(() => {
            if (this.chart) {
              try {
                this.chart.resize();
                console.log('[EChartsPlugin] Fallback resize method 2 completed');
              } catch (error) {
                console.warn('[EChartsPlugin] Fallback resize method 2 failed:', error);
              }
            }
          }, 10);
          
          // Method 3: Force a second resize with explicit dimensions
          setTimeout(() => {
            if (this.chart) {
              try {
                this.chart.resize({ width: parentWidth, height: parentHeight });
                console.log('[EChartsPlugin] Fallback resize method 3 completed');
              } catch (error) {
                console.warn('[EChartsPlugin] Fallback resize method 3 failed:', error);
              }
            }
          }, 50);
        }
      } else {
        console.log('[EChartsPlugin] No container available, using default resize');
        this.chart.resize();
      }
      console.log('[EChartsPlugin] Chart resize completed');
    } else {
      console.log('[EChartsPlugin] Chart instance not available for resize');
    }
  }

  async destroy(): Promise<void> {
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
    
    // Clean up resize debounce timeout
    if (this.resizeDebounceTimeout) {
      clearTimeout(this.resizeDebounceTimeout);
      this.resizeDebounceTimeout = null;
    }

    // Clean up all intervals
    if (this.resizeCheckInterval) {
      clearInterval(this.resizeCheckInterval);
      this.resizeCheckInterval = null;
    }
    if (this.forceResizeInterval) {
      clearInterval(this.forceResizeInterval);
      this.forceResizeInterval = null;
    }
    if (this.heightMonitorInterval) {
      clearInterval(this.heightMonitorInterval);
      this.heightMonitorInterval = null;
    }
    
    // Clean up resize handler
    if (this.windowResizeHandler) {
      window.removeEventListener('resize', this.windowResizeHandler);
      this.windowResizeHandler = null;
    }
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

  async execute(data?: any): Promise<any> {
    if (data) {
      await this.update(data);
    }
    return this.chart;
  }

  async terminate(): Promise<void> {
    await this.destroy();
    this.echarts = null;
  }

  getConfig(): any {
    return this.config;
  }

  setConfig(config: any): void {
    this.config = { ...this.config, ...config };
  }

  validateConfig(config: any): boolean {
    if (!config.options) {
      return false;
    }
    
    if (typeof config.options !== 'object') {
      return false;
    }
    
    if (config.theme && typeof config.theme !== 'string') {
      return false;
    }
    
    if (config.renderer && !['canvas', 'svg'].includes(config.renderer)) {
      return false;
    }
    
    if (config.responsive !== undefined && typeof config.responsive !== 'boolean') {
      return false;
    }
    
    if (config.events && typeof config.events !== 'object') {
      return false;
    }
    
    // Validate ECharts options structure
    if (config.options) {
      const optionErrors = this.validateEChartsOptions(config.options);
      if (optionErrors.length > 0) {
        return false;
      }
    }
    
    return true;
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
    if (!this.chart || !events) return;
    
    Object.entries(events).forEach(([eventName, handlerName]) => {
      this.chart?.on(eventName, (params: any) => {
        this.emit(handlerName, {
          event: eventName,
          params: params,
          chart: this.chart
        });
      });
    });
  }

  private setupResizeHandler(): void {
    console.log('[EChartsPlugin] Setting up resize handler');
    console.log('[EChartsPlugin] Container available:', !!this.container);
    console.log('[EChartsPlugin] Chart available:', !!this.chart);
    
    // Clean up existing observers and intervals
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.resizeCheckInterval) {
      clearInterval(this.resizeCheckInterval);
      this.resizeCheckInterval = null;
    }
    if (this.forceResizeInterval) {
      clearInterval(this.forceResizeInterval);
      this.forceResizeInterval = null;
    }
    if (this.heightMonitorInterval) {
      clearInterval(this.heightMonitorInterval);
      this.heightMonitorInterval = null;
    }
    
    // Use debounced resize to improve performance
    this.windowResizeHandler = () => {
      console.log('[EChartsPlugin] Window resize event triggered');
      if (this.resizeTimeout) {
        clearTimeout(this.resizeTimeout);
      }
      this.resizeTimeout = window.setTimeout(() => {
        if (this.chart) {
          console.log('[EChartsPlugin] Resize triggered by handler');
          this.resize(); // Use the proper resize method instead of forceResize
        } else {
          console.log('[EChartsPlugin] Chart not available for resize');
        }
      }, 50); // Reduced debounce time
    };
    window.addEventListener('resize', this.windowResizeHandler);
    console.log('[EChartsPlugin] Window resize event listener added');
    
    // Test: Add a simple resize listener to verify events are working
    const testResizeHandler = () => {
      console.log('[EChartsPlugin] TEST: Window resize event detected');
    };
    window.addEventListener('resize', testResizeHandler);
    console.log('[EChartsPlugin] Test resize listener added');
    
    if (typeof ResizeObserver !== 'undefined' && this.container) {
      this.resizeObserver = new ResizeObserver(this.windowResizeHandler);
      this.resizeObserver.observe(this.container);
    }
    
    // Add interval-based checking as a fallback
    this.resizeCheckInterval = window.setInterval(() => {
      if (this.container && this.chart) {
        const currentWidth = this.container.offsetWidth;
        const currentHeight = this.container.offsetHeight;
        if (currentWidth !== this.lastWidth || currentHeight !== this.lastHeight) {
          console.log(`[EChartsPlugin] Dimension change detected via interval: ${this.lastWidth}x${this.lastHeight} -> ${currentWidth}x${currentHeight}`);
          this.resize(); // Use the proper resize method instead of forceResize
          this.lastWidth = currentWidth;
          this.lastHeight = currentHeight;
        }
      }
    }, 100); // Even faster checking
    
    // Add aggressive height monitoring
    this.heightMonitorInterval = window.setInterval(() => {
      if (this.container && this.chart) {
        const containerHeight = this.container.offsetHeight;
        const chartHeight = this.chart.getHeight();
        console.log(`[EChartsPlugin] Height monitoring - Container: ${containerHeight}px, Chart: ${chartHeight}px`);
        
        if (Math.abs(containerHeight - chartHeight) > 5) { // 5px tolerance
          console.log(`[EChartsPlugin] Height mismatch detected, forcing resize`);
          this.resize(); // Use the proper resize method instead of forceResize
        }
      }
    }, 150);
    
    // Add periodic force resize to ensure chart stays in sync
    this.forceResizeInterval = window.setInterval(() => {
      if (this.chart) {
        console.log(`[EChartsPlugin] Periodic force resize`);
        this.resize(); // Use the proper resize method instead of forceResize
      }
    }, 1000); // Force resize every second
    
    // Initialize dimensions
    if (this.container) {
      this.lastWidth = this.container.offsetWidth;
      this.lastHeight = this.container.offsetHeight;
      console.log(`[EChartsPlugin] Initial dimensions set: ${this.lastWidth}x${this.lastHeight}`);
      this.resize(); // Use the proper resize method instead of forceResize
    }
  }

  protected handleResize(): void {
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