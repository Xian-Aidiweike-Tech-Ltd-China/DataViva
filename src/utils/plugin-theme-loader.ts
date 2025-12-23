/**
 * Plugin Theme Contribution Loader
 * 
 * Discovers and loads theme contributions from plugins.
 * Plugins can contribute theme configurations that are automatically merged
 * with built-in themes when a theme is applied.
 * 
 * Plugin theme contributions are discovered from:
 * 1. theme/ directory in plugin structure (theme-tokens.json, theme-common-styles.json, theme-backgrounds.json)
 * 2. theme-contribution.ts file that exports theme configuration
 * 
 * Priority: Built-in Theme < Plugin Contributions < Dashboard JSON
 */

import type { ThemeConfig } from '@/types/dashboard';

/**
 * Plugin theme contribution structure
 */
export interface PluginThemeContribution {
  /** Plugin ID that contributed this theme */
  pluginId: string;
  /** Theme configuration contributed by the plugin (can be object or function) */
  theme: Partial<ThemeConfig> | ((themeId: string) => Partial<ThemeConfig>);
  /** Whether the theme is a function (for internal use) */
  isFunction?: boolean;
}

const THEME_KEY_ALIASES: Record<string, string> = {
  echarts: 'chart',
  'panel-plugin': 'panel'
};

function getThemeKeyForPluginId(pluginId: string): string {
  return THEME_KEY_ALIASES[pluginId] || pluginId;
}

function sandboxCommonStyles(pluginId: string, commonStyles: any, sourcePath?: string): any {
  if (!commonStyles || typeof commonStyles !== 'object') {
    return commonStyles;
  }

  const themeKey = getThemeKeyForPluginId(pluginId);

  // If already namespaced, only keep own key.
  if (themeKey in commonStyles) {
    const extraKeys = Object.keys(commonStyles).filter(k => k !== themeKey);
    if (import.meta.env.DEV && extraKeys.length > 0) {
      console.warn('[PluginThemeLoader] Ignoring out-of-scope commonStyles keys from theme contribution', {
        pluginId,
        themeKey,
        sourcePath,
        ignoredKeys: extraKeys
      });
    }
    return { [themeKey]: (commonStyles as any)[themeKey] };
  }

  // If not namespaced, treat the whole object as the plugin's own styles.
  return { [themeKey]: commonStyles };
}

/**
 * Deep merge two objects
 */
function deepMerge(target: any, source: any): any {
  if (!source || typeof source !== 'object') {
    return source;
  }
  if (!target || typeof target !== 'object') {
    return source;
  }
  
  const result = { ...target };
  
  Object.keys(source).forEach(key => {
    if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
      result[key] = deepMerge(target[key], source[key]);
    } else {
      result[key] = source[key];
    }
  });
  
  return result;
}

/**
 * Discover and load all plugin theme contributions
 * 
 * Uses Vite's import.meta.glob to auto-discover theme contributions from plugins.
 * 
 * @returns Array of plugin theme contributions
 */
