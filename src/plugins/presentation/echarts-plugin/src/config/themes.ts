/**
 * ECharts Plugin Built-in Themes Configuration
 * 
 * @deprecated This file is deprecated. Themes should be defined in the global theme system.
 * 
 * Each visual plugin defines its own part of the built-in theme in the global theme system.
 * ECharts plugin reads from theme.commonStyles.chart or theme.commonStyles.echarts.
 * 
 * To define ECharts theme styles, add them to:
 * - src/config/themes/{theme-name}/theme-common-styles.json
 * - Under commonStyles.chart or commonStyles.echarts
 * 
 * Priority order: Dashboard JSON > Built-in Theme (theme.commonStyles.chart) > Defaults
 * 
 * This file is kept for backward compatibility and reference only.
 * The actual theme styles are read from the global theme system via getThemeStyles() in the plugin.
 */

import type * as echarts from 'echarts';
import { DEFAULT_ECHARTS_OPTIONS } from './defaults';

/**
 * Theme configuration interface
 */
export interface ThemeConfig {
  name: string;
  displayName: string;
  description?: string;
  options: Partial<echarts.EChartsOption>;
}

/**
 * Deep merge helper function
 */
function deepMerge<T extends Record<string, any>>(target: T, source: Partial<T>): T {
  const output = { ...target } as T;
  
  if (isObject(target) && isObject(source)) {
    Object.keys(source).forEach(key => {
      const sourceValue = (source as any)[key];
      const targetValue = (target as any)[key];
      
      if (isObject(sourceValue) && isObject(targetValue) && !Array.isArray(sourceValue)) {
        (output as any)[key] = deepMerge(targetValue, sourceValue);
      } else {
        (output as any)[key] = sourceValue !== undefined ? sourceValue : targetValue;
      }
    });
  }
  
  return output;
}

function isObject(item: any): item is Record<string, any> {
  return item && typeof item === 'object' && !Array.isArray(item);
}

/**
 * Default theme (base theme, same as defaults)
 */
export const DEFAULT_THEME: ThemeConfig = {
  name: 'default',
  displayName: 'Default',
  description: 'Default ECharts theme',
  options: deepMerge({}, DEFAULT_ECHARTS_OPTIONS)
};

/**
 * Dark theme configuration
 */
export const DARK_THEME: ThemeConfig = {
  name: 'dark',
  displayName: 'Dark',
  description: 'Dark theme for ECharts',
  options: deepMerge({}, {
    ...DEFAULT_ECHARTS_OPTIONS,
    backgroundColor: '#1e1e1e',
    textStyle: {
      color: '#e0e0e0'
    },
    title: {
      ...DEFAULT_ECHARTS_OPTIONS.title,
      textStyle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#e0e0e0'
      },
      subtextStyle: {
        fontSize: 14,
        color: '#b0b0b0'
      }
    },
    tooltip: {
      ...DEFAULT_ECHARTS_OPTIONS.tooltip,
      backgroundColor: 'rgba(50, 50, 50, 0.95)',
      borderColor: '#666',
      textStyle: {
        color: '#fff'
      }
    },
    legend: {
      ...DEFAULT_ECHARTS_OPTIONS.legend,
      textStyle: {
        fontSize: 12,
        color: '#e0e0e0'
      }
    },
    xAxis: {
      ...DEFAULT_ECHARTS_OPTIONS.xAxis,
      nameTextStyle: {
        fontSize: 12,
        color: '#e0e0e0'
      },
      axisLabel: {
        ...(Array.isArray(DEFAULT_ECHARTS_OPTIONS.xAxis) 
          ? DEFAULT_ECHARTS_OPTIONS.xAxis[0]?.axisLabel 
          : DEFAULT_ECHARTS_OPTIONS.xAxis?.axisLabel),
        color: '#b0b0b0'
      },
      axisLine: {
        ...(Array.isArray(DEFAULT_ECHARTS_OPTIONS.xAxis) 
          ? DEFAULT_ECHARTS_OPTIONS.xAxis[0]?.axisLine 
          : DEFAULT_ECHARTS_OPTIONS.xAxis?.axisLine),
        lineStyle: {
          color: '#555',
          width: 1
        }
      },
      axisTick: {
        ...(Array.isArray(DEFAULT_ECHARTS_OPTIONS.xAxis) 
          ? DEFAULT_ECHARTS_OPTIONS.xAxis[0]?.axisTick 
          : DEFAULT_ECHARTS_OPTIONS.xAxis?.axisTick),
        lineStyle: {
          color: '#555',
          width: 1
        }
      }
    },
    yAxis: {
      ...DEFAULT_ECHARTS_OPTIONS.yAxis,
      nameTextStyle: {
        fontSize: 12,
        color: '#e0e0e0'
      },
      axisLabel: {
        ...(Array.isArray(DEFAULT_ECHARTS_OPTIONS.yAxis) 
          ? DEFAULT_ECHARTS_OPTIONS.yAxis[0]?.axisLabel 
          : DEFAULT_ECHARTS_OPTIONS.yAxis?.axisLabel),
        color: '#b0b0b0'
      },
      axisLine: {
        ...(Array.isArray(DEFAULT_ECHARTS_OPTIONS.yAxis) 
          ? DEFAULT_ECHARTS_OPTIONS.yAxis[0]?.axisLine 
          : DEFAULT_ECHARTS_OPTIONS.yAxis?.axisLine),
        lineStyle: {
          color: '#555',
          width: 1
        }
      },
      axisTick: {
        ...(Array.isArray(DEFAULT_ECHARTS_OPTIONS.yAxis) 
          ? DEFAULT_ECHARTS_OPTIONS.yAxis[0]?.axisTick 
          : DEFAULT_ECHARTS_OPTIONS.yAxis?.axisTick),
        lineStyle: {
          color: '#555',
          width: 1
        }
      },
      splitLine: {
        ...(Array.isArray(DEFAULT_ECHARTS_OPTIONS.yAxis) 
          ? DEFAULT_ECHARTS_OPTIONS.yAxis[0]?.splitLine 
          : DEFAULT_ECHARTS_OPTIONS.yAxis?.splitLine),
        lineStyle: {
          color: '#333',
          width: 1
        }
      }
    },
    grid: {
      ...DEFAULT_ECHARTS_OPTIONS.grid,
      backgroundColor: 'transparent',
      borderColor: '#333'
    },
    color: [
      '#4992ff',
      '#7cffb2',
      '#fddd60',
      '#ff6e76',
      '#58d9f9',
      '#05c091',
      '#ff8a45',
      '#8d98b3',
      '#e690d1'
    ]
  } as Partial<echarts.EChartsOption>)
};

