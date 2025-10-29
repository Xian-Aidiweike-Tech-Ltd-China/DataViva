/**
 * Plugin Registry Index
 * 
 * This file automatically imports and exports all plugin lists from the plugins directory.
 * When you create a new plugin, add its import here to register it with the system.
 */

// Visualization plugins
import buttonGroupPluginList from './visualization/button-group-plugin/plugin-list';
import cardPluginList from './visualization/card-plugin/plugin-list';
import echartsPluginList from './visualization/echarts-plugin/plugin-list';
import tablePluginList from './visualization/table-plugin/plugin-list';
import panelPluginList from './visualization/panel-plugin/plugin-list';
import gisPluginList from './visualization/gis-plugin/plugin-list';
import inputPluginList from './visualization/input-plugin/plugin-list';
import navigationPluginList from './visualization/navigation-plugin/plugin-list';
import modalPluginList from './visualization/modal-plugin/plugin-list';

// Data source plugins
import httpApiPluginList from './data-source/http-api-plugin/plugin-list';
import staticDataPluginList from './data-source/static-data-plugin/plugin-list';

/**
 * All plugin lists
 */
export const pluginLists = [
  buttonGroupPluginList.pluginList,
  cardPluginList.pluginList,
  echartsPluginList.pluginList,
  tablePluginList.pluginList,
  panelPluginList.pluginList,
  gisPluginList.pluginList,
  inputPluginList.pluginList,
  navigationPluginList.pluginList,
  modalPluginList.pluginList,
  httpApiPluginList.pluginList,
  staticDataPluginList.pluginList,
];

/**
 * Plugin class map for static imports (for Vite compatibility)
 */
export const pluginClasses = {
  'button-group': buttonGroupPluginList.pluginClass,
  'card': cardPluginList.pluginClass,
  'echarts': echartsPluginList.pluginClass,
  'table': tablePluginList.pluginClass,
  'panel': panelPluginList.pluginClass,
  'gis-plugin': gisPluginList.pluginClass,
  'input': inputPluginList.pluginClass,
  'navigation': navigationPluginList.pluginClass,
  'modal': modalPluginList.pluginClass,
  'http-api-plugin': httpApiPluginList.pluginClass,
  'static-data-plugin': staticDataPluginList.pluginClass,
};

export default { pluginLists, pluginClasses };

