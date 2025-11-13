/**
 * HTTP API Plugin List Configuration
 */

import HttpApiPlugin from './src/index';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  id: 'http-api-plugin',
  name: 'HTTP API Plugin',
  category: 'data-source',
  type: 'data-source',
  description: 'Fetch data from HTTP/HTTPS APIs',
  capabilities: ['fetch', 'poll', 'transform', 'cache'],
  importPath: './src/index',
  icon: '🌐',
  tags: ['http', 'api', 'data-source', 'fetch'],
  author: 'Visualization Platform Team',
  version: '1.0.0',
  configSchema: {
    type: 'object',
    properties: {
      url: {
        type: 'string',
        description: 'API endpoint URL'
      },
      method: {
        type: 'string',
        enum: ['GET', 'POST', 'PUT', 'DELETE'],
        default: 'GET'
      },
      headers: {
        type: 'object',
        description: 'HTTP headers'
      },
      body: {
        description: 'Request body (for POST/PUT)'
      },
      pollingInterval: {
        type: 'number',
        description: 'Polling interval in milliseconds'
      }
    },
    required: ['url']
  }
};

export const pluginClass = HttpApiPlugin;

export default { pluginList, pluginClass };

