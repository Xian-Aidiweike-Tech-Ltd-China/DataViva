/**
 * View Switcher Plugin Metadata
 * 
 * This file contains the plugin metadata - the single source of truth.
 * It's imported by both the plugin class and plugin-list.ts to avoid duplication.
 */

import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
import { VIEW_SWITCHER_PLUGIN_SCHEMA } from './schemas';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'view-switcher',
  name: 'View Switcher Plugin',
  version: '0.1.0',
  type: 'control' as PluginType,
  description: 'Container plugin for switching between multiple views with configurable button group and layout',
  author: 'DataViva Team',
  capabilities: ['render', 'update', 'resize', 'layout', 'child-management', 'interactive'],
  category: 'presentation',
  configSchema: VIEW_SWITCHER_PLUGIN_SCHEMA
};

