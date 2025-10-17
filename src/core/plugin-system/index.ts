// Re-export all plugin system components
export * from './interfaces';
export * from './registry';
export * from './loader';

// Export the plugin registry instance
import { PluginRegistry } from './registry';
export const pluginRegistry = new PluginRegistry();
