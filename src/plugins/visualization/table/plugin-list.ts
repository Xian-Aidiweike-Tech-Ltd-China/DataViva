/**
 * Table Plugin List Configuration
 */

import TablePlugin from './src/index';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  id: 'table',
  name: 'Table Plugin',
  category: 'visualization',
  type: 'table',
  description: 'Data table visualization plugin',
  capabilities: ['render', 'update', 'resize', 'sort', 'filter', 'pagination', 'export'],
  importPath: './src/index',
  icon: '📋',
  tags: ['table', 'data', 'grid', 'list'],
  author: 'Visualization Platform Team',
  version: '1.0.0',
  configSchema: {
    type: 'object',
    properties: {
      columns: {
        type: 'array',
        description: 'Table column definitions'
      },
      data: {
        type: 'array',
        description: 'Table data'
      },
      pagination: {
        type: 'boolean',
        default: true
      },
      sorting: {
        type: 'boolean',
        default: true
      },
      filtering: {
        type: 'boolean',
        default: true
      },
      headerStyle: {
        type: 'object',
        description: 'Header styling configuration',
        properties: {
          backgroundColor: { type: 'string' },
          color: { type: 'string' },
          fontSize: { type: 'string' },
          fontWeight: { type: 'string' },
          padding: { type: 'string' }
        }
      },
      cardStyle: {
        type: 'object',
        description: 'Card styling configuration',
        properties: {
          backgroundColor: { type: 'string' },
          border: { type: 'string' },
          borderRadius: { type: 'string' },
          padding: { type: 'string' },
          boxShadow: { type: 'string' }
        }
      },
      contentStyle: {
        type: 'object',
        description: 'Content styling configuration',
        properties: {
          backgroundColor: { type: 'string' },
          color: { type: 'string' },
          fontSize: { type: 'string' },
          padding: { type: 'string' }
        }
      }
    }
  }
};

export const pluginClass = TablePlugin;

export default { pluginList, pluginClass };

