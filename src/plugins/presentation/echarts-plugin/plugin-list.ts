/**
 * ECharts Plugin List Configuration
 */

import EchartsPlugin from './src/index';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  id: 'echarts',
  name: 'ECharts Plugin',
  category: 'presentation',
  type: 'chart',
  description: 'ECharts-based chart visualization plugin',
  capabilities: ['render', 'update', 'resize', 'interactive', 'export'],
  importPath: './src/index',
  icon: '📊',
  tags: ['chart', 'echarts', 'graph', 'visualization'],
  author: 'DataViva Team',
  version: '0.1.0',
  configSchema: {
    type: 'object',
    additionalProperties: true, // Allow any properties - all ECharts options and custom properties can be configured
    properties: {
      options: {
        type: 'object',
        description: 'ECharts configuration options. Accepts all ECharts option properties.',
        additionalProperties: true // Allow all ECharts options
      },
      theme: {
        type: 'string',
        description: 'Chart theme name',
        default: 'default',
        enum: ['default', 'dark', 'light', 'vintage', 'macarons', 'infographic', 'shine', 'roma']
      },
      renderer: {
        type: 'string',
        enum: ['canvas', 'svg'],
        default: 'canvas',
        description: 'Rendering engine'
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
    required: ['options']
  }
};

export const pluginClass = EchartsPlugin;

export default { pluginList, pluginClass };

