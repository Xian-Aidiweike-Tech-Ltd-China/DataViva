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
  id: 'my-visualization-plugin',
  name: 'My Visualization Plugin',
  version: '0.1.0',
  type: 'chart' as PluginType, // Change to appropriate type: 'chart' | 'map' | 'table' | 'kpi' | 'ai-insight' | 'vr-scene' | 'control' | 'navigation'
  description: 'A template visualization plugin for the DataViva platform',
  author: 'Your Name',
  capabilities: ['render', 'update', 'resize', 'interactive'], // Add your plugin's capabilities
  category: 'presentation', // Plugin category - supports visual, audial, haptic, and other presentation modalities
  configSchema: {
    type: 'object',
    properties: {
      // Define your plugin's configuration schema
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
    required: ['data'] // Specify required configuration properties
  }
};

