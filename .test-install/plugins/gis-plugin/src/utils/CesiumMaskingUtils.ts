import type * as Cesium from 'cesium';
import { CoordinateTransformer } from './CoordinateTransformer';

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
  coordinateTransformer?: any,
  globalCoordinateSystem?: string
): void {
  if (!config.enabled || !config.polygon || config.polygon.length < 3) {
    console.warn('[CesiumMaskingUtils] Masking disabled or invalid polygon');
    return;
  }

  try {
    // Use global coordinateSystem (ignores individual coordinateSystem properties)
    const coordinateSystem = globalCoordinateSystem || 'WGS84';
    
    // Determine a consistent height for all points to ensure a flat clipping plane
    // Use the first point's height, or default to 0 if not specified
    const flatHeight = config.polygon[0]?.height ?? 0;
    
    // Transform coordinates to WGS84 if needed
    const transformedPositions = config.polygon.map((pos) => {
      let { longitude, latitude } = pos;

      // Apply coordinate transformation if needed
      if (coordinateSystem !== 'WGS84') {
        try {
          // Use CoordinateTransformer if provided, otherwise use coordtransform directly
          if (coordinateTransformer) {
            // Use the CoordinateTransformer utility (static method)
            const originalCoords = { longitude, latitude };
            const transformed = CoordinateTransformer.transform(
              { longitude, latitude },
              coordinateSystem as any,
              'WGS84'
            );
            if (config.polygon.indexOf(pos) === 0) { // Log first point only
              console.log(`[CesiumMaskingUtils] Transforming masking polygon from ${coordinateSystem} to WGS84 (first point):`, {
                original: originalCoords,
                transformed: { longitude: transformed.longitude, latitude: transformed.latitude },
                height: flatHeight
              });
            }
            longitude = transformed.longitude;
            latitude = transformed.latitude;
          } else {
            // Fallback to direct coordtransform usage
            let coordtransform: any;
            try {
              coordtransform = require('coordtransform');
            } catch (e) {
              // Try importing as ES module
              coordtransform = eval('require')('coordtransform');
            }
            
            if (coordinateSystem === 'GCJ02') {
              const [wgs84Lng, wgs84Lat] = coordtransform.gcj02towgs84(longitude, latitude);
              longitude = wgs84Lng;
              latitude = wgs84Lat;
            } else if (coordinateSystem === 'BD09') {
              const [wgs84Lng, wgs84Lat] = coordtransform.bd09towgs84(longitude, latitude);
              longitude = wgs84Lng;
              latitude = wgs84Lat;
            }
          }
        } catch (error) {
          console.warn(`[CesiumMaskingUtils] Failed to transform coordinates from ${coordinateSystem}:`, error);
          // Continue with original coordinates if transformation fails
        }
      }

      // Use the consistent flat height for all points to ensure a flat clipping plane
      return cesium.Cartesian3.fromDegrees(longitude, latitude, flatHeight);
    });

    // Create clipping polygon
    // edgeColor may not be a direct property, using alternative approach
    const clippingPolygon = new cesium.ClippingPolygon({
      positions: transformedPositions
      // Note: edgeColor and edgeWidth are not direct properties of ClippingPolygon
      // They may need to be set via material or other means
    });

    // Create clipping polygon collection with inverse enabled to mask outside
    const clippingPolygons = new cesium.ClippingPolygonCollection({
      polygons: [clippingPolygon],
      inverse: config.inverse !== false // Default to true (mask outside)
    });

    // Apply to globe
    scene.globe.clippingPolygons = clippingPolygons;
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
      // Cannot set to undefined, need to use removeAll or clear
      scene.globe.clippingPolygons.removeAll();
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

