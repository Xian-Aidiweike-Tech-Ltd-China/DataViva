/**
 * Data Validation Plugin Metadata
 * 
 * This file contains the plugin metadata - the single source of truth.
 * It's imported by both the plugin class and plugin-list.ts to avoid duplication.
 */

import type { PluginMetadata } from '@/types/plugin';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'data-validation',
  name: 'Data Validation Plugin',
  version: '0.1.0',
  type: 'data-preparation',
  description: 'Validates data against schemas and business rules',
  author: 'DataViva Team',
  capabilities: ['validate-data', 'schema-validation', 'business-rules', 'data-quality'],
  category: 'data-preparation',
  configSchema: undefined // Can be added later
};

