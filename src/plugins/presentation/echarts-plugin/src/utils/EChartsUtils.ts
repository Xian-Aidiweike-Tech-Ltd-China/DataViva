/**
 * ECharts Plugin Utilities
 * 
 * This module contains utility functions for the ECharts visualization plugin.
 * It provides helper functions for configuration conversion, data updates, and event handling.
 */

import type * as echarts from 'echarts';
import { EChartsAdapterRegistry } from '../adapters';
import type { UnifiedDataSet } from '@/types/data-protocol';

const DEBUG_ECHARTS_OPTIONS = false;

/**
 * Convert simplified config structure to ECharts options format
 */
export function convertConfigToOptions(config: any): any {
  // Convert simplified config structure to ECharts options format
  const options: any = {};
  
  // Add title if provided and not empty
  // If title is explicitly set to empty string, hide it
  if (config.title !== undefined && config.title !== null) {
    if (typeof config.title === 'string' && config.title.trim() === '') {
      // Explicitly hide title if it's an empty string
      options.title = {
        show: false
      };
    } else if (typeof config.title === 'string' && config.title.trim() !== '') {
      // Show title if it's a non-empty string
      options.title = {
        text: config.title,
        left: 'center'
      };
    } else if (typeof config.title === 'object') {
      // If title is an object, use it directly but ensure show is set correctly
      options.title = {
        ...config.title,
        show: config.title.show !== false && (config.title.text || config.title.subtext)
      };
    }
  }
  
  // Add tooltip
  options.tooltip = {
    trigger: 'axis'
  };
  
  // Add legend if there are multiple series (only if not explicitly provided)
  if (config.series && config.series.length > 1 && !config.legend) {
    options.legend = {
      data: config.series.map((s: any) => s.name),
      top: config.title ? 30 : 10
    };
  }
  
  // Add grid only if not explicitly provided in config
  // This prevents default grid from overriding user's grid configuration
  if (!config.grid) {
    options.grid = {
      left: '15%',
      right: '10%',
      bottom: '3%',
      top: '10%', // Add default top to ensure proper spacing
      containLabel: true // Default to true to ensure labels are contained within grid
    };
  }
  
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
  } else if (config.chartType) {
    // If no series defined but chartType is specified, create a basic series
    options.series = [{
      type: config.chartType,
      data: []
    }];
  }
  
  // Add any other options directly (including grid if provided)
  Object.keys(config).forEach(key => {
    if (!['title', 'xAxis', 'yAxis', 'series', 'chartType', 'theme', 'renderer', 'responsive', 'events'].includes(key)) {
      options[key] = config[key];
    }
  });
  
  // Explicitly ensure grid is set if provided in config
  if (config.grid) {
    options.grid = config.grid;
  }
  
  return options;
}

function compileFormatterFunction(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();

  if (!trimmed) return value;
  if (!trimmed.startsWith('function') && !trimmed.startsWith('(') && !trimmed.includes('=>')) {
    return value;
  }

  try {
    const fn = new Function(`return (${trimmed});`)();
    return typeof fn === 'function' ? fn : value;
  } catch {
    return value;
  }
}

function applyAxisFormatter(axis: any): any {
  if (!axis || typeof axis !== 'object') return axis;

  if (Array.isArray(axis)) {
    return axis.map(applyAxisFormatter);
  }

  if (axis.axisLabel && typeof axis.axisLabel === 'object') {
    const next = { ...axis };
    next.axisLabel = { ...axis.axisLabel };
    next.axisLabel.formatter = compileFormatterFunction(axis.axisLabel.formatter);
    return next;
  }

  return axis;
}

function applyTooltipFormatter(tooltip: any): any {
  if (!tooltip || typeof tooltip !== 'object') return tooltip;
  if (Array.isArray(tooltip)) return tooltip.map(applyTooltipFormatter);
  if ('formatter' in tooltip) {
    return { ...tooltip, formatter: compileFormatterFunction((tooltip as any).formatter) };
  }
  return tooltip;
}

