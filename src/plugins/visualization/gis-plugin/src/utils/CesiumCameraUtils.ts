import * as Cesium from 'cesium';

/**
 * Camera utility functions for Cesium
 */
export class CesiumCameraUtils {
  /**
   * Set camera position with orientation
   * This positions the camera at a distance from the target point and looks at it
   */
  static setCameraPosition(
    viewer: Cesium.Viewer,
    position: { lng: number; lat: number; height: number },
    orientation: { heading: number; pitch: number; range: number; roll?: number }
  ): void {
    const { lng, lat, height } = position;
    const { heading, pitch, range, roll = 0 } = orientation;

    // 1. Define the target point (what you want to look at)
    const targetPoint = Cesium.Cartesian3.fromDegrees(lng, lat, height);

    // 2. Define your viewing parameters
    const headingRad = Cesium.Math.toRadians(heading);
    const pitchRad = Cesium.Math.toRadians(pitch);
    const rollRad = Cesium.Math.toRadians(roll);

    // 3. Calculate camera position using spherical coordinates
    // Convert heading and pitch to direction vector
    const directionX = -Math.cos(pitchRad) * Math.sin(headingRad);
    const directionY = -Math.cos(pitchRad) * Math.cos(headingRad);
    const directionZ = Math.sin(pitchRad);

    // Get the ellipsoid at the target point
    const ellipsoid = viewer.scene.globe.ellipsoid;
    
    // Calculate the surface normal at the target point
    const surfaceNormal = ellipsoid.geodeticSurfaceNormal(targetPoint, new Cesium.Cartesian3());
    
    // Create east and north vectors in the local frame
    const east = Cesium.Cartesian3.cross(
      Cesium.Cartesian3.UNIT_Z,
      surfaceNormal,
      new Cesium.Cartesian3()
    );
    Cesium.Cartesian3.normalize(east, east);
    
    const north = Cesium.Cartesian3.cross(
      surfaceNormal,
      east,
      new Cesium.Cartesian3()
    );
    Cesium.Cartesian3.normalize(north, north);

    // Calculate camera position by moving from target along the direction vector
    const direction = new Cesium.Cartesian3();
    Cesium.Cartesian3.multiplyByScalar(east, directionX * range, direction);
    Cesium.Cartesian3.add(
      direction,
      Cesium.Cartesian3.multiplyByScalar(north, directionY * range, new Cesium.Cartesian3()),
      direction
    );
    Cesium.Cartesian3.add(
      direction,
      Cesium.Cartesian3.multiplyByScalar(surfaceNormal, directionZ * range, new Cesium.Cartesian3()),
      direction
    );

    // Add direction to target to get camera position
    const cameraDestination = Cesium.Cartesian3.add(targetPoint, direction, new Cesium.Cartesian3());

    // 4. Use setView with the calculated camera position
    viewer.camera.setView({
      destination: cameraDestination,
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
    // Enable collision detection to prevent camera from going underground
    cameraController.enableCollisionDetection = true;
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
    // Enable collision detection to prevent camera from going underground
    cameraController.enableCollisionDetection = true;
    cameraController.minimumZoomDistance = 1.0;
    
    // Ensure canvas can receive events
    const canvas = viewer.scene.canvas;
    canvas.style.pointerEvents = 'auto';
    canvas.style.touchAction = 'none';
  }

  /**
   * Get the point the camera is looking at (center of screen)
   * @param viewer - The Cesium viewer
   * @returns The Cartesian3 position of the look-at point, or null if not found
   */
  static getCameraLookAtPoint(viewer: Cesium.Viewer): Cesium.Cartesian3 | null {
    const camera = viewer.camera;
    const canvas = viewer.scene.canvas;
    
    // Get the center of the screen
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const centerPosition = new Cesium.Cartesian2(centerX, centerY);
    
    // Try to pick the ellipsoid at the center of the screen
    const lookAtPoint = camera.pickEllipsoid(centerPosition, viewer.scene.globe.ellipsoid);
    
    if (lookAtPoint) {
      return lookAtPoint;
    }
    
    // If ellipsoid pick fails, try to intersect with terrain
    const ray = camera.getPickRay(centerPosition);
    if (ray) {
      const intersection = viewer.scene.globe.pick(ray, viewer.scene);
      if (intersection) {
        return intersection;
      }
      
      // Fallback: calculate intersection with ellipsoid manually
      const ellipsoid = viewer.scene.globe.ellipsoid;
      const intersectionResult = Cesium.IntersectionTests.rayEllipsoid(ray, ellipsoid);
      if (intersectionResult) {
        // Calculate point along the ray at the intersection distance
        const point = Cesium.Cartesian3.add(
          ray.origin,
          Cesium.Cartesian3.multiplyByScalar(ray.direction, intersectionResult.start, new Cesium.Cartesian3()),
          new Cesium.Cartesian3()
        );
        return point;
      }
    }
    
    return null;
  }
}
