/**
 * ECharts Plugin Default Configuration
 * 
 * This file contains all default values for ECharts plugin properties and styles.
 * These defaults are used as the base layer and can be overridden by:
 * 1. Built-in themes (themes.ts)
 * 2. Dashboard JSON schema configuration (highest priority)
 * 
 * Priority order: Dashboard JSON > Built-in Theme > Defaults
 */

import type * as echarts from 'echarts';
import { createDefaultsGetter } from '@/utils/config-defaults';

/**
 * Default ECharts options configuration
 * These are the base defaults for all chart options
 */
export const DEFAULT_ECHARTS_OPTIONS: Partial<echarts.EChartsOption> = {
  // Title defaults
  title: {
    show: false,
    text: '',
    subtext: '',
    left: 'center',
    top: 'top',
    textStyle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: '#333'
    },
    subtextStyle: {
      fontSize: 14,
      color: '#666'
    }
  },

  // Tooltip defaults
  tooltip: {
    show: true,
    trigger: 'axis',
    backgroundColor: 'rgba(26,32,44,0.95)',
    borderColor: '#333',
    borderWidth: 1,
    textStyle: {
      color: '#fff',
      fontSize: 12
    },
    padding: [8, 12],
    axisPointer: {
      type: 'line',
      lineStyle: {
        color: '#999',
        width: 1,
        type: 'solid'
      }
    }
  },

  // Legend defaults
  legend: {
    show: true,
    orient: 'horizontal',
    left: 'center',
    top: 'top',
    textStyle: {
      fontSize: 12,
      color: '#333'
    },
    itemWidth: 25,
    itemHeight: 14,
    itemGap: 10
  },

  // Grid defaults
  grid: {
    show: false,
    left: '15%',
    right: '10%',
    top: '15%',
    bottom: '10%',
    containLabel: true,
    backgroundColor: 'transparent',
    borderColor: 'transparent'
  },

  // X-axis defaults
  xAxis: {
    type: 'category',
    show: true,
    name: '',
    nameLocation: 'end',
    nameGap: 15,
    nameTextStyle: {
      fontSize: 12,
      color: '#333'
    },
    axisLabel: {
      show: true,
      fontSize: 12,
      color: '#e2e8f0',
      rotate: 0,
      margin: 8
    },
    axisLine: {
      show: true,
      lineStyle: {
        color: '#ccc',
        width: 1,
        type: 'solid'
      }
    },
    axisTick: {
      show: true,
      alignWithLabel: true,
      lineStyle: {
        color: '#ccc',
        width: 1
      }
    },
    splitLine: {
      show: false
    }
  },

  // Y-axis defaults
  yAxis: {
    type: 'value',
    show: true,
    name: '',
    nameLocation: 'end',
    nameGap: 15,
    nameTextStyle: {
      fontSize: 12,
      color: '#333'
    },
    axisLabel: {
      show: true,
      fontSize: 12,
      color: '#e2e8f0',
      margin: 8
    },
    axisLine: {
      show: true,
      lineStyle: {
        color: '#ccc',
        width: 1,
        type: 'solid'
      }
    },
    axisTick: {
      show: true,
      lineStyle: {
        color: '#ccc',
        width: 1
      }
    },
    splitLine: {
      show: false,
      lineStyle: {
        color: '#e6e6e6',
        width: 1,
        type: 'solid'
      }
    }
  },

  // Series defaults
  series: [],

  // Animation defaults
  animation: true,
  animationDuration: 1000,
  animationEasing: 'cubicOut',
  animationDelay: 0,
  animationDurationUpdate: 750,
  animationEasingUpdate: 'cubicOut',
  animationDelayUpdate: 0,

  // Color palette defaults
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
  ],

  // Background defaults
  backgroundColor: 'transparent',

  // Text style defaults
  textStyle: {
    fontSize: 12,
    color: '#333',
    fontFamily: 'sans-serif'
  }
};

/**
 * Default plugin-level configuration
 */
export const DEFAULT_PLUGIN_CONFIG = {
  // Plugin-level defaults
  theme: 'default',
  renderer: 'canvas' as 'canvas' | 'svg',
  responsive: true,
  notMerge: false,
  lazyUpdate: false,
  events: {},

  // Dimension defaults (optional, usually auto-calculated)
  width: undefined as number | undefined,
  height: undefined as number | undefined
};

const _getDefaultPluginConfig = createDefaultsGetter(DEFAULT_PLUGIN_CONFIG);

/**
 * Default styles for the chart container
 */
export const DEFAULT_CONTAINER_STYLES: Partial<CSSStyleDeclaration> = {
  display: 'block',
  position: 'relative',
  width: '100%',
  height: '100%',
  minWidth: '0',
  minHeight: '0',
  overflow: 'hidden'
};

/**
 * Get deep merged default options
 * This function performs a deep merge to ensure nested objects are properly merged
 */
export function getDefaultOptions(): Partial<echarts.EChartsOption> {
  return JSON.parse(JSON.stringify(DEFAULT_ECHARTS_OPTIONS));
}

/**
 * Get default plugin config
 */
export function getDefaultPluginConfig() {
  return _getDefaultPluginConfig();
}

/**
 * Get default container styles
 */
export function getDefaultContainerStyles(): Partial<CSSStyleDeclaration> {
  return { ...DEFAULT_CONTAINER_STYLES };
}



