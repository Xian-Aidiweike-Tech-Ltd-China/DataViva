import MyUtilityPlugin from './src/index';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  id: 'my-utility-plugin',
  name: 'My Utility Plugin',
  category: 'utility', // Must be 'utility' for utility plugins
  type: 'control', // or appropriate type
  description: 'A template utility plugin',
  capabilities: ['process', 'emit-events'],
  importPath: './src/index',
  icon: '🔧',
  tags: ['utility', 'service'],
  author: 'Your Name',
  version: '1.0.0',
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

export const pluginClass = MyUtilityPlugin;

export default { pluginList, pluginClass };

