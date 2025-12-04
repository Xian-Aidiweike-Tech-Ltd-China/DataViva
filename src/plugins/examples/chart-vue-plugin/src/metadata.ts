import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

/**
 * Chart Vue Plugin Metadata
 * 
 * This is a medium-complexity example plugin that demonstrates:
 * - Using Vue 3 Single File Components (SFC)
 * - Data visualization with charts
 * - Reactive state management
 * - Component lifecycle handling
 */
export const PLUGIN_METADATA: PluginMetadata = {
  id: 'chart-vue-example',
  name: 'Chart Vue Example',
  version: '0.1.0',
  type: 'chart' as PluginType,
  description: 'Example plugin demonstrating Vue component integration with data visualization',
  author: 'Example Developer',
  capabilities: ['render', 'update', 'resize'],
  category: 'presentation',
  platformVersion: '0.1.0',
  configSchema: {
    type: 'object',
    properties: {
      title: {
        type: 'string',
        description: 'Chart title',
        default: 'My Chart'
      },
      chartType: {
        type: 'string',
        enum: ['bar', 'line', 'pie'],
        description: 'Chart type',
        default: 'bar'
      },
      colors: {
        type: 'array',
        items: { type: 'string' },
        description: 'Chart colors',
        default: ['#409EFF', '#67C23A', '#E6A23C', '#F56C6C', '#909399']
      },
      showLegend: {
        type: 'boolean',
        description: 'Show legend',
        default: true
      }
    }
  }
};

