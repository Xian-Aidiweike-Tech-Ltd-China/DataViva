/**
 * Plugin List Configuration Template
 * 
 * This file registers your plugin with the system.
 * 
 * Instructions:
 * 1. Replace 'MyPresentationPlugin' with your plugin class name
 * 2. Update the pluginList object with your plugin information
 * 3. Update the importPath if your main file is in a different location
 */

import MyPresentationPlugin from './src/index';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  id: 'my-visualization-plugin', // Unique plugin ID (lowercase, hyphens only)
  name: 'My Visualization Plugin', // Display name
  category: 'presentation', // Plugin category: 'presentation' | 'data-source' | 'utility' | 'theme' | 'extension'
  type: 'chart', // Plugin type: 'chart' | 'map' | 'table' | 'kpi' | 'control' | 'navigation' | etc.
  description: 'A template visualization plugin for the data visualization platform',
  capabilities: ['render', 'update', 'resize', 'interactive'], // Your plugin's capabilities
  importPath: './src/index', // Path to your main plugin file (relative to this file)
  icon: '📊', // Icon emoji or character
  tags: ['chart', 'visualization', 'template'], // Tags for categorization
  author: 'Your Name', // Plugin author
  version: '1.0.0', // Plugin version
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

export const pluginClass = MyPresentationPlugin;

export default { pluginList, pluginClass };

