/**
 * Plugin Registry Index
 * 
 * This file automatically imports and exports all plugin lists from the plugins directory.
 * When you create a new plugin, add its import here to register it with the system.
 */

// Presentation plugins
import buttonGroupPluginList from './presentation/button-group-plugin/plugin-list';
import cardPluginList from './presentation/card-plugin/plugin-list';
import echartsPluginList from './presentation/echarts-plugin/plugin-list';
import tablePluginList from './presentation/table-plugin/plugin-list';
import panelPluginList from './presentation/panel-plugin/plugin-list';
import gisPluginList from './presentation/gis-plugin/plugin-list';
import modalPluginList from './presentation/modal-plugin/plugin-list';
import viewSwitcherPluginList from './presentation/view-switcher-plugin/plugin-list';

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
  modalPluginList.pluginList,
  viewSwitcherPluginList.pluginList,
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
  'modal': modalPluginList.pluginClass,
  'view-switcher': viewSwitcherPluginList.pluginClass,
  'http-api-plugin': httpApiPluginList.pluginClass,
  'static-data-plugin': staticDataPluginList.pluginClass,
};

export default { pluginLists, pluginClasses };