function applySeriesFormatter(series: any): any {
  if (!series || typeof series !== 'object') return series;
  if (Array.isArray(series)) return series.map(applySeriesFormatter);

  const next: any = { ...series };

  if (next.label && typeof next.label === 'object') {
    next.label = { ...next.label };
    next.label.formatter = compileFormatterFunction(next.label.formatter);
  }
  if (next.emphasis && typeof next.emphasis === 'object') {
    next.emphasis = { ...next.emphasis };
    if (next.emphasis.label && typeof next.emphasis.label === 'object') {
      next.emphasis.label = { ...next.emphasis.label };
      next.emphasis.label.formatter = compileFormatterFunction(next.emphasis.label.formatter);
    }
  }

  return next;
}

export function applyFunctionFormatters(options: any, config?: any): any {
  if (!config?.enableFunctionFormatters) return options;
  if (!options || typeof options !== 'object') return options;

  const next = { ...options };
  if ('xAxis' in next) {
    (next as any).xAxis = applyAxisFormatter((next as any).xAxis);
  }
  if ('yAxis' in next) {
    (next as any).yAxis = applyAxisFormatter((next as any).yAxis);
  }
  if ('tooltip' in next) {
    (next as any).tooltip = applyTooltipFormatter((next as any).tooltip);
  }
  if ('series' in next) {
    (next as any).series = applySeriesFormatter((next as any).series);
  }
  return next;
}

/**
 * Setup event handlers for ECharts chart
 */
export function setupEventHandlers(
  chart: echarts.ECharts | null, 
  events: Record<string, string>,
  emitFunction: (event: string, data: any) => void
): void {
  if (!chart || !events) return;
  
  Object.entries(events).forEach(([eventName, handlerName]) => {
    chart.on(eventName, (params: any) => {
      emitFunction(handlerName, {
        event: eventName,
        params: params,
        chart: chart
      });
    });
  });
}

/**
 * Update chart data
 */
export function updateChartData(chart: echarts.ECharts | null, data: any, config?: any): void {
  if (!chart) return;
  
  // CRITICAL: Enable smooth animation for data updates by default
  // ECharts supports animationDuration and animationEasing as top-level options
  const animationDuration = config?.animation !== false 
    ? (config?.animation?.duration ?? config?.animationDuration ?? 750)
    : 0;
  const animationEasing = config?.animation !== false
    ? (config?.animation?.easing ?? config?.animationEasing ?? 'cubicOut')
    : 'linear';
  
  // Check if data is in UnifiedDataSet format
  if (isUnifiedDataSet(data)) {
    updateChartWithUnifiedData(chart, data, config);
    return;
  }
  
  if (data.series && Array.isArray(data.series)) {
    // Get existing series to preserve their types
    const existingOptions = chart.getOption();
    const existingSeries = (existingOptions.series as any[]) || [];
    
    // Update series data while preserving types
    data.series.forEach((seriesUpdate: any, index: number) => {
      const existingSeriesItem = existingSeries[index] || {};
      const updateOption: any = {
        series: [{
          type: existingSeriesItem.type || config?.series?.[index]?.type || 'line', // Preserve type
          data: seriesUpdate.data
        }]
      };
      
      // Enable animation for smooth transitions using top-level properties
      if (animationDuration > 0) {
        updateOption.animationDuration = animationDuration;
        updateOption.animationEasing = animationEasing;
      }
      
      if (seriesUpdate.id !== undefined) {
        // Update by series index
        const matchingSeries = existingSeries.find((s: any) => s.id === seriesUpdate.id);
        updateOption.series[0].id = seriesUpdate.id;
        updateOption.series[0].type = matchingSeries?.type || existingSeriesItem.type || config?.series?.[index]?.type || 'line';
        chart.setOption(applyFunctionFormatters(updateOption, config), false); // Use merge mode (false = merge, true = replace)
      } else if (seriesUpdate.name !== undefined) {
        // Update by series name
        const matchingSeries = existingSeries.find((s: any) => s.name === seriesUpdate.name);
        updateOption.series[0].name = seriesUpdate.name;
        updateOption.series[0].type = matchingSeries?.type || existingSeriesItem.type || config?.series?.find((s: any) => s.name === seriesUpdate.name)?.type || 'line';
        chart.setOption(applyFunctionFormatters(updateOption, config), false); // Use merge mode (false = merge, true = replace)
      }
    });
  } else if (data.dataset) {
    // Update dataset with animation
    const updateOption: any = { dataset: data.dataset };
    // Always set animation props explicitly so callers can rely on them
    // (and to ensure disabling animation produces deterministic output)
    updateOption.animationDuration = animationDuration;
    updateOption.animationEasing = animationEasing;
    if (config?.animation === false) {
      updateOption.animation = false;
    }
    chart.setOption(applyFunctionFormatters(updateOption, config), false); // Use merge mode for smooth transitions (false = merge, true = replace)
  } else if (data.option) {
    // Update entire option - preserve animation if not explicitly set
    const updateOption = { ...data.option };
    if (animationDuration > 0 && !updateOption.animationDuration) {
      updateOption.animationDuration = animationDuration;
      updateOption.animationEasing = animationEasing;
    }
    if (config?.animation === false) {
      updateOption.animationDuration = 0;
      updateOption.animation = false;
    }
    // Use merge mode by default for smooth transitions (false = merge, true = replace)
    chart.setOption(applyFunctionFormatters(updateOption, config), data.notMerge !== undefined ? data.notMerge : false, data.lazyUpdate);
  } else {
    // Handle legacy data formats (backward compatibility)
    updateChartWithLegacyData(chart, data, config);
  }
}

