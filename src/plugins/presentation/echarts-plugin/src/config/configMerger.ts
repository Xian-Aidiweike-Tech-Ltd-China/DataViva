/**
 * ECharts Plugin Configuration Merger
 * 
 * This module handles merging configurations with the correct priority:
 * 1. Dashboard JSON schema (highest priority)
 * 2. Built-in theme configuration from theme.commonStyles.chart (from global theme system)
 * 3. Default values (lowest priority)
 * 
 * Priority order: Dashboard JSON > Built-in Theme (theme.commonStyles.chart) > Defaults
 * 
 * Note: Each visual plugin defines its own part of the built-in theme.
 * ECharts plugin reads from theme.commonStyles.chart or theme.commonStyles.echarts
 */

import type * as echarts from 'echarts';
import { getDefaultOptions, getDefaultPluginConfig } from './defaults';
import type { EChartsPluginConfig } from '../types';

/**
 * Deep merge helper function
 * Merges source into target, with source taking precedence
 */
function deepMerge<T extends Record<string, any>>(target: T, source: Partial<T>): T {
  const output = { ...target } as T;
  
  if (isObject(target) && isObject(source)) {
    Object.keys(source).forEach(key => {
      const sourceValue = (source as any)[key];
      const targetValue = (target as any)[key];
      
      // Handle null values - null should override target
      if (sourceValue === null) {
        (output as any)[key] = null;
        return;
      }
      
      // Skip undefined values - they don't override
      if (sourceValue === undefined) {
        return;
      }
      
      // Deep merge objects (but not arrays)
      if (isObject(sourceValue) && isObject(targetValue) && !Array.isArray(sourceValue)) {
        (output as any)[key] = deepMerge(targetValue, sourceValue);
      } else {
        // Source takes precedence
        (output as any)[key] = sourceValue;
      }
    });
  }
  
  return output;
}

function isObject(item: any): item is Record<string, any> {
  return item && typeof item === 'object' && !Array.isArray(item) && item !== null;
}

/**
 * Merge ECharts options with priority: dashboardConfig > theme.commonStyles.chart > defaults
 * 
 * @param dashboardConfig - Configuration from dashboard JSON (highest priority)
 * @param themeStyles - Theme styles from theme.commonStyles.chart or theme.commonStyles.echarts (from global theme system)
 * @returns Merged ECharts options
 */
export function mergeEChartsOptions(
  dashboardConfig?: Partial<echarts.EChartsOption>,
  themeStyles?: any
): Partial<echarts.EChartsOption> {
  // Step 1: Start with defaults (lowest priority)
  const defaultOptions = getDefaultOptions();
  
  // Step 2: Apply theme configuration from global theme system (medium priority)
  // themeStyles comes from theme.commonStyles.chart or theme.commonStyles.echarts
  let mergedWithTheme = defaultOptions;
  if (themeStyles && typeof themeStyles === 'object' && !Array.isArray(themeStyles)) {
    // Filter out non-ECharts properties from theme styles
    const filteredThemeStyles = filterEChartsOptions(themeStyles);
    mergedWithTheme = deepMerge(defaultOptions, filteredThemeStyles);
  }
  
  // Step 3: Apply dashboard JSON configuration (highest priority)
  if (dashboardConfig && typeof dashboardConfig === 'object' && !Array.isArray(dashboardConfig)) {
    // Filter out non-ECharts properties from dashboard config
    const filteredDashboardConfig = filterEChartsOptions(dashboardConfig);
    return deepMerge(mergedWithTheme, filteredDashboardConfig);
  }
  
  return mergedWithTheme;
}

/**
 * Filter out non-ECharts options from a configuration object
 * This prevents panel/plugin-specific properties from being passed to ECharts
 * 
 * @param config - Configuration object to filter
 * @returns Filtered configuration with only valid ECharts options
 */
function filterEChartsOptions(config: any): any {
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    return config;
  }
  
  // List of known non-ECharts properties that should be filtered out
  const nonEChartsKeys = [
    'showHeader', 'headerStyle', 'cardStyle', 'contentStyle', 'children',
    'dataSource', 'dataFormat', 'dataMapping', 'validation', 'chartType'
  ];
  
  const filtered: any = {};
  
  Object.keys(config).forEach(key => {
    const value = config[key];
    
    // Skip non-ECharts keys
    if (nonEChartsKeys.includes(key)) {
      return;
    }
    
    // Handle title specially - if it's a string, it might be a panel title, not ECharts title
    // Only include if it's an object (ECharts title config) or if it's explicitly in an options context
    if (key === 'title') {
      if (typeof value === 'object' && value !== null) {
        filtered[key] = value;
      }
      // Skip string titles - they're likely panel titles, not ECharts titles
      return;
    }
    
    // Include valid ECharts option types
    if (value === null || typeof value === 'object' || Array.isArray(value) || 
        typeof value === 'boolean' || typeof value === 'number' || typeof value === 'string') {
      // For nested objects, recursively filter
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        filtered[key] = filterEChartsOptions(value);
      } else {
        filtered[key] = value;
      }
    }
    // Skip strings that are not valid ECharts options (like panel titles)
  });
  
  return filtered;
}

/**
 * Merge plugin-level configuration with priority: dashboardConfig > defaults
 * 
 * @param dashboardConfig - Configuration from dashboard JSON (highest priority)
 * @returns Merged plugin configuration
 */
