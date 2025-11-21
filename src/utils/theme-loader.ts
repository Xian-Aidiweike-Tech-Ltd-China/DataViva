/**
 * Theme Loader Utility
 * 
 * Provides utilities for loading and extending themes, including:
 * - Loading built-in themes
 * - Extending built-in themes with custom overrides
 * - Creating custom themes from scratch
 * - Merging multiple theme files
 * - Merging plugin theme contributions
 */

import { getBuiltInTheme, isBuiltInTheme, getBuiltInThemeUrls } from '@/config/themes';
import { discoverPluginThemeContributions, mergePluginThemeContributions } from './plugin-theme-loader';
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
    return builtInTheme;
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
      return mergeThemeFiles(files);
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
 * Load and resolve a theme with inheritance support and plugin contributions
 * 
 * This function:
 * 1. Loads the base theme file
 * 2. Resolves all extended themes recursively
 * 3. Merges them in order: extended themes first, then base theme
 * 4. Discovers and merges plugin theme contributions
 * 5. Returns the final merged theme
 * 
 * Priority: Extended Themes < Base Theme < Plugin Contributions < Dashboard JSON
 * 
 * @param themeConfig - Theme configuration (may include extends property)
 * @param baseUrl - Base URL for resolving relative theme file paths
 * @param includePluginContributions - Whether to include plugin theme contributions (default: true)
 * @returns Fully resolved and merged theme configuration
 */
export async function loadThemeWithInheritance(
  themeConfig: ExtendedThemeConfig | ThemeConfig,
  baseUrl?: string,
  includePluginContributions: boolean = true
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
    
    // Recursively resolve inheritance in extended theme (without plugin contributions - we'll add them at the end)
    const fullyResolved = await loadThemeWithInheritance(extendedTheme, baseUrl, false);
    extendedThemes.push(fullyResolved);
  }
  
  // Merge: extended themes first (in order), then current theme
  const allThemes = [...extendedThemes, themeConfig];
  let mergedTheme = mergeThemeFiles(allThemes);
  
  // Merge plugin theme contributions if enabled
  if (includePluginContributions) {
    try {
      const pluginContributions = await discoverPluginThemeContributions();
      if (pluginContributions.length > 0) {
        mergedTheme = mergePluginThemeContributions(mergedTheme, pluginContributions);
      }
    } catch (error) {
      console.warn('[ThemeLoader] Failed to merge plugin theme contributions:', error);
      // Continue without plugin contributions if there's an error
    }
  }
  
  return mergedTheme;
}

/**
 * Load multiple theme files and merge them
 * Supports both inheritance and direct file merging
 * Also merges plugin theme contributions
 * 
 * @param themeFiles - Array of theme file URLs or theme configurations
 * @param baseUrl - Base URL for resolving relative paths
 * @param includePluginContributions - Whether to include plugin theme contributions (default: true)
 * @returns Merged theme configuration
 */
export async function loadAndMergeThemes(
  themeFiles: (string | ExtendedThemeConfig)[],
  baseUrl?: string,
  includePluginContributions: boolean = true
): Promise<ThemeConfig> {
  const resolvedThemes: ThemeConfig[] = [];
  
  for (const themeFile of themeFiles) {
    let themeConfig: ExtendedThemeConfig | ThemeConfig;
    
    if (typeof themeFile === 'string') {
      // Load from URL
      const resolvedUrl = themeFile.startsWith('/') || themeFile.startsWith('http://') || themeFile.startsWith('https://')
        ? themeFile
        : (baseUrl ? baseUrl + themeFile : themeFile);
      themeConfig = await loadThemeFile(resolvedUrl);
    } else {
      // Already a config object
      themeConfig = themeFile;
    }
    
    // Resolve inheritance (but don't include plugin contributions yet - we'll do it once at the end)
    const resolved = await loadThemeWithInheritance(themeConfig, baseUrl, false);
    resolvedThemes.push(resolved);
  }
  
  // Merge all themes
  let mergedTheme = mergeThemeFiles(resolvedThemes);
  
  // Merge plugin theme contributions if enabled
  if (includePluginContributions) {
    try {
      const pluginContributions = await discoverPluginThemeContributions();
      if (pluginContributions.length > 0) {
        mergedTheme = mergePluginThemeContributions(mergedTheme, pluginContributions);
      }
    } catch (error) {
      console.warn('[ThemeLoader] Failed to merge plugin theme contributions:', error);
      // Continue without plugin contributions if there's an error
    }
  }
  
  return mergedTheme;
}

