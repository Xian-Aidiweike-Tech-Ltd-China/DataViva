/**
 * Data Cache Plugin Metadata
 * 
 * This file contains the plugin metadata - the single source of truth.
 * It's imported by both the plugin class and plugin-list.ts to avoid duplication.
 */

import type { PluginMetadata } from '@/types/plugin';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'data-cache',
  name: 'Data Cache Plugin',
  version: '0.1.0',
  type: 'data-preparation',
  description: 'Caches data intelligently to improve performance',
  author: 'DataViva Team',
  capabilities: ['cache-data', 'memory-cache', 'performance-optimization'],
  category: 'data-preparation',
  configSchema: undefined // Can be added later
};

