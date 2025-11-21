import type { EChartsPluginConfig } from '@/plugins/presentation/echarts-plugin/src/types/EChartsTypes';
import type * as echarts from 'echarts';

/**
 * Default ECharts plugin configuration values
 * 
 * These defaults are used as the base layer when no theme or dashboard-specific
 * configuration is provided. Priority order:
 * 1. Dashboard JSON schema (highest priority)
 * 2. Built-in theme (theme.commonStyles.echarts)
 * 3. Default values (lowest priority, this file)
 */
export const echartsDefaults: Partial<EChartsPluginConfig> = {
  // Plugin-level configuration
  theme: 'default',
  renderer: 'canvas',
  responsive: true,
  notMerge: false,
  lazyUpdate: false,
  events: {},
  width: undefined, // Auto-sized by default
  height: undefined, // Auto-sized by default
  
  // ECharts options - empty by default, will be merged with user config and theme
  options: {} as echarts.EChartsOption
};

/**
 * Default ECharts options structure
 * 
 * This provides a base structure for ECharts options with sensible defaults.
 * These defaults are merged with user configuration and theme styles.
 */
export const echartsOptionsDefaults = {
  // Animation defaults
  animation: {
    duration: 1000,
    easing: 'cubicOut',
    delay: 0
  },
  
  // Tooltip defaults
  tooltip: {
    trigger: 'axis' as const,
    axisPointer: {
      type: 'shadow' as const
    }
  },
  
  // Grid defaults
  grid: {
    containLabel: true
  },
  
  // Legend defaults
  legend: {
    show: true,
    orient: 'horizontal' as const,
    top: 'auto',
    left: 'auto'
  },
  
  // Color palette defaults (ECharts default colors)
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
};

