/**
 * Plugin Metadata
 * 
 * This file contains the plugin metadata - the single source of truth.
 * It's imported by both the plugin class and plugin-list.ts to avoid duplication.
 */

import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'my-theme-plugin',
  name: 'My Theme Plugin',
  version: '0.1.0',
  type: 'control' as PluginType,
  description: 'A template theme plugin for the DataViva platform',
  author: 'Your Name',
  capabilities: ['apply-theme', 'provide-tokens', 'style-injection'],
  category: 'theme',
  configSchema: {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        description: 'Theme name',
        default: 'My Theme'
      },
      colors: {
        type: 'object',
        description: 'Color palette'
      },
      fonts: {
        type: 'object',
        description: 'Font configuration'
      },
      tokens: {
        type: 'object',
        description: 'Design tokens'
      }
    },
    required: ['name']
  }
};

