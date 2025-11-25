/**
 * Panel Plugin List Configuration
 */

import PanelPlugin from './src/index';
import { PANEL_PLUGIN_SCHEMA } from './src/schemas';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  id: 'panel',
  name: 'Panel Plugin',
  category: 'presentation',
  type: 'container',
  description: 'Container panel for grouping other plugins',
  capabilities: ['render', 'update', 'resize', 'layout'],
  importPath: './src/index',
  icon: '📦',
  tags: ['container', 'panel', 'layout'],
  author: 'DataViva Team',
  version: '0.1.0',
  configSchema: PANEL_PLUGIN_SCHEMA
};

export const pluginClass = PanelPlugin;

export default { pluginList, pluginClass };

