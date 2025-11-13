/**
 * ECharts Plugin List Configuration
 */

import EchartsPlugin from './src/index';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  id: 'echarts',
  name: 'ECharts Plugin',
  category: 'visualization',
  type: 'chart',
  description: 'ECharts-based chart visualization plugin',
  capabilities: ['render', 'update', 'resize', 'interactive', 'export'],
  importPath: './src/index',
  icon: '📊',
  tags: ['chart', 'echarts', 'graph', 'visualization'],
  author: 'Visualization Platform Team',
  version: '1.0.0',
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

export const pluginClass = EchartsPlugin;

export default { pluginList, pluginClass };

