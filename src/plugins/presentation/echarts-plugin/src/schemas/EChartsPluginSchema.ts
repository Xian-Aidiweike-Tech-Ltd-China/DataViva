/**
 * ECharts Plugin Configuration Schema
 * 
 * This schema defines the configuration structure for the ECharts visualization plugin.
 * It provides comprehensive validation and type safety for plugin configuration.
 */

export const ECHARTS_PLUGIN_SCHEMA = {
  type: 'object',
  properties: {
    options: {
      type: 'object',
      description: 'ECharts configuration options. Accepts all ECharts option properties - any ECharts option can be configured here.',
      additionalProperties: true, // Allow all ECharts options
      properties: {
        title: {
          type: 'object',
          description: 'Chart title configuration',
          additionalProperties: true, // Allow all ECharts title options
          properties: {
            text: { type: 'string' },
            subtext: { type: 'string' },
            left: { type: 'string' },
            top: { type: 'string' },
            textStyle: { type: 'object', additionalProperties: true },
            subtextStyle: { type: 'object', additionalProperties: true }
          }
        },
        tooltip: {
          type: 'object',
          description: 'Tooltip configuration',
          additionalProperties: true, // Allow all ECharts tooltip options
          properties: {
            trigger: { type: 'string', enum: ['item', 'axis', 'none'] },
            formatter: { type: 'string' },
            backgroundColor: { type: 'string' },
            borderColor: { type: 'string' },
            textStyle: { type: 'object', additionalProperties: true }
          }
        },
        legend: {
          type: 'object',
          description: 'Legend configuration',
          additionalProperties: true, // Allow all ECharts legend options
          properties: {
            data: { type: 'array', items: { type: 'string' } },
            orient: { type: 'string', enum: ['horizontal', 'vertical'] },
            left: { type: 'string' },
            top: { type: 'string' },
            textStyle: { type: 'object', additionalProperties: true }
          }
        },
        grid: {
          type: 'object',
          description: 'Grid configuration',
          additionalProperties: true, // Allow all ECharts grid options
          properties: {
            left: { type: 'string' },
            right: { type: 'string' },
            top: { type: 'string' },
            bottom: { type: 'string' },
            containLabel: { type: 'boolean' }
          }
        },
        xAxis: {
          type: 'object',
          description: 'X-axis configuration. Can be a single object or array of objects.',
          additionalProperties: true, // Allow all ECharts axis options
          properties: {
            type: { type: 'string', enum: ['value', 'category', 'time', 'log'] },
            data: { type: 'array' },
            name: { type: 'string' },
            nameLocation: { type: 'string' },
            axisLabel: { type: 'object', additionalProperties: true },
            axisLine: { type: 'object', additionalProperties: true },
            axisTick: { type: 'object', additionalProperties: true }
          }
        },
        yAxis: {
          type: 'object',
          description: 'Y-axis configuration. Can be a single object or array of objects.',
          additionalProperties: true, // Allow all ECharts axis options
          properties: {
            type: { type: 'string', enum: ['value', 'category', 'time', 'log'] },
            data: { type: 'array' },
            name: { type: 'string' },
            nameLocation: { type: 'string' },
            axisLabel: { type: 'object', additionalProperties: true },
            axisLine: { type: 'object', additionalProperties: true },
            axisTick: { type: 'object', additionalProperties: true }
          }
        },
        series: {
          type: 'array',
          description: 'Chart series configuration',
          items: {
            type: 'object',
            additionalProperties: true, // Allow all ECharts series options
            properties: {
              name: { type: 'string' },
              type: { 
                type: 'string', 
                enum: ['line', 'bar', 'pie', 'scatter', 'radar', 'gauge', 'funnel', 'sankey', 'treemap', 'sunburst', 'parallel', 'candlestick', 'heatmap', 'map', 'lines', 'graph', 'boxplot', 'effectScatter', 'pictorialBar', 'themeRiver', 'custom']
              },
              data: { type: 'array' },
              itemStyle: { type: 'object', additionalProperties: true },
              lineStyle: { type: 'object', additionalProperties: true },
              areaStyle: { type: 'object', additionalProperties: true },
              label: { type: 'object', additionalProperties: true },
              emphasis: { type: 'object', additionalProperties: true },
              markPoint: { type: 'object', additionalProperties: true },
              markLine: { type: 'object', additionalProperties: true },
              markArea: { type: 'object', additionalProperties: true }
            }
          }
        },
        animation: {
          type: 'object',
          description: 'Animation configuration',
          additionalProperties: true, // Allow all ECharts animation options
          properties: {
            duration: { type: 'number' },
            easing: { type: 'string' },
            delay: { type: 'number' }
          }
        },
        color: {
          type: 'array',
          description: 'Color palette',
          items: { type: 'string' }
        }
      }
    },
    theme: {
      type: 'string',
      description: 'Chart theme name',
      default: 'default',
      enum: ['default', 'dark', 'light', 'vintage', 'macarons', 'infographic', 'shine', 'roma']
    },
    renderer: {
      type: 'string',
      description: 'Rendering engine',
      enum: ['canvas', 'svg'],
      default: 'canvas'
    },
    responsive: {
      type: 'boolean',
      description: 'Enable responsive chart',
      default: true
    },
    width: {
      type: 'number',
      description: 'Chart width in pixels',
      minimum: 100
    },
    height: {
      type: 'number',
      description: 'Chart height in pixels',
      minimum: 100
    },
    events: {
      type: 'object',
      description: 'Event handlers configuration',
      additionalProperties: {
        type: 'string',
        description: 'Event handler function name'
      }
    },
    notMerge: {
      type: 'boolean',
      description: 'Whether to merge with previous option',
      default: false
    },
    lazyUpdate: {
      type: 'boolean',
      description: 'Whether to update chart lazily',
      default: false
    }
  },
  required: ['options'],
  additionalProperties: true // Allow any additional properties in plugin config (e.g., custom properties, dataFormat, etc.)
};

/**
 * Validate ECharts plugin configuration
 */
export function validateEChartsConfig(config: any): { isValid: boolean; errors?: string[]; warnings?: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!config) {
    errors.push('Configuration is required');
    return { isValid: false, errors };
  }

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

  if (config.width && (typeof config.width !== 'number' || config.width < 100)) {
    errors.push('Width must be a number >= 100');
  }

  if (config.height && (typeof config.height !== 'number' || config.height < 100)) {
    errors.push('Height must be a number >= 100');
  }

  if (config.events && typeof config.events !== 'object') {
    errors.push('Events must be an object');
  }

  // Validate series if present
  if (config.options?.series) {
    if (!Array.isArray(config.options.series)) {
      errors.push('Series must be an array');
    } else {
      config.options.series.forEach((series: any, index: number) => {
        if (!series.type) {
          errors.push(`Series ${index}: type is required`);
        }
        if (!series.data) {
          warnings.push(`Series ${index}: data is recommended`);
        }
      });
    }
  }

  return {
    isValid: errors.length === 0,
    errors: errors.length > 0 ? errors : undefined,
    warnings: warnings.length > 0 ? warnings : undefined
  };
}

/**
 * Default ECharts plugin configuration
 * 
 * @deprecated Use DEFAULT_ECHARTS_OPTIONS or DEFAULT_PLUGIN_CONFIG from './config/defaults' instead.
 * This export is kept for backward compatibility.
 */
export const DEFAULT_ECHARTS_CONFIG = {
  options: {},
  theme: 'default',
  renderer: 'canvas',
  responsive: true,
  notMerge: false,
  lazyUpdate: false,
  events: {}
};

