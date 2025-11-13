/**
 * Example Plugin Structure
 * 
 * This demonstrates the recommended directory structure for plugins
 * with custom components and complex functionality.
 */

// Main plugin file - keeps the core plugin class
export { default as GisPlugin } from './index';

// Re-export components for external use
export { CesiumMap } from './components';

// Re-export utilities for external use
export { CoordinateTransformer, CoordinateSystemDetector } from './utils';
export type { CoordinateSystem } from './utils';

// Re-export schemas for external use
export { GIS_PLUGIN_SCHEMA, validateGISConfig } from './schemas';

// Re-export types if needed
export type { CoordinateSystem as CoordinateSystemType } from './utils';
