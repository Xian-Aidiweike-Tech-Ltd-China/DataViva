/**
 * Simple Counter Plugin List Configuration
 * 
 * This is an example plugin registration file.
 */

import SimpleCounterPlugin from './src/index';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  id: 'simple-counter',
  name: 'Simple Counter',
  category: 'visualization',
  type: 'control',
  description: 'A simple counter plugin example demonstrating the simplified plugin development approach',
  capabilities: ['render', 'update', 'resize', 'interactive'],
  importPath: './src/index',
  icon: '🔢',
  tags: ['counter', 'example', 'control', 'interactive'],
  author: 'Example Developer',
  version: '1.0.0',
  configSchema: {
    type: 'object',
    properties: {
      title: {
        type: 'string',
        description: 'Counter title',
        default: 'Counter'
      },
      initialValue: {
        type: 'number',
        description: 'Initial counter value',
        default: 0
      },
      step: {
        type: 'number',
        description: 'Increment/decrement step',
        default: 1
      },
      buttonColor: {
        type: 'string',
        description: 'Button color',
        default: '#409EFF'
      }
    }
  }
};

export const pluginClass = SimpleCounterPlugin;

export default { pluginList, pluginClass };