/**
 * Check if data is in UnifiedDataSet format
 */
function isUnifiedDataSet(data: any): data is UnifiedDataSet {
  return data && 
         typeof data === 'object' && 
         Array.isArray(data.data) && 
         data.schema && 
         data.metadata &&
         typeof data.id === 'string';
}

/**
 * Update chart with UnifiedDataSet format using data adapter
 */
function updateChartWithUnifiedData(chart: echarts.ECharts | null, unifiedData: UnifiedDataSet, config?: any): void {
  if (!chart) return;
  
  try {
    // Get chart type from config series first, then chartType, then existing options, or default to 'bar'
    const existingOptions = chart.getOption();
    const existingSeries = (existingOptions.series as any[]) || [];
    const chartType = config?.series?.[0]?.type || config?.chartType || existingSeries[0]?.type || 'bar';
    
    // Use data adapter to convert UnifiedDataSet to ECharts format
    const adapter = EChartsAdapterRegistry.getAdapterForFormat(chartType);
    
    if (adapter) {
      // Pass data format hints from config to adapter
      const mapping = (config as any)?.fieldMapping || (config as any)?.dataFormat;
      const transforms = (config as any)?.transforms || (config as any)?.dataMapping;
      const adapterOptions = {
        chartType: chartType,
        ...(mapping ? { dataFormat: mapping } : {}),
        ...(mapping ? {
          xField: mapping.xField,
          yField: mapping.yField,
          nameField: mapping.nameField,
          valueField: mapping.valueField,
          ...mapping
        } : {}),
        ...(transforms ? { dataMapping: transforms } : {}),
        ...(config?.validation ? { validation: config.validation } : {}),
        ...(config?.series ? { series: config.series } : {}),
        ...(config?.xAxis ? { xAxis: config.xAxis } : {}),
        ...(config?.yAxis ? { yAxis: config.yAxis } : {})
      };
      
      const chartOptions = adapter.adapt(unifiedData, chartType, adapterOptions);

      const mergeAxis = (baseAxis: any, overrideAxis: any): any => {
        if (!overrideAxis) return baseAxis;
        if (!baseAxis) return overrideAxis;

        if (Array.isArray(baseAxis) && Array.isArray(overrideAxis)) {
          return baseAxis.map((axis, idx) => ({
            ...axis,
            ...(overrideAxis[idx] ?? {})
          }));
        }

        if (!Array.isArray(baseAxis) && !Array.isArray(overrideAxis) && typeof baseAxis === 'object' && typeof overrideAxis === 'object') {
          return {
            ...baseAxis,
            ...overrideAxis
          };
        }

        return overrideAxis;
      };

      if (config?.xAxis) {
        chartOptions.xAxis = mergeAxis(chartOptions.xAxis, config.xAxis);
      }
      if (config?.yAxis) {
        chartOptions.yAxis = mergeAxis(chartOptions.yAxis, config.yAxis);
      }

      const getFirstAxis = (axis: any): any => {
        if (!axis) return undefined;
        return Array.isArray(axis) ? axis[0] : axis;
      };

      const setFirstAxis = (axis: any, firstAxisValue: any): any => {
        if (!axis) return firstAxisValue;
        if (Array.isArray(axis)) {
          return [firstAxisValue, ...axis.slice(1)];
        }
        return firstAxisValue;
      };

      // Fallback: if dashboard config uses xAxis.dataField (custom extension) but adapter didn't
      // populate xAxis.data, fill it from UnifiedDataSet.value[dataField]. This is a non-destructive
      // fallback: we only fill when data is missing.
      const xAxisFromOptions = getFirstAxis(chartOptions.xAxis);
      const configuredDataField = config?.xAxis?.dataField;
      if (
        xAxisFromOptions &&
        xAxisFromOptions.type === 'category' &&
        (xAxisFromOptions.data === undefined || (Array.isArray(xAxisFromOptions.data) && xAxisFromOptions.data.length === 0)) &&
        typeof configuredDataField === 'string' &&
        configuredDataField.length > 0
      ) {
        const maybeValue = (unifiedData as any)?.data?.[0]?.value;
        const maybeAxisData = maybeValue && typeof maybeValue === 'object' ? (maybeValue as any)[configuredDataField] : undefined;
        if (Array.isArray(maybeAxisData)) {
          chartOptions.xAxis = setFirstAxis(chartOptions.xAxis, {
            ...xAxisFromOptions,
            data: maybeAxisData
          });
        }
      }

      // Defensive normalize: avoid labels rendering as "[object Object]".
      // Only normalize common object-item forms (value/name) to avoid breaking advanced ECharts configs.
      const normalizeAxisLabels = (axis: any): any => {
        const resolved = getFirstAxis(axis);
        if (!resolved || resolved.type !== 'category' || !Array.isArray(resolved.data)) return axis;
        const normalized = resolved.data.map((item: any) => {
          if (item && typeof item === 'object') {
            if ('value' in item) return (item as any).value;
            if ('name' in item) return (item as any).name;
          }
          return item;
        });
        return setFirstAxis(axis, {
          ...resolved,
          data: normalized
        });
      };

      chartOptions.xAxis = normalizeAxisLabels(chartOptions.xAxis);

      if (DEBUG_ECHARTS_OPTIONS) {
        console.log('[echarts-plugin] chartOptions (after adapter+merge+fallback)', {
          chartType,
          chartOptions
        });
      }
      
      // Preserve grid configuration from config if available
      // This is critical because adapters may create default grid settings that override user config
      if (config?.grid) {
        // Get existing grid to merge with, but config takes priority
        const existingGrid = (existingOptions.grid as any) || {};
        chartOptions.grid = {
          ...existingGrid, // Preserve existing grid settings first
          ...chartOptions.grid, // Keep any grid settings from adapter
          ...config.grid // Override with user's grid config (takes priority)
        };
      } else {
        // If no config grid, preserve existing grid if it exists
        const existingGrid = (existingOptions.grid as any);
        if (existingGrid && Object.keys(existingGrid).length > 0) {
          chartOptions.grid = {
            ...existingGrid,
            ...chartOptions.grid // Merge with adapter grid but existing takes priority
          };
        }
      }
      
      // Preserve legend configuration from config if available
      // This ensures legends are shown even when adapters don't include them
      if (config?.legend) {
        chartOptions.legend = {
          ...chartOptions.legend, // Keep any legend settings from adapter
          ...config.legend, // Override with user's legend config (takes priority)
          show: config.legend.show !== false // Ensure show is true unless explicitly false
        };
      } else {
        // If no config legend but there are multiple series, ensure legend is shown
        if (chartOptions.series && chartOptions.series.length > 1) {
          if (!chartOptions.legend) {
            chartOptions.legend = {
              show: true,
              data: chartOptions.series.map((s: any) => s.name || s.data?.name || 'Series')
            };
          } else if (chartOptions.legend && chartOptions.legend.show !== false) {
            chartOptions.legend.show = true;
          }
        }
      }
      
      // Preserve series types from config if available
      if (config?.series && Array.isArray(config.series) && chartOptions.series) {
        chartOptions.series = chartOptions.series.map((adaptedSeries: any, index: number) => {
          const configSeries = config.series[index];
          if (configSeries && configSeries.type) {
            // Preserve data from adapter if it exists (data source provided data)
            const adaptedData = adaptedSeries.data;
            return {
              ...adaptedSeries,
              type: configSeries.type, // Preserve type from config
              ...configSeries, // Merge other config properties
              // CRITICAL: Preserve data from adapter if it exists, otherwise use config data
              data: adaptedData !== undefined ? adaptedData : (configSeries.data !== undefined ? configSeries.data : adaptedSeries.data)
            };
          }
          return adaptedSeries;
        });
      }
      
      // Check if chart already has series (update) or not (initial render)
      const hasExistingSeries = existingSeries && existingSeries.length > 0;
      
      // CRITICAL: For smooth animation during updates, only update series and xAxis data
      // For initial render, set full options to ensure chart is properly initialized
      let updateOption: any;
      
      if (hasExistingSeries) {
        // UPDATE MODE: Only update series data to enable smooth animation
        // CRITICAL: Preserve series IDs and names from existing series to ensure proper matching
        // This prevents ECharts from replacing series instead of updating them
        const updatedSeries = chartOptions.series.map((newSeries: any, index: number) => {
          const existingSeriesItem = existingSeries[index];
          if (existingSeriesItem) {
            // Preserve ID and name from existing series to ensure proper matching
            return {
              ...newSeries,
              id: existingSeriesItem.id || newSeries.id,
              name: existingSeriesItem.name || newSeries.name
            };
          }
          return newSeries;
        });
        
        updateOption = {
          series: updatedSeries
        };

        if (chartOptions.yAxis) {
          updateOption.yAxis = chartOptions.yAxis;
        } else if (config?.yAxis) {
          updateOption.yAxis = config.yAxis;
        }
        
        // Also update xAxis data if it changed (for category axes)
        if (chartOptions.xAxis) {
          const existingXAxis = (existingOptions.xAxis as any) || {};
          
          // Only update xAxis if it's a category axis and data changed
          if (chartOptions.xAxis.type === 'category' && chartOptions.xAxis.data) {
            updateOption.xAxis = {
              ...chartOptions.xAxis,
              data: chartOptions.xAxis.data
            };
          } else if (chartOptions.xAxis.type && chartOptions.xAxis.type !== existingXAxis.type) {
            // Type changed, need to update
            updateOption.xAxis = chartOptions.xAxis;
          }
        }
      } else {
        // INITIAL RENDER MODE: Set full options to initialize the chart
        updateOption = chartOptions;
      }
      
      // CRITICAL: Enable smooth animation for data updates by default
      // ECharts supports animationDuration and animationEasing as top-level options
      // Only override if animation is explicitly disabled in config
      if (config?.animation !== false) {
        // Set global animation configuration using top-level properties
        const animationDuration = config?.animation?.duration ?? config?.animationDuration ?? (hasExistingSeries ? 750 : 1000);
        const animationEasing = config?.animation?.easing ?? config?.animationEasing ?? 'cubicOut';
        
        // Use ECharts top-level animation properties
        updateOption.animationDuration = animationDuration;
        updateOption.animationEasing = animationEasing;
        
        // Also support nested animation object format for compatibility
        if (config?.animation && typeof config.animation === 'object') {
          updateOption.animation = {
            duration: animationDuration,
            easing: animationEasing,
            delay: config.animation.delay ?? 0
          };
        }
      } else {
        // Explicitly disable animation if config says so
        updateOption.animationDuration = 0;
        updateOption.animation = false;
      }
      
      // CRITICAL: Use merge mode for updates (smooth animation), replace mode for initial render
      // notMerge: false means merge (for updates), true means replace (for initial render)

      if (DEBUG_ECHARTS_OPTIONS) {
        console.log('[echarts-plugin] setOption payload', {
          chartType,
          hasExistingSeries,
          updateOption
        });
      }

      chart.setOption(applyFunctionFormatters(updateOption, config), !hasExistingSeries);
    } else {
      updateChartWithLegacyData(chart, unifiedData, config);
    }
  } catch (error) {
    // Fallback to legacy conversion
    updateChartWithLegacyData(chart, unifiedData, config);
  }
}

