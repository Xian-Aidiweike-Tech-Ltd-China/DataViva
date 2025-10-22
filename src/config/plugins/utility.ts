/**
 * Utility Plugins Configuration
 * 
 * This file contains all utility plugin definitions.
 * To add a new utility plugin, add an entry to the plugins array.
 */

import type { PluginConfig } from '../types';

export const utilityPlugins: PluginConfig[] = [
  // Add utility plugins here as they are created
  // Example:
  // {
  //   id: 'data-transformer',
  //   name: 'Data Transformer Plugin',
  //   category: 'utility',
  //   importPath: '@/plugins/utility/data-transformer-plugin/src/index',
  //   type: 'utility',
  //   description: 'Transforms data between different formats',
  //   capabilities: ['transform', 'validate', 'normalize'],
  //   configSchema: {
  //     type: 'object',
  //     properties: {
  //       transformations: {
  //         type: 'array',
  //         description: 'List of data transformations to apply'
  //       }
  //     }
  //   }
  // }
];
