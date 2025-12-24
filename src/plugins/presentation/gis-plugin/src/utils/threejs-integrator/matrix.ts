import * as THREE from 'three';
import type * as Cesium from 'cesium';

export function threeMatrixFromCesiumMatrix4(
  cesium: typeof Cesium,
  matrix: Cesium.Matrix4 | number[]
): THREE.Matrix4 {
  const arr = Array.isArray(matrix) ? matrix : (cesium.Matrix4.toArray(matrix) as any);
  return new THREE.Matrix4().fromArray(arr as any);
}
