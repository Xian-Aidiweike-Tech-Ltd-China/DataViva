import * as Cesium from 'cesium';

/**
 * Camera Flight Path utility functions
 * Supports complex camera paths with curves and waypoints
 */

export interface Waypoint {
  position: { longitude: number; latitude: number; height: number };
  heading?: number;
  pitch?: number;
  roll?: number;
  duration?: number;
  easingFunction?: typeof Cesium.EasingFunction;
}

export interface FlightPathConfig {
  waypoints: Waypoint[];
  options?: {
    duration?: number;
    complete?: () => void;
    cancel?: () => void;
    pitchAdjustHeight?: number;
    flyOverLongitude?: number;
    maximumHeight?: number;
    easingFunction?: any;
  };
}

/**
 * Camera Flight Path utility class
 */
export class CesiumCameraFlightUtils {
  /**
   * Create a flight path from waypoints
   */
  static createFlightPath(
    viewer: Cesium.Viewer,
    config: FlightPathConfig
  ): Promise<void> {
    const { waypoints, options = {} } = config;

    if (waypoints.length === 0) {
      return Promise.resolve();
    }

    if (waypoints.length === 1) {
      // Single waypoint - simple flyTo
      const waypoint = waypoints[0];
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(
          waypoint.position.longitude,
          waypoint.position.latitude,
          waypoint.position.height || 0
        ),
        orientation: {
          heading: waypoint.heading !== undefined
            ? Cesium.Math.toRadians(waypoint.heading)
            : undefined,
          pitch: waypoint.pitch !== undefined
            ? Cesium.Math.toRadians(waypoint.pitch)
            : undefined,
          roll: waypoint.roll !== undefined
            ? Cesium.Math.toRadians(waypoint.roll)
            : undefined,
        },
        duration: waypoint.duration || options.duration,
        complete: options.complete,
        cancel: options.cancel,
        pitchAdjustHeight: options.pitchAdjustHeight,
        flyOverLongitude: options.flyOverLongitude,
        maximumHeight: options.maximumHeight,
        easingFunction: waypoint.easingFunction || options.easingFunction,
      });
      return Promise.resolve();
    }

    // Multiple waypoints - chain flights
    return this.createFlightPathChain(viewer, waypoints, options);
  }

  /**
   * Create a chained flight path
   */
  private static createFlightPathChain(
    viewer: Cesium.Viewer,
    waypoints: Waypoint[],
    options: any
  ): Promise<void> {
    let currentIndex = 0;

    const flyToNext = (): Promise<void> => {
      if (currentIndex >= waypoints.length) {
        if (options.complete) {
          options.complete();
        }
        return Promise.resolve();
      }

      const waypoint = waypoints[currentIndex];
      currentIndex++;

      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(
          waypoint.position.longitude,
          waypoint.position.latitude,
          waypoint.position.height || 0
        ),
        orientation: {
          heading: waypoint.heading !== undefined
            ? Cesium.Math.toRadians(waypoint.heading)
            : undefined,
          pitch: waypoint.pitch !== undefined
            ? Cesium.Math.toRadians(waypoint.pitch)
            : undefined,
          roll: waypoint.roll !== undefined
            ? Cesium.Math.toRadians(waypoint.roll)
            : undefined,
        },
        duration: waypoint.duration || options.duration,
        cancel: options.cancel,
        pitchAdjustHeight: options.pitchAdjustHeight,
        flyOverLongitude: options.flyOverLongitude,
        maximumHeight: options.maximumHeight,
        easingFunction: waypoint.easingFunction || options.easingFunction,
      });
      // flyTo doesn't return a Promise, use setTimeout to chain
      setTimeout(() => {
        flyToNext();
      }, (waypoint.duration || options.duration || 2.0) * 1000);
      return Promise.resolve();
    };

    return flyToNext();
  }

  /**
   * Create a curved flight path using Bezier curves
   */
  static createCurvedFlightPath(
    viewer: Cesium.Viewer,
    start: Waypoint,
    end: Waypoint,
    controlPoints: Waypoint[],
    options?: {
      duration?: number;
      segments?: number;
      complete?: () => void;
      cancel?: () => void;
    }
  ): Promise<void> {
    const { duration = 3.0, segments = 100, complete, cancel } = options || {};

    // Generate Bezier curve points
    const curvePoints = this.generateBezierCurve(
      start.position,
      end.position,
      controlPoints.map((cp) => cp.position),
      segments
    );

    // Create waypoints from curve points
    const waypoints: Waypoint[] = curvePoints.map((point, index) => {
      const t = index / (segments - 1);
      const heading = this.interpolateHeading(start.heading || 0, end.heading || 0, t);
      const pitch = this.interpolatePitch(start.pitch || -30, end.pitch || -30, t);

      return {
        position: point,
        heading,
        pitch,
        duration: duration / segments,
      };
    });

    return this.createFlightPath(viewer, { waypoints, options: { complete, cancel } });
  }

  /**
   * Generate Bezier curve points
   */
  private static generateBezierCurve(
    start: { longitude: number; latitude: number; height: number },
    end: { longitude: number; latitude: number; height: number },
    controlPoints: Array<{ longitude: number; latitude: number; height: number }>,
    segments: number
  ): Array<{ longitude: number; latitude: number; height: number }> {
    const points: Array<{ longitude: number; latitude: number; height: number }> = [];
    const allPoints = [start, ...controlPoints, end];
    const n = allPoints.length - 1;

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const point = this.bezierPoint(allPoints, t, n);
      points.push(point);
    }

    return points;
  }

  /**
   * Calculate Bezier point
   */
  private static bezierPoint(
    points: Array<{ longitude: number; latitude: number; height: number }>,
    t: number,
    n: number
  ): { longitude: number; latitude: number; height: number } {
    let longitude = 0;
    let latitude = 0;
    let height = 0;

    for (let i = 0; i <= n; i++) {
      const bernstein = this.bernstein(n, i, t);
      longitude += bernstein * points[i].longitude;
      latitude += bernstein * points[i].latitude;
      height += bernstein * points[i].height;
    }

    return { longitude, latitude, height };
  }

  /**
   * Calculate Bernstein polynomial
   */
  private static bernstein(n: number, i: number, t: number): number {
    return this.binomialCoefficient(n, i) * Math.pow(t, i) * Math.pow(1 - t, n - i);
  }

  /**
   * Calculate binomial coefficient
   */
  private static binomialCoefficient(n: number, k: number): number {
    if (k > n - k) k = n - k;
    let result = 1;
    for (let i = 0; i < k; i++) {
      result = result * (n - i) / (i + 1);
    }
    return result;
  }

  /**
   * Interpolate heading
   */
  private static interpolateHeading(start: number, end: number, t: number): number {
    // Handle wrapping around 360 degrees
    let diff = end - start;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    return start + diff * t;
  }

  /**
   * Interpolate pitch
   */
  private static interpolatePitch(start: number, end: number, t: number): number {
    return start + (end - start) * t;
  }

  /**
   * Create a circular flight path
   */
  static createCircularFlightPath(
    viewer: Cesium.Viewer,
    center: { longitude: number; latitude: number; height: number },
    radius: number,
    options?: {
      duration?: number;
      segments?: number;
      startAngle?: number;
      endAngle?: number;
      complete?: () => void;
      cancel?: () => void;
    }
  ): Promise<void> {
    const {
      duration = 10.0,
      segments = 32,
      startAngle = 0,
      endAngle = 360,
      complete,
      cancel,
    } = options || {};

    const waypoints: Waypoint[] = [];
    const angleStep = (endAngle - startAngle) / segments;

    for (let i = 0; i <= segments; i++) {
      const angle = Cesium.Math.toRadians(startAngle + i * angleStep);
      const longitude = center.longitude + (radius / 111000) * Math.cos(angle);
      const latitude = center.latitude + (radius / 111000) * Math.sin(angle);

      waypoints.push({
        position: {
          longitude,
          latitude,
          height: center.height || 0,
        },
        heading: Cesium.Math.toDegrees(angle) + 90,
        pitch: -30,
        duration: duration / segments,
      });
    }

    return this.createFlightPath(viewer, { waypoints, options: { complete, cancel } });
  }
}

