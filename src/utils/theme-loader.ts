/**
 * Theme Loader Utility
 * 
 * Provides utilities for loading and extending themes, including:
 * - Loading built-in themes
 * - Extending built-in themes with custom overrides
 * - Creating custom themes from scratch
 * - Merging multiple theme files
 */

import { getBuiltInTheme, isBuiltInTheme, getBuiltInThemeUrls } from '@/config/themes';
import { loadPluginThemeContributions } from '@/config/themes/plugin-contributions';
import { discoverPluginThemeContributions, mergePluginThemeContributions } from '@/utils/plugin-theme-loader';
import { themeRegistry } from '@/utils/theme-registry';
import type { ThemeConfig } from '@/types/dashboard';

/**
 * Extended theme configuration that supports inheritance
 */
export interface ExtendedThemeConfig extends ThemeConfig {
  /**
   * Extends a built-in theme or another theme
   * Can be:
   * - A theme ID string (e.g., 'factory-dark') - extends a built-in theme
   * - A URL to a theme file - extends a custom theme
   * - An array of theme IDs/URLs - extends multiple themes in order
   */
  extends?: string | string[];
}

/**
 * Deep merge two objects
 * Later values override earlier ones, but nested objects are merged recursively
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
      // Recursively merge nested objects
      result[key] = deepMerge(target[key], source[key]);
    } else {
      // Override with source value
      result[key] = source[key];
    }
  });
  
  return result;
}

/**
 * Load a theme file from URL
 */
