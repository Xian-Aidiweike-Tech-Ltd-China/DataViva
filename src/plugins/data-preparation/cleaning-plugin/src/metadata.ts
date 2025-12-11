/**
 * Data Cleaning Plugin Metadata
 * 
 * This file contains the plugin metadata - the single source of truth.
 * It's imported by both the plugin class and plugin-list.ts to avoid duplication.
 */

import type { PluginMetadata } from '@/types/plugin';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'data-cleaning',
  name: 'Data Cleaning Plugin',
  version: '0.1.0',
  type: 'data-preparation',
  description: 'Cleans data by handling missing values, outliers, duplicates, and normalization',
  author: 'DataViva Team',
  capabilities: ['clean-data', 'handle-missing-values', 'detect-outliers', 'remove-duplicates', 'normalize-data'],
  category: 'data-preparation',
  configSchema: undefined // Can be added later
};
