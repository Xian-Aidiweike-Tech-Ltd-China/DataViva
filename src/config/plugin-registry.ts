/**
 * Plugin Registry Configuration
 * 
 * This file defines all available plugins in the system.
 * To add a new plugin, simply add an entry to the plugins array.
 */

export interface PluginConfig {
  id: string;
  name: string;
  category: 'visualization' | 'data-source' | 'utility';
  importPath: string;
  type: 'chart' | 'table' | 'map' | 'container' | 'data-source' | 'utility';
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

export const pluginRegistry: PluginRegistry = {
  plugins: [
    {
      id: 'echarts',
      name: 'ECharts Plugin',
      category: 'visualization',
      importPath: '@/plugins/visualization/echarts-plugin/src/index',
      type: 'chart',
      description: 'ECharts-based chart visualization plugin',
      capabilities: ['render', 'update', 'resize', 'interactive', 'export'],
      configSchema: {
        type: 'object',
        properties: {
          options: {
            type: 'object',
            description: 'ECharts configuration options'
          },
          theme: {
            type: 'string',
            description: 'Chart theme name',
            default: 'default'
          },
          renderer: {
            type: 'string',
            enum: ['canvas', 'svg'],
            default: 'canvas'
          },
          responsive: {
            type: 'boolean',
            description: 'Enable responsive chart',
            default: true
          }
        },
        required: ['options']
      }
    },
    {
      id: 'table',
      name: 'Table Plugin',
      category: 'visualization',
      importPath: '@/plugins/visualization/table-plugin/src/index',
      type: 'table',
      description: 'Data table visualization plugin',
      capabilities: ['render', 'update', 'resize', 'sort', 'filter', 'pagination', 'export'],
      configSchema: {
        type: 'object',
        properties: {
          columns: {
            type: 'array',
            description: 'Table column definitions'
          },
          data: {
            type: 'array',
            description: 'Table data'
          },
          pagination: {
            type: 'boolean',
            default: true
          },
          sorting: {
            type: 'boolean',
            default: true
          },
          filtering: {
            type: 'boolean',
            default: true
          }
        }
      }
    },
    {
      id: 'panel',
      name: 'Panel Plugin',
      category: 'visualization',
      importPath: '@/plugins/visualization/panel-plugin/src/index',
      type: 'container',
      description: 'Container panel for grouping other plugins',
      capabilities: ['render', 'update', 'resize', 'layout'],
      configSchema: {
        type: 'object',
        properties: {
          title: {
            type: 'string',
            description: 'Panel title'
          },
          layout: {
            type: 'string',
            enum: ['flex', 'grid', 'absolute'],
            default: 'flex'
          },
          background: {
            type: 'string',
            description: 'Panel background color'
          },
          padding: {
            type: 'string',
            default: '16px'
          }
        }
      }
    },
    {
      id: 'gis-plugin',
      name: 'GIS Plugin',
      category: 'visualization',
      importPath: '@/plugins/visualization/gis-plugin/src/index',
      type: 'map',
      description: 'CesiumJS-based 3D map visualization plugin',
      capabilities: ['render', 'update', 'resize', 'interactive', '3d'],
      configSchema: {
        type: 'object',
        properties: {
          accessToken: {
            type: 'string',
            description: 'Cesium Ion access token'
          },
          initialView: {
            type: 'object',
            properties: {
              longitude: { type: 'number' },
              latitude: { type: 'number' },
              height: { type: 'number' }
            }
          },
          terrain: {
            type: 'object',
            properties: {
              provider: { type: 'string', default: 'cesium-world-terrain' }
            }
          },
          entities: {
            type: 'array',
            description: '3D entities to display on the map'
          },
          controls: {
            type: 'object',
            description: 'Map control configuration'
          }
        }
      }
    }
  ],

  /**
   * Get plugin configuration by ID
   * @param {string} pluginId - The plugin ID to look up
   * @returns {PluginConfig|null} Plugin configuration or null if not found
   */
  getPlugin(pluginId: string): PluginConfig | null {
    return this.plugins.find(plugin => plugin.id === pluginId) || null;
  },

  /**
   * Get all plugins by category
   * @param {string} category - The category to filter by
   * @returns {PluginConfig[]} Array of plugin configurations
   */
  getPluginsByCategory(category: string): PluginConfig[] {
    return this.plugins.filter(plugin => plugin.category === category);
  },

  /**
   * Get all available plugin IDs
   * @returns {string[]} Array of plugin IDs
   */
  getPluginIds(): string[] {
    return this.plugins.map(plugin => plugin.id);
  },

  /**
   * Check if a plugin exists
   * @param {string} pluginId - The plugin ID to check
   * @returns {boolean} True if plugin exists
   */
  hasPlugin(pluginId: string): boolean {
    return this.plugins.some(plugin => plugin.id === pluginId);
  },

  /**
   * Add a new plugin to the registry
   * @param {PluginConfig} pluginConfig - Plugin configuration object
   */
  addPlugin(pluginConfig: PluginConfig): void {
    if (this.hasPlugin(pluginConfig.id)) {
      console.warn(`Plugin ${pluginConfig.id} already exists. Updating configuration.`);
      const index = this.plugins.findIndex(plugin => plugin.id === pluginConfig.id);
      this.plugins[index] = pluginConfig;
    } else {
      this.plugins.push(pluginConfig);
      console.log(`Added plugin: ${pluginConfig.name}`);
    }
  },

  /**
   * Remove a plugin from the registry
   * @param {string} pluginId - The plugin ID to remove
   */
  removePlugin(pluginId: string): void {
    const index = this.plugins.findIndex(plugin => plugin.id === pluginId);
    if (index !== -1) {
      const removed = this.plugins.splice(index, 1)[0];
      console.log(`Removed plugin: ${removed.name}`);
    }
  }
};

export default pluginRegistry;
