/**
 * Navigation Plugin List Configuration
 */

import NavigationPlugin from './src/index';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  id: 'navigation',
  name: 'Navigation Plugin',
  category: 'visualization',
  type: 'control',
  description: 'Highly customizable navigation plugin for dashboard page switching',
  capabilities: ['render', 'update', 'resize', 'interactive', 'customizable'],
  importPath: './src/index',
  version: '1.0.0',
  author: 'Visualization Platform Team'
};

export const pluginClass = NavigationPlugin;

export default { pluginList, pluginClass };

