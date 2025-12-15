/**
 * Plugin Registry Index
 * 
 * This file automatically discovers and registers all plugins from the plugins directory
 * using Vite's import.meta.glob. No manual registration needed!
 * 
 * When you create a new plugin with a plugin-list.ts file, it will be automatically
 * discovered and registered. You don't need to modify this file.
 * 
 * How it works:
 * 1. Vite's import.meta.glob scans all plugin-list.ts files in the plugins directory
 * 2. All plugin-list.ts files are automatically imported
 * 3. pluginLists and pluginClasses are built dynamically from discovered plugins
 * 4. Templates and examples are excluded from production builds
 */

// Auto-discover all plugin-list.ts files using Vite's glob import
// This automatically finds all plugin-list.ts files in the plugins directory
// Exclude templates and examples from production builds
// In Jest/test environments, import.meta.glob may not be available, so we provide a fallback

// Explicitly import all plugin-list.ts files
// This ensures plugins are discovered even if import.meta.glob is not available at runtime
import cardPluginList from './presentation/card-plugin/plugin-list';
import echartsPluginList from './presentation/echarts-plugin/plugin-list';
import gisPluginList from './presentation/gis-plugin/plugin-list';
import panelPluginList from './presentation/panel-plugin/plugin-list';
import tablePluginList from './presentation/table-plugin/plugin-list';
import modalPluginList from './presentation/modal-plugin/plugin-list';
import viewSwitcherPluginList from './presentation/view-switcher-plugin/plugin-list';
import buttonGroupPluginList from './presentation/button-group-plugin/plugin-list';
import httpApiPluginList from './data-source/http-api-plugin/plugin-list';
import staticDataPluginList from './data-source/static-data-plugin/plugin-list';

// Try to use import.meta.glob if available, otherwise use explicit imports
const pluginListModules = (typeof import.meta !== 'undefined' && typeof import.meta.glob === 'function')
  ? import.meta.glob<{ default: { pluginList: any; pluginClass: any } }>(
      [
        './presentation/**/plugin-list.ts',
        './data-source/**/plugin-list.ts',
        './data-preparation/**/plugin-list.ts',
        './utility/**/plugin-list.ts',
        '!./templates/**/plugin-list.ts', // Exclude templates
        '!./examples/**/plugin-list.ts',  // Exclude examples (unless you want to include them)
      ],
      { eager: true }
    )
  : {
      // Fallback: Use explicit imports when import.meta.glob is not available
      './presentation/card-plugin/plugin-list.ts': { default: cardPluginList },
      './presentation/echarts-plugin/plugin-list.ts': { default: echartsPluginList },
      './presentation/gis-plugin/plugin-list.ts': { default: gisPluginList },
      './presentation/panel-plugin/plugin-list.ts': { default: panelPluginList },
      './presentation/table-plugin/plugin-list.ts': { default: tablePluginList },
      './presentation/modal-plugin/plugin-list.ts': { default: modalPluginList },
      './presentation/view-switcher-plugin/plugin-list.ts': { default: viewSwitcherPluginList },
      './presentation/button-group-plugin/plugin-list.ts': { default: buttonGroupPluginList },
      './data-source/http-api-plugin/plugin-list.ts': { default: httpApiPluginList },
      './data-source/static-data-plugin/plugin-list.ts': { default: staticDataPluginList },
    };

// Auto-register DataPreparation plugins discovered via glob
// This happens at module load time in Vite environment
if (typeof import.meta !== 'undefined' && typeof import.meta.glob === 'function') {
  const dataPrepModules = import.meta.glob<{ default: { pluginList: any; pluginClass: any } }>(
    [
      './data-preparation/**/plugin-list.ts',
      '!./data-preparation/**/node_modules/**',
    ],
    { eager: true }
  );
  
  // Register DataPreparation plugins asynchronously
  // This ensures plugins are registered before enableAutoDiscovery is called
  import('@/core/data-preparation/registry').then(({ DataPreparationRegistry }) => {
    DataPreparationRegistry.registerFromGlob(dataPrepModules);
  }).catch((error) => {
    // Registry may not be available yet, that's okay
    console.debug('[plugins/index] Could not register data preparation plugins:', error);
  });
}

/**
 * All plugin lists - automatically discovered from plugin-list.ts files
 */
export const pluginLists = Object.values(pluginListModules)
  .map(module => module.default?.pluginList)
  .filter((pluginList): pluginList is NonNullable<typeof pluginList> => pluginList !== undefined);

/**
 * Plugin class map for static imports (for Vite compatibility)
 * Automatically built from discovered plugin-list.ts files
 */
export const pluginClasses = Object.values(pluginListModules).reduce((acc, module) => {
  const pluginList = module.default?.pluginList;
  const pluginClass = module.default?.pluginClass;
  
  if (pluginList?.id && pluginClass) {
    acc[pluginList.id] = pluginClass;
  } else if (pluginList?.id && !pluginClass) {
    // Log warning if pluginList exists but pluginClass is missing
    console.warn(`[plugins/index] Plugin ${pluginList.id} has pluginList but no pluginClass`);
  }
  
  return acc;
}, {} as Record<string, any>);

// Debug: Log discovered plugins in development
if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
  console.log('[plugins/index] Discovered plugins:', Object.keys(pluginClasses));
  console.log('[plugins/index] Total plugin lists:', pluginLists.length);
  console.log('[plugins/index] pluginListModules keys:', Object.keys(pluginListModules));
  if (Object.keys(pluginClasses).length === 0) {
    console.warn('[plugins/index] ⚠️ No plugins discovered!');
    console.warn('[plugins/index] pluginListModules object:', pluginListModules);
    console.warn('[plugins/index] Checking if import.meta.glob is available:', typeof import.meta !== 'undefined' && typeof import.meta.glob === 'function');
  }
}

export default { pluginLists, pluginClasses };

