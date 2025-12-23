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
  events?: Record<string, string | ((params: any) => void)>;
  animation?: boolean | Record<string, any>;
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

/**
 * ECharts chart type definitions
 * All 21 supported chart types
 */
export type EChartsChartType =
  | 'line'
  | 'bar'
  | 'pie'
  | 'scatter'
  | 'radar'
  | 'gauge'
  | 'funnel'
  | 'sankey'
  | 'treemap'
  | 'sunburst'
  | 'parallel'
  | 'candlestick'
  | 'heatmap'
  | 'map'
  | 'lines'
  | 'graph'
  | 'boxplot'
  | 'effectScatter'
  | 'pictorialBar'
  | 'themeRiver'
  | 'custom';

/**
 * Chart-specific data format types
 */
export interface LineChartData {
  type: 'line';
  data: number[] | Array<{ value: number; name?: string }>;
}

export interface BarChartData {
  type: 'bar';
  data: number[] | Array<{ value: number; name?: string }>;
}

export interface PieChartData {
  type: 'pie';
  data: Array<{ name: string; value: number; itemStyle?: any }>;
}

export interface ScatterChartData {
  type: 'scatter' | 'effectScatter';
  data: Array<[number, number]> | Array<{ value: [number, number]; name?: string }>;
}

export interface RadarChartData {
  type: 'radar';
  data: Array<{ value: number[]; name?: string }>;
}

export interface GaugeChartData {
  type: 'gauge';
  data: Array<{ value: number; name?: string }>;
}

export interface FunnelChartData {
  type: 'funnel';
  data: Array<{ name: string; value: number }>;
}

export interface GraphChartData {
  type: 'graph';
  data: any[]; // Can be empty
  nodes: Array<{ id: string; name: string; value?: number; [key: string]: any }>;
  links: Array<{ source: string | number; target: string | number; value?: number; [key: string]: any }>;
}

export interface SankeyChartData {
  type: 'sankey';
  data: any[]; // Can be empty
  nodes: Array<{ name: string; [key: string]: any }>;
  links: Array<{ source: string; target: string; value: number; [key: string]: any }>;
}

export interface TreemapChartData {
  type: 'treemap';
  data: Array<{
    name: string;
    value: number;
    children?: TreemapChartData['data'];
    [key: string]: any;
  }>;
}

export interface SunburstChartData {
  type: 'sunburst';
  data: Array<{
    name: string;
    value: number;
    children?: SunburstChartData['data'];
    [key: string]: any;
  }>;
}

export interface ParallelChartData {
  type: 'parallel';
  data: Array<number[] | any[]>;
}

export interface CandlestickChartData {
  type: 'candlestick';
  data: Array<[number, number, number, number]>; // [open, close, low, high]
}

export interface BoxplotChartData {
  type: 'boxplot';
  data: Array<[number, number, number, number, number]>; // [min, Q1, median, Q3, max]
}

export interface HeatmapChartData {
  type: 'heatmap';
  data: Array<[number, number, number]>; // [x, y, value]
}

export interface MapChartData {
  type: 'map';
  data: Array<{ name: string; value: number; [key: string]: any }>;
}

export interface LinesChartData {
  type: 'lines';
  data: Array<{
    coords: Array<[number, number]>;
    lineStyle?: any;
    [key: string]: any;
  }>;
}

export interface PictorialBarChartData {
  type: 'pictorialBar';
  data: Array<{ name: string; value: number; [key: string]: any }>;
}

export interface ThemeRiverChartData {
  type: 'themeRiver';
  data: Array<[string | number, number, string]>; // [date, value, name]
}

export interface CustomChartData {
  type: 'custom';
  data: any[];
  renderItem?: any;
  [key: string]: any;
}

/**
 * Union type for all chart data formats
 */
export type EChartsSeriesData =
  | LineChartData
  | BarChartData
  | PieChartData
  | ScatterChartData
  | RadarChartData
  | GaugeChartData
  | FunnelChartData
  | GraphChartData
  | SankeyChartData
  | TreemapChartData
  | SunburstChartData
  | ParallelChartData
  | CandlestickChartData
  | BoxplotChartData
  | HeatmapChartData
  | MapChartData
  | LinesChartData
  | PictorialBarChartData
  | ThemeRiverChartData
  | CustomChartData;

/**
 * Chart-specific configuration requirements
 */
export interface ChartConfigRequirements {
  chartType: EChartsChartType;
  requiredOptions?: string[]; // e.g., ['radar'] for radar charts
  requiredSeriesProps?: string[]; // e.g., ['nodes', 'links'] for graph charts
  dataFormat: 'array' | 'object' | 'tree' | 'coordinates' | 'custom';
  description: string;
}

