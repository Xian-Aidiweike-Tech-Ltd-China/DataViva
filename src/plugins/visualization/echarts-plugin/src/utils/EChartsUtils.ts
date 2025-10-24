/**
 * ECharts Plugin Utilities
 * 
 * This module contains utility functions for the ECharts visualization plugin.
 * It provides helper functions for configuration conversion, data updates, and event handling.
 */

import type * as echarts from 'echarts';
import { DataAdapterRegistry } from '@/core/data-adapters';
import type { UnifiedDataSet } from '@/types/data-protocol';

/**
 * Convert simplified config structure to ECharts options format
 */
export function convertConfigToOptions(config: any): any {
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
  } else if (config.chartType) {
    // If no series defined but chartType is specified, create a basic series
    options.series = [{
      type: config.chartType,
      data: []
    }];
  }
  
  // Add any other options directly
  Object.keys(config).forEach(key => {
    if (!['title', 'xAxis', 'yAxis', 'series', 'chartType', 'theme', 'renderer', 'responsive', 'events'].includes(key)) {
      options[key] = config[key];
    }
  });
  
  return options;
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
  
  console.log(`[EChartsUtils] updateChartData called with:`, data);
  
  // Check if data is in UnifiedDataSet format
  if (isUnifiedDataSet(data)) {
    console.log(`[EChartsUtils] Detected UnifiedDataSet format, using data adapter`);
    updateChartWithUnifiedData(chart, data, config);
    return;
  }
  
  if (data.series && Array.isArray(data.series)) {
    // Update series data
    data.series.forEach((seriesUpdate: any) => {
      if (seriesUpdate.id !== undefined) {
        // Update by series index
        chart.setOption({
          series: [{
            id: seriesUpdate.id,
            data: seriesUpdate.data
          }]
        });
      } else if (seriesUpdate.name !== undefined) {
        // Update by series name
        chart.setOption({
          series: [{
            name: seriesUpdate.name,
            data: seriesUpdate.data
          }]
        });
      }
    });
  } else if (data.dataset) {
    // Update dataset
    chart.setOption({
      dataset: data.dataset
    });
  } else if (data.option) {
    // Update entire option
    chart.setOption(data.option, data.notMerge, data.lazyUpdate);
  } else {
    // Handle legacy data formats (backward compatibility)
    console.log(`[EChartsUtils] Converting legacy data format to ECharts format:`, data);
    updateChartWithLegacyData(chart, data);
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
    // Get chart type from config or existing options or default to 'bar'
    const chartType = config?.chartType || chart.getOption().series?.[0]?.type || 'bar';
    
    console.log(`[EChartsUtils] Using chart type: ${chartType} for UnifiedDataSet`);
    console.log(`[EChartsUtils] UnifiedDataSet data:`, unifiedData);
    console.log(`[EChartsUtils] Config:`, config);
    
    // Use data adapter to convert UnifiedDataSet to ECharts format
    const adapter = DataAdapterRegistry.getAdapterForFormat(chartType);
    console.log(`[EChartsUtils] Found adapter for ${chartType}:`, adapter ? 'Yes' : 'No');
    
    if (adapter) {
      // Pass data format hints from config to adapter
      const adapterOptions = {
        ...(config?.dataFormat ? {
          xField: config.dataFormat.xField,
          yField: config.dataFormat.yField,
          nameField: config.dataFormat.nameField,
          valueField: config.dataFormat.valueField,
          ...config.dataFormat
        } : {}),
        ...(config?.dataMapping ? { dataMapping: config.dataMapping } : {}),
        ...(config?.validation ? { validation: config.validation } : {}),
        ...(config?.series ? { series: config.series } : {})
      };
      
      console.log(`[EChartsUtils] Adapter options:`, adapterOptions);
      
      const chartOptions = adapter.adapt(unifiedData, chartType, adapterOptions);
      console.log(`[EChartsUtils] Data adapter generated options:`, chartOptions);
      chart.setOption(chartOptions);
      console.log(`[EChartsUtils] Chart updated with UnifiedDataSet data`);
    } else {
      console.warn(`[EChartsUtils] No adapter found for chart type: ${chartType}, falling back to legacy conversion`);
      updateChartWithLegacyData(chart, unifiedData);
    }
  } catch (error) {
    console.error(`[EChartsUtils] Error updating chart with UnifiedDataSet:`, error);
    // Fallback to legacy conversion
    updateChartWithLegacyData(chart, unifiedData);
  }
}

/**
 * Update chart with legacy data format (backward compatibility)
 */
function updateChartWithLegacyData(chart: echarts.ECharts | null, data: any): void {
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
      console.log(`[EChartsUtils] Found x-axis: ${xAxisKey}, y-axis: ${yAxisKey}`);
      
      const chartOptions = {
        xAxis: {
          type: 'category',
          data: data[xAxisKey]
        },
        yAxis: {
          type: 'value'
        },
        series: [{
          type: 'bar',
          data: data[yAxisKey]
        }]
      };
      
      console.log(`[EChartsUtils] Setting chart options:`, chartOptions);
      chart.setOption(chartOptions);
      console.log(`[EChartsUtils] Updated chart with legacy data`);
    } else {
      console.warn(`[EChartsUtils] Could not identify x-axis and y-axis data from:`, keys);
    }
  } else {
    console.warn(`[EChartsUtils] Unknown data format:`, data);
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
      console.log(`[EChartsPlugin] Resizing to container dimensions: ${width}x${height}`);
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
  
  console.log(`[EChartsUtils] Container dimensions: ${containerWidth}x${containerHeight}, calculated: ${width}x${height}`);
  
  return { width, height };
}

