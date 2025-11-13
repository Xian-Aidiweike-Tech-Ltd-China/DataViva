import * as Cesium from 'cesium';

/**
 * HTML Overlay utility functions for Cesium
 * Supports HTML/CSS overlays positioned on the globe
 */

export interface HTMLOverlayConfig {
  position: { longitude: number; latitude: number; height?: number };
  html: string;
  options?: {
    id?: string;
    className?: string;
    style?: Record<string, string>;
    pixelOffset?: { x: number; y: number };
    verticalOrigin?: 'top' | 'center' | 'bottom';
    horizontalOrigin?: 'left' | 'center' | 'right';
    scale?: number;
    show?: boolean;
    disableDepthTestDistance?: number;
    distanceDisplayCondition?: {
      near: number;
      far: number;
    };
  };
}

/**
 * HTML Overlay utility class
 */
export class CesiumHTMLOverlayUtils {
  private viewer: Cesium.Viewer;
  private overlays: Map<string, HTMLElement> = new Map();
  private scene: Cesium.Scene;
  private camera: Cesium.Camera;

  constructor(viewer: Cesium.Viewer) {
    this.viewer = viewer;
    this.scene = viewer.scene;
    this.camera = viewer.camera;

    // Update overlays on camera move
    this.scene.postRender.addEventListener(() => {
      this.updateOverlays();
    });
  }

  /**
   * Create an HTML overlay
   */
  createOverlay(config: HTMLOverlayConfig): HTMLElement {
    const {
      position,
      html,
      options = {},
    } = config;

    const {
      id = `html-overlay-${Date.now()}`,
      className = 'cesium-html-overlay',
      style = {},
      pixelOffset = { x: 0, y: 0 },
      verticalOrigin = 'bottom',
      horizontalOrigin = 'center',
      scale = 1.0,
      show = true,
      disableDepthTestDistance,
      distanceDisplayCondition,
    } = options;

    // Create container element
    const container = document.createElement('div');
    container.id = id;
    container.className = className;
    container.innerHTML = html;
    container.style.position = 'absolute';
    container.style.pointerEvents = 'auto';
    container.style.display = show ? 'block' : 'none';
    container.style.transformOrigin = 'center bottom';

    // Apply custom styles
    Object.assign(container.style, {
      transform: `scale(${scale})`,
      ...style,
    });

    // Store position and options
    (container as any).__cesiumPosition = Cesium.Cartesian3.fromDegrees(
      position.longitude,
      position.latitude,
      position.height || 0
    );
    (container as any).__cesiumPixelOffset = new Cesium.Cartesian2(pixelOffset.x, pixelOffset.y);
    (container as any).__cesiumVerticalOrigin = verticalOrigin;
    (container as any).__cesiumHorizontalOrigin = horizontalOrigin;
    (container as any).__cesiumDisableDepthTestDistance = disableDepthTestDistance;
    (container as any).__cesiumDistanceDisplayCondition = distanceDisplayCondition
      ? new Cesium.NearFarScalar(distanceDisplayCondition.near, 1.0, distanceDisplayCondition.far, 0.0)
      : undefined;

    // Add to viewer container
    const viewerContainer = this.viewer.container;
    if (viewerContainer) {
      viewerContainer.appendChild(container);
    }

    this.overlays.set(id, container);
    return container;
  }

  /**
   * Update all overlays positions
   */
  private updateOverlays(): void {
    this.overlays.forEach((overlay) => {
      this.positionOverlay(overlay);
    });
  }

  /**
   * Position single overlay element on screen
   */
  private positionOverlay(overlay: HTMLElement): void {
    const position = (overlay as any).__cesiumPosition as Cesium.Cartesian3;
    if (!position) return;

    // Project 3D position to 2D screen coordinates
    const canvasHeight = this.scene.canvas.height;
    const windowPosition = new Cesium.Cartesian2();

    // Check if position is behind camera
    const cameraPosition = this.camera.position;
    const cameraDirection = this.camera.direction;
    const toPosition = Cesium.Cartesian3.subtract(position, cameraPosition, new Cesium.Cartesian3());
    const distance = Cesium.Cartesian3.magnitude(toPosition);
    const dot = Cesium.Cartesian3.dot(cameraDirection, Cesium.Cartesian3.normalize(toPosition, new Cesium.Cartesian3()));

    if (dot < 0) {
      // Behind camera, hide overlay
      overlay.style.display = 'none';
      return;
    }

    // Check distance display condition
    const distanceDisplayCondition = (overlay as any).__cesiumDistanceDisplayCondition;
    if (distanceDisplayCondition) {
      const scale = distanceDisplayCondition.getValue(distance);
      overlay.style.opacity = scale.toString();
      if (scale <= 0) {
        overlay.style.display = 'none';
        return;
      }
    }

    // Project to screen coordinates
    // wgs84ToWindowCoordinates was renamed to worldToWindowCoordinates
    const result = Cesium.SceneTransforms.worldToWindowCoordinates(this.scene, position, windowPosition);
    
    if (!result) {
      overlay.style.display = 'none';
      return;
    }

    // Apply pixel offset
    const pixelOffset = (overlay as any).__cesiumPixelOffset as Cesium.Cartesian2;
    const verticalOrigin = (overlay as any).__cesiumVerticalOrigin;
    const horizontalOrigin = (overlay as any).__cesiumHorizontalOrigin;

    let x = windowPosition.x + pixelOffset.x;
    let y = canvasHeight - windowPosition.y + pixelOffset.y;

    // Adjust for horizontal origin
    if (horizontalOrigin === 'center') {
      x -= overlay.offsetWidth / 2;
    } else if (horizontalOrigin === 'right') {
      x -= overlay.offsetWidth;
    }

    // Adjust for vertical origin
    if (verticalOrigin === 'center') {
      y -= overlay.offsetHeight / 2;
    } else if (verticalOrigin === 'top') {
      y -= overlay.offsetHeight;
    }

    overlay.style.left = `${x}px`;
    overlay.style.top = `${y}px`;
    overlay.style.display = 'block';
  }

  /**
   * Remove an overlay
   */
  removeOverlay(id: string): boolean {
    const overlay = this.overlays.get(id);
    if (overlay) {
      overlay.remove();
      this.overlays.delete(id);
      return true;
    }
    return false;
  }

  /**
   * Show/hide an overlay
   */
  setOverlayVisible(id: string, visible: boolean): void {
    const overlay = this.overlays.get(id);
    if (overlay) {
      overlay.style.display = visible ? 'block' : 'none';
    }
  }

  /**
   * Update overlay HTML content
   */
  updateOverlayContent(id: string, html: string): void {
    const overlay = this.overlays.get(id);
    if (overlay) {
      overlay.innerHTML = html;
    }
  }

  /**
   * Update overlay position
   */
  updateOverlayPosition(
    id: string,
    position: { longitude: number; latitude: number; height?: number }
  ): void {
    const overlay = this.overlays.get(id);
    if (overlay) {
      (overlay as any).__cesiumPosition = Cesium.Cartesian3.fromDegrees(
        position.longitude,
        position.latitude,
        position.height || 0
      );
    }
  }

  /**
   * Get all overlays
   */
  getAllOverlays(): Map<string, HTMLElement> {
    return new Map(this.overlays);
  }

  /**
   * Clear all overlays
   */
  clearAll(): void {
    this.overlays.forEach((overlay) => {
      overlay.remove();
    });
    this.overlays.clear();
  }

  /**
   * Destroy the overlay manager
   */
  destroy(): void {
    this.clearAll();
  }
}

