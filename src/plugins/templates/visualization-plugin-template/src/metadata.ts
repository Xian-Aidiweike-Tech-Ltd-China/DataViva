/**
 * Plugin Metadata
 * 
 * This file contains the plugin metadata - the single source of truth.
 * It's imported by both the plugin class and plugin-list.ts to avoid duplication.
 */

import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'my-visualization-plugin',
  name: 'My Visualization Plugin',
  version: '0.1.0',
  type: 'chart' as PluginType,
  description: 'A template visualization plugin for the DataViva platform',
  author: 'Your Name',
  capabilities: ['render', 'update', 'resize', 'interactive'],
  category: 'presentation',
  configSchema: {
    type: 'object',
    properties: {
      title: {
        type: 'string',
        description: 'Plugin title',
        default: 'My Visualization'
      },
      data: {
        type: 'array',
        description: 'Data to visualize'
      },
      options: {
        type: 'object',
        description: 'Visualization options'
      }
    },
    required: ['data']
  }
};

