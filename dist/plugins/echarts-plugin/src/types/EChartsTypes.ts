/**
 * ECharts Plugin Types
 * 
 * This module contains TypeScript type definitions for the ECharts visualization plugin.
 */

import type * as echarts from 'echarts';

/**
 * ECharts plugin configuration interface
 */
export interface EChartsPluginConfig {
  options: echarts.EChartsOption;
  theme?: string;
  renderer?: 'canvas' | 'svg';
  responsive?: boolean;
  width?: number;
  height?: number;
  events?: Record<string, string>;
  notMerge?: boolean;
  lazyUpdate?: boolean;
}

/**
 * ECharts plugin state interface
 */
export interface EChartsPluginState {
  chart: echarts.ECharts | null;
  echarts: typeof echarts | null;
  container: HTMLElement | null;
  config: EChartsPluginConfig;
  isInitialized: boolean;
  isRendered: boolean;
}

/**
 * ECharts event data interface
 */
export interface EChartsEventData {
  event: string;
  params: any;
  chart: echarts.ECharts;
}

/**
 * ECharts resize handler interface
 */
export interface EChartsResizeHandler {
  (): void;
}

/**
 * ECharts data update interface
 */
export interface EChartsDataUpdate {
  series?: Array<{
    id?: number;
    name?: string;
    data: any[];
  }>;
  dataset?: any;
  option?: echarts.EChartsOption;
  notMerge?: boolean;
  lazyUpdate?: boolean;
}

/**
 * ECharts validation result interface
 */
export interface EChartsValidationResult {
  isValid: boolean;
  errors?: string[];
  warnings?: string[];
}

/**
 * ECharts dimensions interface
 */
export interface EChartsDimensions {
  width: number;
  height: number;
}

/**
 * ECharts theme interface
 */
export interface EChartsTheme {
  name: string;
  displayName: string;
  description?: string;
}

/**
 * ECharts renderer interface
 */
export interface EChartsRenderer {
  type: 'canvas' | 'svg';
  displayName: string;
  description?: string;
}

