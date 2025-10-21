/**
 * Example: How to Add a New Plugin to the Registry
 * 
 * This file demonstrates how to add a new plugin to the system
 * without modifying the core PluginRenderer component.
 */

import { pluginRegistry } from '@/config/plugin-registry';

// Example: Adding a new chart plugin
const newChartPlugin = {
  id: 'd3-chart',
  name: 'D3.js Chart Plugin',
  category: 'visualization' as const,
  importPath: '@/plugins/visualization/d3-chart-plugin/src/index',
  type: 'chart' as const,
  description: 'D3.js-based custom chart visualization plugin',
  capabilities: ['render', 'update', 'resize', 'interactive', 'export', 'animation'],
  configSchema: {
    type: 'object',
    properties: {
      chartType: {
        type: 'string',
        enum: ['bar', 'line', 'scatter', 'pie'],
        default: 'bar'
      },
      data: {
        type: 'array',
        description: 'Chart data'
      },
      colors: {
        type: 'array',
        items: { type: 'string' },
        default: ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4']
      },
      animation: {
        type: 'object',
        properties: {
          duration: { type: 'number', default: 1000 },
          easing: { type: 'string', default: 'ease-in-out' }
        }
      },
      responsive: {
        type: 'boolean',
        default: true
      }
    },
    required: ['data']
  },
  version: '1.0.0',
  author: 'Your Name'
};

// Example: Adding a new data source plugin
const newDataSourcePlugin = {
  id: 'csv-loader',
  name: 'CSV Data Loader',
  category: 'data-source' as const,
  importPath: '@/plugins/data-source/csv-loader-plugin/src/index',
  type: 'data-source' as const,
  description: 'Loads data from CSV files',
  capabilities: ['load', 'parse', 'validate', 'transform'],
  configSchema: {
    type: 'object',
    properties: {
      url: {
        type: 'string',
        description: 'CSV file URL'
      },
      delimiter: {
        type: 'string',
        default: ','
      },
      headers: {
        type: 'boolean',
        default: true
      },
      encoding: {
        type: 'string',
        default: 'utf-8'
      }
    },
    required: ['url']
  },
  version: '1.0.0',
  author: 'Your Name'
};

// Example: Adding a new utility plugin
const newUtilityPlugin = {
  id: 'data-transformer',
  name: 'Data Transformer',
  category: 'utility' as const,
  importPath: '@/plugins/utility/data-transformer-plugin/src/index',
  type: 'utility' as const,
  description: 'Transforms data between different formats',
  capabilities: ['transform', 'validate', 'normalize'],
  configSchema: {
    type: 'object',
    properties: {
      inputFormat: {
        type: 'string',
        enum: ['json', 'csv', 'xml'],
        default: 'json'
      },
      outputFormat: {
        type: 'string',
        enum: ['json', 'csv', 'xml'],
        default: 'json'
      },
      transformations: {
        type: 'array',
        description: 'List of data transformations to apply'
      }
    },
    required: ['inputFormat', 'outputFormat']
  },
  version: '1.0.0',
  author: 'Your Name'
};

// Register the new plugins
export function registerNewPlugins() {
  console.log('Registering new plugins...');
  
  // Add the new plugins to the registry
  pluginRegistry.addPlugin(newChartPlugin);
  pluginRegistry.addPlugin(newDataSourcePlugin);
  pluginRegistry.addPlugin(newUtilityPlugin);
  
  console.log('New plugins registered successfully!');
  console.log('Available plugins:', pluginRegistry.getPluginIds());
}

// Example usage in main.ts or App.vue:
// import { registerNewPlugins } from '@/config/plugin-examples';
// registerNewPlugins();

export default {
  newChartPlugin,
  newDataSourcePlugin,
  newUtilityPlugin,
  registerNewPlugins
};
