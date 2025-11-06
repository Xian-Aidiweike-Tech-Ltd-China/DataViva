/**
 * Coordinate System Transformation Utilities
 * 
 * Provides accurate coordinate transformations between:
 * - WGS84: World Geodetic System 1984 (GPS coordinates)
 * - GCJ-02: Mars coordinate system (used in China)
 * - BD-09: Baidu coordinate system (used by Baidu Maps)
 * 
 * Note: GCJ-02 to WGS84 and BD-09 to WGS84 use custom implementations.
 * Other transformations use the coordtransform package.
 */

import * as coordtransform from 'coordtransform';

export interface Coordinate {
  longitude: number;
  latitude: number;
}

export interface Coordinate3D extends Coordinate {
  height?: number;
}

export type CoordinateSystem = 'WGS84' | 'GCJ02' | 'BD09';

export interface TransformOptions {
  precision?: number; // Decimal places for output coordinates
  validateInput?: boolean; // Whether to validate input coordinates
  validateOutput?: boolean; // Whether to validate output coordinates
}

export class CoordinateTransformer {
  private static readonly EARTH_RADIUS = 6378137.0; // Earth radius in meters
  private static readonly PI = Math.PI;

  /**
   * Transform coordinates between different coordinate systems
   */
  static transform(
    coordinate: Coordinate,
    from: CoordinateSystem,
    to: CoordinateSystem,
    options: TransformOptions = {}
  ): Coordinate {
    const { precision = 6, validateInput = true, validateOutput = true } = options;

    // Validate input
    if (validateInput && !this.isValidCoordinate(coordinate)) {
      throw new Error('Invalid input coordinate');
    }

    let result: Coordinate = { ...coordinate };

    // If same coordinate system, return as-is
    if (from === to) {
      return this.roundCoordinate(result, precision);
    }

    // Transform through WGS84 if needed
    if (from !== 'WGS84' && to !== 'WGS84') {
      // Transform from source to WGS84, then to target
      result = this.transformToWGS84(result, from);
      result = this.transformFromWGS84(result, to);
    } else if (from === 'WGS84') {
      result = this.transformFromWGS84(result, to);
    } else if (to === 'WGS84') {
      result = this.transformToWGS84(result, from);
    }

    // Validate output
    if (validateOutput && !this.isValidCoordinate(result)) {
      throw new Error('Invalid output coordinate');
    }

    return this.roundCoordinate(result, precision);
  }

  /**
   * Transform 3D coordinates (preserves height)
   */
  static transform3D(
    coordinate: Coordinate3D,
    from: CoordinateSystem,
    to: CoordinateSystem,
    options: TransformOptions = {}
  ): Coordinate3D {
    const transformed2D = this.transform(coordinate, from, to, options);
    return {
      ...transformed2D,
      height: coordinate.height
    };
  }

  /**
   * Transform array of coordinates
   */
  static transformArray(
    coordinates: Coordinate[],
    from: CoordinateSystem,
    to: CoordinateSystem,
    options: TransformOptions = {}
  ): Coordinate[] {
    return coordinates.map(coord => this.transform(coord, from, to, options));
  }

  /**
   * Transform from WGS84 to other coordinate systems
   */
  private static transformFromWGS84(coordinate: Coordinate, to: CoordinateSystem): Coordinate {
    switch (to) {
      case 'GCJ02':
        return this.wgs84ToGcj02(coordinate);
      case 'BD09':
        return this.wgs84ToBd09(coordinate);
      default:
        return coordinate;
    }
  }

  /**
   * Transform to WGS84 from other coordinate systems
   */
  private static transformToWGS84(coordinate: Coordinate, from: CoordinateSystem): Coordinate {
    switch (from) {
      case 'GCJ02':
        return this.gcj02ToWgs84(coordinate);
      case 'BD09':
        return this.bd09ToWgs84(coordinate);
      default:
        return coordinate;
    }
  }

  /**
   * WGS84 to GCJ-02 transformation
   */
  private static wgs84ToGcj02(coordinate: Coordinate): Coordinate {
    const { longitude, latitude } = coordinate;
    
    if (this.isOutOfChina(longitude, latitude)) {
      return { longitude, latitude };
    }

    const [lng, lat] = coordtransform.wgs84togcj02(longitude, latitude);
    return { longitude: lng, latitude: lat };
  }

  /**
   * GCJ-02 to WGS84 transformation
   * Uses the provided algorithm for accurate coordinate conversion
   */
  private static gcj02ToWgs84(coordinate: Coordinate): Coordinate {
    const { longitude, latitude } = coordinate;
    
    if (this.isOutOfChina(longitude, latitude)) {
      return { longitude, latitude };
    }

    const result = this.gcj02towgs84(longitude, latitude);
    return { longitude: result.lng, latitude: result.lat };
  }

