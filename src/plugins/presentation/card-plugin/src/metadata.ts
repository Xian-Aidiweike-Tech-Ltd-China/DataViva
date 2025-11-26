/**
 * Card Plugin Metadata
 * 
 * This file contains the plugin metadata - the single source of truth.
 * It's imported by both the plugin class and plugin-list.ts to avoid duplication.
 */

import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'card',
  name: 'Card Plugin',
  version: '0.1.0',
  type: 'control' as PluginType,
  description: 'Highly customizable card visualization plugin',
  author: 'DataViva Team',
  capabilities: ['render', 'update', 'resize', 'interactive', 'customizable'],
  category: 'presentation'
};

