/**
 * Data Preparation Layer
 * 
 * This module provides data preparation capabilities.
 * 
 * NOTE: Plugin implementations have been moved to the plugin layer
 * (src/plugins/data-preparation/) for better plugin encapsulation.
 * This file now only contains core services and base classes.
 */

// Base classes
export { BaseDataPreparationPlugin } from './base/BaseDataPreparationPlugin';
export type { DataPreparationConfig, DataPreparationResult } from './base/BaseDataPreparationPlugin';

// Pipeline
export { DataPreparationPipeline } from './pipeline/DataPreparationPipeline';
export type { PipelineConfig, PipelineResult } from './pipeline/DataPreparationPipeline';

// Registry
export { DataPreparationRegistry } from './registry';

// Manager
export { DataPreparationManager, dataPreparationManager } from './DataPreparationManager';
export type { DataPreparationManagerConfig } from './DataPreparationManager';

// NOTE: Plugin implementations (DataCleaningPlugin, DataTransformationPlugin, etc.)
// have been moved to src/plugins/data-preparation/ for better plugin encapsulation.
// Import them from the plugin layer if needed:
// import DataCleaningPlugin from '@/plugins/data-preparation/cleaning-plugin/src/index';
// import DataTransformationPlugin from '@/plugins/data-preparation/transformation-plugin/src/index';
// import DataAggregationPlugin from '@/plugins/data-preparation/aggregation-plugin/src/index';
// import DataValidationPlugin from '@/plugins/data-preparation/validation-plugin/src/index';
// import DataCachePlugin from '@/plugins/data-preparation/caching-plugin/src/index';

