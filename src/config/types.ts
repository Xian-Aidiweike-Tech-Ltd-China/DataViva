/**
 * Plugin Registry Types
 * 
 * Type definitions for the plugin registry system.
 */

export interface PluginConfig {
  id: string;
  name: string;
  category: 'presentation' | 'data-source' | 'utility' | 'theme' | 'extension';
  importPath: string;
  type: 'chart' | 'table' | 'map' | 'container' | 'data-source' | 'utility' | 'control';
  description: string;
  capabilities: string[];
  configSchema: {
    type: string;
    properties: Record<string, any>;
    required?: string[];
  };
  dependencies?: string[];
  version?: string;
  author?: string;
}

export interface PluginRegistry {
  plugins: PluginConfig[];
  getPlugin(pluginId: string): PluginConfig | null;
  getPluginsByCategory(category: string): PluginConfig[];
  getPluginIds(): string[];
  hasPlugin(pluginId: string): boolean;
  addPlugin(pluginConfig: PluginConfig): void;
  removePlugin(pluginId: string): void;
}
