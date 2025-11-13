import * as THREE from 'three';
import type * as Cesium from 'cesium';

/**
 * Geometry renderer options
 */
export interface GeometryRenderOptions {
  color?: string;
  opacity?: number;
  lineWidth?: number;
  material?: {
    color?: string;
    metallic?: number;
    roughness?: number;
    opacity?: number;
  };
  height?: number;
  extrudedHeight?: number;
  antialias?: boolean;
  depthTest?: boolean;
}

/**
 * Result of geometry rendering
 */
export interface GeometryRenderResult {
  success: boolean;
  geometry?: THREE.BufferGeometry | THREE.ShapeGeometry;
  mesh?: THREE.Mesh;
  error?: string;
}

/**
 * Hybrid geometry renderer that uses Three.js for complex geometries
 * and provides conversion to Cesium primitives
 */
export class HybridGeometryRenderer {
  private cesium: typeof Cesium | null = null;

  constructor(cesium?: typeof Cesium) {
    this.cesium = cesium || null;
  }

  /**
   * Check if a shape type should use Three.js renderer
   */
  shouldUseThreeJS(shapeType: string, config?: any): boolean {
    if (!config) return false;

    // Check explicit renderer setting
    if (config.renderer === 'threejs') return true;
    if (config.renderer === 'cesium') return false;

    // Check global geometryRenderer config
    const geometryRenderer = config.geometryRenderer || {};
    if (!geometryRenderer.useHybrid) return false;

    // Check if shape type is in useThreeJSFor list
    const useThreeJSFor = geometryRenderer.useThreeJSFor || [];
    
    if (useThreeJSFor.includes(shapeType)) return true;

    // Use Three.js for complex polygons (many points, curved, etc.)
    if (shapeType === 'polygon' && config.positions && config.positions.length > 10) {
      return true;
    }

    // Use Three.js if polygon has complex properties
    if (shapeType === 'polygon' && (config.shapeType === 'circle' || config.shapeType === 'ellipse')) {
      return true;
    }

    return false;
  }

