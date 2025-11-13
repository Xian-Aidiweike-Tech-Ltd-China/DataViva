/**
 * Plugin Registry Configuration
 * 
 * This file defines the main plugin registry using auto-discovery from plugin-list.ts files.
 * All plugins are automatically discovered from src/plugins/index.ts which imports
 * plugin-list.ts files from each plugin directory.
 * 
 * Plugins are registered via their plugin-list.ts files - no manual configuration needed.
 */

import type { PluginConfig, PluginRegistry } from './types';
import { pluginLists } from '@/plugins/index';

export const pluginRegistry: PluginRegistry = {
  plugins: [
    ...pluginLists.map(list => ({
      id: list.id,
      name: list.name,
      category: list.category,
      importPath: list.importPath,
      type: list.type,
      description: list.description,
      capabilities: list.capabilities,
      configSchema: list.configSchema
    })) as PluginConfig[]
  ],

  getPlugin(pluginId: string): PluginConfig | null {
    return this.plugins.find(plugin => plugin.id === pluginId) || null;
  },

  getPluginsByCategory(category: string): PluginConfig[] {
    return this.plugins.filter(plugin => plugin.category === category);
  },

  getPluginIds(): string[] {
    return this.plugins.map(plugin => plugin.id);
  },

  hasPlugin(pluginId: string): boolean {
    return this.plugins.some(plugin => plugin.id === pluginId);
  },

  addPlugin(pluginConfig: PluginConfig): void {
    const existingIndex = this.plugins.findIndex(plugin => plugin.id === pluginConfig.id);
    if (existingIndex >= 0) {
      this.plugins[existingIndex] = pluginConfig;
    } else {
      this.plugins.push(pluginConfig);
    }
  },

  removePlugin(pluginId: string): void {
    const index = this.plugins.findIndex(plugin => plugin.id === pluginId);
    if (index >= 0) {
      this.plugins.splice(index, 1);
    }
  }
};

// Export types for external use
export type { PluginConfig, PluginRegistry } from './types';