import MyThemePlugin from './src/index';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  id: 'my-theme-plugin',
  name: 'My Theme Plugin',
  category: 'theme', // Must be 'theme' for theme plugins
  type: 'control', // Theme plugins typically use 'control' type
  description: 'A template theme plugin',
  capabilities: ['apply-theme', 'provide-tokens', 'style-injection'],
  importPath: './src/index',
  icon: '🎨',
  tags: ['theme', 'styling', 'colors'],
  author: 'Your Name',
  version: '0.1.0',
  configSchema: {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        default: 'My Theme'
      },
      colors: {
        type: 'object',
        description: 'Color palette'
      },
      fonts: {
        type: 'object',
        description: 'Font configuration'
      }
    }
  }
};

export const pluginClass = MyThemePlugin;

export default { pluginList, pluginClass };

