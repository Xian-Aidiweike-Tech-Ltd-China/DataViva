/**
 * Modal Plugin Metadata
 * 
 * This file contains the plugin metadata - the single source of truth.
 * It's imported by both the plugin class and plugin-list.ts to avoid duplication.
 */

import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'modal',
  name: 'Modal Plugin',
  version: '0.1.0',
  type: 'control' as PluginType,
  description: 'Highly customizable modal with fixed and draggable modes',
  author: 'DataViva Team',
  capabilities: ['render', 'update', 'resize', 'interactive'],
  category: 'presentation',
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
      openEventName: { type: 'string' },
      closeEventName: { type: 'string' },
      children: { type: 'array' }
    },
    required: ['modalId']
  }
};

