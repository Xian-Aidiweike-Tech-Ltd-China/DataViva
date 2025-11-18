import MyExtensionPlugin from './src/index';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  id: 'my-extension-plugin',
  name: 'My Extension Plugin',
  category: 'extension', // Must be 'extension' for extension plugins
  type: 'control', // Extension plugins typically use 'control' type
  description: 'A template extension plugin',
  capabilities: ['extend', 'intercept', 'hook'],
  importPath: './src/index',
  icon: '🔌',
  tags: ['extension', 'middleware', 'hook'],
  author: 'Your Name',
  version: '0.1.0',
  configSchema: {
    type: 'object',
    properties: {
      enabled: {
        type: 'boolean',
        default: true
      }
    }
  }
};

export const pluginClass = MyExtensionPlugin;

export default { pluginList, pluginClass };

