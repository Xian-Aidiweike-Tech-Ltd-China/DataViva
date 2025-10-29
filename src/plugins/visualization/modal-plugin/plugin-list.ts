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
  description: 'Highly customizable modal/dialog plugin for displaying content and child plugins',
  capabilities: ['render', 'update', 'resize', 'layout', 'child-management', 'modal-control'],
  importPath: './src/index',
  icon: '🔲',
  tags: ['modal', 'dialog', 'container', 'overlay'],
  author: 'Visualization Platform Team',
  version: '1.0.0',
  configSchema: {
    type: 'object',
    properties: {
      title: {
        type: 'string',
        description: 'Modal title'
      },
      showHeader: {
        type: 'boolean',
        default: true,
        description: 'Show modal header'
      },
      showFooter: {
        type: 'boolean',
        default: false,
        description: 'Show modal footer'
      },
      showCloseButton: {
        type: 'boolean',
        default: true,
        description: 'Show close button in header'
      },
      position: {
        type: 'object',
        description: 'Modal position configuration',
        properties: {
          x: {
            type: ['string', 'number'],
            enum: ['left', 'center', 'right'],
            description: 'Horizontal position'
          },
          y: {
            type: ['string', 'number'],
            enum: ['top', 'center', 'bottom'],
            description: 'Vertical position'
          }
        }
      },
      size: {
        type: 'object',
        description: 'Modal size configuration',
        properties: {
          width: {
            type: ['string', 'number'],
            description: 'Modal width'
          },
          height: {
            type: ['string', 'number'],
            description: 'Modal height'
          },
          maxWidth: { type: 'string' },
          maxHeight: { type: 'string' },
          minWidth: { type: 'string' },
          minHeight: { type: 'string' }
        }
      },
      animation: {
        type: 'object',
        description: 'Animation configuration',
        properties: {
          type: {
            type: 'string',
            enum: ['fade', 'slide', 'zoom', 'bounce', 'none'],
            default: 'fade'
          },
          duration: { type: 'number', default: 300 },
          easing: { type: 'string', default: 'ease-in-out' }
        }
      },
      backdrop: {
        type: 'object',
        description: 'Backdrop configuration',
        properties: {
          show: { type: 'boolean', default: true },
          color: { type: 'string' },
          opacity: { type: 'number' },
          closeOnClick: { type: 'boolean', default: true }
        }
      },
      closeOnEsc: {
        type: 'boolean',
        default: true,
        description: 'Close modal on ESC key'
      },
      centered: {
        type: 'boolean',
        default: true,
        description: 'Center modal vertically and horizontally'
      },
      closable: {
        type: 'boolean',
        default: true,
        description: 'Modal can be closed'
      },
      maskClosable: {
        type: 'boolean',
        default: true,
        description: 'Close modal when clicking backdrop'
      },
      destroyOnClose: {
        type: 'boolean',
        default: false,
        description: 'Destroy modal on close'
      },
      zIndex: {
        type: 'number',
        default: 1100,
        description: 'Modal z-index'
      },
      layout: {
        type: 'object',
        description: 'Layout configuration for child plugins',
        properties: {
          type: {
            type: 'string',
            enum: ['flex', 'grid', 'absolute'],
            default: 'flex'
          },
          direction: {
            type: 'string',
            enum: ['row', 'column'],
            default: 'column'
          },
          gap: { type: 'number', default: 16 },
          justifyContent: { type: 'string' },
          alignItems: { type: 'string' },
          gridColumns: { type: 'number' },
          gridRows: { type: 'number' }
        }
      },
      children: {
        type: 'array',
        description: 'Child plugins configuration',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            pluginId: { type: 'string' },
            config: { type: 'object' },
            dataSource: { type: 'object' }
          },
          required: ['id', 'pluginId']
        }
      },
      headerStyle: {
        type: 'object',
        description: 'Custom header styles'
      },
      bodyStyle: {
        type: 'object',
        description: 'Custom body styles'
      },
      footerStyle: {
        type: 'object',
        description: 'Custom footer styles'
      },
      modalStyle: {
        type: 'object',
        description: 'Custom modal container styles'
      },
      overlayStyle: {
        type: 'object',
        description: 'Custom overlay styles'
      }
    }
  }
};

export const pluginClass = ModalPlugin;

export default { pluginList, pluginClass };

