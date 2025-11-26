/**
 * GIS Plugin Metadata
 * 
 * This file contains the plugin metadata - the single source of truth.
 * It's imported by both the plugin class and plugin-list.ts to avoid duplication.
 */

import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
import { GIS_PLUGIN_SCHEMA } from './schemas';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'gis',
  name: 'GIS Plugin',
  version: '0.1.0',
  type: 'map' as PluginType,
  description: '3D GIS visualization plugin using Cesium with Three.js integration for extended 3D model support',
  author: 'DataViva Team',
  capabilities: ['render', 'update', 'resize', 'interactive', '3d', 'gis', 'hybrid-models'],
  category: 'presentation',
  configSchema: GIS_PLUGIN_SCHEMA
};

