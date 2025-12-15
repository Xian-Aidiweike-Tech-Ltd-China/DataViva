/**
 * Data Aggregation Plugin Metadata
 * 
 * This file contains the plugin metadata - the single source of truth.
 * It's imported by both the plugin class and plugin-list.ts to avoid duplication.
 */

import type { PluginMetadata } from '@/types/plugin';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'data-aggregation',
  name: 'Data Aggregation Plugin',
  version: '0.1.0',
  type: 'data-preparation',
  description: 'Aggregates data through grouping, time series aggregation, and window functions',
  author: 'DataViva Team',
  capabilities: ['aggregate-data', 'group-by', 'time-series', 'window-functions', 'statistical-aggregation'],
  category: 'data-preparation',
  configSchema: undefined // Can be added later
};

