import type * as Cesium from 'cesium';

/**
 * Masking configuration
 */
export interface MaskingConfig {
  enabled: boolean;
  polygon: Array<{
    longitude: number;
    latitude: number;
    height?: number;
    coordinateSystem?: 'WGS84' | 'GCJ02' | 'BD09';
  }>;
  inverse?: boolean;
  edgeColor?: string;
  edgeWidth?: number;
}

/**
 * Apply masking to Cesium scene using ClippingPolygonCollection
 * Masks everything outside the specified polygon area
 * 
 * @param cesium Cesium namespace
 * @param scene Cesium scene
 * @param config Masking configuration
 * @param coordinateTransformer Optional coordinate transformer utility
 */
export function applyMasking(
  cesium: typeof Cesium,
  scene: Cesium.Scene,
  config: MaskingConfig,
  coordinateTransformer?: any
): void {
  if (!config.enabled || !config.polygon || config.polygon.length < 3) {
    console.warn('[CesiumMaskingUtils] Masking disabled or invalid polygon');
    return;
  }

  try {
    // Transform coordinates to WGS84 if needed
    const transformedPositions = config.polygon.map((pos) => {
      let { longitude, latitude, height } = pos;
      const coordinateSystem = pos.coordinateSystem || 'WGS84';

      // Apply coordinate transformation if needed
      if (coordinateTransformer && coordinateSystem !== 'WGS84') {
        try {
          if (coordinateSystem === 'GCJ02') {
            const coordtransform = require('coordtransform');
            const [wgs84Lng, wgs84Lat] = coordtransform.gcj02towgs84(longitude, latitude);
            longitude = wgs84Lng;
            latitude = wgs84Lat;
          } else if (coordinateSystem === 'BD09') {
            const coordtransform = require('coordtransform');
            const [wgs84Lng, wgs84Lat] = coordtransform.bd09towgs84(longitude, latitude);
            longitude = wgs84Lng;
            latitude = wgs84Lat;
          }
        } catch (error) {
          console.warn(`[CesiumMaskingUtils] Failed to transform coordinates from ${coordinateSystem}:`, error);
        }
      }

      return cesium.Cartesian3.fromDegrees(longitude, latitude, height || 0);
    });

    // Create clipping polygon
    const clippingPolygon = new cesium.ClippingPolygon({
      positions: transformedPositions,
      edgeColor: config.edgeColor 
        ? cesium.Color.fromCssColorString(config.edgeColor)
        : cesium.Color.WHITE,
      edgeWidth: config.edgeWidth !== undefined ? config.edgeWidth : 1.0
    });

    // Create clipping polygon collection with inverse enabled to mask outside
    const clippingPolygons = new cesium.ClippingPolygonCollection({
      polygons: [clippingPolygon],
      inverse: config.inverse !== false // Default to true (mask outside)
    });

    // Apply to globe
    scene.globe.clippingPolygons = clippingPolygons;

    console.log('[CesiumMaskingUtils] Masking applied successfully', {
      polygonPoints: config.polygon.length,
      inverse: config.inverse !== false
    });
  } catch (error) {
    console.error('[CesiumMaskingUtils] Failed to apply masking:', error);
    throw error;
  }
}

/**
 * Remove masking from Cesium scene
 * 
 * @param scene Cesium scene
 */
export function removeMasking(scene: Cesium.Scene): void {
  try {
    if (scene.globe.clippingPolygons) {
      scene.globe.clippingPolygons = undefined;
      console.log('[CesiumMaskingUtils] Masking removed');
    }
  } catch (error) {
    console.error('[CesiumMaskingUtils] Failed to remove masking:', error);
  }
}

/**
 * Update masking configuration
 * 
 * @param cesium Cesium namespace
 * @param scene Cesium scene
 * @param config New masking configuration
 * @param coordinateTransformer Optional coordinate transformer utility
 */
export function updateMasking(
  cesium: typeof Cesium,
  scene: Cesium.Scene,
  config: MaskingConfig,
  coordinateTransformer?: any
): void {
  // Remove existing masking first
  removeMasking(scene);
  
  // Apply new masking if enabled
  if (config.enabled) {
    applyMasking(cesium, scene, config, coordinateTransformer);
  }
}

