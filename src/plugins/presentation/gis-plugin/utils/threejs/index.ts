/**
 * Three.js JSON Scene Builder
 * 
 * Main entry point for building Three.js scenes from JSON configuration.
 * 
 * This module provides utilities to convert JSON scene definitions to Three.js objects
 * and add them to the CesiumThreeJSIntegrator using the existing plugin API.
 * 
 * Supports comprehensive Three.js features as defined in the schema:
 * - All geometry types (18+ types)
 * - All material types (22+ types including shaders)
 * - All texture types (image, video, cube, HDR, EXR, canvas, data)
 * - Advanced features (LOD, clipping planes, curves)
 * 
 * No plugin modifications required - works with existing API.
 */

// Export types
export type { ThreeJSObjectJSON, ThreeJSSceneJSON } from './types';

// Export main functions
export { buildSceneFromJSON, buildScenesFromJSON } from './scenes';

// Export utility functions
export { buildThreeJSObject } from './objects';
export { buildGeometry } from './geometries';
export { buildMaterial } from './materials';
export { loadTexture, parseColor, clearTextureCache } from './textures';

// Export animation control functions
export {
  getAnimationAction,
  setAnimationWeight,
  crossFadeAnimation,
  fadeInAnimation,
  fadeOutAnimation,
  setAnimationTimeScale,
  setMixerTimeScale,
  getAnimationClipNames,
  collectAnimationMixers
} from './objects';


