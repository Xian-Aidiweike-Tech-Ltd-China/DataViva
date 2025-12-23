import { BasePresentationPlugin } from '../../BasePresentationPlugin';
import { ConfigManager } from '../../helpers/ConfigManager';
import { PLUGIN_METADATA } from './metadata';

// Import ECharts types
import type * as echarts from 'echarts';

// Import plugin modules
import { validateEChartsConfig, DEFAULT_ECHARTS_CONFIG } from './schemas';
import {
  convertConfigToOptions,
  applyFunctionFormatters,
  setupEventHandlers,
  updateChartData,
  getDefaultTheme,
  getSupportedRenderers
} from './utils';
import { EChartsAdapterRegistry } from './adapters';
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
  readonly metadata = PLUGIN_METADATA;

  isInitialized(): boolean {
    return super.isInitialized();
  }

  isRendered(): boolean {
    return super.isRendered();
  }

  /**
   * Get plugin-specific default values
   * 
   * Returns default configuration values for the ECharts plugin.
   * These defaults are the base layer that everything else builds upon.
   * 
   * Priority order:
   * 1. Dashboard JSON schema (highest priority)
   * 2. Built-in theme (theme.commonStyles.chart or theme.commonStyles.echarts)
   * 3. Plugin defaults (lowest priority, this method)
   * 
   * @returns Default ECharts plugin configuration
   * @protected
   */
  protected getPluginDefaults(): any {
    // Import defaults from plugin's config directory
    const { getDefaultPluginConfig } = require('./config/defaults');
    return getDefaultPluginConfig();
  }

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
  
  // isInitialized, isRendered, and isLoading are methods in base class, don't declare as properties

  private static readonly DEBUG_LOG_RAW_UDS = false;
  private static readonly DEBUG_LOG_ECHARTS_OPTIONS = false;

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
   * Log a summarized view of the incoming data payload to assist debugging.
   */
  private logIncomingData(payload: any, context: { phase: 'render' | 'update'; chartType?: string }): void {
    if (!payload) {
      return;
    }

    try {
      const preview = this.createDataPreview(payload);
      // Use console.debug so logs can be filtered easily
      console.debug('[echarts-plugin] Data received', {
        phase: context.phase,
        chartType: context.chartType || 'unknown',
        preview
      });

      if (EchartsPlugin.DEBUG_LOG_RAW_UDS) {
        console.log('[echarts-plugin] Data received (raw)', payload);
      }
    } catch (error) {
      console.warn('[echarts-plugin] Failed to log incoming data payload:', error);
    }
  }

  /**
   * Create a lightweight preview of the payload to avoid logging huge objects.
   */
  private createDataPreview(payload: any, depth: number = 0): any {
    if (payload === null || payload === undefined) {
      return payload;
    }

    if (depth > 3) {
      if (Array.isArray(payload)) {
        return `[Array(${payload.length})]`;
      }
      return typeof payload;
    }

    if (Array.isArray(payload)) {
      return {
        type: 'array',
        length: payload.length,
        sample: payload.slice(0, 3).map(item => this.createDataPreview(item, depth + 1))
      };
    }

    if (typeof payload === 'object') {
      const keys = Object.keys(payload);
      const sample: Record<string, any> = {};
      keys.slice(0, 5).forEach(key => {
        sample[key] = this.createDataPreview(payload[key], depth + 1);
      });

      if (keys.length > 5) {
        sample.__truncated = true;
      }

      // Special handling for UnifiedDataSet-like objects
      if ('data' in payload && Array.isArray((payload as any).data)) {
        sample.__dataLength = (payload as any).data.length;
      }

      return sample;
    }

    return payload;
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
    
    // Merge config with data source defaults (simplified approach)
    const mergedConfigWithDefaults = this.mergeConfig(config);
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
      console.log("[echarts-plugin] initialData", initialData);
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
        this.logIncomingData(initialData, {
          phase: 'render',
          chartType: mergedConfig?.chartType || 'bar'
        });
        // Check if this is UnifiedDataSet format (has data array, schema, and metadata)
        isUnifiedDataSet = initialData.data && 
                          Array.isArray(initialData.data) && 
                          initialData.schema && 
                          initialData.metadata &&
                          typeof initialData.id === 'string';
        
        if (isUnifiedDataSet) {
          
          
          // Process data and merge into chart options BEFORE setting option
          // Extract chartType from fieldMapping.chartType if available (new), otherwise fall back to legacy dataFormat
          const mapping = (mergedConfig as any)?.fieldMapping || (mergedConfig as any)?.dataFormat;
          const chartType = mapping?.chartType || mergedConfig?.chartType || (mergedConfig?.series?.[0]?.type) || 'bar';
          const adapter = EChartsAdapterRegistry.getAdapterForFormat(chartType);
          
          if (adapter) {
            const adapterOptions = {
              chartType: chartType,
              ...(mapping ? {
                dataFormat: mapping,
                xField: mapping.xField,
                yField: mapping.yField,
                nameField: mapping.nameField,
                valueField: mapping.valueField,
                ...mapping
              } : {}),
              ...(mergedConfig?.radar ? { radar: mergedConfig.radar } : {}),
              ...((mergedConfig as any)?.transforms ? { dataMapping: (mergedConfig as any).transforms } : {}),
              ...((mergedConfig as any)?.dataMapping && !(mergedConfig as any)?.transforms ? { dataMapping: (mergedConfig as any).dataMapping } : {}),
              ...(mergedConfig?.validation ? { validation: mergedConfig.validation } : {}),
              ...(mergedConfig?.series ? { series: mergedConfig.series } : {})
            };
            
            const dataOptions = adapter.adapt(initialData, chartType, adapterOptions);
            // Merge data options into chart options BEFORE setting option
            chartOptions = { ...chartOptions, ...dataOptions };

            // Radar: UnifiedDataSet payloads often arrive as tabular points where each point.value is
            // { name: string, value: number[] }. These may not include indicators, so ensure a valid
            // radar coordinate + series structure exists.
            if (chartType === 'radar') {
              const radarPoints = Array.isArray((initialData as any)?.data)
                ? (initialData as any).data
                    .map((p: any) => p?.value)
                    .filter((v: any) => v && typeof v === 'object' && Array.isArray(v.value))
                : [];

              if (radarPoints.length > 0) {
                const configRadar = (mergedConfig as any)?.radar;
                const configIndicator = configRadar?.indicator;
                const shouldUseConfigIndicator = Array.isArray(configIndicator) && configIndicator.length > 0;

                const existingIndicator = (chartOptions as any)?.radar?.indicator;
                const hasExistingIndicator = Array.isArray(existingIndicator) && existingIndicator.length > 0;

                const dimCount = Array.isArray(radarPoints[0]?.value) ? radarPoints[0].value.length : 0;
                const generatedIndicator = dimCount > 0
                  ? Array.from({ length: dimCount }, (_: any, i: number) => ({ name: `Indicator ${i + 1}` }))
                  : [];

                (chartOptions as any).radar = {
                  ...((chartOptions as any).radar || {}),
                  ...(configRadar || {}),
                  indicator: shouldUseConfigIndicator
                    ? configIndicator
                    : (hasExistingIndicator ? existingIndicator : generatedIndicator)
                };

                const baseSeries = Array.isArray((chartOptions as any).series) && (chartOptions as any).series.length > 0
                  ? (chartOptions as any).series[0]
                  : {};
                (chartOptions as any).series = [
                  {
                    ...baseSeries,
                    type: 'radar',
                    data: radarPoints
                  }
                ];

                // Radar does not use cartesian axes
                if ((chartOptions as any).xAxis !== undefined) delete (chartOptions as any).xAxis;
                if ((chartOptions as any).yAxis !== undefined) delete (chartOptions as any).yAxis;
              }
            }
            
            // CRITICAL: Merge series data properly - preserve data from adapter while keeping config series properties
            if (mergedConfig?.series && Array.isArray(mergedConfig.series) && chartOptions.series && Array.isArray(chartOptions.series)) {
              // Find the scatter series from adapter (data source) - adapter typically returns one series
              const adaptedScatterSeries = chartOptions.series.find((s: any) => s.type === 'scatter' || s.type === chartType);
              
              // If we have multiple series in config, merge adapter data into the matching scatter series
              if (adaptedScatterSeries && adaptedScatterSeries.data) {
                chartOptions.series = mergedConfig.series.map((configSeries: any, index: number) => {
                  // If this is a scatter series and we have adapted data, merge it
                  if (configSeries.type === 'scatter' || (index === 0 && chartType === 'scatter')) {
                    return {
                      ...adaptedScatterSeries,
                      ...configSeries, // Merge config properties (type, style, etc.)
                      // CRITICAL: Always use data from adapter for scatter series
                      data: adaptedScatterSeries.data
                    };
                  }
                  // For other series (like lines), use config as-is
                  return configSeries;
                });
              } else {
                // Fallback: merge series by index if no adapted scatter found
                chartOptions.series = chartOptions.series.map((adaptedSeries: any, index: number) => {
                  const configSeries = mergedConfig.series[index];
                  if (configSeries) {
                    const adaptedData = adaptedSeries?.data;
                    return {
                      ...adaptedSeries,
                      ...configSeries,
                      // Preserve data from adapter if it exists, otherwise use config data
                      data: adaptedData !== undefined && adaptedData !== null ? adaptedData : (configSeries.data !== undefined ? configSeries.data : adaptedSeries?.data)
                    };
                  }
                  return adaptedSeries;
                });
              }
            }
            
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
          const mapping = (mergedConfig as any)?.fieldMapping || (mergedConfig as any)?.dataFormat;
          const chartType = mapping?.chartType || mergedConfig?.chartType || (mergedConfig?.series?.[0]?.type) || 'bar';

          let didInlineData = false;
          if (initialData && typeof initialData === 'object' && !Array.isArray(initialData)) {
            // Radar: support direct payload shape { indicators: [...], data: [...] }
            // Map to standard ECharts radar options.
            if (chartType === 'radar') {
              const indicatorField = (mergedConfig as any)?.radar?.indicatorField as string | undefined;
              const seriesField = mapping?.seriesField || (mergedConfig as any)?.series?.[0]?.dataField;

              // Some APIs return nested payloads like { data: { indicators: [...], data: [...] } }
              // Resolve a "source" object to extract fields from.
              const nestedData = (initialData as any)?.data;
              const source = (nestedData && typeof nestedData === 'object' && !Array.isArray(nestedData)) ? nestedData : (initialData as any);

              const getField = (obj: any, key: string | undefined): any => (key ? obj?.[key] : undefined);
              const maybeIndicators = getField(source, indicatorField) ?? source?.indicators;
              const maybeData = getField(source, seriesField) ?? source?.data;

              // If not found on resolved source, try one more level (some responses wrap twice)
              const fallbackSource = source !== (initialData as any) ? (initialData as any) : nestedData;
              const maybeIndicators2 = (!Array.isArray(maybeIndicators) || maybeIndicators.length === 0)
                ? (getField(fallbackSource, indicatorField) ?? fallbackSource?.indicators)
                : maybeIndicators;
              const maybeData2 = (!Array.isArray(maybeData) || maybeData.length === 0)
                ? (getField(fallbackSource, seriesField) ?? fallbackSource?.data)
                : maybeData;

              if (Array.isArray(maybeIndicators2) && maybeIndicators2.length > 0 && Array.isArray(maybeData2) && maybeData2.length > 0) {
                // Respect user's radar options but DO NOT override computed indicator with an empty indicator array from config.
                const configRadar = (mergedConfig as any)?.radar;
                const configIndicator = configRadar?.indicator;
                const shouldUseConfigIndicator = Array.isArray(configIndicator) && configIndicator.length > 0;

                chartOptions.radar = {
                  ...(chartOptions.radar || {}),
                  ...(configRadar || {}),
                  indicator: shouldUseConfigIndicator ? configIndicator : maybeIndicators2
                };

                // Merge any existing series config but ensure type/data are correct for radar.
                const baseSeries = Array.isArray(chartOptions.series) && chartOptions.series.length > 0 ? chartOptions.series[0] : {};
                chartOptions.series = [
                  {
                    ...baseSeries,
                    type: 'radar',
                    data: maybeData2
                  }
                ];

                // Radar does not use cartesian axes
                if (chartOptions.xAxis !== undefined) delete (chartOptions as any).xAxis;
                if (chartOptions.yAxis !== undefined) delete (chartOptions as any).yAxis;

                didInlineData = true;
              }
            }

            const resolveArrayField = (obj: any, candidates: Array<string | undefined>): any[] | undefined => {
              for (const key of candidates) {
                if (!key) continue;
                const value = obj?.[key];
                if (Array.isArray(value)) return value;
              }
              return undefined;
            };

            const xKey = mapping?.xField || mergedConfig?.xAxis?.dataField;
            const yKey = mapping?.yField || mergedConfig?.series?.[0]?.dataField;
            const xValues = resolveArrayField(initialData as any, [xKey, 'xAxis', 'x', 'categories']);
            const yValues = resolveArrayField(initialData as any, [yKey, 'yAxis', 'y', 'values']);

            if (Array.isArray(xValues) && Array.isArray(yValues)) {
              // Inline the data into options so the subsequent setOption has the actual data
              chartOptions.xAxis = {
                ...(chartOptions.xAxis || {}),
                type: 'category',
                data: xValues
              };
              chartOptions.yAxis = {
                ...(chartOptions.yAxis || {}),
                type: 'value'
              };

              const baseSeries = Array.isArray(chartOptions.series) && chartOptions.series.length > 0 ? chartOptions.series[0] : {};
              chartOptions.series = [
                {
                  ...baseSeries,
                  type: baseSeries.type || chartType,
                  data: yValues
                }
              ];

              // Remove any non-ECharts helper fields so they don't mask real ECharts fields
              if (chartOptions.xAxis && (chartOptions.xAxis as any).dataField !== undefined) {
                delete (chartOptions.xAxis as any).dataField;
              }
              if (chartOptions.series?.[0] && (chartOptions.series[0] as any).dataField !== undefined) {
                delete (chartOptions.series[0] as any).dataField;
              }

              didInlineData = true;
            }
          }

          if (didInlineData) {
            // data is now embedded into chartOptions; skip updateChartData paths below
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
                metadata: initialData.metadata || { source: 'unknown', lastUpdated: Date.now(), version: '0.1.0' }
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
      
      
      const removeUndefined = (value: any): any => {
        if (value === undefined) return undefined;
        if (value === null) return null;
        if (typeof value === 'function') return value;
        if (Array.isArray(value)) {
          const arr = value
            .map(removeUndefined)
            .filter((v) => v !== undefined);
          return arr;
        }
        if (typeof value === 'object') {
          const out: any = {};
          Object.keys(value).forEach((k) => {
            const v = removeUndefined(value[k]);
            if (v !== undefined) out[k] = v;
          });
          return out;
        }
        return value;
      };

      const ensureSeriesTypes = (opts: any): any => {
        if (!opts || typeof opts !== 'object') return opts;
        if (!Array.isArray(opts.series)) return opts;

        const fallbackType = (mergedConfig as any)?.chartType || 'bar';
        opts.series = opts.series
          .filter((s: any) => s !== undefined && s !== null)
          .map((s: any) => {
            if (!s || typeof s !== 'object') {
              return { type: fallbackType };
            }
            if (!s.type) {
              return { ...s, type: fallbackType };
            }
            return s;
          });
        return opts;
      };

      const cleanOptions = ensureSeriesTypes(applyFunctionFormatters(removeUndefined(chartOptions), mergedConfig));

      if (EchartsPlugin.DEBUG_LOG_ECHARTS_OPTIONS) {
        // Debug: log pre-clean chart options (adapter output) before setOption
        try {
          console.log('[echarts-plugin] chartOptions (pre-clean)', {
            chartType: mergedConfig?.chartType,
            xAxis: (chartOptions as any)?.xAxis,
            yAxis: (chartOptions as any)?.yAxis,
            dataset: (chartOptions as any)?.dataset,
            seriesPreview: Array.isArray((chartOptions as any)?.series)
              ? (chartOptions as any).series.map((s: any) => ({
                  name: s?.name,
                  type: s?.type,
                  dataLen: Array.isArray(s?.data) ? s.data.length : undefined
                }))
              : undefined
          });
        } catch (_e) {
          // ignore
        }
      }

      if (EchartsPlugin.DEBUG_LOG_ECHARTS_OPTIONS) {
        // Debug: log final options (with data) and container size before setOption
        try {
          const width = container?.clientWidth || container?.offsetWidth || container?.getBoundingClientRect().width;
          const height = container?.clientHeight || container?.offsetHeight || container?.getBoundingClientRect().height;
          // Keep log concise but include data-bearing fields
          const radarIndicatorLen = Array.isArray((cleanOptions as any)?.radar?.indicator)
            ? (cleanOptions as any).radar.indicator.length
            : undefined;
          const firstSeries = Array.isArray((cleanOptions as any)?.series) ? (cleanOptions as any).series[0] : undefined;
          const firstRadarValueLen = Array.isArray(firstSeries?.data) && firstSeries?.data?.[0] && Array.isArray(firstSeries.data[0].value)
            ? firstSeries.data[0].value.length
            : undefined;
          console.log('[echarts-plugin] setOption payload', {
            chartType: mergedConfig?.chartType,
            container: { width, height },
            hasSeries: Array.isArray((cleanOptions as any)?.series) ? (cleanOptions as any).series.length : 0,
            radarIndicatorLen,
            firstRadarValueLen,
            xAxis: (cleanOptions as any)?.xAxis,
            yAxis: (cleanOptions as any)?.yAxis,
            dataset: (cleanOptions as any)?.dataset,
            seriesPreview: Array.isArray((cleanOptions as any)?.series)
              ? (cleanOptions as any).series.map((s: any) => ({
                  name: s?.name,
                  type: s?.type,
                  dataLen: Array.isArray(s?.data) ? s.data.length : undefined
                }))
              : undefined
          });
        } catch (_e) {
          // ignore
        }
      }
      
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
        const adapter = EChartsAdapterRegistry.getAdapterForFormat(chartType);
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
      // Merge config with data source defaults (simplified approach)
      mergedConfigWithDefaults = this.mergeConfig(config);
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
        this.logIncomingData(chartData, {
          phase: 'update',
          chartType: currentConfig?.chartType || 'bar'
        });
        // CRITICAL: For data updates, only update the series data, not the entire chart
        // This ensures smooth animation instead of full re-render
        const dataUpdateConfig = this.getConfig();
        
        // Check if this is UnifiedDataSet format
        if (chartData.data && Array.isArray(chartData.data) && chartData.schema && chartData.metadata) {
          updateChartData(this.chart, chartData, dataUpdateConfig);
        } else {
          // Extract data from unified format if needed
          let extractedData = chartData;
          if (chartData.data && Array.isArray(chartData.data) && chartData.data.length > 0) {
            // This is unified data format, extract the actual data
            extractedData = chartData.data[0].value;
          }
          
          updateChartData(this.chart, extractedData, dataUpdateConfig);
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

  async updateData(data: any): Promise<void> {
    await this.update(data, undefined);
  }

  async updateConfig(config: any): Promise<void> {
    await this.update(undefined, config);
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
   * Override mergeConfig to ensure ECharts theme styles are merged into options property
   * Theme styles from theme.commonStyles.chart need to be in config.options, not at root level
   */
  protected mergeConfig(config?: any): any {
    // First, merge with data source defaults (but skip theme merging from base class)
    const mergedWithDefaults = ConfigManager.mergeWithDataSourceDefaults(config || {});
    
    // Extract ECharts-specific theme styles from theme.commonStyles.chart
    let echartsOptionsFromTheme: any = {};
    if (this.theme && typeof this.theme === 'object' && 'commonStyles' in this.theme) {
      const themeKey = 'chart'; // Use 'chart' key (alias handles 'echarts' -> 'chart')
      const themeStyles = (this.theme as any).commonStyles?.[themeKey];
      
      if (themeStyles && typeof themeStyles === 'object' && Object.keys(themeStyles).length > 0) {
        // Extract all ECharts options from theme styles
        Object.keys(themeStyles).forEach(key => {
          const value = themeStyles[key];
          // Include all object properties (ECharts options are objects)
          if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
            echartsOptionsFromTheme[key] = value;
          } else if (Array.isArray(value) || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
            // Also include arrays (like color palette) and primitives
            echartsOptionsFromTheme[key] = value;
          }
        });
      }
    }
    
    // Start with merged config
    const result = { ...mergedWithDefaults };
    
    // Merge theme options into config.options (highest priority after dashboard config)
    if (Object.keys(echartsOptionsFromTheme).length > 0) {
      if (!result.options) {
        result.options = {};
      }
      
      // Deep merge theme options into existing options (theme as base, dashboard config overrides)
      result.options = this.deepMergeOptions(echartsOptionsFromTheme, result.options);
      
      // Also merge at root level for convertConfigToOptions compatibility
      // But dashboard config at root level takes precedence
      Object.keys(echartsOptionsFromTheme).forEach(key => {
        if (result[key] === undefined) {
          result[key] = echartsOptionsFromTheme[key];
        } else if (typeof result[key] === 'object' && typeof echartsOptionsFromTheme[key] === 'object' && 
                   !Array.isArray(result[key]) && !Array.isArray(echartsOptionsFromTheme[key])) {
          // Deep merge at root level too
          result[key] = this.deepMergeOptions(echartsOptionsFromTheme[key], result[key]);
        }
      });
    }
    
    return result;
  }
  
  /**
   * Deep merge ECharts options, preserving nested structures
   */
  private deepMergeOptions(target: any, source: any): any {
    const result = { ...target };
    
    Object.keys(source).forEach(key => {
      const sourceValue = source[key];
      const targetValue = target[key];
      
      if (sourceValue === null || sourceValue === undefined) {
        return;
      }
      
      // Deep merge objects (but not arrays)
      if (typeof sourceValue === 'object' && !Array.isArray(sourceValue) &&
          typeof targetValue === 'object' && !Array.isArray(targetValue) && targetValue !== null) {
        result[key] = this.deepMergeOptions(targetValue, sourceValue);
      } else {
        // Source takes precedence
        result[key] = sourceValue;
      }
    });
    
    return result;
  }

  // NOTE: mergeWithDataSourceDefaults is now handled by BasePresentationPlugin.mergeConfig()
  // This method is kept for backward compatibility but delegates to the base class
  // Developers should use this.mergeConfig() instead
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