export function mergePluginConfig(
  dashboardConfig?: Partial<EChartsPluginConfig>
): EChartsPluginConfig {
  // Start with defaults
  const defaultConfig = getDefaultPluginConfig();
  const defaultOptions = getDefaultOptions();
  
  // Apply dashboard configuration (takes precedence)
  if (dashboardConfig) {
    return {
      ...defaultConfig,
      ...dashboardConfig,
      // Deep merge options if both exist
      options: dashboardConfig.options
        ? mergeEChartsOptions(
            dashboardConfig.options,
            dashboardConfig.theme || defaultConfig.theme
          )
        : defaultOptions
    } as EChartsPluginConfig;
  }
  
  return {
    ...defaultConfig,
    options: defaultOptions
  } as EChartsPluginConfig;
}

/**
 * Merge complete configuration with all priorities
 * This is the main function to use for merging configurations
 * 
 * @param dashboardConfig - Full configuration from dashboard JSON
 * @param themeStyles - Theme styles from theme.commonStyles.chart or theme.commonStyles.echarts (from global theme system)
 * @returns Complete merged configuration
 */
export function mergeCompleteConfig(
  dashboardConfig?: any,
  themeStyles?: any
): {
  pluginConfig: EChartsPluginConfig;
  echartsOptions: Partial<echarts.EChartsOption>;
} {
  // Merge plugin-level config
  const pluginConfig = mergePluginConfig(dashboardConfig);
  
  // Extract options from dashboard config (could be in options property or at root level)
  let dashboardOptions: any = undefined;
  
  if (dashboardConfig?.options) {
    // Standard format: config.options exists
    dashboardOptions = dashboardConfig.options;
  } else if (dashboardConfig) {
    // Simplified format: options at root level
    // Only extract valid ECharts options, filter out plugin-level and non-ECharts properties
    const pluginLevelKeys = ['theme', 'renderer', 'responsive', 'width', 'height', 'events', 'notMerge', 'lazyUpdate'];
    // Filter out common non-ECharts properties that might be in config
    const nonEChartsKeys = ['title', 'showHeader', 'headerStyle', 'cardStyle', 'contentStyle', 'children', 'dataSource', 'dataFormat', 'dataMapping', 'validation', 'chartType'];
    
    const simplifiedOptions: any = {};
    Object.keys(dashboardConfig).forEach(key => {
      // Only include if it's not a plugin-level key and not a known non-ECharts key
      if (!pluginLevelKeys.includes(key) && !nonEChartsKeys.includes(key)) {
        const value = dashboardConfig[key];
        // Only include if it's an object or array (valid ECharts option types)
        // Skip strings, numbers, booleans that are not valid ECharts options
        if (value !== null && (typeof value === 'object' || Array.isArray(value))) {
          simplifiedOptions[key] = value;
        }
      }
    });
    
    // Only use simplified options if we found valid ECharts options
    if (Object.keys(simplifiedOptions).length > 0) {
      dashboardOptions = simplifiedOptions;
    }
  }
  
  // Merge ECharts options with proper priority: dashboard > theme.commonStyles.chart > defaults
  const echartsOptions = mergeEChartsOptions(dashboardOptions, themeStyles);
  
  // Ensure plugin config has the merged options
  pluginConfig.options = echartsOptions as echarts.EChartsOption;
  
  return {
    pluginConfig,
    echartsOptions
  };
}

/**
 * Get final merged options for ECharts initialization
 * This handles the case where config might be in different formats
 * 
 * @param config - Configuration from dashboard or plugin
 * @param themeStyles - Theme styles from theme.commonStyles.chart or theme.commonStyles.echarts (from global theme system)
 * @returns Final merged ECharts options
 */
export function getFinalEChartsOptions(
  config?: any,
  themeStyles?: any
): Partial<echarts.EChartsOption> {
  // Extract options
  let dashboardOptions: any = undefined;
  
  if (config?.options) {
    // Standard format: config.options
    dashboardOptions = config.options;
  } else if (config) {
    // Simplified format: options at root level
    // Only extract valid ECharts options, filter out plugin-level and non-ECharts properties
    const pluginLevelKeys = ['theme', 'renderer', 'responsive', 'width', 'height', 'events', 'notMerge', 'lazyUpdate'];
    // Filter out common non-ECharts properties that might be in config
    const nonEChartsKeys = ['title', 'showHeader', 'headerStyle', 'cardStyle', 'contentStyle', 'children', 'dataSource', 'dataFormat', 'dataMapping', 'validation', 'chartType'];
    
    const simplifiedOptions: any = {};
    Object.keys(config).forEach(key => {
      // Only include if it's not a plugin-level key and not a known non-ECharts key
      if (!pluginLevelKeys.includes(key) && !nonEChartsKeys.includes(key)) {
        const value = config[key];
        // Only include if it's an object or array (valid ECharts option types)
        // Skip strings, numbers, booleans that are not valid ECharts options
        if (value !== null && (typeof value === 'object' || Array.isArray(value))) {
          simplifiedOptions[key] = value;
        }
      }
    });
    
    // Only use simplified options if we found valid ECharts options
    if (Object.keys(simplifiedOptions).length > 0) {
      dashboardOptions = simplifiedOptions;
    }
  }
  
  // Merge with priority: dashboard > theme.commonStyles.chart > defaults
  return mergeEChartsOptions(dashboardOptions, themeStyles);
}

