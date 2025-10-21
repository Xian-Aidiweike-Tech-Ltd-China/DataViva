/**
 * Plugin Registry Configuration
 * 
 * This file defines all available plugins in the system.
 * To add a new plugin, simply add an entry to the plugins array.
 */

export const pluginRegistry = {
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
   * @returns {Object|null} Plugin configuration or null if not found
   */
  getPlugin(pluginId) {
    return this.plugins.find(plugin => plugin.id === pluginId) || null;
  },

  /**
   * Get all plugins by category
   * @param {string} category - The category to filter by
   * @returns {Array} Array of plugin configurations
   */
  getPluginsByCategory(category) {
    return this.plugins.filter(plugin => plugin.category === category);
  },

  /**
   * Get all available plugin IDs
   * @returns {Array} Array of plugin IDs
   */
  getPluginIds() {
    return this.plugins.map(plugin => plugin.id);
  },

  /**
   * Check if a plugin exists
   * @param {string} pluginId - The plugin ID to check
   * @returns {boolean} True if plugin exists
   */
  hasPlugin(pluginId) {
    return this.plugins.some(plugin => plugin.id === pluginId);
  },

  /**
   * Add a new plugin to the registry
   * @param {Object} pluginConfig - Plugin configuration object
   */
  addPlugin(pluginConfig) {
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
  removePlugin(pluginId) {
    const index = this.plugins.findIndex(plugin => plugin.id === pluginId);
    if (index !== -1) {
      const removed = this.plugins.splice(index, 1)[0];
      console.log(`Removed plugin: ${removed.name}`);
    }
  }
};

export default pluginRegistry;
