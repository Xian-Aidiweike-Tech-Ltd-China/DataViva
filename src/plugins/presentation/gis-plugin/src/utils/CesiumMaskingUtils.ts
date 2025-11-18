import type * as Cesium from 'cesium';
import { CoordinateTransformer } from './CoordinateTransformer';

/**
 * Masking type:
 * - 'clip' uses clipping polygons
 * - 'background' uses stencil buffer with semi-transparent overlay
 * - 'czml' renders an inverse polygon overlay (outer region with hole)
 */
export type MaskingType = 'clip' | 'background' | 'czml';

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
  type?: MaskingType; // 'clip' (default), 'background', or 'czml'
  inverse?: boolean;
  edgeColor?: string;
  edgeWidth?: number;
  outerBoundary?: Array<{
    longitude: number;
    latitude: number;
    height?: number;
    coordinateSystem?: 'WGS84' | 'GCJ02' | 'BD09';
  }>;
  // Background masking properties (only used when type === 'background')
  backgroundColor?: string; // CSS color string (e.g., '#000000', 'rgb(0,0,0)')
  backgroundAlpha?: number; // Alpha value 0-1 (default: 0.4)
  extrudedHeight?: number; // Optional height for extruded polygon in background masking
}

/**
 * Store mask entity references for background masking
 */
const maskEntities = new WeakMap<Cesium.Scene, Cesium.Entity[]>();

/**
 * Parse CSS color string to Cesium.Color
 * @param colorString CSS color string (e.g., '#000000', 'rgb(0,0,0)', 'black')
 * @param alpha Alpha value 0-1
 * @returns Cesium.Color instance
 */
function parseColor(cesium: typeof Cesium, colorString: string, alpha: number = 1.0): Cesium.Color {
  // Remove whitespace
  colorString = colorString.trim();
  
  // Handle hex colors
  if (colorString.startsWith('#')) {
    const hex = colorString.slice(1);
    const r = parseInt(hex.slice(0, 2), 16) / 255;
    const g = parseInt(hex.slice(2, 4), 16) / 255;
    const b = parseInt(hex.slice(4, 6), 16) / 255;
    return new cesium.Color(r, g, b, alpha);
  }
  
  // Handle rgb/rgba
  const rgbMatch = colorString.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (rgbMatch) {
    const r = parseInt(rgbMatch[1]) / 255;
    const g = parseInt(rgbMatch[2]) / 255;
    const b = parseInt(rgbMatch[3]) / 255;
    const a = rgbMatch[4] ? parseFloat(rgbMatch[4]) : alpha;
    return new cesium.Color(r, g, b, a);
  }
  
  // Handle named colors (basic set)
  const namedColors: Record<string, [number, number, number]> = {
    black: [0, 0, 0],
    white: [1, 1, 1],
    red: [1, 0, 0],
    green: [0, 1, 0],
    blue: [0, 0, 1],
    yellow: [1, 1, 0],
    cyan: [0, 1, 1],
    magenta: [1, 0, 1],
    gray: [0.5, 0.5, 0.5],
    grey: [0.5, 0.5, 0.5]
  };
  
  const lowerColor = colorString.toLowerCase();
  if (namedColors[lowerColor]) {
    const [r, g, b] = namedColors[lowerColor];
    return new cesium.Color(r, g, b, alpha);
  }
  
  // Default to black if parsing fails
  console.warn(`[CesiumMaskingUtils] Failed to parse color "${colorString}", using black`);
  return new cesium.Color(0, 0, 0, alpha);
}

/**
 * Transform polygon coordinates to WGS84
 */
