/**
 * Base Data Preparation Plugin Export
 * 
 * Re-exports the base class from Core layer for use in plugin layer.
 * This allows third-party developers to create DataPreparation plugins
 * without importing from Core layer directly.
 */

export {
  BaseDataPreparationPlugin,
  type DataPreparationConfig,
  type DataPreparationResult
} from '@/core/data-preparation/base/BaseDataPreparationPlugin';
