import type * as Cesium from 'cesium';

import { applyMasking as applyMaskingUtil, removeMasking as removeMaskingUtil } from '../../utils';
import type { MaskingConfig } from '../../utils';
import { CoordinateTransformer } from '../../utils';

export function handleApplyMasking(options: {
  viewer: Cesium.Viewer | null;
  cesium: typeof Cesium | null;
  config: any;
  masking: MaskingConfig;
}): void {
  const { viewer, cesium, config, masking } = options;

  if (!viewer || !cesium) {
    console.warn('[GisPlugin] Cannot apply masking: viewer not initialized');
    return;
  }

  try {
    const globalCoordSystem = typeof config.coordinateSystem === 'string'
      ? config.coordinateSystem
      : (config.coordinateSystem?.input || 'WGS84');

    applyMaskingUtil(cesium, viewer, viewer.scene, masking, CoordinateTransformer, globalCoordSystem);

    config.masking = masking;
  } catch (error) {
    console.error('[GisPlugin] Failed to apply masking:', error);
    throw error;
  }
}

export function handleRemoveMasking(options: {
  viewer: Cesium.Viewer | null;
  cesium: typeof Cesium | null;
  config: any;
}): void {
  const { viewer, cesium, config } = options;

  if (!viewer) {
    console.warn('[GisPlugin] Cannot remove masking: viewer not initialized');
    return;
  }

  try {
    if (!cesium) {
      console.warn('[GisPlugin] Cannot remove masking: cesium not initialized');
      return;
    }

    removeMaskingUtil(cesium, viewer, viewer.scene);

    if (config.masking) {
      config.masking.enabled = false;
    }
  } catch (error) {
    console.error('[GisPlugin] Failed to remove masking:', error);
    throw error;
  }
}

export function handleUpdateMasking(options: {
  viewer: Cesium.Viewer | null;
  cesium: typeof Cesium | null;
  config: any;
  masking: MaskingConfig;
}): void {
  const { viewer, cesium, config, masking } = options;

  if (!viewer || !cesium) {
    console.warn('[GisPlugin] Cannot update masking: viewer not initialized');
    return;
  }

  try {
    const globalCoordSystem = typeof config.coordinateSystem === 'string'
      ? config.coordinateSystem
      : (config.coordinateSystem?.input || 'WGS84');

    // Keep behavior identical to previous implementation (re-apply masking)
    applyMaskingUtil(cesium, viewer, viewer.scene, masking, CoordinateTransformer, globalCoordSystem);

    config.masking = masking;
  } catch (error) {
    console.error('[GisPlugin] Failed to update masking:', error);
    throw error;
  }
}

export function handleMaskingCleanupOnDestroy(options: {
  viewer: Cesium.Viewer | null;
  cesium: typeof Cesium | null;
}): void {
  const { viewer, cesium } = options;

  if (viewer && cesium) {
    try {
      removeMaskingUtil(cesium, viewer, viewer.scene);
    } catch (error) {
      console.warn('[GisPlugin] Error removing masking during destroy:', error);
    }
  }
}