  /**
   * Transform GCJ-02 coordinates to WGS84
   * @param lng Longitude in GCJ-02
   * @param lat Latitude in GCJ-02
   * @returns Object with lng and lat in WGS84
   */
  private static gcj02towgs84(lng: number, lat: number): { lng: number; lat: number } {
    const ee = 0.00669342162296594323; // 扁率
    const a = 6378137.0; // 长半轴
    const pi = this.PI;

    const dlon = this.transformLon(lng - 105.0, lat - 35.0);
    let dlat = this.transformLat(lng - 105.0, lat - 35.0);
    const radlat = lat / 180.0 * pi;
    let magic = Math.sin(radlat);
    magic = 1 - ee * magic * magic;
    const sqrtmagic = Math.sqrt(magic);
    dlat = (dlat * 180.0) / ((a * (1 - ee)) / (magic * sqrtmagic) * pi);

    return {
      lng: lng - dlon,
      lat: lat - dlat
    };
  }

  /**
   * Transform longitude helper function
   * @param x Longitude offset
   * @param y Latitude offset
   * @returns Transformed longitude offset
   */
  private static transformLon(x: number, y: number): number {
    const pi = this.PI;
    let ret = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
    ret += (20.0 * Math.sin(6.0 * x * pi) + 20.0 * Math.sin(2.0 * x * pi)) * 2.0 / 3.0;
    ret += (20.0 * Math.sin(y * pi) + 40.0 * Math.sin(y / 3.0 * pi)) * 2.0 / 3.0;
    ret += (160.0 * Math.sin(y / 12.0 * pi) + 320 * Math.sin(y * pi / 30.0)) * 2.0 / 3.0;
    return ret;
  }

  /**
   * Transform latitude helper function
   * @param x Longitude offset
   * @param y Latitude offset
   * @returns Transformed latitude offset
   */
  private static transformLat(x: number, y: number): number {
    const pi = this.PI;
    let ret = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
    ret += (20.0 * Math.sin(6.0 * x * pi) + 20.0 * Math.sin(2.0 * x * pi)) * 2.0 / 3.0;
    ret += (20.0 * Math.sin(x * pi) + 40.0 * Math.sin(x / 3.0 * pi)) * 2.0 / 3.0;
    ret += (150.0 * Math.sin(x / 12.0 * pi) + 300.0 * Math.sin(x / 30.0 * pi)) * 2.0 / 3.0;
    return ret;
  }

  /**
   * WGS84 to BD-09 transformation
   */
  private static wgs84ToBd09(coordinate: Coordinate): Coordinate {
    // First transform to GCJ-02, then to BD-09
    const gcj02 = this.wgs84ToGcj02(coordinate);
    return this.gcj02ToBd09(gcj02);
  }

  /**
   * BD-09 to WGS84 transformation
   * Uses the provided algorithm for accurate coordinate conversion
   */
  private static bd09ToWgs84(coordinate: Coordinate): Coordinate {
    const { longitude, latitude } = coordinate;
    const result = this.bd09towgs84(longitude, latitude);
    return { longitude: result.lng, latitude: result.lat };
  }

  /**
   * Transform BD-09 coordinates to WGS84
   * @param bd_lon Longitude in BD-09
   * @param bd_lat Latitude in BD-09
   * @returns Object with lng and lat in WGS84
   */
  private static bd09towgs84(bd_lon: number, bd_lat: number): { lng: number; lat: number } {
    const x_pi = 3.14159265358979324 * 3000.0 / 180.0;
    const x = bd_lon - 0.0065;
    const y = bd_lat - 0.006;
    const z = Math.sqrt(x * x + y * y) - 0.00002 * Math.sin(y * x_pi);
    const theta = Math.atan2(y, x) - 0.000003 * Math.cos(x * x_pi);
    const wgs84_lon = z * Math.cos(theta);
    const wgs84_lat = z * Math.sin(theta);
    return { lng: wgs84_lon, lat: wgs84_lat };
  }

  /**
   * GCJ-02 to BD-09 transformation
   */
  private static gcj02ToBd09(coordinate: Coordinate): Coordinate {
    const { longitude, latitude } = coordinate;
    const [lng, lat] = coordtransform.gcj02tobd09(longitude, latitude);
    return { longitude: lng, latitude: lat };
  }

