/**
 * Modal Plugin List Configuration
 */
import ModalPlugin from './src/index';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  id: 'modal',
  name: 'Modal Plugin',
  category: 'visualization',
  type: 'control',
  description: 'Highly customizable modal with fixed and draggable modes',
  capabilities: ['render', 'update', 'resize', 'interactive'],
  importPath: './src/index',
  icon: '🪟',
  tags: ['modal', 'dialog', 'overlay', 'control'],
  author: 'Visualization Platform Team',
  version: '1.0.0',
  configSchema: {
    type: 'object',
    properties: {
      modalId: { type: 'string' },
      open: { type: 'boolean' },
      title: { type: 'string' },
      showHeader: { type: 'boolean' },
      showCloseButton: { type: 'boolean' },
      size: { type: 'object' },
      mode: { type: 'string', enum: ['fixed', 'draggable'] },
      position: { type: 'object' },
      backdrop: { type: 'object' },
      closeOnEsc: { type: 'boolean' },
      closable: { type: 'boolean' },
      zIndex: { type: 'number' },
      className: { type: 'string' },
      style: { type: 'object' },
      overlayClassName: { type: 'string' },
      overlayStyle: { type: 'object' },
      aria: { type: 'object' },
      footer: { type: 'object' },
      layout: { 
        type: 'object',
        description: 'Layout configuration for children (flex/grid/absolute)',
        properties: {
          type: { type: 'string', enum: ['flex', 'grid', 'absolute'] },
          direction: { type: 'string', enum: ['row', 'column'] },
          gap: { type: 'number' },
          justifyContent: { type: 'string' },
          alignItems: { type: 'string' },
          gridColumns: { type: 'number' },
          gridRows: { type: 'number' }
        }
      },
      openEventName: { type: 'string' },
      closeEventName: { type: 'string' },
      children: { 
        type: 'array',
        description: 'Child plugin configurations',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            pluginId: { type: 'string' },
            config: { type: 'object' },
            gridColumn: { type: 'object' },
            gridRow: { type: 'object' },
            position: { type: 'object' }
          }
        }
      }
    },
    required: ['modalId']
  }
};

export const pluginClass = ModalPlugin;
export default { pluginList, pluginClass };


