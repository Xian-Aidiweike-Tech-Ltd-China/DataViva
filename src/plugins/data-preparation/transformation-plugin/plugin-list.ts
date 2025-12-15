/**
 * Data Transformation Plugin List Configuration
 * 
 * This file uses metadata from metadata.ts as the single source of truth.
 * Only plugin-list specific fields (importPath, icon, tags) are defined here.
 */

import DataTransformationPlugin from './src/index';
import { PLUGIN_METADATA } from './src/metadata';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  // Spread all metadata fields (id, name, version, type, description, author, capabilities, category, configSchema)
  ...PLUGIN_METADATA,
  // Ensure category is defined (required by PluginListConfig)
  category: PLUGIN_METADATA.category || 'data-preparation',
  // Plugin-list specific fields only
  importPath: './src/index',
  icon: '🔄',
  tags: ['data-preparation', 'transformation', 'type-conversion', 'unit-conversion', 'format-conversion', 'expression']
};

export const pluginClass = DataTransformationPlugin;

export default { pluginList, pluginClass };