async function loadThemeFile(url: string): Promise<ThemeConfig> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load theme file from ${url}: ${response.statusText}`);
  }
  return await response.json();
}

function cloneTheme(theme: ThemeConfig & { backgrounds?: any }): ThemeConfig {
  return JSON.parse(JSON.stringify(theme));
}

async function applyPluginContributions(theme: ThemeConfig, themeId: string): Promise<ThemeConfig> {
  // Method 1: Load theme-specific JSON/TS contributions (themes/{themeId}.json or .ts)
  const pluginCommonStyles = await loadPluginThemeContributions(themeId);
  
  // Method 2: Load generic theme-contribution.ts files
  const pluginContributions = await discoverPluginThemeContributions();
  
  // Method 3: Load registry-based contributions (plugins explicitly register)
  const registryContributions = themeRegistry.getRegisteredContributions();
  
  // Merge both types of contributions
  let mergedTheme = theme;
  
  // First, apply registry contributions (explicit registration)
  if (registryContributions.length > 0) {
    for (const { pluginId, contributor } of registryContributions) {
      try {
        const themeConfig = contributor(themeId);
        if (themeConfig && typeof themeConfig === 'object') {
          mergedTheme = mergePluginThemeContributions(mergedTheme, [{
            pluginId,
            theme: themeConfig
          }]);
        }
      } catch (error) {
        console.warn(`[ThemeLoader] Failed to call registry theme contributor for ${pluginId}:`, error);
      }
    }
  }
  
  // First, apply theme-specific JSON/TS contributions
  if (pluginCommonStyles && Object.keys(pluginCommonStyles).length > 0) {
    const pluginThemeConfig: ThemeConfig = {
      name: theme.name,
      commonStyles: pluginCommonStyles
    };
    mergedTheme = mergeThemeFiles([mergedTheme, pluginThemeConfig]);
  }
  
  // Then, apply generic theme-contribution.ts contributions
  if (pluginContributions.length > 0) {
    // Separate function-based and object-based contributions
    const functionContributions = pluginContributions.filter(c => c.isFunction && typeof c.theme === 'function');
    const objectContributions = pluginContributions.filter(c => !c.isFunction && typeof c.theme === 'object');
    
    // Apply object contributions first (backwards compatible)
    if (objectContributions.length > 0) {
      mergedTheme = mergePluginThemeContributions(mergedTheme, objectContributions);
    }
    
    // Apply function contributions with themeId
    for (const contribution of functionContributions) {
      try {
        const themeConfig = (contribution.theme as (themeId: string) => Partial<ThemeConfig>)(themeId);
        if (themeConfig && typeof themeConfig === 'object') {
          mergedTheme = mergePluginThemeContributions(mergedTheme, [{
            pluginId: contribution.pluginId,
            theme: themeConfig
          }]);
        }
      } catch (error) {
        console.warn(`[ThemeLoader] Failed to call theme contribution function for ${contribution.pluginId}:`, error);
      }
    }
  }
  
  if (import.meta.env.DEV) {
    console.log(`[ThemeLoader] Plugin contributions for ${themeId}:`, {
      jsonContributions: pluginCommonStyles,
      tsContributions: pluginContributions.length,
      registryContributions: registryContributions.map(c => c.pluginId),
      panelStyles: mergedTheme.commonStyles?.panel,
      cardStyles: mergedTheme.commonStyles?.card,
      allPluginIds: pluginContributions.map(c => c.pluginId)
    });
  }
  
  return mergedTheme;
}

/**
 * Resolve a theme reference to actual theme data
 * 
 * @param themeRef - Theme ID (for built-in) or URL (for custom)
 * @returns Theme configuration
 */
async function resolveThemeReference(themeRef: string): Promise<ThemeConfig> {
  // Check if it's a built-in theme
  if (isBuiltInTheme(themeRef)) {
    const builtInTheme = getBuiltInTheme(themeRef);
    if (!builtInTheme) {
      throw new Error(`Built-in theme '${themeRef}' not found`);
    }
    const mergedTheme = await applyPluginContributions(cloneTheme(builtInTheme), themeRef);
    return mergedTheme;
  }
  
  // Check if it's a URL to built-in theme files
  if (themeRef.startsWith('/themes/')) {
    // Extract theme ID from URL like /themes/factory-dark/theme-tokens.json
    const match = themeRef.match(/^\/themes\/([^/]+)\//);
    if (match && isBuiltInTheme(match[1])) {
      // Load all three theme files and merge them
      const themeId = match[1];
      const urls = getBuiltInThemeUrls(themeId);
      if (!urls) {
        throw new Error(`Failed to get URLs for built-in theme '${themeId}'`);
      }
      
      const files = await Promise.all(urls.map(loadThemeFile));
      const mergedTheme = mergeThemeFiles(files);
      return applyPluginContributions(mergedTheme, themeId);
    }
  }
  
  // Load as custom theme file
  return await loadThemeFile(themeRef);
}

/**
 * Merge multiple theme files into one
 */
function mergeThemeFiles(files: ThemeConfig[]): ThemeConfig {
  const merged: any = { name: '', tokens: {}, commonStyles: {}, backgrounds: {} };
  
  files.forEach(file => {
    if (file && typeof file === 'object') {
      // Merge name (last one wins)
      if (file.name) {
        merged.name = file.name;
      }
      // Deep merge tokens
      if (file.tokens) {
        merged.tokens = deepMerge(merged.tokens, file.tokens);
      }
      // Deep merge commonStyles
      if (file.commonStyles) {
        merged.commonStyles = deepMerge(merged.commonStyles, file.commonStyles);
      }
      // Deep merge backgrounds
      if (file.backgrounds) {
        merged.backgrounds = deepMerge(merged.backgrounds, file.backgrounds);
      }
      // Merge any other top-level properties
      Object.keys(file).forEach(key => {
        if (!['name', 'tokens', 'commonStyles', 'backgrounds', 'extends'].includes(key)) {
          (merged as any)[key] = (file as any)[key];
        }
      });
    }
  });
  
  return merged;
}

/**
 * Load and resolve a theme with inheritance support
 * 
 * This function:
 * 1. Loads the base theme file
 * 2. Resolves all extended themes recursively
 * 3. Merges them in order: extended themes first, then base theme
 * 4. Returns the final merged theme
 * 
 * @param themeConfig - Theme configuration (may include extends property)
 * @param baseUrl - Base URL for resolving relative theme file paths
 * @returns Fully resolved and merged theme configuration
 */
export async function loadThemeWithInheritance(
  themeConfig: ExtendedThemeConfig | ThemeConfig,
  baseUrl?: string
): Promise<ThemeConfig> {
  // Helper to resolve relative URLs
  const resolveUrl = (url: string): string => {
    if (url.startsWith('/') || url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    if (baseUrl) {
      return baseUrl + url;
    }
    return url;
  };
  
  // Extract extends property
  const extendsRefs = (themeConfig as ExtendedThemeConfig).extends;
  
  // If no extends, return theme as-is (but ensure it's a valid ThemeConfig)
  if (!extendsRefs) {
    const { extends: _, ...rest } = themeConfig as ExtendedThemeConfig;
    return rest as ThemeConfig;
  }
  
  // Resolve all extended themes
  const extendsArray = Array.isArray(extendsRefs) ? extendsRefs : [extendsRefs];
  const extendedThemes: ThemeConfig[] = [];
  
  for (const ref of extendsArray) {
    const resolvedRef = resolveUrl(ref);
    const extendedTheme = await resolveThemeReference(resolvedRef);
    
    // Recursively resolve inheritance in extended theme
    const fullyResolved = await loadThemeWithInheritance(extendedTheme, baseUrl);
    extendedThemes.push(fullyResolved);
  }
  
  // Merge: extended themes first (in order), then current theme
  const allThemes = [...extendedThemes, themeConfig];
  return mergeThemeFiles(allThemes);
}

/**
 * Load multiple theme files and merge them
 * Supports both inheritance and direct file merging
 * 
 * @param themeFiles - Array of theme file URLs or theme configurations
 * @param baseUrl - Base URL for resolving relative paths
 * @returns Merged theme configuration
 */
export async function loadAndMergeThemes(
  themeFiles: (string | ExtendedThemeConfig)[],
  baseUrl?: string
): Promise<ThemeConfig> {
  const resolvedThemes: ThemeConfig[] = [];
  
  for (const themeFile of themeFiles) {
    let themeConfig: ExtendedThemeConfig | ThemeConfig;
    
    if (typeof themeFile === 'string') {
      const isAbsolute = themeFile.startsWith('/') || themeFile.startsWith('http://') || themeFile.startsWith('https://');
      const resolvedRef = isAbsolute
        ? themeFile
        : (isBuiltInTheme(themeFile) ? themeFile : (baseUrl ? baseUrl + themeFile : themeFile));
      themeConfig = await resolveThemeReference(resolvedRef);
    } else {
      // Already a config object
      themeConfig = themeFile;
    }
    
    // Resolve inheritance
    const resolved = await loadThemeWithInheritance(themeConfig, baseUrl);
    resolvedThemes.push(resolved);
  }
  
  // Merge all themes
  return mergeThemeFiles(resolvedThemes);
}

/**
 * Theme input formats accepted by resolveThemeConfigInput
 */
export type ThemeInput = string | string[] | ExtendedThemeConfig | ThemeConfig | null | undefined;

/**
 * Resolve any supported theme input (string path, theme array, or inline theme definition)
 * into a fully merged ThemeConfig with inheritance applied.
 *
 * @param themeInput - Theme descriptor (ID, URL, inline config, or array of files)
 * @param baseUrl - Base URL used to resolve relative paths
 * @returns Resolved theme configuration or undefined when no theme is provided
 */
export async function resolveThemeConfigInput(
  themeInput: ThemeInput,
  baseUrl?: string
): Promise<ThemeConfig | undefined> {
  if (!themeInput) {
    return undefined;
  }

  if (typeof themeInput === 'string') {
    if (isBuiltInTheme(themeInput)) {
      return cloneTheme(await resolveThemeReference(themeInput));
    }
    return await loadAndMergeThemes([themeInput], baseUrl);
  }

  if (Array.isArray(themeInput)) {
    if (themeInput.length === 0) {
      return undefined;
    }
    return await loadAndMergeThemes(themeInput as (string | ExtendedThemeConfig)[], baseUrl);
  }

  // Inline theme object (with or without extends)
  return await loadThemeWithInheritance(themeInput, baseUrl);
}

