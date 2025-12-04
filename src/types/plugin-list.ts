/**
 * Plugin List Configuration
 * 
 * This type defines the structure of plugin-list.ts files that should be
 * placed in each plugin directory for automatic discovery and registration.
 */

import type { PluginCategory } from './plugin-manifest';
import type { PluginType } from './dashboard';

/**
 * Plugin list configuration exported by each plugin
 */
export interface PluginListConfig {
  /**
   * Plugin ID (must be unique)
   */
  id: string;
  
  /**
   * Human-readable plugin name
   */
  name: string;
  
  /**
   * Plugin category
   */
  category: PluginCategory;
  
  /**
   * Plugin type
   */
  type: PluginType;
  
  /**
   * Description of the plugin
   */
  description: string;
  
  /**
   * Plugin capabilities
   */
  capabilities: string[];
  
  /**
   * Configuration schema for the plugin
   */
  configSchema?: Record<string, any>;
  
  /**
   * Import path for the plugin class
   * Can be relative from the plugin directory or absolute
   */
  importPath: string;
  
  /**
   * Optional icon URL or path
   */
  icon?: string;
  
  /**
   * Optional tags for categorizing the plugin
   */
  tags?: string[];
  
  /**
   * Optional author information
   */
  author?: string;
  
  /**
   * Optional version
   */
  version?: string;
  
  /**
   * For data-source plugins: the data source type this plugin handles
   * This allows automatic registration with DataSourceManager without modifying core files
   * 
   * @example
   * // For http-api plugin:
   * dataSourceType: 'http'
   * 
   * // For static-data plugin:
   * dataSourceType: 'static'
   */
  dataSourceType?: string;
}

/**
 * Type for the default export of plugin-list.ts files
 */
export interface PluginListExport {
  /**
   * The plugin list configuration
   */
  pluginList: PluginListConfig;
  
  /**
   * Optional plugin class export
   */
  pluginClass?: any;
}

