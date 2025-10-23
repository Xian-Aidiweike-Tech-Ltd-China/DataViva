/**
 * ECharts Plugin Utilities
 * 
 * This module contains utility functions for the ECharts visualization plugin.
 * It provides helper functions for configuration conversion, data updates, and event handling.
 */

import type * as echarts from 'echarts';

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
export function updateChartData(chart: echarts.ECharts | null, data: any): void {
  if (!chart) return;
  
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
  }
  
  if (data.dataset) {
    // Update dataset
    chart.setOption({
      dataset: data.dataset
    });
  }
  
  if (data.option) {
    // Update entire option
    chart.setOption(data.option, data.notMerge, data.lazyUpdate);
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
  
  return { width, height };
}

