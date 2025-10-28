/**
 * GIS Plugin List Configuration
 */

import GisPlugin from './src/index';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  id: 'gis-plugin',
  name: 'GIS Plugin',
  category: 'visualization',
  type: 'map',
  description: 'CesiumJS-based 3D map visualization plugin',
  capabilities: ['render', 'update', 'resize', 'interactive', '3d'],
  importPath: './src/index',
  icon: '🗺️',
  tags: ['map', 'gis', '3d', 'cesium', 'geographic'],
  author: 'Visualization Platform Team',
  version: '1.0.0',
  configSchema: {
    type: 'object',
    properties: {
      accessToken: {
        type: 'string',
        description: 'Cesium Ion access token'
      },
      initialView: {
        type: 'object',
        properties: {
          longitude: { type: 'number' },
          latitude: { type: 'number' },
          height: { type: 'number' }
        }
      },
      terrain: {
        type: 'object',
        properties: {
          provider: { type: 'string', default: 'cesium-world-terrain' }
        }
      },
      entities: {
        type: 'array',
        description: '3D entities to display on the map'
      },
      controls: {
        type: 'object',
        description: 'Map control configuration'
      }
    }
  }
};

export const pluginClass = GisPlugin;

export default { pluginList, pluginClass };

