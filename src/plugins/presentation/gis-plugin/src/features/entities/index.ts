/**
 * Entity Feature Module
 * 
 * Exports all entity-related functionality
 */

export { EntityVisibilityController } from './EntityVisibilityController';

export {
  addEntities,
  createEntity,
  extractEntityData,
  transformUnifiedDataToEntities
} from './entityPipeline';
