/**
 * Card Plugin List Configuration
 */

import CardPlugin from './src/index';
import CardPluginSchema from './src/schemas';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  id: 'card',
  name: 'Card Plugin',
  category: 'presentation',
  type: 'control',
  description: 'Highly customizable card visualization plugin with icons, text, values, and flexible alignment options',
  capabilities: ['render', 'update', 'resize', 'interactive', 'customizable'],
  importPath: './src/index',
  icon: '🃏',
  tags: ['card', 'kpi', 'info', 'display', 'control', 'metric'],
  author: 'DataViva Team',
  version: '0.1.0',
  configSchema: CardPluginSchema
};

export const pluginClass = CardPlugin;

export default { pluginList, pluginClass };

