/**
 * ECharts Plugin Data Adapters
 * 
 * Exports all data adapters and utilities for the echarts plugin.
 * 
 * Moved from core layer to echarts plugin for better plugin encapsulation.
 */

export { EChartsAdapter, EChartsAdapterRegistry, BaseDataAdapter } from './EChartsAdapter';
export type { DataAdapter } from '@/core/data-adapters';
// Legacy type alias for backward compatibility (deprecated)
export type { DataAdapter as IDataAdapter } from '@/core/data-adapters';
export { DataPatternDetector, DataPattern } from './DataPatternDetector';
export type { PatternDetectionResult } from './DataPatternDetector';
export { ChartMappingStrategies } from './ChartMappingStrategies';
export type { MappingResult } from './ChartMappingStrategies';
export { UniversalDataMapper } from './UniversalDataMapper';
export type { UniversalMappingOptions, UniversalMappingResult } from './UniversalDataMapper';

