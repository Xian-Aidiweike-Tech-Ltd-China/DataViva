/**
 * ECharts Plugin Theme Loader
 * 
 * This module loads the plugin's theme definitions from the themes/ directory.
 * Each plugin defines its own part of the built-in theme, which is then
 * collected and merged into the global theme system.
 */

/**
 * Load plugin theme for a specific theme name
 * 
 * @param themeName - Name of the theme (e.g., 'factory-dark')
 * @returns Plugin's theme contribution for the specified theme, or undefined if not found
 */
export async function loadPluginTheme(themeName: string): Promise<any> {
  try {
    // Dynamically import the theme file
    // This will be resolved at build time or runtime depending on the bundler
    const themeModule = await import(`../../themes/${themeName}.json`);
    return themeModule.default || themeModule;
  } catch (error) {
    // Theme file doesn't exist for this plugin, return undefined
    return undefined;
  }
}

/**
 * Get all available theme names for this plugin
 * This can be used to list which themes this plugin supports
 * 
 * @returns Array of theme names that this plugin has theme definitions for
 */
export async function getAvailablePluginThemes(): Promise<string[]> {
  // In a real implementation, this would scan the themes/ directory
  // For now, return a hardcoded list or implement directory scanning
  return ['factory-dark'];
}

/**
 * Load plugin theme contribution for the current theme
 * This is used at runtime to get the plugin's theme styles
 * 
 * @param themeName - Name of the current theme
 * @returns Plugin's theme contribution, or empty object if not found
 */
export async function getPluginThemeStyles(themeName: string): Promise<any> {
  const themeStyles = await loadPluginTheme(themeName);
  
  if (!themeStyles) {
    return {};
  }
  
  // Return the 'chart' key (plugin type) or 'echarts' key (plugin ID)
  return themeStyles.chart || themeStyles.echarts || {};
}








