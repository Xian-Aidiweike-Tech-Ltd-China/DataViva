import type * as Cesium from 'cesium';
import * as THREE from 'three';

import { threeMatrixFromCesiumMatrix4 } from './matrix';

export interface PinnedModelConfig {
  position: { longitude: number; latitude: number; height: number };
  scale: number;
  rotation?: { x?: number; y?: number; z?: number };
  centerOffset: THREE.Vector3;
  coordinateCorrection: THREE.Matrix4;
}

export function updatePinnedModelMatrix(
  cesium: typeof Cesium,
  model: THREE.Object3D,
  config: PinnedModelConfig
): void {
  const modelWorldPosition = cesium.Cartesian3.fromDegrees(
    config.position.longitude,
    config.position.latitude,
    config.position.height
  );

  const enuFrame = cesium.Transforms.eastNorthUpToFixedFrame(modelWorldPosition);
  const threeMatrix = threeMatrixFromCesiumMatrix4(cesium, enuFrame);

  const scaleMatrix = new THREE.Matrix4().makeScale(config.scale, config.scale, config.scale);

  let rotationMatrix = new THREE.Matrix4();
  if (config.rotation) {
    const euler = new THREE.Euler(
      config.rotation.x !== undefined ? THREE.MathUtils.degToRad(config.rotation.x) : 0,
      config.rotation.y !== undefined ? THREE.MathUtils.degToRad(config.rotation.y) : 0,
      config.rotation.z !== undefined ? THREE.MathUtils.degToRad(config.rotation.z) : 0,
      'XYZ'
    );
    rotationMatrix.makeRotationFromEuler(euler);
  }

  const heightOffsetMatrix = new THREE.Matrix4();

  const centerOffsetMatrix = config.centerOffset.lengthSq() > 0.0001
    ? new THREE.Matrix4().makeTranslation(config.centerOffset.x, config.centerOffset.y, config.centerOffset.z)
    : new THREE.Matrix4();

  const finalMatrix = new THREE.Matrix4()
    .copy(threeMatrix)
    .multiply(config.coordinateCorrection)
    .multiply(rotationMatrix)
    .multiply(scaleMatrix)
    .multiply(heightOffsetMatrix)
    .multiply(centerOffsetMatrix);

  model.matrix.copy(finalMatrix);
}
