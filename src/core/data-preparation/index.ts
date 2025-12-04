/**
 * Data Preparation Layer
 * 
 * This module provides data preparation capabilities including:
 * - Data cleaning (missing values, outliers, duplicates)
 * - Data transformation (type conversion, formatting, calculations)
 * - Data aggregation (grouping, time series aggregation, window functions)
 * - Data validation (schema validation, business rules)
 * - Data caching (intelligent caching strategies)
 */

// Base classes
export { BaseDataPreparationPlugin } from './base/BaseDataPreparationPlugin';
export type { DataPreparationConfig, DataPreparationResult } from './base/BaseDataPreparationPlugin';

// Pipeline
export { DataPreparationPipeline } from './pipeline/DataPreparationPipeline';
export type { PipelineConfig, PipelineResult } from './pipeline/DataPreparationPipeline';

// Registry
export { DataPreparationRegistry } from './registry';

// Plugins
export { DataCleaningPlugin } from './cleaning/DataCleaningPlugin';
export type { DataCleaningConfig } from './cleaning/DataCleaningPlugin';

export { DataTransformationPlugin } from './transformation/DataTransformationPlugin';
export type { DataTransformationConfig } from './transformation/DataTransformationPlugin';

export { DataAggregationPlugin } from './aggregation/DataAggregationPlugin';
export type { DataAggregationConfig } from './aggregation/DataAggregationPlugin';

export { DataValidationPlugin } from './validation/DataValidationPlugin';
export type { DataValidationConfig } from './validation/DataValidationPlugin';

export { DataCachePlugin } from './caching/DataCachePlugin';
export type { DataCacheConfig } from './caching/DataCachePlugin';

// Manager
export { DataPreparationManager, dataPreparationManager } from './DataPreparationManager';
export type { DataPreparationManagerConfig } from './DataPreparationManager';

