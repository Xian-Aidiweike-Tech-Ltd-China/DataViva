/**
 * Data Source Plugin List Configuration
 * 
 * This file uses metadata from metadata.ts as the single source of truth.
 * Only plugin-list specific fields (importPath, icon, tags) are defined here.
 * 
 * No plugin instantiation needed - metadata is imported statically!
 */

import MyDataSourcePlugin from './src/index';
import { PLUGIN_METADATA } from './src/metadata';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  // Spread all metadata fields (id, name, version, type, description, author, capabilities, category, configSchema)
  ...PLUGIN_METADATA,
  // Ensure category is defined (required by PluginListConfig)
  category: PLUGIN_METADATA.category || 'data-source',
  // Plugin-list specific fields only
  importPath: './src/index',
  icon: '📊',
  tags: ['data-source', 'http'],
  // IMPORTANT: Declare the data source type this plugin handles
  // This allows automatic registration with DataSourceManager without modifying core files
  // Example: 'http', 'static', 'websocket', 'database', 'kafka', or your custom type
  dataSourceType: 'my-custom-type' // Change this to your data source type
};

export const pluginClass = MyDataSourcePlugin;

export default { pluginList, pluginClass };

