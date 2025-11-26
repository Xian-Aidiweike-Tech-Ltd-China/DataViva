/**
 * Panel Plugin Metadata
 * 
 * This file contains the plugin metadata - the single source of truth.
 * It's imported by both the plugin class and plugin-list.ts to avoid duplication.
 */

import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
import { PANEL_PLUGIN_SCHEMA } from './schemas';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'panel-plugin',
  name: 'Panel Plugin',
  version: '0.1.0',
  type: 'panel' as PluginType,
  description: 'Container panel plugin for organizing and managing child plugins',
  author: 'DataViva Team',
  capabilities: ['render', 'update', 'resize', 'layout', 'child-management'],
  category: 'presentation',
  configSchema: PANEL_PLUGIN_SCHEMA
};

