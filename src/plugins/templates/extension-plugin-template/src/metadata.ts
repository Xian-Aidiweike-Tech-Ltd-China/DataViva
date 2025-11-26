/**
 * Plugin Metadata
 * 
 * This file contains the plugin metadata - the single source of truth.
 * It's imported by both the plugin class and plugin-list.ts to avoid duplication.
 */

import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'my-extension-plugin',
  name: 'My Extension Plugin',
  version: '0.1.0',
  type: 'control' as PluginType,
  description: 'A template extension plugin for the DataViva platform',
  author: 'Your Name',
  capabilities: ['extend', 'intercept', 'hook'],
  category: 'extension',
  configSchema: {
    type: 'object',
    properties: {
      enabled: {
        type: 'boolean',
        description: 'Enable the extension',
        default: true
      },
      options: {
        type: 'object',
        description: 'Extension options'
      }
    },
    required: []
  }
};