  /**
   * BD-09 to GCJ-02 transformation
   * Kept for completeness of transformation API
   * @private
   */
  // @ts-ignore - Kept for API completeness
  private static bd09ToGcj02(coordinate: Coordinate): Coordinate {
    const { longitude, latitude } = coordinate;
    const [lng, lat] = coordtransform.bd09togcj02(longitude, latitude);
    return { longitude: lng, latitude: lat };
  }


  /**
   * Check if coordinates are outside China
   */
  private static isOutOfChina(lon: number, lat: number): boolean {
    return lon < 72.004 || lon > 137.8347 || lat < 0.8293 || lat > 55.8271;
  }

  /**
   * Validate coordinate
   */
  static isValidCoordinate(coordinate: Coordinate): boolean {
    const { longitude, latitude } = coordinate;
    return (
      typeof longitude === 'number' &&
      typeof latitude === 'number' &&
      !isNaN(longitude) &&
      !isNaN(latitude) &&
      longitude >= -180 &&
      longitude <= 180 &&
      latitude >= -90 &&
      latitude <= 90
    );
  }

  /**
   * Round coordinate to specified precision
   */
  private static roundCoordinate(coordinate: Coordinate, precision: number): Coordinate {
    const factor = Math.pow(10, precision);
    return {
      longitude: Math.round(coordinate.longitude * factor) / factor,
      latitude: Math.round(coordinate.latitude * factor) / factor
    };
  }

  /**
   * Calculate distance between two coordinates (Haversine formula)
   */
  static calculateDistance(coord1: Coordinate, coord2: Coordinate): number {
    const dLat = this.degreesToRadians(coord2.latitude - coord1.latitude);
    const dLon = this.degreesToRadians(coord2.longitude - coord1.longitude);
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(this.degreesToRadians(coord1.latitude)) * Math.cos(this.degreesToRadians(coord2.latitude)) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return this.EARTH_RADIUS * c;
  }

  /**
   * Convert degrees to radians
   */
  private static degreesToRadians(degrees: number): number {
    return degrees * (this.PI / 180);
  }

  /**
   * Detect coordinate system based on location and characteristics
   */
  static detectCoordinateSystem(coordinate: Coordinate, context?: string): CoordinateSystem {
    const { longitude, latitude } = coordinate;
    
    // If coordinates are in China region
    if (longitude >= 73 && longitude <= 135 && latitude >= 18 && latitude <= 54) {
      // Check if it's likely BD-09 (Baidu coordinates are typically offset)
      if (context === 'baidu' || this.isLikelyBd09(coordinate)) {
        return 'BD09';
      }
      // Otherwise assume GCJ-02 for China
      return 'GCJ02';
    }
    
    // Default to WGS84 for non-China regions
    return 'WGS84';
  }

  /**
   * Check if coordinates are likely BD-09
   */
  private static isLikelyBd09(coordinate: Coordinate): boolean {
    // BD-09 coordinates are typically offset from GCJ-02
    // This is a heuristic check - in practice, you'd need more context
    const { longitude, latitude } = coordinate;
    
    // BD-09 coordinates are typically in a specific range for China
    // This is a simplified check
    return longitude >= 73 && longitude <= 135 && latitude >= 18 && latitude <= 54;
  }

  /**
   * Get coordinate system information
   */
  static getCoordinateSystemInfo(system: CoordinateSystem): {
    name: string;
    description: string;
    region: string;
    accuracy: string;
    usage: string[];
  } {
    const info = {
      WGS84: {
        name: 'WGS84',
        description: 'World Geodetic System 1984',
        region: 'Global',
        accuracy: 'High',
        usage: ['GPS', 'International mapping', 'Scientific applications']
      },
      GCJ02: {
        name: 'GCJ-02',
        description: 'Mars coordinate system',
        region: 'China',
        accuracy: 'Medium',
        usage: ['Google Maps China', 'Amap', 'Tencent Maps', 'Chinese mapping services']
      },
      BD09: {
        name: 'BD-09',
        description: 'Baidu coordinate system',
        region: 'China',
        accuracy: 'Medium',
        usage: ['Baidu Maps', 'Baidu services']
      }
    };

    return info[system];
  }

  /**
   * Batch transform coordinates with error handling
   */
  static batchTransform(
    coordinates: Coordinate[],
    from: CoordinateSystem,
    to: CoordinateSystem,
    options: TransformOptions = {}
  ): { success: Coordinate[]; errors: Array<{ index: number; error: string }> } {
    const success: Coordinate[] = [];
    const errors: Array<{ index: number; error: string }> = [];

    coordinates.forEach((coord, index) => {
      try {
        const transformed = this.transform(coord, from, to, options);
        success.push(transformed);
      } catch (error) {
        errors.push({
          index,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    });

    return { success, errors };
  }
}
