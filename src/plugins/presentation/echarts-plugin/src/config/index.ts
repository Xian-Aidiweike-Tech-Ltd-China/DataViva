/**
 * ECharts Plugin Configuration Module
 * 
 * This module exports all configuration-related functionality including:
 * - Default values (defaults.ts)
 * - Built-in themes (themes.ts) - @deprecated, use global theme system instead
 * - Configuration merger (configMerger.ts)
 * 
 * Note: Each visual plugin defines its own part of the built-in theme.
 * ECharts plugin reads from theme.commonStyles.chart or theme.commonStyles.echarts
 * in the global theme system (src/config/themes/{theme-name}/theme-common-styles.json).
 */

export * from './defaults';
export * from './themes'; // @deprecated - kept for backward compatibility
export * from './configMerger';

