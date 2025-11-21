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
  type: string; // Plugin type - supports predefined types and custom types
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
