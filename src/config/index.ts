/**
 * Plugin Registry Exports
 * 
 * This file provides a clean interface for importing plugin registry components.
 */

export { pluginRegistry } from './plugin-registry';
export type { PluginConfig, PluginRegistry } from './types';

// Export auto-discovered plugins
export { pluginLists } from '@/plugins/index';

// Export individual plugin categories for advanced usage
export { dataSourcePlugins } from './plugins/data-source';
export { utilityPlugins } from './plugins/utility';
