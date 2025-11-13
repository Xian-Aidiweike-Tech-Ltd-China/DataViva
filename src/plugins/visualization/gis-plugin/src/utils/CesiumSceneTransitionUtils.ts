import * as Cesium from 'cesium';

/**
 * Scene Transition utility functions
 * Supports smooth transitions between scene modes
 */

export interface SceneTransitionConfig {
  mode: Cesium.SceneMode;
  duration?: number;
  complete?: () => void;
  cancel?: () => void;
}

/**
 * Scene Transition utility class
 */
export class CesiumSceneTransitionUtils {
  /**
   * Transition to a different scene mode
   */
  static transitionToMode(
    scene: Cesium.Scene,
    config: SceneTransitionConfig
  ): Promise<void> {
    const { mode, duration = 2.0, complete } = config;

    return new Promise((resolve) => {
      // morphTo doesn't exist, use specific morph methods
      if (mode === Cesium.SceneMode.SCENE2D) {
        scene.morphTo2D(duration);
      } else if (mode === Cesium.SceneMode.SCENE3D) {
        scene.morphTo3D(duration);
      } else if (mode === Cesium.SceneMode.COLUMBUS_VIEW) {
        scene.morphToColumbusView(duration);
      }

      const checkComplete = () => {
        if (scene.mode === mode) {
          if (complete) complete();
          resolve();
        } else {
          requestAnimationFrame(checkComplete);
        }
      };

      // Start checking after a short delay
      setTimeout(() => {
        checkComplete();
      }, duration * 1000);
    });
  }

  /**
   * Transition to 2D mode
   */
  static transitionTo2D(
    scene: Cesium.Scene,
    duration?: number
  ): Promise<void> {
    return this.transitionToMode(scene, {
      mode: Cesium.SceneMode.SCENE2D,
      duration,
    });
  }

  /**
   * Transition to 3D mode
   */
  static transitionTo3D(
    scene: Cesium.Scene,
    duration?: number
  ): Promise<void> {
    return this.transitionToMode(scene, {
      mode: Cesium.SceneMode.SCENE3D,
      duration,
    });
  }

  /**
   * Transition to CV mode (Columbus View)
   */
  static transitionToCV(
    scene: Cesium.Scene,
    duration?: number
  ): Promise<void> {
    return this.transitionToMode(scene, {
      mode: Cesium.SceneMode.COLUMBUS_VIEW,
      duration,
    });
  }

  /**
   * Transition to 2D mode with camera animation
   */
  static transitionTo2DWithAnimation(
    scene: Cesium.Scene,
    camera: Cesium.Camera,
    targetPosition: { longitude: number; latitude: number; height: number },
    duration?: number
  ): Promise<void> {
    const morphDuration = duration || 2.0;
    
    return new Promise((resolve) => {
      // Start morph - use morphTo2D instead of morphTo
      scene.morphTo2D(morphDuration);

      // Animate camera
      camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(
          targetPosition.longitude,
          targetPosition.latitude,
          targetPosition.height || 0
        ),
        duration: morphDuration,
        complete: () => {
          resolve();
        },
      });
    });
  }
}

