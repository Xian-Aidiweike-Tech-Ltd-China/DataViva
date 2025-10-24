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
    console.log('setCameraPosition', position, orientation);
    const { lng, lat, height } = position;
    const { heading, pitch, range, roll = 0 } = orientation;

    // 1. Define the target point (what you want to look at)
    const targetPoint = Cesium.Cartesian3.fromDegrees(lng, lat, height);

    // 2. Define your viewing parameters (similar to lookAt's HeadingPitchRange)
    const headingRad = Cesium.Math.toRadians(heading);
    const pitchRad = Cesium.Math.toRadians(pitch);
    const rollRad = Cesium.Math.toRadians(roll);

    // 3. Calculate the camera's destination position
    // This involves offsetting the camera from the target based on heading, pitch, and range.
    const transform = Cesium.Transforms.eastNorthUpToFixedFrame(targetPoint);
    // Create an offset vector in the local east-north-up frame
    const offset = new Cesium.Cartesian3();
    // The negative range is often applied to the X-axis (east) after considering heading/pitch
    // A simplified approach for calculation:
    Cesium.Matrix4.multiplyByPoint(transform, new Cesium.Cartesian3(-range * Math.cos(pitchRad) * Math.sin(headingRad), -range * Math.cos(pitchRad) * Math.cos(headingRad), range * Math.sin(pitchRad)), offset);

    // 4. Use setView with the calculated camera position
    viewer.camera.setView({
        destination: offset, // The calculated camera position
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
