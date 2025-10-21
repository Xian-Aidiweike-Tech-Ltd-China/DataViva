/**
 * Plugin Registration Helper
 * 
 * This file shows how to add new plugins to the static imports
 * for Vite compatibility. When you add a new core plugin,
 * you need to update this file and the plugin-loader.ts file.
 */

// Example: Adding a new plugin to static imports
// import YourNewPlugin from '@/plugins/visualization/your-new-plugin/src/index';

// Then update the staticPluginImports object in plugin-loader.ts:
/*
const staticPluginImports = {
  'echarts': EchartsPlugin,
  'table': TablePlugin,
  'panel': PanelPlugin,
  'gis-plugin': GisPlugin,
  'your-new-plugin': YourNewPlugin,  // Add this line
};
*/

/**
 * Instructions for adding a new plugin:
 * 
 * 1. Create your plugin following the existing structure
 * 2. Add the import statement above (uncomment and modify)
 * 3. Update the staticPluginImports object in plugin-loader.ts
 * 4. Add the plugin configuration to plugin-registry.ts
 * 5. Test the plugin loading
 * 
 * For plugins that don't need to be core plugins (always loaded),
 * you can use the dynamic loading system instead by just adding
 * them to the plugin-registry.ts file.
 */

export default {
  // This file serves as documentation and examples
  // No actual exports needed
};
