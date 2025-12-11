/**
 * Data Preparation Plugin Metadata Template
 * 
 * This file contains the plugin metadata - the single source of truth.
 * It's imported by both the plugin class and plugin-list.ts to avoid duplication.
 */

import type { PluginMetadata } from '@/types/plugin';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'my-data-preparation-plugin',
  name: 'My Data Preparation Plugin',
  version: '0.1.0',
  type: 'data-preparation',
  description: 'Description of what this data preparation plugin does',
  author: 'Your Name',
  capabilities: ['prepare-data', 'transform-data'],
  category: 'data-preparation',
  configSchema: undefined // Can be added later
};
