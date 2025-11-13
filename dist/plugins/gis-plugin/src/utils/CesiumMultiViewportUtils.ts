import * as Cesium from 'cesium';

/**
 * Multi-Viewport utility functions
 * Supports multiple viewports showing different perspectives
 */

export interface ViewportConfig {
  id: string;
  position: { x: number; y: number; width: number; height: number };
  camera?: {
    position?: { longitude: number; latitude: number; height: number };
    heading?: number;
    pitch?: number;
    roll?: number;
  };
  show?: boolean;
}

/**
 * Multi-Viewport utility class
 */
export class CesiumMultiViewportUtils {
  private scene: Cesium.Scene;
  private viewports: Map<string, Cesium.BoundingRectangle> = new Map();

  constructor(scene: Cesium.Scene) {
    this.scene = scene;
  }

  /**
   * Create a viewport
   */
  createViewport(config: ViewportConfig): Cesium.BoundingRectangle {
    const { id, position, camera, show: _show = true } = config;

    const viewport = new Cesium.BoundingRectangle(
      position.x,
      position.y,
      position.width,
      position.height
    );

    this.viewports.set(id, viewport);

    // Set camera if provided
    if (camera && camera.position) {
      const cesiumPosition = Cesium.Cartesian3.fromDegrees(
        camera.position.longitude,
        camera.position.latitude,
        camera.position.height || 0
      );

      this.scene.camera.setView({
        destination: cesiumPosition,
        orientation: {
          heading: camera.heading !== undefined
            ? Cesium.Math.toRadians(camera.heading)
            : 0,
          pitch: camera.pitch !== undefined
            ? Cesium.Math.toRadians(camera.pitch)
            : -Cesium.Math.PI_OVER_TWO,
          roll: camera.roll !== undefined
            ? Cesium.Math.toRadians(camera.roll)
            : 0,
        },
      });
    }

    return viewport;
  }

  /**
   * Remove a viewport
   */
  removeViewport(id: string): boolean {
    return this.viewports.delete(id);
  }

  /**
   * Update viewport position
   */
  updateViewportPosition(
    id: string,
    position: { x: number; y: number; width: number; height: number }
  ): void {
    const viewport = this.viewports.get(id);
    if (viewport) {
      viewport.x = position.x;
      viewport.y = position.y;
      viewport.width = position.width;
      viewport.height = position.height;
    }
  }

  /**
   * Get viewport by ID
   */
  getViewport(id: string): Cesium.BoundingRectangle | undefined {
    return this.viewports.get(id);
  }

  /**
   * Get all viewports
   */
  getAllViewports(): Map<string, Cesium.BoundingRectangle> {
    return new Map(this.viewports);
  }

  /**
   * Clear all viewports (reset to full screen)
   */
  clearAll(): void {
    this.viewports.clear();
    // Reset to full screen viewport
    // @ts-ignore - viewport may not exist in type definitions
    (this.scene as any).viewport = new Cesium.BoundingRectangle(0, 0, this.scene.canvas.width, this.scene.canvas.height);
  }

  /**
   * Render scene with viewports
   */
  render(): void {
    // Apply viewports to scene
    // Note: This requires custom rendering logic
    // For now, we store viewports and they can be used in custom rendering
    this.viewports.forEach((_viewport, _id) => {
      // Viewport rendering would be handled in a custom render callback
      // This is a simplified implementation
    });
  }
}

