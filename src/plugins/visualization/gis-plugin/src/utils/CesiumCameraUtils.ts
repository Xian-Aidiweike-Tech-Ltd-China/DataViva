import * as Cesium from 'cesium';

/**
 * Camera utility functions for Cesium
 */
export class CesiumCameraUtils {
  /**
   * Set camera position with orientation
   */
  static setCameraPosition(
    viewer: Cesium.Viewer,
    position: { lng: number; lat: number; height: number },
    orientation: { heading: number; pitch: number; range: number; roll?: number }
  ): void {
    const { lng, lat, height } = position;
    const { heading, pitch, range, roll = 0 } = orientation;

    const targetPoint = Cesium.Cartesian3.fromDegrees(lng, lat, height);
    const headingRad = Cesium.Math.toRadians(heading);
    const pitchRad = Cesium.Math.toRadians(pitch);
    const rollRad = Cesium.Math.toRadians(roll);

    // 核心：使用球坐标转换来计算机位置移
    // 1. 根据角度和距离，计算在"相机自身坐标系"下的偏移量
    // 注意：在相机坐标系中，Z轴向前（看向目标），Y轴向上，X轴向右
    const localOffset = new Cesium.Cartesian3(
        0,          // X: 无左右偏移
        -range * Math.sin(pitchRad), // Y: 根据俯仰角计算垂直偏移（向上为负）
        -range * Math.cos(pitchRad)  // Z: 根据俯仰角计算水平偏移
    );

    // 2. 获取目标点的ENU变换矩阵
    const transform = Cesium.Transforms.eastNorthUpToFixedFrame(targetPoint);

    // 3. 先对偏移量进行偏航（heading）旋转，使其指向正确的方向
    const rotationZ = Cesium.Matrix3.fromRotationZ(headingRad);
    const rotatedOffset = Cesium.Matrix3.multiplyByVector(rotationZ, localOffset, new Cesium.Cartesian3());

    // 4. 将旋转后的局部偏移量转换到世界坐标系（ECEF）中，得到相机最终位置
    const cameraPosition = Cesium.Matrix4.multiplyByPoint(transform, rotatedOffset, new Cesium.Cartesian3());

    // 5. 设置相机视角
    viewer.camera.setView({
        destination: cameraPosition,
        orientation: {
            heading: headingRad,
            pitch: pitchRad,
            roll: rollRad
        }
    });
  }

  /**
   * Set simple camera position using setView
   */
  static setCameraPositionSimple(
    viewer: Cesium.Viewer,
    position: { lng: number; lat: number; height: number },
    orientation: { heading: number; pitch: number; roll?: number } = { heading: 0, pitch: -0.5, roll: 0 }
  ): void {
    const { lng, lat, height } = position;
    const { heading, pitch, roll = 0 } = orientation;

    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(lng, lat, height),
      orientation: {
        heading: Cesium.Math.toRadians(heading),
        pitch: Cesium.Math.toRadians(pitch),
        roll: Cesium.Math.toRadians(roll)
      }
    });
  }

  /**
   * Configure camera controller for mouse interaction
   */
  static configureCameraController(viewer: Cesium.Viewer): void {
    const cameraController = viewer.scene.screenSpaceCameraController;
    
    // Enable all camera controls
    cameraController.enableRotate = true;
    cameraController.enableZoom = true;
    cameraController.enableTranslate = true;
    cameraController.enableTilt = true;
    cameraController.enableLook = true;
    
    // Additional settings to ensure proper mouse interaction
    cameraController.enableCollisionDetection = false;
    cameraController.minimumZoomDistance = 1.0;
    cameraController.maximumZoomDistance = 50000000.0;
    
    // Ensure the canvas can receive mouse events
    const canvas = viewer.scene.canvas;
    canvas.style.pointerEvents = 'auto';
    canvas.style.touchAction = 'none';
  }

  /**
   * Reset camera controller settings
   */
  static resetCameraController(viewer: Cesium.Viewer): void {
    const cameraController = viewer.scene.screenSpaceCameraController;
    
    // Re-enable all camera controls
    cameraController.enableRotate = true;
    cameraController.enableZoom = true;
    cameraController.enableTranslate = true;
    cameraController.enableTilt = true;
    cameraController.enableLook = true;
    cameraController.enableCollisionDetection = false;
    
    // Ensure canvas can receive events
    const canvas = viewer.scene.canvas;
    canvas.style.pointerEvents = 'auto';
    canvas.style.touchAction = 'none';
  }
}
