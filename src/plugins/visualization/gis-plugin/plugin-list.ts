/**
 * Visualization GIS Plugin registration
 *
 * Keeps plugin metadata co-located with the plugin implementation so the registry
 * can auto-discover it via import.meta.glob.
 */

import VisualizationGisPlugin from './src';
import { PLUGIN_METADATA } from './src/metadata';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  ...PLUGIN_METADATA,
  category: PLUGIN_METADATA.category || 'presentation',
  importPath: './src/index',
  icon: '🗺️',
  tags: ['gis', 'map', 'cesium', 'visualization']
};

export const pluginClass = VisualizationGisPlugin;

export default { pluginList, pluginClass };

