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

  /**
   * Fly camera to a target position with animation
   */
  flyTo(options: {
    destination?: {
      longitude: number;
      latitude: number;
      height: number;
    };
    orientation?: {
      heading?: number;
      pitch?: number;
      roll?: number;
    };
    duration?: number;
    complete?: () => void;
  }): void {
    if (!this.viewer || !this.cesium) return;
    
    const Cesium = this.cesium;
    const flyToOptions: any = {};
    
    // Set destination if provided
    if (options.destination) {
      flyToOptions.destination = Cesium.Cartesian3.fromDegrees(
        options.destination.longitude,
        options.destination.latitude,
        options.destination.height
      );
    }
    
    // Set orientation if provided
    if (options.orientation) {
      const { heading, pitch, roll } = options.orientation;
      if (heading !== undefined || pitch !== undefined || roll !== undefined) {
        flyToOptions.orientation = {
          heading: heading !== undefined ? Cesium.Math.toRadians(heading) : undefined,
          pitch: pitch !== undefined ? Cesium.Math.toRadians(pitch) : undefined,
          roll: roll !== undefined ? Cesium.Math.toRadians(roll) : undefined
        };
      }
    }
    
    // Set duration if provided
    if (options.duration !== undefined) {
      flyToOptions.duration = options.duration;
    }
    
    // Set complete callback if provided
    if (options.complete) {
      flyToOptions.complete = options.complete;
    }
    
    try {
      this.viewer.camera.flyTo(flyToOptions);
    } catch (error) {
      console.error('[CameraManager] Error flying camera:', error);
    }
  }

  /**
   * Fly camera to look at a target point
   */
  flyToLookAt(target: {
    longitude: number;
    latitude: number;
    height: number;
  }, options?: {
    heading?: number;
    pitch?: number;
    range?: number;
    roll?: number;
    duration?: number;
  }): void {
    if (!this.viewer || !this.cesium) return;
    
    try {
      const Cesium = this.cesium;

      const destination = Cesium.Cartesian3.fromDegrees(
        target.longitude,
        target.latitude,
        target.height
      );

      const heading = options?.heading;
      const pitch = options?.pitch;
      const roll = options?.roll;

      const orientation = (heading !== undefined || pitch !== undefined || roll !== undefined)
        ? {
            heading: heading !== undefined ? Cesium.Math.toRadians(heading) : undefined,
            pitch: pitch !== undefined ? Cesium.Math.toRadians(pitch) : undefined,
            roll: roll !== undefined ? Cesium.Math.toRadians(roll) : undefined
          }
        : undefined;

      // NOTE: Do not compute any offset (HeadingPitchRange/targetOffset). Fly directly to destination.
      if (options?.duration && options.duration > 0) {
        this.viewer.camera.flyTo({
          destination,
          orientation,
          duration: options.duration
        });
        return;
      }

      this.viewer.camera.setView({
        destination,
        orientation
      });
    } catch (error) {
      console.error('[CameraManager] Error flying to look at target:', error);
    }
  }
}