/**
 * Light theme configuration
 */
export const LIGHT_THEME: ThemeConfig = {
  name: 'light',
  displayName: 'Light',
  description: 'Light theme for ECharts',
  options: deepMerge({}, {
    ...DEFAULT_ECHARTS_OPTIONS,
    backgroundColor: '#ffffff',
    textStyle: {
      color: '#333'
    },
    color: [
      '#5470c6',
      '#91cc75',
      '#fac858',
      '#ee6666',
      '#73c0de',
      '#3ba272',
      '#fc8452',
      '#9a60b4',
      '#ea7ccc'
    ]
  } as Partial<echarts.EChartsOption>)
};

/**
 * Vintage theme configuration
 */
export const VINTAGE_THEME: ThemeConfig = {
  name: 'vintage',
  displayName: 'Vintage',
  description: 'Vintage style theme',
  options: deepMerge({}, {
    ...DEFAULT_ECHARTS_OPTIONS,
    color: [
      '#d87c7c',
      '#919e8b',
      '#d7ab82',
      '#6e7074',
      '#61a0a8',
      '#efa18d',
      '#787464',
      '#cc7e63',
      '#724e58'
    ]
  } as Partial<echarts.EChartsOption>)
};

/**
 * Macarons theme configuration
 */
export const MACARONS_THEME: ThemeConfig = {
  name: 'macarons',
  displayName: 'Macarons',
  description: 'Macarons style theme',
  options: deepMerge({}, {
    ...DEFAULT_ECHARTS_OPTIONS,
    color: [
      '#2ec7c9',
      '#b6a2de',
      '#5ab1ef',
      '#ffb980',
      '#d87a80',
      '#8d98b3',
      '#e5cf0d',
      '#97b552',
      '#95706d'
    ]
  } as Partial<echarts.EChartsOption>)
};

/**
 * Infographic theme configuration
 */
export const INFOGRAPHIC_THEME: ThemeConfig = {
  name: 'infographic',
  displayName: 'Infographic',
  description: 'Infographic style theme',
  options: deepMerge({}, {
    ...DEFAULT_ECHARTS_OPTIONS,
    color: [
      '#c1232b',
      '#27727b',
      '#fcce10',
      '#e87c25',
      '#b5c334',
      '#fe8463',
      '#9bca63',
      '#fad860',
      '#f3a43b'
    ]
  } as Partial<echarts.EChartsOption>)
};

/**
 * Shine theme configuration
 */
export const SHINE_THEME: ThemeConfig = {
  name: 'shine',
  displayName: 'Shine',
  description: 'Shine style theme',
  options: deepMerge({}, {
    ...DEFAULT_ECHARTS_OPTIONS,
    color: [
      '#c12e34',
      '#e6b600',
      '#0098d9',
      '#2b821d',
      '#005eaa',
      '#339ca8',
      '#cda819',
      '#32a487'
    ]
  } as Partial<echarts.EChartsOption>)
};

/**
 * Roma theme configuration
 */
export const ROMA_THEME: ThemeConfig = {
  name: 'roma',
  displayName: 'Roma',
  description: 'Roma style theme',
  options: deepMerge({}, {
    ...DEFAULT_ECHARTS_OPTIONS,
    color: [
      '#e01f54',
      '#001852',
      '#f5e8c8',
      '#b8d2c7',
      '#c6b38e',
      '#a4d8c2',
      '#f3d999',
      '#d3758f',
      '#dcc392'
    ]
  } as Partial<echarts.EChartsOption>)
};

/**
 * All available themes
 */
export const BUILT_IN_THEMES: Record<string, ThemeConfig> = {
  default: DEFAULT_THEME,
  dark: DARK_THEME,
  light: LIGHT_THEME,
  vintage: VINTAGE_THEME,
  macarons: MACARONS_THEME,
  infographic: INFOGRAPHIC_THEME,
  shine: SHINE_THEME,
  roma: ROMA_THEME
};

/**
 * Get theme configuration by name
 * @param themeName - Theme name
 * @returns Theme configuration or default theme if not found
 */
export function getThemeConfig(themeName: string): ThemeConfig {
  return BUILT_IN_THEMES[themeName] || DEFAULT_THEME;
}

/**
 * Get all available theme names
 */
export function getAvailableThemes(): string[] {
  return Object.keys(BUILT_IN_THEMES);
}

/**
 * Check if a theme exists
 */
export function isThemeAvailable(themeName: string): boolean {
  return themeName in BUILT_IN_THEMES;
}

