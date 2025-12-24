import type * as Cesium from 'cesium';
import { CoordinateTransformer } from './CoordinateTransformer';

/**
 * Masking type:
 * - 'clip' uses clipping polygons
 * - 'inverse' renders an inverse polygon overlay (outer region with hole)
 */
export type MaskingType = 'clip' | 'inverse';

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
  type?: MaskingType; // 'clip' (default) or 'inverse'
  inverse?: boolean;
  edgeColor?: string;
  edgeWidth?: number;
  outerBoundary?: Array<{
    longitude: number;
    latitude: number;
    height?: number;
    coordinateSystem?: 'WGS84' | 'GCJ02' | 'BD09';
  }>;
  // Inverse masking properties (only used when type === 'inverse')
  backgroundColor?: string; // CSS color string (e.g., '#000000', 'rgb(0,0,0)')
  backgroundAlpha?: number; // Alpha value 0-1 (default: 0.4)
  cameraConstraints?: {
    /**
     * Scale factor (relative to polygon span) for the minimum zoom distance.
     * Default: 0.1 (allows zooming in so the unmasked area can shrink to ~1/15 of its size)
     */
    minZoomScale?: number;
    /**
     * Scale factor (relative to polygon span) for the maximum zoom distance.
     * Default: 25 (allows zooming out up to ~25x the polygon size)
     */
    maxZoomScale?: number;
    /**
     * Movement scale factor to shrink the allowed camera rectangle.
     * Values > 1 tighten movement; default 1.7 to keep the polygon centered.
     */
    movementScale?: number;

    restrictMovement?: boolean;
  };
}

/**
 * Store mask entity references for inverse masking
 */
const maskEntities = new WeakMap<Cesium.Scene, Cesium.Entity[]>();

/**
 * Store original zoom distances for cleanup
 */
const originalMinZoomDistances = new WeakMap<Cesium.Viewer, number>();
const originalMaxZoomDistances = new WeakMap<Cesium.Viewer, number>();

/**
 * Store camera movement constraint handlers for cleanup
 */
const cameraMovementHandlers = new WeakMap<Cesium.Viewer, () => void>();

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
 * Apply inverse masking (CZML-style) by drawing an inverse polygon (outer boundary minus inner polygon)
 */