function transformPolygonCoordinates(
  cesium: typeof Cesium,
  polygon: Array<{ longitude: number; latitude: number; height?: number; coordinateSystem?: 'WGS84' | 'GCJ02' | 'BD09' }>,
  coordinateSystem: string,
  coordinateTransformer?: any
): Cesium.Cartesian3[] {
  const flatHeight = polygon[0]?.height ?? 0;
  
  return polygon.map((pos) => {
    let { longitude, latitude } = pos;

    // Apply coordinate transformation if needed
    if (coordinateSystem !== 'WGS84') {
      try {
        if (coordinateTransformer) {
          const transformed = CoordinateTransformer.transform(
            { longitude, latitude },
            coordinateSystem as any,
            'WGS84'
          );
          longitude = transformed.longitude;
          latitude = transformed.latitude;
        } else {
          // Fallback to direct coordtransform usage
          let coordtransform: any;
          try {
            coordtransform = require('coordtransform');
          } catch (e) {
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
      }
    }

    return cesium.Cartesian3.fromDegrees(longitude, latitude, flatHeight);
  });
}

/**
 * Provide a default outer boundary that covers the entire globe
 */
function getDefaultOuterBoundary(height: number = 0): MaskingConfig['polygon'] {
  return [
    { longitude: -179.999, latitude: 89.999, height },
    { longitude: -179.999, latitude: -89.999, height },
    { longitude: 179.999, latitude: -89.999, height },
    { longitude: 179.999, latitude: 89.999, height }
  ];
}

/**
 * Apply CZML-style masking by drawing an inverse polygon (outer boundary minus inner polygon)
 */
function applyCzmlMasking(
  cesium: typeof Cesium,
  viewer: Cesium.Viewer,
  scene: Cesium.Scene,
  config: MaskingConfig,
  coordinateTransformer?: any,
  globalCoordinateSystem?: string
): void {
  const polygonCoordinateSystem = globalCoordinateSystem || 'WGS84';
  const baseHeight = config.polygon[0]?.height ?? 0;

  const outerBoundary =
    (config.outerBoundary && config.outerBoundary.length >= 3
      ? config.outerBoundary
      : getDefaultOuterBoundary(baseHeight)
    ).map(point => ({
      ...point,
      height: point.height ?? baseHeight
    }));

  const hasCustomCoordinateSystem = outerBoundary.some(point => point.coordinateSystem && point.coordinateSystem !== 'WGS84');
  const outerCoordinateSystem = hasCustomCoordinateSystem ? polygonCoordinateSystem : 'WGS84';

  const holePositions = transformPolygonCoordinates(
    cesium,
    config.polygon,
    polygonCoordinateSystem,
    coordinateTransformer
  );

  const outerPositions = transformPolygonCoordinates(
    cesium,
    outerBoundary,
    outerCoordinateSystem,
    coordinateTransformer
  );

  const hierarchy = new cesium.PolygonHierarchy(
    outerPositions,
    [new cesium.PolygonHierarchy(holePositions)]
  );

  const fillColor = parseColor(
    cesium,
    config.backgroundColor || '#000000',
    config.backgroundAlpha !== undefined ? config.backgroundAlpha : 0.4
  );
  const outlineColor = parseColor(cesium, config.edgeColor || '#ffffff', 1.0);

  const polygonEntity = viewer.entities.add({
    name: 'czml-mask',
    polygon: {
      hierarchy,
      material: fillColor,
      perPositionHeight: true,
      outline: true,
      outlineColor,
      outlineWidth: config.edgeWidth ?? 1.0,
      classificationType: cesium.ClassificationType.BOTH,
      heightReference: cesium.HeightReference.CLAMP_TO_GROUND
    }
  });

  const existingEntities = maskEntities.get(scene) || [];
  existingEntities.push(polygonEntity);
  maskEntities.set(scene, existingEntities);
}

/**
 * Apply background masking using stencil buffer and invertClassification
 * This creates a semi-transparent overlay outside the polygon
 */
function applyBackgroundMasking(
  cesium: typeof Cesium,
  viewer: Cesium.Viewer,
  scene: Cesium.Scene,
  config: MaskingConfig,
  coordinateTransformer?: any,
  globalCoordinateSystem?: string
): void {
  const coordinateSystem = globalCoordinateSystem || 'WGS84';
  const transformedPositions = transformPolygonCoordinates(
    cesium,
    config.polygon,
    coordinateSystem,
    coordinateTransformer
  );

  // Enable inversion on the scene
  scene.invertClassification = true;
  
  // Set the outside color (background overlay)
  const backgroundColor = config.backgroundColor || '#000000';
  const backgroundAlpha = config.backgroundAlpha !== undefined ? config.backgroundAlpha : 0.4;
  scene.invertClassificationColor = parseColor(cesium, backgroundColor, backgroundAlpha);

  // Create polygon entity with stencil enabled
  const flatHeight = config.polygon[0]?.height ?? 0;
  const extrudedHeight = config.extrudedHeight;
  
  // Use type assertion for stencil property (valid in Cesium but may not be in TypeScript types)
  const polygonEntity = viewer.entities.add({
    name: 'mask-polygon',
    polygon: {
      hierarchy: transformedPositions,
      height: flatHeight,
      ...(extrudedHeight !== undefined && { extrudedHeight }),
      material: cesium.Color.WHITE.withAlpha(0.01), // Almost invisible
      classificationType: cesium.ClassificationType.TERRAIN,
      stencil: true // Enable stencil buffer for inversion
    } as any // Type assertion needed for stencil property
  });

  // Store entity reference for cleanup
  const existingEntities = maskEntities.get(scene) || [];
  existingEntities.push(polygonEntity);
  maskEntities.set(scene, existingEntities);
}

/**
 * Apply clipping masking using ClippingPolygonCollection
 * This clips/hides everything outside the polygon
 */
function applyClipMasking(
  cesium: typeof Cesium,
  scene: Cesium.Scene,
  config: MaskingConfig,
  coordinateTransformer?: any,
  globalCoordinateSystem?: string
): void {
  const coordinateSystem = globalCoordinateSystem || 'WGS84';
  const transformedPositions = transformPolygonCoordinates(
    cesium,
    config.polygon,
    coordinateSystem,
    coordinateTransformer
  );

  // Create clipping polygon
  const clippingPolygon = new cesium.ClippingPolygon({
    positions: transformedPositions
  });

  // Create clipping polygon collection with inverse enabled to mask outside
  const clippingPolygons = new cesium.ClippingPolygonCollection({
    polygons: [clippingPolygon],
    inverse: config.inverse !== false // Default to true (mask outside)
  });

  // Apply to globe
  scene.globe.clippingPolygons = clippingPolygons;
}

/**
 * Apply masking to Cesium scene
 * Supports two types: 'clip' (clipping polygons) and 'background' (stencil buffer with overlay)
 * 
 * @param cesium Cesium namespace
 * @param viewer Cesium viewer (required for background masking)
 * @param scene Cesium scene
 * @param config Masking configuration
 * @param coordinateTransformer Optional coordinate transformer utility
 * @param globalCoordinateSystem Optional global coordinate system
 */
export function applyMasking(
  cesium: typeof Cesium,
  viewer: Cesium.Viewer | null,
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
    const maskingType = config.type || 'clip'; // Default to 'clip' for backward compatibility

    if (maskingType === 'background') {
      if (!viewer) {
        console.error('[CesiumMaskingUtils] Viewer is required for background masking');
        return;
      }
      applyBackgroundMasking(cesium, viewer, scene, config, coordinateTransformer, globalCoordinateSystem);
    } else if (maskingType === 'czml') {
      if (!viewer) {
        console.error('[CesiumMaskingUtils] Viewer is required for CZML masking');
        return;
      }
      applyCzmlMasking(cesium, viewer, scene, config, coordinateTransformer, globalCoordinateSystem);
    } else {
      applyClipMasking(cesium, scene, config, coordinateTransformer, globalCoordinateSystem);
    }
  } catch (error) {
    console.error('[CesiumMaskingUtils] Failed to apply masking:', error);
    throw error;
  }
}

/**
 * Remove masking from Cesium scene
 * 
 * @param cesium Cesium namespace (required for color creation)
 * @param viewer Cesium viewer (required for background masking cleanup)
 * @param scene Cesium scene
 */
export function removeMasking(cesium: typeof Cesium, viewer: Cesium.Viewer | null, scene: Cesium.Scene): void {
  try {
    // Remove clipping polygons
    if (scene.globe.clippingPolygons) {
      scene.globe.clippingPolygons.removeAll();
    }
    
    // Remove background masking entities
    const entities = maskEntities.get(scene);
    if (entities && viewer) {
      entities.forEach(entity => {
        try {
          viewer.entities.remove(entity);
        } catch (error) {
          console.warn('[CesiumMaskingUtils] Failed to remove mask entity:', error);
        }
      });
      maskEntities.delete(scene);
    }
    
    // Reset scene inversion settings
    scene.invertClassification = false;
    // Reset to default transparent color
    scene.invertClassificationColor = new cesium.Color(0, 0, 0, 0);
  } catch (error) {
    console.error('[CesiumMaskingUtils] Failed to remove masking:', error);
  }
}

/**
 * Update masking configuration
 * 
 * @param cesium Cesium namespace
 * @param viewer Cesium viewer (required for background masking)
 * @param scene Cesium scene
 * @param config New masking configuration
 * @param coordinateTransformer Optional coordinate transformer utility
 * @param globalCoordinateSystem Optional global coordinate system
 */
export function updateMasking(
  cesium: typeof Cesium,
  viewer: Cesium.Viewer | null,
  scene: Cesium.Scene,
  config: MaskingConfig,
  coordinateTransformer?: any,
  globalCoordinateSystem?: string
): void {
  // Remove existing masking first
  removeMasking(cesium, viewer, scene);
  
  // Apply new masking if enabled
  if (config.enabled) {
    applyMasking(cesium, viewer, scene, config, coordinateTransformer, globalCoordinateSystem);
  }
}

/**
 * Check if stencil buffer is needed for the masking configuration
 * @param config Masking configuration
 * @returns true if stencil buffer is required
 */
export function requiresStencilBuffer(config: MaskingConfig): boolean {
  return config.enabled && config.type === 'background';
}

