/**
 * Table Plugin Metadata
 * 
 * This file contains the plugin metadata - the single source of truth.
 * It's imported by both the plugin class and plugin-list.ts to avoid duplication.
 */

import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
import { TABLE_PLUGIN_SCHEMA } from './schemas';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'table',
  name: 'Table Plugin',
  version: '0.1.0',
  type: 'table' as PluginType,
  description: 'Data table visualization plugin with sorting, filtering, and pagination using Naive UI',
  author: 'DataViva Team',
  capabilities: ['render', 'update', 'resize', 'sort', 'filter', 'pagination', 'export'],
  category: 'presentation',
  configSchema: TABLE_PLUGIN_SCHEMA
};