function applyInverseMasking(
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

  // For inverse masking, create a flat 2D polygon overlay (like CZML polygon with holes)
  // The outer polygon covers the entire globe, and the hole is the visible area
  // Use a small height offset to ensure it renders above terrain
  const overlayHeight = 1; // 1 meter above ground
  
  console.log('[CesiumMaskingUtils] Creating inverse mask polygon (2D overlay):', {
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
  
  // Use NONE height reference and avoid classificationType to prevent worker serialization issues
  // PolygonHierarchy with holes can't be serialized to workers when using CLAMP_TO_GROUND + classificationType
  let polygonEntity: Cesium.Entity;
  
  try {
    polygonEntity = viewer.entities.add({
      name: 'inverse-mask',
      show: true,
      polygon: {
        hierarchy,
        material: fillMaterial,
        height: overlayHeight,
        perPositionHeight: false,
        outline: false, // Remove white border/outline around the masking polygon
        outlineColor: undefined,
        outlineWidth: undefined,
        // Don't use classificationType - it triggers worker processing that can't serialize PolygonHierarchy
        // Don't use CLAMP_TO_GROUND - it also triggers worker processing
        heightReference: cesium.HeightReference.NONE,
        disableDepthTestDistance: Number.POSITIVE_INFINITY
      } as any
    });
    
    console.log('[CesiumMaskingUtils] ✅ Inverse mask polygon entity created');
  } catch (error) {
    console.error('[CesiumMaskingUtils] ❌ Failed to create inverse mask polygon:', error);
    throw error;
  }

  console.log('[CesiumMaskingUtils] Inverse mask polygon entity created:', {
    id: polygonEntity.id,
    name: polygonEntity.name,
    show: polygonEntity.show,
    polygon: polygonEntity.polygon
  });
  
  // Approach 3: Verify the entity was added and is visible
  const allEntities = viewer.entities.values;
  const maskEntity = Array.from(allEntities).find(e => e.name === 'inverse-mask' || e.name === 'inverse-mask-test');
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
  
  // Apply zoom restriction based on polygon size
  applyZoomRestriction(cesium, viewer, normalizedHolePositions, config.cameraConstraints);
}

/**
 * Apply zoom restriction to keep polygon visible
 */
function applyZoomRestriction(
  cesium: typeof Cesium,
  viewer: Cesium.Viewer,
  polygonPositions: Cesium.Cartesian3[],
  cameraConstraints?: MaskingConfig['cameraConstraints']
): void {
  // Calculate polygon bounds
  let minLon = Infinity, maxLon = -Infinity;
  let minLat = Infinity, maxLat = -Infinity;
  
  for (const pos of polygonPositions) {
    const carto = cesium.Cartographic.fromCartesian(pos);
    const lon = cesium.Math.toDegrees(carto.longitude);
    const lat = cesium.Math.toDegrees(carto.latitude);
    minLon = Math.min(minLon, lon);
    maxLon = Math.max(maxLon, lon);
    minLat = Math.min(minLat, lat);
    maxLat = Math.max(maxLat, lat);
  }
  
  const lonSpan = maxLon - minLon;
  const latSpan = maxLat - minLat;
  const maxSpan = Math.max(lonSpan, latSpan);
  
  const minZoomScale = cameraConstraints?.minZoomScale ?? 0.1;
  const maxZoomScale = cameraConstraints?.maxZoomScale ?? 25;
  const movementScale = cameraConstraints?.movementScale ?? 1.7;
  
  // Calculate minimum height (maximum zoom in) - user configurable (default 15x zoom in)
  // Convert degrees to meters: 1 degree ≈ 111,000 meters
  const minHeight = maxSpan * 111000 * Math.max(minZoomScale, 0.0001);
  
  // Calculate maximum height (minimum zoom out) - prevent zooming out too far
  const maxHeight = maxSpan * 111000 * Math.max(maxZoomScale, minZoomScale + 0.0001);
  
  const controller = viewer.scene.screenSpaceCameraController;
  
  // Save original values if not already saved
  if (!originalMinZoomDistances.has(viewer)) {
    originalMinZoomDistances.set(viewer, controller.minimumZoomDistance);
  }
  if (!originalMaxZoomDistances.has(viewer)) {
    originalMaxZoomDistances.set(viewer, controller.maximumZoomDistance);
  }
  
  // Set zoom distance restrictions
  controller.minimumZoomDistance = minHeight;  // Maximum zoom in
  controller.maximumZoomDistance = maxHeight;  // Maximum zoom out
  
  // Shrink movement restriction rectangle by 1.7x (make it smaller)
  const centerLon = (minLon + maxLon) / 2;
  const centerLat = (minLat + maxLat) / 2;
  const movementFactor = movementScale > 0 ? movementScale : 1;
  const shrunkLonSpan = lonSpan / movementFactor;
  const shrunkLatSpan = latSpan / movementFactor;
  const movementBounds = {
    minLon: centerLon - shrunkLonSpan / 2,
    maxLon: centerLon + shrunkLonSpan / 2,
    minLat: centerLat - shrunkLatSpan / 2,
    maxLat: centerLat + shrunkLatSpan / 2
  };

  if (cameraConstraints?.restrictMovement === true) {
    // Apply camera movement restrictions to keep polygon visible (using smaller bounds)
    applyCameraMovementRestrictions(cesium, viewer, movementBounds);
  }
  
  console.log('[CesiumMaskingUtils] ✅ Zoom restriction applied:', {
    minHeight,
    maxHeight,
    polygonSpan: { lonSpan, latSpan, maxSpan }
  });
}

/**
 * Apply camera movement restrictions to keep polygon visible
 */
function applyCameraMovementRestrictions(
  cesium: typeof Cesium,
  viewer: Cesium.Viewer,
  bounds: { minLon: number; maxLon: number; minLat: number; maxLat: number }
): void {
  const camera = viewer.camera;
  
  // Check if polygon bounds are visible in the current camera view
  // Handle antimeridian crossing (when polygon crosses 0° longitude)
  const isPolygonVisible = (): boolean => {
    const rectangle = camera.computeViewRectangle();
    if (!rectangle) {
      return false;
    }
    
    const viewMinLon = cesium.Math.toDegrees(rectangle.west);
    const viewMaxLon = cesium.Math.toDegrees(rectangle.east);
    const viewMinLat = cesium.Math.toDegrees(rectangle.south);
    const viewMaxLat = cesium.Math.toDegrees(rectangle.north);
    
    // Check if polygon bounds overlap with view rectangle
    // Handle case where view or polygon crosses antimeridian
    let lonOverlap = false;
    
    // Normal case: no antimeridian crossing
    if (viewMinLon <= viewMaxLon && bounds.minLon <= bounds.maxLon) {
      lonOverlap = !(viewMaxLon < bounds.minLon || viewMinLon > bounds.maxLon);
    } 
    // View crosses antimeridian (wraps around)
    else if (viewMinLon > viewMaxLon) {
      // View wraps: check if polygon is in either part
      lonOverlap = (bounds.maxLon >= viewMinLon || bounds.minLon <= viewMaxLon);
    }
    // Polygon crosses antimeridian (wraps around)
    else if (bounds.minLon > bounds.maxLon) {
      // Polygon wraps: check if view overlaps with either part
      lonOverlap = (viewMaxLon >= bounds.minLon || viewMinLon <= bounds.maxLon);
    }
    
    const latOverlap = !(viewMaxLat < bounds.minLat || viewMinLat > bounds.maxLat);
    
    const isVisible = lonOverlap && latOverlap;
    
    return isVisible;
  };
  
  let lastValidState: {
    position: Cesium.Cartesian3;
    direction: Cesium.Cartesian3;
    up: Cesium.Cartesian3;
    right: Cesium.Cartesian3;
  } | null = {
    position: camera.position.clone(),
    direction: camera.direction.clone(),
    up: camera.up.clone(),
    right: camera.right.clone()
  };
  
  let isAdjusting = false;
  let constraintViolationCount = 0;
  let lastCheckTime = 0;
  const CHECK_THROTTLE_MS = 50; // Throttle checks to every 50ms
  
  const checkMovement = () => {
    if (isAdjusting) return;
    
    // Throttle checks to avoid too frequent updates
    const now = Date.now();
    if (now - lastCheckTime < CHECK_THROTTLE_MS) {
      return;
    }
    lastCheckTime = now;
    
    // Check if polygon is still visible
    const isVisible = isPolygonVisible();
    
    if (!isVisible) {
      constraintViolationCount++;
      // Restore last valid position where polygon was visible
      if (lastValidState) {
        isAdjusting = true;
        camera.position = lastValidState.position.clone();
        camera.direction = lastValidState.direction.clone();
        camera.up = lastValidState.up.clone();
        camera.right = lastValidState.right.clone();
        isAdjusting = false;
        
        if (constraintViolationCount === 1 || constraintViolationCount % 20 === 0) {
          const rectangle = camera.computeViewRectangle();
          const viewMinLon = rectangle ? cesium.Math.toDegrees(rectangle.west) : 0;
          const viewMaxLon = rectangle ? cesium.Math.toDegrees(rectangle.east) : 0;
          console.log('[CesiumMaskingUtils] ⚠️ Camera movement constrained - polygon must stay visible', {
            violationCount: constraintViolationCount,
            polygonBounds: `${bounds.minLon.toFixed(2)}° to ${bounds.maxLon.toFixed(2)}° lon`,
            viewBounds: `${viewMinLon.toFixed(2)}° to ${viewMaxLon.toFixed(2)}° lon`
          });
        }
      }
    } else {
      // Update last valid state
      lastValidState = {
        position: camera.position.clone(),
        direction: camera.direction.clone(),
        up: camera.up.clone(),
        right: camera.right.clone()
      };
      if (constraintViolationCount > 0) {
        constraintViolationCount = 0;
      }
    }
  };
  
  // Listen to camera changed events (fires continuously during movement for real-time constraint)
  camera.changed.addEventListener(checkMovement);
  
  // Store cleanup function
  const cleanup = () => {
    camera.changed.removeEventListener(checkMovement);
  };
  
  cameraMovementHandlers.set(viewer, cleanup);
  
  console.log('[CesiumMaskingUtils] ✅ Camera movement restrictions applied:', {
    bounds,
    polygonBounds: `${bounds.minLon.toFixed(2)}° to ${bounds.maxLon.toFixed(2)}° lon, ${bounds.minLat.toFixed(2)}° to ${bounds.maxLat.toFixed(2)}° lat`
  });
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
 * Supports two types:
 * - 'clip' (default): Uses clipping polygons to hide areas outside the polygon (works in all Cesium versions)
 * - 'inverse': Renders an inverse polygon (outer boundary minus inner polygon) similar to CZML background mapping, tinting everything outside the specified polygon
 * 
 * @param cesium Cesium namespace
 * @param viewer Cesium viewer (required for 'inverse' masking type)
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

    if (maskingType === 'inverse') {
      if (!viewer) {
        console.error('[CesiumMaskingUtils] Viewer is required for inverse masking');
        return;
      }
      applyInverseMasking(cesium, viewer, scene, config, coordinateTransformer, globalCoordinateSystem);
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
 * @param viewer Cesium viewer (required for inverse masking cleanup)
 * @param scene Cesium scene
 */
export function removeMasking(cesium: typeof Cesium, viewer: Cesium.Viewer | null, scene: Cesium.Scene): void {
  try {
    // Remove clipping polygons
    if (scene.globe.clippingPolygons) {
      scene.globe.clippingPolygons.removeAll();
    }
    
    // Remove inverse masking entities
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
    
    // Restore original zoom distances
    if (viewer) {
      const controller = viewer.scene.screenSpaceCameraController;
      const originalMinZoom = originalMinZoomDistances.get(viewer);
      const originalMaxZoom = originalMaxZoomDistances.get(viewer);
      
      if (originalMinZoom !== undefined) {
        controller.minimumZoomDistance = originalMinZoom;
        originalMinZoomDistances.delete(viewer);
      }
      if (originalMaxZoom !== undefined) {
        controller.maximumZoomDistance = originalMaxZoom;
        originalMaxZoomDistances.delete(viewer);
      }
      
      if (originalMinZoom !== undefined || originalMaxZoom !== undefined) {
        console.log('[CesiumMaskingUtils] ✅ Zoom restriction removed');
      }
      
      // Remove camera movement restrictions
      const movementCleanup = cameraMovementHandlers.get(viewer);
      if (movementCleanup) {
        movementCleanup();
        cameraMovementHandlers.delete(viewer);
        console.log('[CesiumMaskingUtils] ✅ Camera movement restrictions removed');
      }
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


