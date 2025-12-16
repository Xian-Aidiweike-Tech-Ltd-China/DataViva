/**
 * Default configuration values
 * 
 * These defaults are used as the base layer when no theme or dashboard-specific
 * configuration is provided. Priority order:
 * 1. Dashboard JSON schema (highest priority)
 * 2. Built-in theme
 * 3. Default values (lowest priority)
 */

// Core/system defaults (not plugin-specific)
export { headerDefaults, headerInternalDefaults } from './header-defaults';
export { dashboardContainerDefaults } from './dashboard-container-defaults';
export { globalBackgroundDefaults } from './global-background-defaults';
export { pageBackgroundDefaults } from './page-background-defaults';
export { navigationDefaults } from './navigation-defaults';
export { pageDefaults, pageContainerDefaults, pageGridDefaults, pageFlexDefaults } from './page-defaults';
export { pluginDefaults, pluginPositionDefaults, pluginContainerDefaults } from './plugin-defaults';

// Note: Plugin-specific defaults have been moved to their respective plugin directories:
// - panel-plugin: src/plugins/presentation/panel-plugin/src/config/defaults.ts
// - table-plugin: src/plugins/presentation/table-plugin/src/config/defaults.ts
// - gis-plugin: src/plugins/presentation/gis-plugin/src/config/defaults.ts
// - echarts-plugin: src/plugins/presentation/echarts-plugin/src/config/defaults.ts

