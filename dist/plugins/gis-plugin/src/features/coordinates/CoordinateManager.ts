/**
 * Coordinate Manager
 * 
 * Handles coordinate system transformations for entities
 */

import { CoordinateTransformer } from '../../utils/CoordinateTransformer';
import type { CoordinateSystem } from '../../utils/CoordinateTransformer';

export class CoordinateManager {
  private coordinateSystemConfig: any;

  constructor(coordinateSystemConfig?: any) {
    this.coordinateSystemConfig = coordinateSystemConfig;
  }

  /**
   * Transform entity coordinates based on configuration
   */
  transformEntityCoordinates(entityConfig: any): any {
    const coordConfig = this.coordinateSystemConfig;
    if (!coordConfig) {
      return entityConfig;
    }

    // Support both string format (simple) and object format (backward compatibility)
    let inputSystem: CoordinateSystem;
    let outputSystem: CoordinateSystem = 'WGS84'; // Cesium always uses WGS84
    let transformOptions: any = {};

    if (typeof coordConfig === 'string') {
      // Simple string format: coordinateSystem is the input system
      inputSystem = coordConfig as CoordinateSystem;
    } else if (typeof coordConfig === 'object' && coordConfig.input) {
      // Object format: backward compatibility
      inputSystem = coordConfig.input as CoordinateSystem;
      if (coordConfig.output) {
        outputSystem = coordConfig.output as CoordinateSystem;
      }
      transformOptions = coordConfig.transformOptions || {};
    } else {
      // Invalid format, skip transformation
      return entityConfig;
    }

    // If input is already WGS84, no transformation needed
    if (inputSystem === 'WGS84') {
      return entityConfig;
    }

    // Transform position
    if (entityConfig.position) {
      entityConfig.position = CoordinateTransformer.transform3D(
        entityConfig.position,
        inputSystem,
        outputSystem,
        transformOptions
      );
    }

    // Transform positions array (for polylines, polygons)
    if (entityConfig.positions && Array.isArray(entityConfig.positions)) {
      entityConfig.positions = CoordinateTransformer.transformArray(
        entityConfig.positions,
        inputSystem,
        outputSystem,
        transformOptions
      );
    }

    return entityConfig;
  }

  /**
   * Update coordinate system configuration
   */
  updateConfig(config: any): void {
    this.coordinateSystemConfig = config;
  }
}

