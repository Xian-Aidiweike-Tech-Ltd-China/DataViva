/**
 * Built-in Themes Configuration
 * 
 * This module provides access to built-in themes that are part of the platform.
 * Built-in themes are bundled with the application and can be loaded programmatically.
 */

import themesRegistry from './themes.json';
import factoryDarkTokens from './factory-dark/theme-tokens.json';
import factoryDarkStyles from './factory-dark/theme-common-styles.json';
import factoryDarkBackgrounds from './factory-dark/theme-backgrounds.json';
import type { ThemeConfig } from '@/types/dashboard';

export interface BuiltInTheme {
  id: string;
  name: string;
  description: string;
  category: string;
  preview: {
    primaryColor: string;
    backgroundColor: string;
  };
}

/**
 * Registry of all built-in themes
 */
export const builtInThemes: BuiltInTheme[] = themesRegistry.themes;

/**
 * Built-in theme data (loaded at build time)
 * Note: backgrounds are stored separately and merged during theme loading
 */
const themeData: Record<string, ThemeConfig & { backgrounds?: any }> = {
  'factory-dark': {
    name: factoryDarkTokens.name,
    tokens: factoryDarkTokens.tokens,
    commonStyles: factoryDarkStyles.commonStyles,
    backgrounds: factoryDarkBackgrounds.backgrounds
  }
};

/**
 * Get a built-in theme by ID
 * @param themeId - The theme ID (e.g., 'factory-dark')
 * @returns The theme configuration (with backgrounds) or null if not found
 */
export function getBuiltInTheme(themeId: string): (ThemeConfig & { backgrounds?: any }) | null {
  return themeData[themeId] || null;
}

/**
 * Get all available built-in themes
 * @returns Array of theme metadata
 */
export function getAvailableThemes(): BuiltInTheme[] {
  return [...builtInThemes];
}

/**
 * Check if a theme ID is a built-in theme
 * @param themeId - The theme ID to check
 * @returns True if the theme is built-in
 */
export function isBuiltInTheme(themeId: string): boolean {
  return themeId in themeData;
}

/**
 * Get the URL path for a built-in theme file
 * This allows dashboards to reference built-in themes via URL
 * @param themeId - The theme ID
 * @param fileType - The type of theme file ('tokens', 'styles', 'backgrounds')
 * @returns The URL path to the theme file
 */
export function getBuiltInThemeUrl(themeId: string, fileType: 'tokens' | 'styles' | 'backgrounds'): string | null {
  if (!isBuiltInTheme(themeId)) {
    return null;
  }

  const fileMap: Record<string, string> = {
    tokens: 'theme-tokens.json',
    styles: 'theme-common-styles.json',
    backgrounds: 'theme-backgrounds.json'
  };

  return `/themes/${themeId}/${fileMap[fileType]}`;
}

/**
 * Get all theme file URLs for a built-in theme
 * @param themeId - The theme ID
 * @returns Array of URL paths for the theme files, or null if theme not found
 */
export function getBuiltInThemeUrls(themeId: string): string[] | null {
  if (!isBuiltInTheme(themeId)) {
    return null;
  }

  return [
    `/themes/${themeId}/theme-tokens.json`,
    `/themes/${themeId}/theme-common-styles.json`,
    `/themes/${themeId}/theme-backgrounds.json`
  ];
}

