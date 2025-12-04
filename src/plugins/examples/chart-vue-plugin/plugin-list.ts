/**
 * Chart Vue Plugin List Configuration
 * 
 * This is an example plugin demonstrating medium complexity.
 * It shows how to use Vue 3 Single File Components with the plugin system.
 */

import ChartVuePlugin from './src/index';
import { PLUGIN_METADATA } from './src/metadata';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  ...PLUGIN_METADATA,
  category: PLUGIN_METADATA.category || 'presentation',
  importPath: './src/index',
  icon: '📊',
  tags: ['chart', 'vue', 'example', 'visualization', 'bar', 'line', 'pie']
};

export const pluginClass = ChartVuePlugin;

export default { pluginList, pluginClass };

