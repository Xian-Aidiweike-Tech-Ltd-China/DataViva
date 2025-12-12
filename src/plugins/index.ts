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
const pluginListModules = (typeof import.meta !== 'undefined' && typeof import.meta.glob === 'function')
  ? import.meta.glob<{ default: { pluginList: any; pluginClass: any } }>(
      [
        './**/plugin-list.ts',
        './data-preparation/**/plugin-list.ts', // Include data-preparation plugins
        '!./templates/**/plugin-list.ts', // Exclude templates
        '!./examples/**/plugin-list.ts',  // Exclude examples (unless you want to include them)
      ],
      { eager: true }
    )
  : {}; // Fallback to empty object in test environments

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
  
  // Register DataPreparation plugins
  import('@/core/data-preparation/registry').then(({ DataPreparationRegistry }) => {
    DataPreparationRegistry.registerFromGlob(dataPrepModules);
  }).catch(() => {
    // Registry may not be available yet, that's okay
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
  if (Object.keys(pluginClasses).length === 0) {
    console.warn('[plugins/index] ⚠️ No plugins discovered! pluginListModules keys:', Object.keys(pluginListModules));
  }
}

export default { pluginLists, pluginClasses };

