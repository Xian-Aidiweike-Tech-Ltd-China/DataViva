/**
 * Data Aggregation Plugin List Configuration
 * 
 * This file uses metadata from metadata.ts as the single source of truth.
 * Only plugin-list specific fields (importPath, icon, tags) are defined here.
 */

import DataAggregationPlugin from './src/index';
import { PLUGIN_METADATA } from './src/metadata';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  // Spread all metadata fields (id, name, version, type, description, author, capabilities, category, configSchema)
  ...PLUGIN_METADATA,
  // Ensure category is defined (required by PluginListConfig)
  category: PLUGIN_METADATA.category || 'data-preparation',
  // Plugin-list specific fields only
  importPath: './src/index',
  icon: '📊',
  tags: ['data-preparation', 'aggregation', 'group-by', 'time-series', 'window-functions', 'statistical']
};

export const pluginClass = DataAggregationPlugin;

export default { pluginList, pluginClass };

