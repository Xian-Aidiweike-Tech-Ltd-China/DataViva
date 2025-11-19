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
        // Use CoordinateTransformer (already imported) or the provided transformer
        const transformer = coordinateTransformer || CoordinateTransformer;
        const transformed = transformer.transform(
          { longitude, latitude },
          coordinateSystem as any,
          'WGS84'
        );
        longitude = transformed.longitude;
        latitude = transformed.latitude;
      } catch (error) {
        console.warn(`[CesiumMaskingUtils] Failed to transform coordinates from ${coordinateSystem}:`, error);
      }
    }

    return cesium.Cartesian3.fromDegrees(longitude, latitude, flatHeight);
  });
}

/**
 * Provide a default outer boundary that covers the entire globe
 * Uses a rectangle that wraps around the globe to ensure full coverage
 * Note: Using 89.999 instead of 90 to avoid pole coordinate issues
 */
function getDefaultOuterBoundary(height: number = 0): MaskingConfig['polygon'] {
  // Create a rectangle that covers the entire globe
  // Use points that form a rectangle wrapping around the world
  // Use 89.999/-89.999 instead of 90/-90 to avoid pole coordinate issues
  return [
    { longitude: -180, latitude: 89.999, height },   // Top-left
    { longitude: -180, latitude: -89.999, height },  // Bottom-left
    { longitude: 180, latitude: -89.999, height },   // Bottom-right
    { longitude: 180, latitude: 89.999, height }     // Top-right
  ];
}

/**
 * Calculate a visible-area outer boundary based on the polygon's bounding box
 * This creates a boundary that's large enough to cover the visible area but not the entire globe
 */
