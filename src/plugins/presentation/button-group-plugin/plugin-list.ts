/**
 * Button Group Plugin List Configuration
 * 
 * This file exports the plugin configuration for automatic discovery and registration.
 * No manual registration in core files is required.
 */

import ButtonGroupPlugin from './src/index';
import type { PluginListConfig } from '@/types/plugin-list';

/**
 * Button Group Plugin Configuration
 */
export const pluginList: PluginListConfig = {
  id: 'button-group',
  name: 'Button Group Plugin',
  category: 'visualization',
  type: 'control',
  description: 'Customizable button group plugin with event handling and full style customization',
  capabilities: ['render', 'update', 'resize', 'interactive', 'event-emission'],
  importPath: './src/index',
  icon: '🔘',
  tags: ['button', 'control', 'interactive', 'ui'],
  author: 'Visualization Platform Team',
  version: '1.0.0',
  configSchema: {
    type: 'object',
    properties: {
      buttons: {
        type: 'array',
        description: 'Array of button configurations',
        minItems: 1,
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            label: { type: 'string' },
            icon: { type: 'string' },
            action: {
              type: 'string',
              enum: ['event', 'navigate', 'custom', 'callback']
            },
            eventName: { type: 'string' },
            target: { type: 'string' },
            customHandler: { type: 'string' },
            disabled: { type: 'boolean' },
            tooltip: { type: 'string' },
            visible: { type: 'boolean' },
            buttonStyle: { type: 'object' }
          },
          required: ['id', 'label', 'action']
        }
      },
      layout: {
        type: 'object',
        properties: {
          type: { type: 'string', enum: ['horizontal', 'vertical'] },
          direction: { type: 'string' },
          wrap: { type: 'boolean' },
          gap: { type: ['string', 'number'] }
        }
      },
      alignment: {
        type: 'object',
        properties: {
          horizontal: { type: 'string' },
          vertical: { type: 'string' }
        }
      },
      containerStyle: { type: 'object' },
      enableActiveState: { type: 'boolean' },
      activeButtonId: { type: 'string' }
    },
    required: ['buttons']
  }
};

/**
 * Export the plugin class for static imports
 */
export const pluginClass = ButtonGroupPlugin;

export default { pluginList, pluginClass };

