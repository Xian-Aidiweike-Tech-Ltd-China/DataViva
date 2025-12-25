import * as THREE from 'three';
import type * as Cesium from 'cesium';

export class ThreeJSCesiumConverter {
  /**
   * Convert Three.js model to Cesium geometry (for simple models)
   */
  convertThreeJSToCesium(threeModel: THREE.Object3D, cesium: typeof Cesium): any {
    if (!cesium) {
      throw new Error('Cesium not available');
    }

    const geometries: any[] = [];

    threeModel.traverse((child) => {
      if (child instanceof THREE.Mesh && child.geometry) {
        const geometry = this.convertMeshToCesiumGeometry(child, cesium);
        if (geometry) {
          geometries.push(geometry);
        }
      }
    });

    return geometries;
  }

  /**
   * Convert Three.js mesh to Cesium geometry
   */
  private convertMeshToCesiumGeometry(mesh: THREE.Mesh, cesium: typeof Cesium): any {
    const geometry = mesh.geometry;
    const position = mesh.position;
    // const _rotation = mesh.rotation;
    const scale = mesh.scale;

    if (!geometry.attributes.position) {
      return null;
    }

    const positions = geometry.attributes.position.array;
    const indices = geometry.index ? geometry.index.array : null;

    // Convert positions to Cesium format
    const cesiumPositions: number[] = [];
    for (let i = 0; i < positions.length; i += 3) {
      const x = (positions as any)[i] * scale.x + position.x;
      const y = (positions as any)[i + 1] * scale.y + position.y;
      const z = (positions as any)[i + 2] * scale.z + position.z;

      // Convert to Cesium Cartesian3
      const cartesian = cesium.Cartesian3.fromArray([x, y, z], 0);
      cesiumPositions.push(cartesian.x, cartesian.y, cartesian.z);
    }

    const cesiumGeometry = new cesium.Geometry({
      attributes: {
        position: new cesium.GeometryAttribute({
          componentDatatype: cesium.ComponentDatatype.DOUBLE,
          componentsPerAttribute: 3,
          values: new Float64Array(cesiumPositions)
        })
      } as any,
      indices: indices ? new Uint32Array(indices as any) : undefined,
      primitiveType: cesium.PrimitiveType.TRIANGLES,
      boundingSphere: cesium.BoundingSphere.fromPoints(
        cesiumPositions.map((_, i) => cesium.Cartesian3.fromArray(cesiumPositions, i * 3))
      )
    });

    return cesiumGeometry;
  }