function calculateVisibleOuterBoundary(
  polygon: MaskingConfig['polygon'],
  padding: number = 10 // degrees of padding around the polygon
): MaskingConfig['polygon'] {
  if (!polygon || polygon.length === 0) {
    return getDefaultOuterBoundary(0);
  }

  // Calculate bounding box
  let minLon = Infinity;
  let maxLon = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;

  for (const point of polygon) {
    minLon = Math.min(minLon, point.longitude);
    maxLon = Math.max(maxLon, point.longitude);
    minLat = Math.min(minLat, point.latitude);
    maxLat = Math.max(maxLat, point.latitude);
  }

  // Add padding
  minLon -= padding;
  maxLon += padding;
  minLat = Math.max(-89.999, minLat - padding);
  maxLat = Math.min(89.999, maxLat + padding);

  // Create a rectangle around the polygon
  return [
    { longitude: minLon, latitude: maxLat, height: 0 },
    { longitude: minLon, latitude: minLat, height: 0 },
    { longitude: maxLon, latitude: minLat, height: 0 },
    { longitude: maxLon, latitude: maxLat, height: 0 }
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

  // Approach 1: Use a smaller outer boundary that covers only the visible area
  // This avoids issues with globe-sized polygons being culled
  const outerBoundary =
    (config.outerBoundary && config.outerBoundary.length >= 3
      ? config.outerBoundary
      : calculateVisibleOuterBoundary(config.polygon, 20) // 20 degrees padding
    ).map(point => ({
      ...point,
      height: point.height ?? baseHeight
    }));

  const hasCustomCoordinateSystem = outerBoundary.some(point => point.coordinateSystem && point.coordinateSystem !== 'WGS84');
  const outerCoordinateSystem = hasCustomCoordinateSystem ? polygonCoordinateSystem : 'WGS84';
  
  console.log('[CesiumMaskingUtils] Using outer boundary:', outerBoundary);

  // Transform coordinates - ensure consistent height for all positions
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

  // Ensure all positions use the same height to avoid attribute mismatch errors
  // Use a flat height for the mask to avoid geometry splitting issues
  const flatHeight = baseHeight;
  
  // For the outer boundary, create positions directly from coordinates to avoid conversion issues
  // The outer boundary should cover the entire globe
  const normalizedOuterPositions = outerBoundary.map(point => {
    let { longitude, latitude } = point;
    
    // Apply coordinate transformation if needed
    if (outerCoordinateSystem !== 'WGS84') {
      try {
        const transformer = coordinateTransformer || CoordinateTransformer;
        const transformed = transformer.transform(
          { longitude, latitude },
          outerCoordinateSystem as any,
          'WGS84'
        );
        longitude = transformed.longitude;
        latitude = transformed.latitude;
      } catch (error) {
        console.warn(`[CesiumMaskingUtils] Failed to transform outer boundary coordinates:`, error);
      }
    }
    
    // Clamp latitude to valid range to avoid pole issues
    const clampedLatitude = Math.max(-89.999, Math.min(89.999, latitude));
    
    return cesium.Cartesian3.fromDegrees(longitude, clampedLatitude, flatHeight);
  });
  
  // For the hole (masking polygon), use the already transformed positions
  // Just ensure they all use the same height
  const normalizedHolePositions = holePositions.map(pos => {
    const cartographic = cesium.Cartographic.fromCartesian(pos);
    // Validate coordinates to avoid NaN
    if (isNaN(cartographic.longitude) || isNaN(cartographic.latitude)) {
      console.error('[CesiumMaskingUtils] Invalid cartographic coordinates:', cartographic);
      throw new Error('Invalid cartographic coordinates in hole positions');
    }
    return cesium.Cartesian3.fromRadians(
      cartographic.longitude,
      cartographic.latitude,
      flatHeight
    );
  });
  
  // Validate final positions
  const allPositions = [...normalizedOuterPositions, ...normalizedHolePositions];
  for (const pos of allPositions) {
    if (isNaN(pos.x) || isNaN(pos.y) || isNaN(pos.z)) {
      console.error('[CesiumMaskingUtils] Invalid Cartesian position:', pos);
      throw new Error('Invalid Cartesian position detected');
    }
  }

  // Create polygon hierarchy with outer boundary and hole (like CZML polygon with holes)
  // The outer boundary covers the entire globe, and the hole is the visible area
  const hierarchy = new cesium.PolygonHierarchy(
    normalizedOuterPositions,
    [new cesium.PolygonHierarchy(normalizedHolePositions)]
  );
  
  console.log('[CesiumMaskingUtils] Polygon hierarchy created:', {
    outerPositionsCount: normalizedOuterPositions.length,
    holePositionsCount: normalizedHolePositions.length,
    flatHeight
  });

  const fillColor = parseColor(
    cesium,
    config.backgroundColor || '#000000',
    config.backgroundAlpha !== undefined ? config.backgroundAlpha : 0.4
  );
  const outlineColor = parseColor(cesium, config.edgeColor || '#ffffff', 1.0);

  // For CZML masking, create a flat 2D polygon overlay (like CZML polygon with holes)
  // The outer polygon covers the entire globe, and the hole is the visible area
  // Use a small height offset to ensure it renders above terrain
  const overlayHeight = 1; // 1 meter above ground
  
  console.log('[CesiumMaskingUtils] Creating CZML mask polygon (2D overlay):', {
    outerPositions: normalizedOuterPositions.length,
    holePositions: normalizedHolePositions.length,
    fillColor: fillColor.toCssColorString(),
    overlayHeight,
    hierarchy: hierarchy
  });
  
  // Log first few positions to verify they're valid
  if (normalizedOuterPositions.length > 0) {
    console.log('[CesiumMaskingUtils] First outer position:', normalizedOuterPositions[0]);
    console.log('[CesiumMaskingUtils] Last outer position:', normalizedOuterPositions[normalizedOuterPositions.length - 1]);
  }
  if (normalizedHolePositions.length > 0) {
    console.log('[CesiumMaskingUtils] First hole position:', normalizedHolePositions[0]);
    console.log('[CesiumMaskingUtils] Last hole position:', normalizedHolePositions[normalizedHolePositions.length - 1]);
  }
  
  // Wrap color in ColorMaterialProperty - Cesium requires MaterialProperty, not Color directly
  const fillMaterial = new cesium.ColorMaterialProperty(fillColor);
  
  // Approach 2: Try multiple rendering approaches
  // First, try the standard approach with CLAMP_TO_GROUND
  let polygonEntity: Cesium.Entity;
  
  try {
    polygonEntity = viewer.entities.add({
      name: 'czml-mask',
      show: true,
      polygon: {
        hierarchy,
        material: fillMaterial, // Use ColorMaterialProperty instead of Color
        height: overlayHeight,
        perPositionHeight: false,
        outline: config.edgeWidth > 0,
        outlineColor: config.edgeWidth > 0 ? outlineColor : undefined,
        outlineWidth: config.edgeWidth ?? 1.0,
        classificationType: cesium.ClassificationType.BOTH,
        heightReference: cesium.HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY
      } as any
    });
    
    console.log('[CesiumMaskingUtils] ✅ Approach 1: Standard polygon entity created');
  } catch (error) {
    console.error('[CesiumMaskingUtils] ❌ Approach 1 failed, trying alternative:', error);
    
    // Approach 2: Try with NONE height reference
    try {
      polygonEntity = viewer.entities.add({
        name: 'czml-mask',
        show: true,
        polygon: {
          hierarchy,
          material: fillMaterial, // Use ColorMaterialProperty instead of Color
          height: overlayHeight,
          perPositionHeight: false,
          outline: config.edgeWidth > 0,
          outlineColor: config.edgeWidth > 0 ? outlineColor : undefined,
          outlineWidth: config.edgeWidth ?? 1.0,
          classificationType: cesium.ClassificationType.BOTH,
          heightReference: cesium.HeightReference.NONE,
          disableDepthTestDistance: Number.POSITIVE_INFINITY
        } as any
      });
      
      console.log('[CesiumMaskingUtils] ✅ Approach 2: NONE height reference polygon created');
    } catch (error2) {
      console.error('[CesiumMaskingUtils] ❌ Approach 2 failed, trying approach 3:', error2);
      
      // Approach 3: Try with a simple polygon without holes first to verify rendering works
      // Create a test polygon to see if the issue is with the hole
      const testOuterPositions = normalizedOuterPositions.slice(0, 4); // Just use first 4 points
      const testHierarchy = new cesium.PolygonHierarchy(testOuterPositions);
      
      polygonEntity = viewer.entities.add({
        name: 'czml-mask-test',
        show: true,
        polygon: {
          hierarchy: testHierarchy,
          material: fillMaterial, // Use ColorMaterialProperty instead of Color
          height: overlayHeight,
          perPositionHeight: false,
          outline: true,
          outlineColor: outlineColor,
          outlineWidth: 2.0,
          classificationType: cesium.ClassificationType.BOTH,
          heightReference: cesium.HeightReference.CLAMP_TO_GROUND
        }
      });
      
      console.log('[CesiumMaskingUtils] ⚠️ Approach 3: Created test polygon without hole (should be visible)');
      console.warn('[CesiumMaskingUtils] If test polygon is visible, the issue is with the polygon hierarchy with holes');
    }
  }

  console.log('[CesiumMaskingUtils] CZML mask polygon entity created:', {
    id: polygonEntity.id,
    name: polygonEntity.name,
    show: polygonEntity.show,
    polygon: polygonEntity.polygon
  });
  
  // Approach 3: Verify the entity was added and is visible
  const allEntities = viewer.entities.values;
  const maskEntity = Array.from(allEntities).find(e => e.name === 'czml-mask' || e.name === 'czml-mask-test');
  if (maskEntity) {
    console.log('[CesiumMaskingUtils] ✅ Mask entity found in viewer entities:', maskEntity.name);
    
    // Try to make it more visible by updating properties
    setTimeout(() => {
      if (maskEntity.polygon) {
        maskEntity.polygon.show = new cesium.ConstantProperty(true);
        maskEntity.polygon.material = new cesium.ColorMaterialProperty(fillColor);
        console.log('[CesiumMaskingUtils] Updated polygon properties to ensure visibility');
      }
    }, 100);
  } else {
    console.error('[CesiumMaskingUtils] ❌ Mask entity NOT found in viewer entities!');
    console.log('[CesiumMaskingUtils] All entities:', Array.from(allEntities).map(e => e.name));
  }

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
 * Supports three types:
 * - 'clip' (default): Uses clipping polygons to hide areas outside the polygon (works in all Cesium versions)
 * - 'background': Uses stencil buffer with invertClassification to create a semi-transparent overlay outside the polygon (requires Cesium 1.100+ and WebGL2)
 * - 'czml': Renders an inverse polygon (outer boundary minus inner polygon) similar to CZML background mapping, tinting everything outside the specified polygon
 * 
 * @param cesium Cesium namespace
 * @param viewer Cesium viewer (required for 'background' and 'czml' masking types)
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

