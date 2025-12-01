import * as THREE from 'three';
import type * as Cesium from 'cesium';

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

export interface GeometryRenderResult {
  success: boolean;
  geometry?: THREE.BufferGeometry | THREE.ShapeGeometry;
  mesh?: THREE.Mesh;
  error?: string;
}

/**
 * Hybrid geometry renderer that leverages Three.js for complex geometries
 * while providing helper conversions back to Cesium primitives.
 */
export class HybridGeometryRenderer {
  private cesium: typeof Cesium | null = null;

  constructor(cesium?: typeof Cesium) {
    this.cesium = cesium || null;
  }

  shouldUseThreeJS(shapeType: string, config?: any): boolean {
    if (!config) return false;
    if (config.renderer === 'threejs') return true;
    if (config.renderer === 'cesium') return false;

    const geometryRenderer = config.geometryRenderer || {};
    if (!geometryRenderer.useHybrid) return false;
    const useThreeJSFor = geometryRenderer.useThreeJSFor || [];

    if (useThreeJSFor.includes(shapeType)) {
      return true;
    }

    if (shapeType === 'polygon' && config.positions && config.positions.length > 10) {
      return true;
    }

    if (shapeType === 'polygon' && (config.shapeType === 'circle' || config.shapeType === 'ellipse')) {
      return true;
    }

    return false;
  }

  createCircleGeometry(
    _center: { longitude: number; latitude: number; height: number },
    radius: number,
    segments: number = 64
  ): THREE.ShapeGeometry {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, radius, 0, Math.PI * 2, false);
    return new THREE.ShapeGeometry(shape, segments);
  }

  createEllipseGeometry(
    _center: { longitude: number; latitude: number; height: number },
    radiusX: number,
    radiusY: number,
    segments: number = 64
  ): THREE.ShapeGeometry {
    const shape = new THREE.Shape();
    shape.absellipse(0, 0, radiusX, radiusY, 0, Math.PI * 2, false, 0);
    return new THREE.ShapeGeometry(shape, segments);
  }

  createPolygonGeometry(positions: Array<{ longitude: number; latitude: number; height: number }>): THREE.BufferGeometry {
    const vertices: number[] = [];
    positions.forEach(pos => {
      vertices.push(pos.longitude, pos.latitude, pos.height || 0);
    });

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.computeVertexNormals();
    return geometry;
  }

  createPolylineGeometry(positions: Array<{ longitude: number; latitude: number; height: number }>): THREE.BufferGeometry {
    const vertices: number[] = [];
    positions.forEach(pos => {
      vertices.push(pos.longitude, pos.latitude, pos.height || 0);
    });

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    return geometry;
  }

  createBezierCurveGeometry(
    controlPoints: Array<{ longitude: number; latitude: number; height: number }>,
    segments: number = 50
  ): THREE.BufferGeometry {
    if (controlPoints.length < 4) {
      throw new Error('Bezier curve requires at least 4 control points');
    }

    const points = controlPoints.map(p => new THREE.Vector3(p.longitude, p.latitude, p.height || 0));
    const curve = new THREE.CubicBezierCurve3(points[0], points[1], points[2], points[3]);
    const curvePoints = curve.getPoints(segments);
    return new THREE.BufferGeometry().setFromPoints(curvePoints);
  }

  renderGeometryToCesium(
    geometry: THREE.BufferGeometry | THREE.ShapeGeometry,
    options: GeometryRenderOptions,
    position: { longitude: number; latitude: number; height: number }
  ): any {
    if (!this.cesium) {
      throw new Error('Cesium not available');
    }

    const Cesium = this.cesium;
    const color = options.color || options.material?.color || '#ffffff';
    const opacity = options.opacity !== undefined ? options.opacity : options.material?.opacity || 1.0;
    const threeColor = new THREE.Color(color);
    const material = new THREE.MeshBasicMaterial({
      color: threeColor,
      transparent: opacity < 1.0,
      opacity,
      side: THREE.DoubleSide
    });

    const mesh = new THREE.Mesh(geometry, material);

    if (geometry instanceof THREE.ShapeGeometry || !options.extrudedHeight) {
      return this.createBillboardFromMesh(mesh, Cesium, position);
    }

    return this.convertMeshToCesiumGeometry(mesh, Cesium, position, options);
  }

  private createBillboardFromMesh(
    mesh: THREE.Mesh,
    cesium: typeof Cesium,
    position: { longitude: number; latitude: number; height: number }
  ): any {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);

    scene.add(mesh);
    camera.position.set(0, 0, 5);
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
    const imageData = canvas.toDataURL();
    renderer.dispose();
    scene.clear();

    return new cesium.Entity({
      position: cesium.Cartesian3.fromDegrees(position.longitude, position.latitude, position.height),
      billboard: {
        image: imageData,
        scale: 1.0,
        verticalOrigin: cesium.VerticalOrigin.BOTTOM
      }
    });
  }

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

    const modelWorldPosition = cesium.Cartesian3.fromDegrees(position.longitude, position.latitude, position.height);
    const enuFrame = cesium.Transforms.eastNorthUpToFixedFrame(modelWorldPosition);
    const cesiumPositions: any[] = [];

    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const y = positions.getY(i);
      const z = positions.getZ(i);

      const enuOffset = new cesium.Cartesian3(x, z, y);
      const geocentricOffset = cesium.Matrix4.multiplyByPoint(enuFrame, enuOffset, new cesium.Cartesian3());
      const cesiumPos = cesium.Cartesian3.add(modelWorldPosition, geocentricOffset, new cesium.Cartesian3());
      cesiumPositions.push(cesiumPos);
    }

    const color = options.color || options.material?.color || '#ffffff';
    const opacity = options.opacity !== undefined ? options.opacity : options.material?.opacity || 1.0;
    const cesiumColor = cesium.Color.fromCssColorString(color).withAlpha(opacity);

    return new cesium.Entity({
      position: cesium.Cartesian3.fromDegrees(position.longitude, position.latitude, position.height),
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

  createPointMarker(
    position: { longitude: number; latitude: number; height: number },
    options: { size?: number; color?: string; outlineColor?: string }
  ): any {
    if (!this.cesium) {
      throw new Error('Cesium not available');
    }

    const Cesium = this.cesium;
    const color = options.color || '#ff0000';
    const outlineColor = options.outlineColor || '#ffffff';

    return new Cesium.Entity({
      position: Cesium.Cartesian3.fromDegrees(position.longitude, position.latitude, position.height),
      point: {
        pixelSize: options.size || 10,
        color: Cesium.Color.fromCssColorString(color),
        outlineColor: Cesium.Color.fromCssColorString(outlineColor),
        outlineWidth: 2
      }
    });
  }

  dispose(): void {
    // Renderers are disposed immediately after use; method left for future enhancements.
  }
}

