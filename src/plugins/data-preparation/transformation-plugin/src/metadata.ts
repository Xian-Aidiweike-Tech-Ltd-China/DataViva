/**
 * Data Transformation Plugin Metadata
 * 
 * This file contains the plugin metadata - the single source of truth.
 * It's imported by both the plugin class and plugin-list.ts to avoid duplication.
 */

import type { PluginMetadata } from '@/types/plugin';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'data-transformation',
  name: 'Data Transformation Plugin',
  version: '0.1.0',
  type: 'data-preparation',
  description: 'Transforms data through type conversions, unit conversions, formatting, and expressions',
  author: 'DataViva Team',
  capabilities: ['transform-data', 'type-conversion', 'unit-conversion', 'format-conversion', 'expression-evaluation'],
  category: 'data-preparation',
  configSchema: undefined // Can be added later
};

