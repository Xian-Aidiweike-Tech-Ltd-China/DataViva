import type * as Cesium from 'cesium';
import * as THREE from 'three';

import { threeMatrixFromCesiumMatrix4 } from './matrix';

export function syncThreeCameraFromCesium(
  cesium: typeof Cesium,
  viewer: Cesium.Viewer,
  threeCamera: THREE.PerspectiveCamera,
  threeCanvas: HTMLCanvasElement
): void {
  const cvm = viewer.camera.viewMatrix;
  threeCamera.matrixWorldInverse.copy(threeMatrixFromCesiumMatrix4(cesium, cvm as any));
  threeCamera.matrixWorld.copy(threeCamera.matrixWorldInverse).invert();

  threeCamera.matrix.copy(threeCamera.matrixWorld);
  threeCamera.matrix.decompose(threeCamera.position, threeCamera.quaternion, threeCamera.scale);

  const cesiumProjectionMatrix = viewer.camera.frustum.projectionMatrix;
  threeCamera.projectionMatrix.copy(threeMatrixFromCesiumMatrix4(cesium, cesiumProjectionMatrix));
  threeCamera.projectionMatrixInverse.copy(threeCamera.projectionMatrix).invert();

  const width = threeCanvas.clientWidth;
  const height = threeCanvas.clientHeight;
  threeCamera.aspect = width / height;

  if (viewer.camera.frustum instanceof cesium.PerspectiveFrustum) {
    const cesiumFov = viewer.camera.frustum.fov;
    threeCamera.fov = cesiumFov !== undefined ? cesium.Math.toDegrees(cesiumFov) : 60;
  }

  threeCamera.near = viewer.camera.frustum.near;
  threeCamera.far = viewer.camera.frustum.far;
}
