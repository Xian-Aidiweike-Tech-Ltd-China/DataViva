/**
 * Input Plugin List Configuration
 */

import InputPlugin from './src/index';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  id: 'input',
  name: 'Input Plugin',
  category: 'visualization',
  type: 'control',
  description: 'Form input controls for data collection and filtering',
  capabilities: ['render', 'update', 'resize', 'interactive'],
  importPath: './src/index',
  icon: '⌨️',
  tags: ['input', 'form', 'control', 'filter'],
  author: 'Visualization Platform Team',
  version: '1.0.0',
  configSchema: {
    type: 'object',
    properties: {
      type: {
        type: 'string',
        enum: ['text', 'number', 'date', 'select', 'checkbox', 'radio'],
        description: 'Input type'
      },
      label: {
        type: 'string',
        description: 'Input label'
      },
      placeholder: {
        type: 'string',
        description: 'Input placeholder'
      },
      defaultValue: {
        description: 'Default value'
      },
      options: {
        type: 'array',
        description: 'Options for select/radio inputs'
      }
    }
  }
};

export const pluginClass = InputPlugin;

export default { pluginList, pluginClass };

