/**
 * Camera Manager
 * 
 * Handles camera operations and positioning
 */

import type * as Cesium from 'cesium';
import { CesiumCameraUtils } from '../../utils/CesiumCameraUtils';

export class CameraManager {
  private viewer: Cesium.Viewer;
  private cesium: typeof Cesium;

  constructor(viewer: Cesium.Viewer, cesium: typeof Cesium) {
    this.viewer = viewer;
    this.cesium = cesium;
  }

  /**
   * Set camera position
   */
  setPosition(position: {
    longitude: number;
    latitude: number;
    height: number;
    heading?: number;
    pitch?: number;
    roll?: number;
  }): void {
    if (!this.viewer || !this.cesium) return;
    
    // Validate position
    if (!position || 
        typeof position.longitude !== 'number' || 
        typeof position.latitude !== 'number' || 
        typeof position.height !== 'number') {
      console.warn('[CameraManager] Invalid camera position:', position);
      return;
    }
    
    try {
      // Use CesiumCameraUtils for consistent camera positioning
      CesiumCameraUtils.setCameraPositionSimple(
        this.viewer,
        {
          lng: position.longitude,
          lat: position.latitude,
          height: position.height
        },
        {
          heading: position.heading || 0,
          pitch: position.pitch || -0.5,
          roll: position.roll || 0
        }
      );
    } catch (error) {
      console.error('[CameraManager] Error setting camera position:', error);
    }
  }

  /**
   * Get current camera position
   */
  getPosition(): {
    longitude: number;
    latitude: number;
    height: number;
  } | null {
    if (!this.viewer || !this.cesium) return null;
    
    const Cesium = this.cesium;
    const cameraPosition = this.viewer.camera.position;
    const cartographic = Cesium.Cartographic.fromCartesian(cameraPosition);
    
    return {
      longitude: Cesium.Math.toDegrees(cartographic.longitude),
      latitude: Cesium.Math.toDegrees(cartographic.latitude),
      height: cartographic.height
    };
  }
}

