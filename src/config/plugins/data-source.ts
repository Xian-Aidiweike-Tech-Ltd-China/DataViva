/**
 * Data Source Plugins Configuration
 * 
 * This file contains all data source plugin definitions.
 * To add a new data source plugin, add an entry to the plugins array.
 */

import type { PluginConfig } from '../types';

export const dataSourcePlugins: PluginConfig[] = [
  {
    id: 'http-api-plugin',
    name: 'HTTP API Plugin',
    category: 'data-source',
    importPath: '@/plugins/data-source/http-api-plugin/src/index',
    type: 'data-source',
    description: 'Fetches data from HTTP APIs for visualization components',
    capabilities: ['fetch-data', 'transform-data', 'cache-data', 'real-time-updates', 'polling'],
    configSchema: {
      type: 'object',
      properties: {
        endpoints: {
          type: 'object',
          description: 'API endpoints configuration',
          additionalProperties: { type: 'string' }
        },
        cacheTTL: {
          type: 'number',
          description: 'Cache time-to-live in milliseconds',
          default: 300000
        },
        pollingInterval: {
          type: 'number',
          description: 'Polling interval in milliseconds',
          default: 0
        },
        headers: {
          type: 'object',
          description: 'Default HTTP headers',
          additionalProperties: { type: 'string' }
        },
        timeout: {
          type: 'number',
          description: 'Request timeout in milliseconds',
          default: 10000
        },
        authentication: {
          type: 'object',
          description: 'Authentication configuration',
          properties: {
            type: {
              type: 'string',
              enum: ['bearer', 'basic', 'apiKey']
            },
            token: { type: 'string' },
            username: { type: 'string' },
            password: { type: 'string' },
            apiKey: { type: 'string' },
            header: { type: 'string' }
          }
        }
      }
    }
  },
  {
    id: 'static-data-plugin',
    name: 'Static Data Plugin',
    category: 'data-source',
    importPath: '@/plugins/data-source/static-data-plugin/src/index',
    type: 'data-source',
    description: 'Provides static data for visualization components',
    capabilities: ['fetch-data', 'transform-data'],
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
  }
];
