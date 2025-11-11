/**
 * Coordinate System Detection and Validation Utilities
 */

import { Coordinate, CoordinateSystem, CoordinateTransformer } from './CoordinateTransformer';

export interface CoordinateSystemDetectionResult {
  detected: CoordinateSystem;
  confidence: number;
  reasoning: string[];
  alternatives: Array<{
    system: CoordinateSystem;
    confidence: number;
    reasoning: string;
  }>;
}

export interface CoordinateValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  suggestions: string[];
}

export class CoordinateSystemDetector {
  /**
   * Detect coordinate system based on coordinate values and context
   */
  static detect(
    coordinate: Coordinate,
    context?: {
      source?: string; // e.g., 'gps', 'baidu', 'google', 'amap'
      region?: string; // e.g., 'china', 'global'
      accuracy?: number; // Expected accuracy in meters
      metadata?: Record<string, any>;
    }
  ): CoordinateSystemDetectionResult {
    const { longitude, latitude } = coordinate;
    const reasoning: string[] = [];
    // const alternatives: Array<{ system: CoordinateSystem; confidence: number; reasoning: string }> = [];

    // Check if coordinates are valid
    if (!CoordinateTransformer.isValidCoordinate(coordinate)) {
      return {
        detected: 'WGS84',
        confidence: 0,
        reasoning: ['Invalid coordinate values'],
        alternatives: []
      };
    }

    // Check if coordinates are in China region
    const isInChina = longitude >= 73 && longitude <= 135 && latitude >= 18 && latitude <= 54;
    
    if (isInChina) {
      reasoning.push('Coordinates are within China region');
      
      // Check context clues
      if (context?.source) {
        switch (context.source.toLowerCase()) {
          case 'baidu':
          case 'baidu_maps':
            return {
              detected: 'BD09',
              confidence: 0.9,
              reasoning: ['Source is Baidu Maps', 'Coordinates in China region'],
              alternatives: [
                { system: 'GCJ02', confidence: 0.1, reasoning: 'Alternative Chinese coordinate system' }
              ]
            };
          
          case 'google':
          case 'google_maps':
          case 'amap':
          case 'gaode':
            return {
              detected: 'GCJ02',
              confidence: 0.9,
              reasoning: ['Source is Google Maps China or Amap', 'Coordinates in China region'],
              alternatives: [
                { system: 'BD09', confidence: 0.1, reasoning: 'Alternative Chinese coordinate system' }
              ]
            };
        }
      }

      // Check coordinate characteristics
      const isLikelyGcj02 = this.isLikelyGcj02(coordinate);
      const isLikelyBd09 = this.isLikelyBd09(coordinate);

      if (isLikelyBd09 && !isLikelyGcj02) {
        return {
          detected: 'BD09',
          confidence: 0.7,
          reasoning: ['Coordinates in China region', 'Characteristics suggest BD-09'],
          alternatives: [
            { system: 'GCJ02', confidence: 0.3, reasoning: 'Alternative Chinese coordinate system' }
          ]
        };
      } else if (isLikelyGcj02) {
        return {
          detected: 'GCJ02',
          confidence: 0.7,
          reasoning: ['Coordinates in China region', 'Characteristics suggest GCJ-02'],
          alternatives: [
            { system: 'BD09', confidence: 0.3, reasoning: 'Alternative Chinese coordinate system' }
          ]
        };
      } else {
        // Default to GCJ-02 for China
        return {
          detected: 'GCJ02',
          confidence: 0.6,
          reasoning: ['Coordinates in China region', 'Default Chinese coordinate system'],
          alternatives: [
            { system: 'BD09', confidence: 0.4, reasoning: 'Alternative Chinese coordinate system' }
          ]
        };
      }
    } else {
      // Outside China, likely WGS84
      reasoning.push('Coordinates are outside China region');
      
      if (context?.source) {
        switch (context.source.toLowerCase()) {
          case 'gps':
          case 'garmin':
          case 'tomtom':
            return {
              detected: 'WGS84',
              confidence: 0.95,
              reasoning: ['Source is GPS device', 'Coordinates outside China region'],
              alternatives: []
            };
        }
      }

      return {
        detected: 'WGS84',
        confidence: 0.8,
        reasoning: ['Coordinates outside China region', 'Default global coordinate system'],
        alternatives: []
      };
    }
  }

  /**
   * Check if coordinates are likely GCJ-02
   */
  private static isLikelyGcj02(coordinate: Coordinate): boolean {
    // GCJ-02 coordinates have specific characteristics
    // This is a heuristic check based on typical GCJ-02 coordinate patterns
    // const { longitude, latitude } = coordinate;
    
    // Use the coordinates in the logic below
    // const lon = longitude;
    // const lat = latitude;
    
    // Check if coordinates fall within typical GCJ-02 ranges for major Chinese cities
    const majorCities = [
      { name: 'Beijing', lon: 116.4074, lat: 39.9042 },
      { name: 'Shanghai', lon: 121.4737, lat: 31.2304 },
      { name: 'Guangzhou', lon: 113.2644, lat: 23.1291 },
      { name: 'Shenzhen', lon: 114.0579, lat: 22.5431 }
    ];

    for (const city of majorCities) {
      const cityCoord: Coordinate = { longitude: city.lon, latitude: city.lat };
      const distance = CoordinateTransformer.calculateDistance(coordinate, cityCoord);
      if (distance < 50000) { // Within 50km of major city
        return true;
      }
    }

    return false;
  }

  /**
   * Check if coordinates are likely BD-09
   */
  private static isLikelyBd09(coordinate: Coordinate): boolean {
    // BD-09 coordinates are offset from GCJ-02
    // This is a simplified heuristic
    const { longitude, latitude } = coordinate;
    
    // BD-09 coordinates are typically offset by a small amount
    // This is a very basic check - in practice, you'd need more sophisticated detection
    return longitude >= 73 && longitude <= 135 && latitude >= 18 && latitude <= 54;
  }