  /**
   * Create Cesium primitive from Three.js model
   * Following Cesium blog approach: https://cesium.com/blog/2017/10/23/integrating-cesium-with-threejs/
   * 
   * For proper integration, Three.js models should be positioned using:
   * - ENU (East-North-Up) coordinate transformation
   * - Proper orientation against globe center
   * - Camera synchronization for real-time rendering
   * 
   * Note: This method provides a simplified conversion. For full Three.js integration
   * with synchronized rendering, use CesiumThreeJSIntegrator.
   */
  createCesiumPrimitiveFromThreeJS(
    threeModel: THREE.Object3D,
    cesium: typeof Cesium,
    position: { longitude: number; latitude: number; height: number },
    options?: {
      useBillboard?: boolean; // Use billboard (simpler) or proper 3D conversion
      scale?: number;
    }
  ): any {
    if (!cesium) {
      throw new Error('Cesium not available');
    }

    if (options?.useBillboard !== false) {
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 1024;

      const renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: true
      });

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);

      const box = new THREE.Box3().setFromObject(threeModel);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z);

      const viewportFitScale = maxDim > 0 ? 2.0 / maxDim : 1.0;

      threeModel.position.sub(center);
      threeModel.scale.multiplyScalar(viewportFitScale);

      scene.add(threeModel);
      camera.position.set(0, 0, 5);
      camera.lookAt(0, 0, 0);

      renderer.setClearColor(0x000000, 0);
      renderer.render(scene, camera);

      const imageData = canvas.toDataURL();

      renderer.dispose();
      scene.clear();

      return new (cesium as any).Entity({
        position: (cesium as any).Cartesian3.fromDegrees(position.longitude, position.latitude, position.height),
        billboard: {
          image: imageData,
          scale: options?.scale || 1.0,
          verticalOrigin: (cesium as any).VerticalOrigin.CENTER,
          horizontalOrigin: (cesium as any).HorizontalOrigin.CENTER
        }
      });
    } else {
      const modelWorldPosition = (cesium as any).Cartesian3.fromDegrees(
        position.longitude,
        position.latitude,
        position.height
      );

      const enuFrame = (cesium as any).Transforms.eastNorthUpToFixedFrame(modelWorldPosition);

      const cesiumPositions: any[] = [];
      const cesiumIndices: number[] = [];
      let indexOffset = 0;

      threeModel.traverse((child) => {
        if (child instanceof THREE.Mesh && child.geometry) {
          const geometry = child.geometry;
          if (geometry.attributes.position) {
            const positions = geometry.attributes.position;
            const modelMatrix = new THREE.Matrix4();
            child.updateMatrixWorld(true);
            modelMatrix.copy(child.matrixWorld);

            const hasIndices = geometry.index !== null;
            const index = geometry.index;

            for (let i = 0; i < positions.count; i++) {
              const vertex = new THREE.Vector3();
              vertex.fromBufferAttribute(positions, i);
              vertex.applyMatrix4(modelMatrix);

              const enuOffset = new (cesium as any).Cartesian3(vertex.x, vertex.z, vertex.y);

              const geocentricOffset = (cesium as any).Matrix4.multiplyByPoint(
                enuFrame,
                enuOffset,
                new (cesium as any).Cartesian3()
              );

              const finalPos = (cesium as any).Cartesian3.add(
                modelWorldPosition,
                geocentricOffset,
                new (cesium as any).Cartesian3()
              );

              cesiumPositions.push(finalPos);
            }

            if (hasIndices && index) {
              for (let i = 0; i < index.count; i++) {
                cesiumIndices.push(index.getX(i) + indexOffset);
              }
              indexOffset += positions.count;
            } else {
              const vertexCount = positions.count;
              for (let i = 0; i < vertexCount - 2; i += 3) {
                cesiumIndices.push(indexOffset + i, indexOffset + i + 1, indexOffset + i + 2);
              }
              indexOffset += vertexCount;
            }
          }
        }
      });

      if (cesiumPositions.length === 0) {
        return this.createCesiumPrimitiveFromThreeJS(threeModel, cesium, position, { useBillboard: true });
      }

      const color = (cesium as any).Color.WHITE;
      return new (cesium as any).Entity({
        position: modelWorldPosition,
        point: {
          pixelSize: 2,
          color: color,
          outlineColor: (cesium as any).Color.BLACK,
          outlineWidth: 1
        }
      });
    }
  }

  /**
   * Get Three.js object with geographic bounds for proper integration
   * Following Cesium blog approach: https://cesium.com/blog/2017/10/23/integrating-cesium-with-threejs/
   */
  createThreeJSObjectWithBounds(
    threeModel: THREE.Object3D,
    center: { longitude: number; latitude: number; height: number },
    bounds?: { minLng: number; minLat: number; maxLng: number; maxLat: number }
  ): {
    mesh: THREE.Object3D;
    minWGS84: [number, number];
    maxWGS84: [number, number];
    center: [number, number, number];
  } {
    let minWGS84: [number, number] = [center.longitude - 0.01, center.latitude - 0.01];
    let maxWGS84: [number, number] = [center.longitude + 0.01, center.latitude + 0.01];

    if (bounds) {
      minWGS84 = [bounds.minLng, bounds.minLat];
      maxWGS84 = [bounds.maxLng, bounds.maxLat];
    }

    const orientedModel = new THREE.Group();
    orientedModel.add(threeModel);

    orientedModel.rotation.x = Math.PI / 2;

    return {
      mesh: orientedModel,
      minWGS84,
      maxWGS84,
      center: [center.longitude, center.latitude, center.height || 0]
    };
  }
}
