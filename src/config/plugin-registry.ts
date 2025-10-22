/**
 * Plugin Registry Configuration
 * 
 * This file defines the main plugin registry that combines all plugin categories.
 * Plugins are organized by category in separate files for better maintainability.
 */

import type { PluginConfig, PluginRegistry } from './types';
import { visualizationPlugins } from './plugins/visualization';
import { dataSourcePlugins } from './plugins/data-source';
import { utilityPlugins } from './plugins/utility';

export const pluginRegistry: PluginRegistry = {
  plugins: [
    ...visualizationPlugins,
    ...dataSourcePlugins,
    ...utilityPlugins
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