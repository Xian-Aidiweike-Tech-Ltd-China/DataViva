/**
 * View Switcher Plugin List
 * 
 * This file exports the plugin list and plugin class for the view-switcher plugin.
 * It follows the standard plugin registration pattern.
 */

import ViewSwitcherPlugin from './src/index';
import { VIEW_SWITCHER_PLUGIN_SCHEMA } from './src/schemas';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  id: 'view-switcher',
  name: 'View Switcher',
  description: 'Container plugin for switching between multiple views with configurable button group and layout',
  version: '1.0.0',
  author: 'Visualization Platform Team',
  category: 'visualization',
  type: 'control',
  icon: '🔄',
  tags: ['container', 'view', 'switch', 'tab', 'navigation'],
  capabilities: ['render', 'update', 'resize', 'layout', 'child-management', 'interactive'],
  importPath: './src/index',
  configSchema: VIEW_SWITCHER_PLUGIN_SCHEMA
};

export const pluginClass = ViewSwitcherPlugin;

export default {
  pluginList,
  pluginClass
};

