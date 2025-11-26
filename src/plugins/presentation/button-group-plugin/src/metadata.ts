/**
 * Button Group Plugin Metadata
 * 
 * This file contains the plugin metadata - the single source of truth.
 * It's imported by both the plugin class and plugin-list.ts to avoid duplication.
 */

import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
import { BUTTON_GROUP_PLUGIN_SCHEMA } from './schemas';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'button-group',
  name: 'Button Group Plugin',
  version: '0.1.0',
  type: 'control' as PluginType,
  description: 'Customizable button group plugin with event handling and full style customization',
  author: 'DataViva Team',
  capabilities: ['render', 'update', 'resize', 'interactive', 'event-emission'],
  category: 'presentation',
  configSchema: BUTTON_GROUP_PLUGIN_SCHEMA
};

