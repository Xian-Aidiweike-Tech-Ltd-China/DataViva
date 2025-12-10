import type { ComputedRef } from 'vue';
import type { DashboardConfig, HeaderConfig } from '@/types/dashboard';
import { headerDefaults } from '@/config/defaults/header-defaults';
import { deepMerge } from './helpers';

/**
 * Get merged header configuration with priority:
 * 1. Dashboard JSON schema (highest priority)
 * 2. Built-in theme
 * 3. Default values (lowest priority)
 * 
 * @param dashboardConfig - Dashboard configuration from JSON schema
 * @param themeHeaderStyles - Header styles from built-in theme
 * @returns Merged header configuration
 */
function getMergedHeaderConfig(
  dashboardConfig: HeaderConfig | undefined,
  themeHeaderStyles: any
): HeaderConfig {
  // Start with defaults
  let merged: HeaderConfig = { ...headerDefaults };
  
  // Apply theme styles (overrides defaults)
  // Merge all theme properties to maintain backward compatibility
  // This ensures properties like showTitle, showLogo, sections, logo, etc. are merged from theme
  if (themeHeaderStyles) {
    merged = deepMerge(merged, themeHeaderStyles as Partial<HeaderConfig>);
  }
  
  // Apply dashboard config (overrides theme and defaults)
  if (dashboardConfig) {
    merged = deepMerge(merged, dashboardConfig);
    
    // Debug: log background merging in development
    try {
      const isDev = (globalThis as any).import?.meta?.env?.DEV ?? false;
      if (isDev && (dashboardConfig.background !== undefined || themeHeaderStyles?.background !== undefined)) {
        console.log('[Header Config] Background merging:', {
          dashboardConfig: dashboardConfig.background,
          themeHeaderStyles: themeHeaderStyles?.background,
          defaults: headerDefaults.background,
          merged: merged.background
        });
      }
    } catch {
      // Ignore errors in test environment
    }
  }
  
  return merged;
}

/**
 * Create a function to get merged header configuration
 * 
 * @param dashboard - Computed reference to the dashboard configuration
 * @returns Function to get merged header configuration
 */
export function createGetMergedConfig(dashboard: ComputedRef<DashboardConfig | null>) {
  /**
   * Get merged header configuration
   * 
   * @param headerConfig - Header configuration from dashboard JSON schema
   * @returns Merged header configuration with all priorities applied
   */
  return (headerConfig: HeaderConfig | undefined): HeaderConfig => {
    const themeHeaderStyles = dashboard.value?.theme?.commonStyles?.header;
    return getMergedHeaderConfig(headerConfig, themeHeaderStyles);
  };
}