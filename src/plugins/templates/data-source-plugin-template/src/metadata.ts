/**
 * Plugin Metadata
 * 
 * This file contains the plugin metadata - the single source of truth.
 * It's imported by both the plugin class and plugin-list.ts to avoid duplication.
 * 
 * Instructions:
 * 1. Update all fields with your plugin information
 * 2. Import your schema if you have one
 * 3. The metadata will be automatically used by both src/index.ts and plugin-list.ts
 */

import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'my-data-source-plugin',
  name: 'My Data Source Plugin',
  version: '0.1.0',
  type: 'control' as PluginType, // Data source plugins typically use 'control' type
  description: 'A template data source plugin for the DataViva platform',
  author: 'Your Name',
  capabilities: ['fetch-data', 'transform-data', 'cache-data'], // Add your plugin's capabilities
  category: 'data-source', // Plugin category
  configSchema: {
    type: 'object',
    properties: {
      // Define your plugin's configuration schema
      source: {
        type: 'string',
        description: 'Data source identifier',
        default: 'my-source'
      },
      connection: {
        type: 'object',
        description: 'Connection configuration',
        properties: {
          host: { type: 'string' },
          port: { type: 'number' },
          credentials: { type: 'object' }
        }
      },
      options: {
        type: 'object',
        description: 'Data fetching options'
      }
    },
    required: ['source'] // Specify required configuration properties
  }
};

