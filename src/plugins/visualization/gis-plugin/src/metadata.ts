/**
 * Visualization GIS Plugin Metadata
 *
 * Acts as the single source of truth for plugin descriptors so both the plugin class
 * and plugin registry consume the exact same information.
 */

import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
import { GIS_PLUGIN_SCHEMA } from './schemas/GISPluginSchema';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'visualization-gis',
  name: 'Visualization GIS Plugin',
  version: '0.1.0',
  type: 'map' as PluginType,
  description: 'Hybrid Cesium/Three.js GIS visualization focused on 3D entity rendering.',
  author: 'DataViva Team',
  capabilities: ['render', 'update', 'resize', 'interactive', '3d', 'map'],
  category: 'presentation',
  configSchema: GIS_PLUGIN_SCHEMA
};

export default PLUGIN_METADATA;

