/**
 * Static Data Plugin Metadata
 * 
 * This file contains the plugin metadata - the single source of truth.
 * It's imported by both the plugin class and plugin-list.ts to avoid duplication.
 */

import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'static-data',
  name: 'Static Data Plugin',
  version: '0.1.0',
  type: 'control' as PluginType,
  description: 'Provides static data for visualization components',
  author: 'DataViva Team',
  capabilities: ['fetch-data', 'transform-data'],
  category: 'data-source',
  configSchema: {
    type: 'object',
    properties: {
      data: {
        type: 'object',
        description: 'Static data to be served by this plugin'
      }
    },
    required: ['data']
  }
};

