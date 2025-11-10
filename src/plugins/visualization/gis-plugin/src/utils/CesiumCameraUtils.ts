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
   * Set camera position so that the look-at point (center of screen) matches the target point
   * This calculates the camera offset based on heading, pitch, and range to ensure
   * the camera's center view aligns with the target point
   * @param viewer - The Cesium viewer
   * @param targetPoint - The point that should be at the center of the screen (look-at point)
   * @param orientation - Camera orientation (heading, pitch, range, roll)
   */
  static setCameraToLookAtTarget(
    viewer: Cesium.Viewer,
    targetPoint: { lng: number; lat: number; height: number },
    orientation: { heading: number; pitch: number; range: number; roll?: number },
    preserveHeight?: number
  ): void {
    const { lng, lat, height } = targetPoint;
    let { heading, pitch, range, roll = 0 } = orientation;

    // Convert target point to Cartesian3
    const targetCartesian = Cesium.Cartesian3.fromDegrees(lng, lat, height);
    
    // If preserveHeight is specified, we want the camera to maintain this height
    // This is typically the height from initialView
    const targetCameraHeight = preserveHeight !== undefined ? preserveHeight : height;
    
    // If range is 0 or very small, calculate an appropriate range based on height and pitch
    // This ensures we have a reasonable distance for the camera
    if (range <= 0 || range < 10) {
      // Calculate range based on height difference and pitch
      // If camera is at preserveHeight and target is at height, and pitch is negative (looking down)
      // We can use: range = heightDifference / sin(|pitch|)
      if (preserveHeight !== undefined && Math.abs(pitch) > 0.1) {
        const heightDifference = Math.abs(targetCameraHeight - height);
        const absPitch = Math.abs(pitch);
        range = heightDifference / Math.sin(Cesium.Math.toRadians(absPitch));
        // Ensure minimum range
        if (range < 100) range = 100;
      } else {
        // Default range if we can't calculate
        range = 1000;
      }
    }

    // Convert angles to radians
    const headingRad = Cesium.Math.toRadians(heading);
    const pitchRad = Cesium.Math.toRadians(pitch);
    const rollRad = Cesium.Math.toRadians(roll);

    // Get the ellipsoid
    const ellipsoid = viewer.scene.globe.ellipsoid;
    
    // Calculate the surface normal at the target point (up direction)
    const up = ellipsoid.geodeticSurfaceNormal(targetCartesian, new Cesium.Cartesian3());
    
    // Create local coordinate frame at target point
    // East vector: cross product of UNIT_Z (world up) and surface normal
    const east = Cesium.Cartesian3.cross(
      Cesium.Cartesian3.UNIT_Z,
      up,
      new Cesium.Cartesian3()
    );
    
    // If east is zero (at poles), use a different approach
    if (Cesium.Cartesian3.magnitude(east) < 1e-10) {
      // At poles, use longitude-based east vector
      const cartographic = Cesium.Cartographic.fromCartesian(targetCartesian);
      const eastLng = cartographic.longitude + 0.0001;
      const eastPoint = Cesium.Cartesian3.fromRadians(eastLng, cartographic.latitude, cartographic.height);
      Cesium.Cartesian3.subtract(eastPoint, targetCartesian, east);
    }
    Cesium.Cartesian3.normalize(east, east);
    
    // North vector: cross product of up and east
    const north = Cesium.Cartesian3.cross(up, east, new Cesium.Cartesian3());
    Cesium.Cartesian3.normalize(north, north);

    // Calculate the camera's forward direction vector
    // In Cesium camera space: X=right, Y=up, Z=backward (camera looks along -Z)
    // heading: rotation around up axis (0 = north, 90 = east)
    // pitch: rotation around east axis (negative = looking down)
    
    // Calculate forward direction components in local ENU frame
    // Forward = direction from camera to target (what camera is looking at)
    // We want: cameraPosition + forward * distance = target
    // So: cameraPosition = target - forward * distance
    
    // In local ENU frame (East, North, Up):
    // - Heading rotates around Up axis: 0° = looking north, 90° = looking east
    // - Pitch rotates around East axis: negative = looking down
    // Forward direction components:
    const forwardEast = Math.cos(pitchRad) * Math.sin(headingRad);
    const forwardNorth = Math.cos(pitchRad) * Math.cos(headingRad);
    const forwardUp = -Math.sin(pitchRad);  // Negative because looking down means negative up component
    
    // Transform forward direction from local ENU to world Cartesian
    const forward = new Cesium.Cartesian3();
    Cesium.Cartesian3.multiplyByScalar(east, forwardEast, forward);
    Cesium.Cartesian3.add(
      forward,
      Cesium.Cartesian3.multiplyByScalar(north, forwardNorth, new Cesium.Cartesian3()),
      forward
    );
    Cesium.Cartesian3.add(
      forward,
      Cesium.Cartesian3.multiplyByScalar(up, forwardUp, new Cesium.Cartesian3()),
      forward
    );
    Cesium.Cartesian3.normalize(forward, forward);

    // Calculate camera position using trigonometry
    // Given: target point, range (distance), heading, and pitch
    // We need to calculate where the camera should be positioned
    
    // Using trigonometry:
    // - Horizontal distance (on the surface plane) = range * cos(|pitch|)
    // - Vertical distance (height difference) = range * sin(|pitch|)
    // - Pitch is negative when looking down, so we need the absolute value
    
    const absPitchRad = Math.abs(pitchRad);
    const horizontalDistance = range * Math.cos(absPitchRad);
    const verticalDistance = range * Math.sin(absPitchRad);
    
    // Calculate the horizontal offset in the local ENU frame
    // Heading determines the direction: 0° = north, 90° = east
    const offsetEast = horizontalDistance * Math.sin(headingRad);
    const offsetNorth = horizontalDistance * Math.cos(headingRad);
    
    // Calculate the vertical offset
    // If pitch is negative (looking down), camera is above target
    // If pitch is positive (looking up), camera is below target
    const offsetUp = pitchRad < 0 ? verticalDistance : -verticalDistance;
    
    // Transform offsets from local ENU frame to world Cartesian
    const horizontalOffset = new Cesium.Cartesian3();
    Cesium.Cartesian3.multiplyByScalar(east, offsetEast, horizontalOffset);
    Cesium.Cartesian3.add(
      horizontalOffset,
      Cesium.Cartesian3.multiplyByScalar(north, offsetNorth, new Cesium.Cartesian3()),
      horizontalOffset
    );
    Cesium.Cartesian3.add(
      horizontalOffset,
      Cesium.Cartesian3.multiplyByScalar(up, offsetUp, new Cesium.Cartesian3()),
      horizontalOffset
    );
    
    // Calculate initial camera position: target - offset (camera is backward from target)
    let cameraPosition = Cesium.Cartesian3.subtract(targetCartesian, horizontalOffset, new Cesium.Cartesian3());
    
    // If preserveHeight is specified, we need to recalculate the horizontal position
    // to account for the fixed height constraint
    if (preserveHeight !== undefined) {
      const targetCartographic = Cesium.Cartographic.fromCartesian(targetCartesian);
      const heightDifference = targetCameraHeight - targetCartographic.height;
      
      // Recalculate horizontal distance accounting for the height difference
      // If camera is at different height than target, the actual distance changes
      // We need to maintain the range distance in 3D space
      // Using Pythagorean theorem: range^2 = horizontalDistance^2 + verticalDistance^2
      // But we want camera at preserveHeight, so verticalDistance = heightDifference
      // So: horizontalDistance = sqrt(range^2 - heightDifference^2)
      
      const heightDiffSquared = heightDifference * heightDifference;
      const rangeSquared = range * range;
      
      if (rangeSquared > heightDiffSquared) {
        // Recalculate horizontal distance with the actual height difference
        const adjustedHorizontalDistance = Math.sqrt(rangeSquared - heightDiffSquared);
        
        // Recalculate offsets with adjusted horizontal distance
        const adjustedOffsetEast = adjustedHorizontalDistance * Math.sin(headingRad);
        const adjustedOffsetNorth = adjustedHorizontalDistance * Math.cos(headingRad);
        
        // Transform to world coordinates
        const adjustedHorizontalOffset = new Cesium.Cartesian3();
        Cesium.Cartesian3.multiplyByScalar(east, adjustedOffsetEast, adjustedHorizontalOffset);
        Cesium.Cartesian3.add(
          adjustedHorizontalOffset,
          Cesium.Cartesian3.multiplyByScalar(north, adjustedOffsetNorth, new Cesium.Cartesian3()),
          adjustedHorizontalOffset
        );
        
        // Calculate camera position at preserveHeight
        const cameraAtTargetHeight = Cesium.Cartesian3.fromRadians(
          targetCartographic.longitude,
          targetCartographic.latitude,
          targetCameraHeight
        );
        
        cameraPosition = Cesium.Cartesian3.subtract(cameraAtTargetHeight, adjustedHorizontalOffset, new Cesium.Cartesian3());
      } else {
        // If range is too small for the height difference, just set height
        const currentCartographic = Cesium.Cartographic.fromCartesian(cameraPosition);
        cameraPosition = Cesium.Cartesian3.fromRadians(
          currentCartographic.longitude,
          currentCartographic.latitude,
          targetCameraHeight
        );
      }
    }
    
    // Iteratively adjust camera position until look-at point matches target
    const maxIterations = 20;
    const tolerance = 0.01; // 1 cm tolerance for precise alignment
    
    for (let i = 0; i < maxIterations; i++) {
      // Set camera position
      viewer.camera.setView({
        destination: cameraPosition,
        orientation: {
          heading: headingRad,
          pitch: pitchRad,
          roll: rollRad
        }
      });
      
      // Wait for Cesium to update
      viewer.scene.render();
      
      // Check where the camera is actually looking
      const actualLookAt = CesiumCameraUtils.getCameraLookAtPoint(viewer);
      
      if (!actualLookAt) {
        break; // Can't determine look-at point, exit
      }
      
      // Calculate error
      const error = Cesium.Cartesian3.subtract(targetCartesian, actualLookAt, new Cesium.Cartesian3());
      const errorDistance = Cesium.Cartesian3.magnitude(error);
      
      // If error is within tolerance, we're done
      if (errorDistance < tolerance) {
        break;
      }
      
      // Get camera's forward direction
      const cameraForward = viewer.camera.direction;
      Cesium.Cartesian3.normalize(cameraForward, cameraForward);
      
      // If preserveHeight is specified, we need to adjust only the horizontal position
      // while keeping the height fixed
      if (preserveHeight !== undefined) {
        // Calculate the horizontal component of the error (perpendicular to up direction)
        const currentUp = ellipsoid.geodeticSurfaceNormal(viewer.camera.position, new Cesium.Cartesian3());
        
        // Project error onto the horizontal plane (perpendicular to up)
        const errorDotUp = Cesium.Cartesian3.dot(error, currentUp);
        const horizontalError = Cesium.Cartesian3.subtract(
          error,
          Cesium.Cartesian3.multiplyByScalar(currentUp, errorDotUp, new Cesium.Cartesian3()),
          new Cesium.Cartesian3()
        );
        
        // Project horizontal error onto camera's forward direction (in horizontal plane)
        const forwardDotUp = Cesium.Cartesian3.dot(cameraForward, currentUp);
        const horizontalForward = Cesium.Cartesian3.subtract(
          cameraForward,
          Cesium.Cartesian3.multiplyByScalar(currentUp, forwardDotUp, new Cesium.Cartesian3()),
          new Cesium.Cartesian3()
        );
        Cesium.Cartesian3.normalize(horizontalForward, horizontalForward);
        
        // Calculate adjustment distance in horizontal plane
        const adjustmentDistance = Cesium.Cartesian3.dot(horizontalError, horizontalForward);
        
        // Adjust camera position horizontally
        const adjustment = Cesium.Cartesian3.multiplyByScalar(horizontalForward, adjustmentDistance, new Cesium.Cartesian3());
        const adjustedPosition = Cesium.Cartesian3.add(viewer.camera.position, adjustment, new Cesium.Cartesian3());
        
        // Set height to preserveHeight
        const adjustedCartographic = Cesium.Cartographic.fromCartesian(adjustedPosition);
        cameraPosition = Cesium.Cartesian3.fromRadians(
          adjustedCartographic.longitude,
          adjustedCartographic.latitude,
          targetCameraHeight
        );
      } else {
        // Project error onto forward direction to get adjustment distance
        // We need to move the camera along the forward direction to compensate
        const adjustmentDistance = Cesium.Cartesian3.dot(error, cameraForward);
        
        // Adjust camera position
        const adjustment = Cesium.Cartesian3.multiplyByScalar(cameraForward, adjustmentDistance, new Cesium.Cartesian3());
        cameraPosition = Cesium.Cartesian3.add(viewer.camera.position, adjustment, new Cesium.Cartesian3());
      }
    }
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
