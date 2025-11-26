/**
 * Plugin List Configuration Template
 * 
 * This file uses metadata from metadata.ts as the single source of truth.
 * Only plugin-list specific fields (importPath, icon, tags) are defined here.
 * 
 * Instructions:
 * 1. Replace 'MyPresentationPlugin' with your plugin class name
 * 2. Update metadata in src/metadata.ts (all plugin info goes there)
 * 3. Only update icon and tags here (plugin-list specific fields)
 * 4. Update the importPath if your main file is in a different location
 * 
 * No plugin instantiation needed - metadata is imported statically!
 */

import MyPresentationPlugin from './src/index';
import { PLUGIN_METADATA } from './src/metadata';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  // Spread all metadata fields (id, name, version, type, description, author, capabilities, category, configSchema)
  ...PLUGIN_METADATA,
  // Ensure category is defined (required by PluginListConfig)
  category: PLUGIN_METADATA.category || 'presentation',
  // Plugin-list specific fields only
  importPath: './src/index', // Path to your main plugin file (relative to this file)
  icon: '📊', // Icon emoji or character
  tags: ['chart', 'visualization', 'template'] // Tags for categorization
};

export const pluginClass = MyPresentationPlugin;

export default { pluginList, pluginClass };