export async function discoverPluginThemeContributions(): Promise<PluginThemeContribution[]> {
  const contributions: PluginThemeContribution[] = [];
  
  try {
    // First, load all plugin-list.ts files to get the mapping from directory to plugin ID
    // In Jest/test environments, import.meta.glob may not be available
    // Check the global mock first (set up in setupImportMeta.ts)
    const importMeta = (globalThis as any).import?.meta || (global as any).import?.meta;
    if (!importMeta || typeof importMeta.glob !== 'function') {
      return []; // Return empty array in test environments where import.meta.glob is not available
    }
    
    const pluginListModules = (importMeta.glob as any)(
      [
        '../plugins/**/plugin-list.ts',
        '!../plugins/templates/**/plugin-list.ts',
        '!../plugins/examples/**/plugin-list.ts',
      ],
      { eager: true }
    ) as Record<string, { pluginList?: { id: string } }>;
    
    // Build a map from directory path to plugin ID
    const directoryToPluginId = new Map<string, string>();
    for (const [path, module] of Object.entries(pluginListModules)) {
      const pluginList = (module as { pluginList?: { id: string } }).pluginList;
      if (pluginList?.id) {
        // Extract directory from path: ../plugins/presentation/echarts-plugin/plugin-list.ts
        const match = path.match(/(?:\.\.\/)?plugins\/(?:[^/]+\/)*([^/]+)\//);
        const pluginDir = match ? match[1] : null;
        if (pluginDir) {
          directoryToPluginId.set(pluginDir, pluginList.id);
        }
      }
    }
    
    // Method 1: Discover theme-contribution.ts files
    // These files export a theme configuration object
    const themeContributionModules = (importMeta.glob as any)(
      [
        '../plugins/**/theme-contribution.ts',
        '!../plugins/templates/**/theme-contribution.ts',
        '!../plugins/examples/**/theme-contribution.ts',
      ],
      { eager: true }
    ) as Record<string, { default: Partial<ThemeConfig> }>;
    
    for (const [path, module] of Object.entries(themeContributionModules)) {
      try {
        const themeConfig = (module as { default: Partial<ThemeConfig> }).default;
        
        // Extract plugin directory from path: ../plugins/presentation/echarts-plugin/theme-contribution.ts
        const match = path.match(/(?:\.\.\/)?plugins\/(?:[^/]+\/)*([^/]+)\//);
        const pluginDir = match ? match[1] : null;
        
        if (!pluginDir) {
          console.warn(`[PluginThemeLoader] Could not extract plugin directory from path: ${path}`);
          continue;
        }
        
        // Get the actual plugin ID from the plugin-list.ts mapping
        // Fallback to directory name if not found (for backwards compatibility)
        const pluginId = directoryToPluginId.get(pluginDir) || pluginDir;
        
        if (import.meta.env.DEV) {
          console.log(`[PluginThemeLoader] Discovered theme contribution:`, {
            path,
            pluginDir,
            pluginId,
            isFunction: typeof themeConfig === 'function'
          });
        }
        
        // Support both object and function exports
        if (typeof themeConfig === 'function') {
          // Function export: will be called later with themeId
          contributions.push({
            pluginId,
            theme: themeConfig,
            isFunction: true
          });
        } else if (themeConfig && typeof themeConfig === 'object') {
          // Object export: original behavior (backwards compatible)
          contributions.push({
            pluginId,
            theme: themeConfig
          });
        }
      } catch (error) {
        console.warn(`[PluginThemeLoader] Failed to load theme contribution from ${path}:`, error);
      }
    }
    
    // Method 2: Discover theme JSON files in theme/ directories
    // Load theme-tokens.json, theme-common-styles.json, theme-backgrounds.json
    const themeTokenFiles = (importMeta.glob as any)(
      [
        '../plugins/**/theme/theme-tokens.json',
        '!../plugins/templates/**/theme/**',
        '!../plugins/examples/**/theme/**',
      ],
      { eager: true }
    ) as Record<string, { default: any }>;
    
    const themeStylesFiles = (importMeta.glob as any)(
      [
        '../plugins/**/theme/theme-common-styles.json',
        '!../plugins/templates/**/theme/**',
        '!../plugins/examples/**/theme/**',
      ],
      { eager: true }
    ) as Record<string, { default: any }>;
    
    const themeBackgroundsFiles = (importMeta.glob as any)(
      [
        '../plugins/**/theme/theme-backgrounds.json',
        '!../plugins/templates/**/theme/**',
        '!../plugins/examples/**/theme/**',
      ],
      { eager: true }
    ) as Record<string, { default: any }>;
    
    // Group theme files by plugin
    const pluginThemeMap = new Map<string, Partial<ThemeConfig>>();
    
    // Process tokens
    for (const [path, module] of Object.entries(themeTokenFiles)) {
      const match = path.match(/(?:\.\.\/)?plugins\/(?:[^/]+\/)*([^/]+)\//);
      const pluginDir = match ? match[1] : null;
      if (!pluginDir) continue;
      const pluginId = directoryToPluginId.get(pluginDir) || pluginDir;
      
      if (!pluginThemeMap.has(pluginId)) {
        pluginThemeMap.set(pluginId, {});
      }
      
      const theme = pluginThemeMap.get(pluginId)!;
      const tokens = (module as { default: any }).default;
      if (tokens && typeof tokens === 'object') {
        theme.tokens = tokens.tokens || tokens;
        if (tokens.name) {
          theme.name = tokens.name;
        }
      }
    }
    
    // Process styles
    for (const [path, module] of Object.entries(themeStylesFiles)) {
      const match = path.match(/(?:\.\.\/)?plugins\/(?:[^/]+\/)*([^/]+)\//);
      const pluginDir = match ? match[1] : null;
      if (!pluginDir) continue;
      const pluginId = directoryToPluginId.get(pluginDir) || pluginDir;
      
      if (!pluginThemeMap.has(pluginId)) {
        pluginThemeMap.set(pluginId, {});
      }
      
      const theme = pluginThemeMap.get(pluginId)!;
      const styles = (module as { default: any }).default;
      if (styles && typeof styles === 'object') {
        theme.commonStyles = styles.commonStyles || styles;
      }
    }
    
    // Process backgrounds
    for (const [path, module] of Object.entries(themeBackgroundsFiles)) {
      const match = path.match(/(?:\.\.\/)?plugins\/(?:[^/]+\/)*([^/]+)\//);
      const pluginDir = match ? match[1] : null;
      if (!pluginDir) continue;
      const pluginId = directoryToPluginId.get(pluginDir) || pluginDir;
      
      if (!pluginThemeMap.has(pluginId)) {
        pluginThemeMap.set(pluginId, {});
      }
      
      const theme = pluginThemeMap.get(pluginId)!;
      const backgrounds = (module as { default: any }).default;
      if (backgrounds && typeof backgrounds === 'object') {
        theme.backgrounds = backgrounds.backgrounds || backgrounds;
      }
    }
    
    // Convert map to contributions array
    for (const [pluginId, theme] of pluginThemeMap.entries()) {
      if (Object.keys(theme).length > 0) {
        contributions.push({ pluginId, theme });
      }
    }
    
  } catch (error) {
    console.error('[PluginThemeLoader] Error discovering plugin theme contributions:', error);
  }
  
  return contributions;
}

/**
 * Merge plugin theme contributions into a base theme
 * 
 * Plugin contributions are merged after the base theme but before dashboard JSON overrides.
 * Priority: Base Theme < Plugin Contributions < Dashboard JSON
 * 
 * @param baseTheme - Base theme configuration (from built-in or custom theme)
 * @param pluginContributions - Array of plugin theme contributions
 * @returns Merged theme configuration
 */
export function mergePluginThemeContributions(
  baseTheme: ThemeConfig,
  pluginContributions: PluginThemeContribution[]
): ThemeConfig {
  let merged = { ...baseTheme };
  
  // Merge all plugin contributions in order
  for (const contribution of pluginContributions) {
    const { pluginId, theme } = contribution;
    
    try {
      // Handle theme as function or object
      const themeConfig = typeof theme === 'function' ? theme((merged as any).id || 'default') : theme;
      if (!themeConfig || typeof themeConfig !== 'object') {
        continue;
      }

      // Sandbox: a plugin can only contribute to its own commonStyles namespace.
      if ((themeConfig as any).commonStyles) {
        (themeConfig as any).commonStyles = sandboxCommonStyles(pluginId, (themeConfig as any).commonStyles);
      }
      
      // Merge name (last plugin wins, but usually plugins don't override name)
      if (themeConfig.name) {
        merged.name = themeConfig.name;
      }
      
      // Deep merge tokens
      if (themeConfig.tokens) {
        merged.tokens = deepMerge(merged.tokens || {}, themeConfig.tokens);
      }
      
      // Deep merge commonStyles (this is where plugin-specific styles go)
      if (themeConfig.commonStyles) {
        if (import.meta.env.DEV && pluginId === 'card') {
          console.log(`[PluginThemeLoader] Merging card theme contribution:`, {
            pluginId,
            commonStyles: themeConfig.commonStyles,
            cardStyles: themeConfig.commonStyles.card
          });
        }
        merged.commonStyles = deepMerge(merged.commonStyles || {}, themeConfig.commonStyles);
        if (import.meta.env.DEV && pluginId === 'card') {
          console.log(`[PluginThemeLoader] After merge, card styles:`, merged.commonStyles?.card);
        }
      }
      
      // Deep merge backgrounds
      if (themeConfig.backgrounds) {
        merged.backgrounds = deepMerge(merged.backgrounds || {}, themeConfig.backgrounds);
      }
      
      // Merge any other properties
      Object.keys(themeConfig).forEach(key => {
        if (!['name', 'tokens', 'commonStyles', 'backgrounds', 'extends'].includes(key)) {
          (merged as any)[key] = (themeConfig as any)[key];
        }
      });
      
    } catch (error) {
      console.warn(`[PluginThemeLoader] Failed to merge theme contribution from plugin ${pluginId}:`, error);
    }
  }
  
  return merged;
}

/**
 * Get plugin theme contributions for a specific plugin
 * 
 * @param pluginId - Plugin ID to get contributions for
 * @returns Theme contribution for the plugin, or null if not found
 */
export async function getPluginThemeContribution(pluginId: string): Promise<Partial<ThemeConfig> | null> {
  const contributions = await discoverPluginThemeContributions();
  const contribution = contributions.find(c => c.pluginId === pluginId);
  if (!contribution) return null;
  
  const theme = contribution.theme;
  // Handle theme as function or object
  if (typeof theme === 'function') {
    return theme('default');
  }
  return theme;
}

