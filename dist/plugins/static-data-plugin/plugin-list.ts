/**
 * Static Data Plugin List Configuration
 */

import StaticDataPlugin from './src/index';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  id: 'static-data-plugin',
  name: 'Static Data Plugin',
  category: 'data-source',
  type: 'data-source',
  description: 'Provide static or inline data',
  capabilities: ['provide', 'transform'],
  importPath: './src/index',
  icon: '💾',
  tags: ['static', 'data-source', 'inline'],
  author: 'Visualization Platform Team',
  version: '1.0.0',
  configSchema: {
    type: 'object',
    properties: {
      data: {
        description: 'Static data to provide'
      }
    },
    required: ['data']
  }
};

export const pluginClass = StaticDataPlugin;

export default { pluginList, pluginClass };

