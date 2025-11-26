/**
 * HTTP API Plugin Metadata
 * 
 * This file contains the plugin metadata - the single source of truth.
 * It's imported by both the plugin class and plugin-list.ts to avoid duplication.
 */

import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
import { HTTP_API_PLUGIN_SCHEMA } from './schemas/HttpApiPluginSchema';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'http-api',
  name: 'HTTP API Plugin',
  version: '0.1.0',
  type: 'control' as PluginType,
  description: 'Fetches data from HTTP APIs for visualization components',
  author: 'DataViva Team',
  capabilities: ['fetch-data', 'transform-data', 'cache-data', 'real-time-updates', 'polling'],
  category: 'data-source',
  configSchema: HTTP_API_PLUGIN_SCHEMA
};

