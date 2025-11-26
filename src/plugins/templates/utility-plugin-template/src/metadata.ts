/**
 * Plugin Metadata
 * 
 * This file contains the plugin metadata - the single source of truth.
 * It's imported by both the plugin class and plugin-list.ts to avoid duplication.
 */

import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'my-utility-plugin',
  name: 'My Utility Plugin',
  version: '0.1.0',
  type: 'control' as PluginType,
  description: 'A template utility plugin for the DataViva platform',
  author: 'Your Name',
  capabilities: ['process', 'emit-events'],
  category: 'utility',
  configSchema: {
    type: 'object',
    properties: {
      enabled: {
        type: 'boolean',
        description: 'Enable the plugin',
        default: true
      },
      options: {
        type: 'object',
        description: 'Plugin options'
      }
    },
    required: []
  }
};