  /**
   * Create a circle geometry using Three.js
   */
  createCircleGeometry(
    _center: { longitude: number; latitude: number; height: number },
    radius: number,
    segments: number = 64
  ): THREE.ShapeGeometry {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, radius, 0, Math.PI * 2, false);
    return new THREE.ShapeGeometry(shape, segments);
  }

  /**
   * Create an ellipse geometry using Three.js
   */
  createEllipseGeometry(
    _center: { longitude: number; latitude: number; height: number },
    radiusX: number,
    radiusY: number,
    segments: number = 64
  ): THREE.ShapeGeometry {
    const shape = new THREE.Shape();
    // absellipse expects 8 arguments: (aX, aY, xRadius, yRadius, aStartAngle, aEndAngle, aClockwise, aRotation)
    shape.absellipse(0, 0, radiusX, radiusY, 0, Math.PI * 2, false, 0);
    return new THREE.ShapeGeometry(shape, segments);
  }

  /**
   * Create a polygon geometry from positions using Three.js
   */
  createPolygonGeometry(positions: Array<{ longitude: number; latitude: number; height: number }>): THREE.BufferGeometry {
    const vertices: number[] = [];
    
    // Convert geographic coordinates to local 3D space
    positions.forEach(pos => {
      // For polygons on the globe, we'll use a local coordinate system
      // In a real implementation, you'd transform to local space based on centroid
      vertices.push(pos.longitude, pos.latitude, pos.height || 0);
    });

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    
    // Compute normals for proper lighting
    geometry.computeVertexNormals();
    
    return geometry;
  }

  /**
   * Create a polyline geometry from positions using Three.js
   */
  createPolylineGeometry(positions: Array<{ longitude: number; latitude: number; height: number }>): THREE.BufferGeometry {
    const vertices: number[] = [];
    
    positions.forEach(pos => {
      vertices.push(pos.longitude, pos.latitude, pos.height || 0);
    });

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    
    return geometry;
  }

  /**
   * Create a bezier curve geometry using Three.js
   */
  createBezierCurveGeometry(
    controlPoints: Array<{ longitude: number; latitude: number; height: number }>,
    segments: number = 50
  ): THREE.BufferGeometry {
    if (controlPoints.length < 4) {
      throw new Error('Bezier curve requires at least 4 control points');
    }

    // Convert to THREE.Vector3
    const points = controlPoints.map(p => 
      new THREE.Vector3(p.longitude, p.latitude, p.height || 0)
    );

    // Create cubic bezier curve
    const curve = new THREE.CubicBezierCurve3(
      points[0],
      points[1],
      points[2],
      points[3]
    );

    const curvePoints = curve.getPoints(segments);
    const geometry = new THREE.BufferGeometry().setFromPoints(curvePoints);
    
    return geometry;
  }

  /**
   * Render a geometry with Three.js and convert to Cesium primitive
   */
  renderGeometryToCesium(
    geometry: THREE.BufferGeometry | THREE.ShapeGeometry,
    options: GeometryRenderOptions,
    position: { longitude: number; latitude: number; height: number }
  ): any {
    if (!this.cesium) {
      throw new Error('Cesium not available');
    }

    const Cesium = this.cesium;

    // Create material
    const color = options.color || options.material?.color || '#ffffff';
    const opacity = options.opacity !== undefined ? options.opacity : (options.material?.opacity || 1.0);
    const threeColor = new THREE.Color(color);
    
    // Create mesh
    const material = new THREE.MeshBasicMaterial({
      color: threeColor,
      transparent: opacity < 1.0,
      opacity: opacity,
      side: THREE.DoubleSide
    });

    const mesh = new THREE.Mesh(geometry, material);

    // For 2D shapes, render to texture and use as billboard
    if (geometry instanceof THREE.ShapeGeometry || !options.extrudedHeight) {
      return this.createBillboardFromMesh(mesh, Cesium, position);
    }

    // For 3D extruded shapes, convert mesh to Cesium geometry
    return this.convertMeshToCesiumGeometry(mesh, Cesium, position, options);
  }

  /**
   * Create Cesium billboard from Three.js mesh
   */
  private createBillboardFromMesh(
    mesh: THREE.Mesh,
    cesium: typeof Cesium,
    position: { longitude: number; latitude: number; height: number }
  ): any {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    
    const renderer = new THREE.WebGLRenderer({ 
      canvas, 
      alpha: true,
      antialias: true 
    });
    
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);
    
    scene.add(mesh);
    camera.position.set(0, 0, 5);
    camera.lookAt(0, 0, 0);
    
    renderer.render(scene, camera);
    
    // Extract image data before disposing
    const imageData = canvas.toDataURL();
    
    // Clean up Three.js resources
    renderer.dispose();
    scene.clear();
    // Note: canvas will be garbage collected after use
    
    // Create Cesium billboard
    return new cesium.Entity({
      position: cesium.Cartesian3.fromDegrees(
        position.longitude,
        position.latitude,
        position.height
      ),
      billboard: {
        image: imageData,
        scale: 1.0,
        verticalOrigin: cesium.VerticalOrigin.BOTTOM
      }
    });
  }

  /**
   * Convert Three.js mesh to Cesium geometry for 3D rendering
   */
  private convertMeshToCesiumGeometry(
    mesh: THREE.Mesh,
    cesium: typeof Cesium,
    position: { longitude: number; latitude: number; height: number },
    options: GeometryRenderOptions
  ): any {
    const geometry = mesh.geometry;
    const positions = geometry.attributes.position;
    
    if (!positions) {
      throw new Error('Geometry missing position attribute');
    }

    // Convert Three.js vertices to Cesium positions using proper ENU transformation
    // Reference: https://cesium.com/blog/2017/10/23/integrating-cesium-with-threejs/
    
    // Step 1: Convert cartographic coordinates to Cesium world coordinates
    const modelWorldPosition = cesium.Cartesian3.fromDegrees(
      position.longitude,
      position.latitude,
      position.height
    );
    
    // Step 2: Create local ENU (East-North-Up) reference frame at the target position
    const enuFrame = cesium.Transforms.eastNorthUpToFixedFrame(modelWorldPosition);
    
    // Step 3: Transform Three.js vertices to Cesium positions
    const cesiumPositions: any[] = [];
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const y = positions.getY(i);
      const z = positions.getZ(i);
      
      // Three.js coordinates (x, y, z) are in meters relative to geometry origin
      // Transform to ENU space: Three.js (x,y,z) -> ENU (x,z,y)
      // Three.js: X=East, Y=Up, Z=North (right-handed)
      // ENU: X=East, Y=North, Z=Up (right-handed)
      const enuOffset = new cesium.Cartesian3(
        x,  // East (meters)
        z,  // North (meters) - swapped from Three.js Y
        y   // Up (meters) - swapped from Three.js Z
      );
      
      // Transform ENU offset to geocentric coordinates using the ENU frame matrix
      const geocentricOffset = cesium.Matrix4.multiplyByPoint(
        enuFrame,
        enuOffset,
        new cesium.Cartesian3()
      );
      
      // Add to world position to get final geocentric position
      const cesiumPos = cesium.Cartesian3.add(
        modelWorldPosition,
        geocentricOffset,
        new cesium.Cartesian3()
      );
      
      cesiumPositions.push(cesiumPos);
    }

    // Create Cesium polygon with extruded height
    const color = options.color || options.material?.color || '#ffffff';
    const opacity = options.opacity !== undefined ? options.opacity : (options.material?.opacity || 1.0);
    const cesiumColor = cesium.Color.fromCssColorString(color).withAlpha(opacity);

    return new cesium.Entity({
      position: cesium.Cartesian3.fromDegrees(
        position.longitude,
        position.latitude,
        position.height
      ),
      polygon: {
        hierarchy: new cesium.PolygonHierarchy(cesiumPositions),
        material: cesiumColor,
        height: options.height || 0,
        extrudedHeight: options.extrudedHeight,
        outline: true,
        outlineColor: cesium.Color.BLACK
      }
    });
  }

  /**
   * Create a point marker using Three.js
   */
  createPointMarker(
    position: { longitude: number; latitude: number; height: number },
    options: {
      size?: number;
      color?: string;
      outlineColor?: string;
    }
  ): any {
    if (!this.cesium) {
      throw new Error('Cesium not available');
    }

    // For points, Cesium is actually better, so we'll use Cesium
    // But this method exists for consistency
    const Cesium = this.cesium;
    const color = options.color || '#ff0000';
    const outlineColor = options.outlineColor || '#ffffff';
    
    return new Cesium.Entity({
      position: Cesium.Cartesian3.fromDegrees(
        position.longitude,
        position.latitude,
        position.height
      ),
      point: {
        pixelSize: options.size || 10,
        color: Cesium.Color.fromCssColorString(color),
        outlineColor: Cesium.Color.fromCssColorString(outlineColor),
        outlineWidth: 2
      }
    });
  }

  /**
   * Dispose of resources
   * Note: Individual renderers are disposed after each use in createBillboardFromMesh
   * This method is kept for future use if we need to track renderer instances
   */
  dispose(): void {
    // Individual Three.js renderers are disposed immediately after use
    // to prevent memory leaks. No persistent resources to clean up here.
  }
}