  /**
   * Validate coordinate for specific coordinate system
   */
  static validate(
    coordinate: Coordinate,
    system: CoordinateSystem,
    context?: {
      expectedAccuracy?: number;
      region?: string;
    }
  ): CoordinateValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const suggestions: string[] = [];

    // Basic coordinate validation
    if (!CoordinateTransformer.isValidCoordinate(coordinate)) {
      errors.push('Invalid coordinate values');
      return { isValid: false, errors, warnings, suggestions };
    }

    const { longitude, latitude } = coordinate;

    // System-specific validation
    switch (system) {
      case 'WGS84':
        // WGS84 coordinates should be globally valid
        if (longitude < -180 || longitude > 180) {
          errors.push('Longitude must be between -180 and 180 degrees');
        }
        if (latitude < -90 || latitude > 90) {
          errors.push('Latitude must be between -90 and 90 degrees');
        }
        break;

      case 'GCJ02':
        // GCJ-02 is primarily used in China
        if (longitude < 73 || longitude > 135 || latitude < 18 || latitude > 54) {
          warnings.push('GCJ-02 coordinates are typically used in China region');
          suggestions.push('Consider using WGS84 for global coordinates');
        }
        break;

      case 'BD09':
        // BD-09 is primarily used in China
        if (longitude < 73 || longitude > 135 || latitude < 18 || latitude > 54) {
          warnings.push('BD-09 coordinates are typically used in China region');
          suggestions.push('Consider using WGS84 for global coordinates');
        }
        break;
    }

    // Accuracy validation
    if (context?.expectedAccuracy) {
      const precision = this.getCoordinatePrecision(coordinate);
      const expectedPrecision = this.getPrecisionFromAccuracy(context.expectedAccuracy);
      
      if (precision < expectedPrecision) {
        warnings.push(`Coordinate precision (${precision} decimal places) may be insufficient for expected accuracy (${context.expectedAccuracy}m)`);
        suggestions.push('Consider using higher precision coordinates');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      suggestions
    };
  }

  /**
   * Get coordinate precision (decimal places)
   */
  private static getCoordinatePrecision(coordinate: Coordinate): number {
    const lonStr = coordinate.longitude.toString();
    const latStr = coordinate.latitude.toString();
    
    const lonPrecision = lonStr.includes('.') ? lonStr.split('.')[1].length : 0;
    const latPrecision = latStr.includes('.') ? latStr.split('.')[1].length : 0;
    
    return Math.min(lonPrecision, latPrecision);
  }

  /**
   * Get required precision from accuracy requirement
   */
  private static getPrecisionFromAccuracy(accuracyMeters: number): number {
    // Approximate precision needed for given accuracy
    if (accuracyMeters <= 1) return 6;
    if (accuracyMeters <= 10) return 5;
    if (accuracyMeters <= 100) return 4;
    if (accuracyMeters <= 1000) return 3;
    return 2;
  }

  /**
   * Batch detect coordinate systems
   */
  static batchDetect(
    coordinates: Coordinate[],
    context?: {
      source?: string;
      region?: string;
      accuracy?: number;
    }
  ): Array<{
    index: number;
    coordinate: Coordinate;
    result: CoordinateSystemDetectionResult;
  }> {
    return coordinates.map((coordinate, index) => ({
      index,
      coordinate,
      result: this.detect(coordinate, context)
    }));
  }

  /**
   * Get coordinate system statistics for a dataset
   */
  static getDatasetStatistics(
    coordinates: Coordinate[],
    context?: {
      source?: string;
      region?: string;
    }
  ): {
    total: number;
    detected: Record<CoordinateSystem, number>;
    confidence: {
      average: number;
      distribution: Array<{ range: string; count: number }>;
    };
    recommendations: string[];
  } {
    const detections = this.batchDetect(coordinates, context);
    
    const detected: Record<CoordinateSystem, number> = {
      WGS84: 0,
      GCJ02: 0,
      BD09: 0
    };

    let totalConfidence = 0;
    const confidenceRanges = [
      { range: '0.0-0.2', count: 0 },
      { range: '0.2-0.4', count: 0 },
      { range: '0.4-0.6', count: 0 },
      { range: '0.6-0.8', count: 0 },
      { range: '0.8-1.0', count: 0 }
    ];

    detections.forEach(({ result }) => {
      detected[result.detected]++;
      totalConfidence += result.confidence;
      
      const confidence = result.confidence;
      if (confidence >= 0.8) confidenceRanges[4].count++;
      else if (confidence >= 0.6) confidenceRanges[3].count++;
      else if (confidence >= 0.4) confidenceRanges[2].count++;
      else if (confidence >= 0.2) confidenceRanges[1].count++;
      else confidenceRanges[0].count++;
    });

    const recommendations: string[] = [];
    
    // Generate recommendations based on results
    if (detected.GCJ02 > detected.WGS84 && detected.GCJ02 > detected.BD09) {
      recommendations.push('Dataset appears to use GCJ-02 coordinate system');
      recommendations.push('Consider transforming to WGS84 for global compatibility');
    } else if (detected.BD09 > detected.WGS84 && detected.BD09 > detected.GCJ02) {
      recommendations.push('Dataset appears to use BD-09 coordinate system');
      recommendations.push('Consider transforming to WGS84 for global compatibility');
    }

    const averageConfidence = coordinates.length > 0 ? totalConfidence / coordinates.length : 0;

    return {
      total: coordinates.length,
      detected,
      confidence: {
        average: averageConfidence,
        distribution: confidenceRanges
      },
      recommendations
    };
  }
}
