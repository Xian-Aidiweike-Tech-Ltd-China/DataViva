/**
 * Card Plugin List Configuration
 */

import CardPlugin from './src/index';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  id: 'card',
  name: 'Card Plugin',
  category: 'visualization',
  type: 'control',
  description: 'Highly customizable card visualization plugin with icons, text, values, and flexible alignment options',
  capabilities: ['render', 'update', 'resize', 'interactive', 'customizable'],
  importPath: './src/index',
  icon: '🃏',
  tags: ['card', 'kpi', 'info', 'display', 'control', 'metric'],
  author: 'Visualization Platform Team',
  version: '1.0.0',
  configSchema: {
    type: 'object',
    properties: {
      title: {
        type: 'string',
        description: 'Card title text'
      },
      subtitle: {
        type: 'string',
        description: 'Card subtitle text'
      },
      value: {
        description: 'Card value (number or string)'
      },
      description: {
        type: 'string',
        description: 'Card description text'
      },
      icon: {
        type: 'string',
        description: 'Icon emoji or character'
      },
      layout: {
        type: 'string',
        enum: ['vertical', 'horizontal', 'centered', 'custom'],
        default: 'vertical',
        description: 'Card layout orientation'
      },
      alignment: {
        type: 'object',
        properties: {
          horizontal: {
            type: 'string',
            enum: ['left', 'center', 'right'],
            default: 'left'
          },
          vertical: {
            type: 'string',
            enum: ['top', 'center', 'bottom'],
            default: 'top'
          }
        }
      },
      cardStyle: {
        type: 'object',
        properties: {
          backgroundColor: { type: 'string' },
          borderRadius: { type: 'string' },
          border: { type: 'string' },
          boxShadow: { type: 'string' },
          padding: { type: 'string' },
          margin: { type: 'string' },
          width: { type: 'string' },
          height: { type: 'string' }
        }
      },
      titleStyle: {
        type: 'object',
        description: 'Title text styling'
      },
      subtitleStyle: {
        type: 'object',
        description: 'Subtitle text styling'
      },
      valueStyle: {
        type: 'object',
        description: 'Value text styling'
      },
      descriptionStyle: {
        type: 'object',
        description: 'Description text styling'
      },
      iconStyle: {
        type: 'object',
        description: 'Icon styling'
      },
      clickable: {
        type: 'boolean',
        default: false,
        description: 'Make card clickable'
      },
      hoverEffect: {
        type: 'boolean',
        default: false,
        description: 'Enable hover effect'
      },
      onClick: {
        type: 'string',
        description: 'Action to trigger on click'
      },
      onHover: {
        type: 'string',
        description: 'Action to trigger on hover'
      },
      dataBinding: {
        type: 'object',
        properties: {
          titleField: { type: 'string' },
          subtitleField: { type: 'string' },
          valueField: { type: 'string' },
          descriptionField: { type: 'string' },
          iconField: { type: 'string' }
        }
      }
    }
  }
};

export const pluginClass = CardPlugin;

export default { pluginList, pluginClass };