/**
 * Update chart with legacy data format (backward compatibility)
 */
function updateChartWithLegacyData(chart: echarts.ECharts | null, data: any, config?: any): void {
  if (!chart) return;
  
  // Check if data has x-axis and y-axis arrays (common format)
  const keys = Object.keys(data);
  if (keys.length >= 2) {
    // Find potential x-axis data (usually strings or categories)
    const xAxisKey = keys.find(key => 
      Array.isArray(data[key]) && 
      data[key].length > 0 && 
      (typeof data[key][0] === 'string' || typeof data[key][0] === 'number')
    );
    
    // Find potential y-axis data (usually numbers)
    const yAxisKey = keys.find(key => 
      Array.isArray(data[key]) && 
      data[key].length > 0 && 
      typeof data[key][0] === 'number' &&
      key !== xAxisKey
    );
    
    if (xAxisKey && yAxisKey) {
      const existingOptions = chart.getOption();
      const existingSeries = (existingOptions.series as any[]) || [];
      const preferredType = config?.series?.[0]?.type || config?.chartType || existingSeries[0]?.type || 'bar';
      
      const chartOptions: any = {
        xAxis: {
          type: 'category',
          data: data[xAxisKey]
        },
        yAxis: {
          type: 'value'
        },
        series: [{
          type: preferredType,
          data: data[yAxisKey]
        }]
      };
      
      // Enable smooth animation for legacy data updates using top-level properties
      chartOptions.animationDuration = 750;
      chartOptions.animationEasing = 'cubicOut';
      
      chart.setOption(chartOptions, false); // Use merge mode for smooth transitions (false = merge, true = replace)
    }
  }
}

