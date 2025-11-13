/**
 * Panel Plugin List Configuration
 */

import PanelPlugin from './src/index';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  id: 'panel',
  name: 'Panel Plugin',
  category: 'visualization',
  type: 'container',
  description: 'Container panel for grouping other plugins',
  capabilities: ['render', 'update', 'resize', 'layout'],
  importPath: './src/index',
  icon: '📦',
  tags: ['container', 'panel', 'layout'],
  author: 'Visualization Platform Team',
  version: '1.0.0',
  configSchema: {
    type: 'object',
    properties: {
      title: {
        type: 'string',
        description: 'Panel title'
      },
      layout: {
        type: 'string',
        enum: ['flex', 'grid', 'absolute'],
        default: 'flex'
      },
      background: {
        type: 'string',
        description: 'Panel background color'
      },
      padding: {
        type: 'string',
        default: '16px'
      },
      headerStyle: {
        type: 'object',
        description: 'Header styling configuration',
        properties: {
          backgroundColor: { type: 'string' },
          color: { type: 'string' },
          fontSize: { type: 'string' },
          fontWeight: { type: 'string' },
          padding: { type: 'string' },
          borderBottom: { type: 'string' }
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

export const pluginClass = PanelPlugin;

export default { pluginList, pluginClass };

