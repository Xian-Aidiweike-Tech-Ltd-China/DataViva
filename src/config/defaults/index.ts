/**
 * Default configuration values
 * 
 * These defaults are used as the base layer when no theme or dashboard-specific
 * configuration is provided. Priority order:
 * 1. Dashboard JSON schema (highest priority)
 * 2. Built-in theme
 * 3. Default values (lowest priority)
 */

export { headerDefaults } from './header-defaults';
export { dashboardContainerDefaults } from './dashboard-container-defaults';
export { globalBackgroundDefaults } from './global-background-defaults';
export { pageBackgroundDefaults } from './page-background-defaults';
export { navigationDefaults } from './navigation-defaults';
export { pageDefaults, pageContainerDefaults, pageGridDefaults } from './page-defaults';
export { pluginDefaults, pluginPositionDefaults, pluginContainerDefaults } from './plugin-defaults';
export { echartsDefaults, echartsOptionsDefaults } from './echarts-defaults';
export { gisDefaults, DEFAULT_ACCESS_TOKEN } from './gis-defaults';
export { tableDefaults } from './table-defaults';
export { panelDefaults } from './panel-defaults';