/**
 * Create responsive resize handler
 */
export function createResizeHandler(
  chart: echarts.ECharts | null,
  container: HTMLElement | null
): () => void {
  return () => {
    if (chart && container) {
      const width = container.offsetWidth;
      const height = container.offsetHeight;
      chart.resize({ width, height });
    }
  };
}

/**
 * Validate ECharts configuration
 */
export function validateEChartsOptions(options: any): { isValid: boolean; errors?: string[] } {
  const errors: string[] = [];
  
  if (!options) {
    errors.push('Options are required');
    return { isValid: false, errors };
  }
  
  if (options.series && !Array.isArray(options.series)) {
    errors.push('Series must be an array');
  }
  
  if (options.xAxis && typeof options.xAxis !== 'object') {
    errors.push('X-axis must be an object');
  }
  
  if (options.yAxis && typeof options.yAxis !== 'object') {
    errors.push('Y-axis must be an object');
  }
  
  return {
    isValid: errors.length === 0,
    errors: errors.length > 0 ? errors : undefined
  };
}

/**
 * Get default ECharts theme
 */
export function getDefaultTheme(): string {
  return 'default';
}

/**
 * Get supported renderers
 */
export function getSupportedRenderers(): string[] {
  return ['canvas', 'svg'];
}

/**
 * Check if renderer is supported
 */
export function isRendererSupported(renderer: string): boolean {
  return getSupportedRenderers().includes(renderer);
}

/**
 * Get default chart dimensions
 */
export function getDefaultDimensions(): { width: number; height: number } {
  return { width: 400, height: 300 };
}

/**
 * Calculate optimal chart dimensions based on container
 */
export function calculateOptimalDimensions(container: HTMLElement): { width: number; height: number } {
  const containerWidth = container.clientWidth || container.offsetWidth;
  const containerHeight = container.clientHeight || container.offsetHeight;
  
  const width = Math.max(containerWidth || 400, 200);
  const height = Math.max(containerHeight || 300, 200);
  
  
  return { width, height };
}

