/**
 * ECharts Plugin Metadata
 * 
 * This file contains the plugin metadata - the single source of truth.
 * It's imported by both the plugin class and plugin-list.ts to avoid duplication.
 */

import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
import { ECHARTS_PLUGIN_SCHEMA } from './schemas';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'echarts',
  name: 'ECharts Plugin',
  version: '0.1.0',
  type: 'chart' as PluginType,
  description: 'ECharts-based chart visualization plugin with organized structure',
  author: 'DataViva Team',
  capabilities: ['render', 'update', 'resize', 'interactive', 'export'],
  category: 'presentation',
  configSchema: ECHARTS_PLUGIN_SCHEMA
};

