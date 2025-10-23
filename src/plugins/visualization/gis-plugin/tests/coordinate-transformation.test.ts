import { CoordinateTransformer } from '../src/utils';
import type { CoordinateSystem } from '../src/utils';
import { CoordinateSystemDetector } from '../src/utils';

describe('Coordinate Transformer', () => {
  // Test coordinates for Beijing (known coordinates in different systems)
  const beijingWGS84 = { longitude: 116.4074, latitude: 39.9042 };
  const beijingGCJ02 = { longitude: 116.4134, latitude: 39.9102 }; // Approximate
  const beijingBD09 = { longitude: 116.4200, latitude: 39.9160 }; // Approximate

  describe('Basic Transformations', () => {
    test('should transform WGS84 to GCJ-02', () => {
      const result = CoordinateTransformer.transform(beijingWGS84, 'WGS84', 'GCJ02');
      
      expect(result).toBeDefined();
      expect(typeof result.longitude).toBe('number');
      expect(typeof result.latitude).toBe('number');
      expect(result.longitude).not.toBe(beijingWGS84.longitude);
      expect(result.latitude).not.toBe(beijingWGS84.latitude);
    });

    test('should transform GCJ-02 to WGS84', () => {
      const result = CoordinateTransformer.transform(beijingGCJ02, 'GCJ02', 'WGS84');
      
      expect(result).toBeDefined();
      expect(typeof result.longitude).toBe('number');
      expect(typeof result.latitude).toBe('number');
    });

    test('should transform WGS84 to BD-09', () => {
      const result = CoordinateTransformer.transform(beijingWGS84, 'WGS84', 'BD09');
      
      expect(result).toBeDefined();
      expect(typeof result.longitude).toBe('number');
      expect(typeof result.latitude).toBe('number');
    });

    test('should transform BD-09 to WGS84', () => {
      const result = CoordinateTransformer.transform(beijingBD09, 'BD09', 'WGS84');
      
      expect(result).toBeDefined();
      expect(typeof result.longitude).toBe('number');
      expect(typeof result.latitude).toBe('number');
    });

    test('should transform GCJ-02 to BD-09', () => {
      const result = CoordinateTransformer.transform(beijingGCJ02, 'GCJ02', 'BD09');
      
      expect(result).toBeDefined();
      expect(typeof result.longitude).toBe('number');
      expect(typeof result.latitude).toBe('number');
    });

    test('should transform BD-09 to GCJ-02', () => {
      const result = CoordinateTransformer.transform(beijingBD09, 'BD09', 'GCJ02');
      
      expect(result).toBeDefined();
      expect(typeof result.longitude).toBe('number');
      expect(typeof result.latitude).toBe('number');
    });
  });

  describe('Round-trip Transformations', () => {
    test('should maintain accuracy in round-trip WGS84 -> GCJ-02 -> WGS84', () => {
      const transformed = CoordinateTransformer.transform(beijingWGS84, 'WGS84', 'GCJ02');
      const backTransformed = CoordinateTransformer.transform(transformed, 'GCJ02', 'WGS84');
      
      // Allow for small precision differences
      expect(Math.abs(backTransformed.longitude - beijingWGS84.longitude)).toBeLessThan(0.01);
      expect(Math.abs(backTransformed.latitude - beijingWGS84.latitude)).toBeLessThan(0.01);
    });

    test('should maintain accuracy in round-trip WGS84 -> BD-09 -> WGS84', () => {
      const transformed = CoordinateTransformer.transform(beijingWGS84, 'WGS84', 'BD09');
      const backTransformed = CoordinateTransformer.transform(transformed, 'BD09', 'WGS84');
      
      // Allow for small precision differences
      expect(Math.abs(backTransformed.longitude - beijingWGS84.longitude)).toBeLessThan(0.01);
      expect(Math.abs(backTransformed.latitude - beijingWGS84.latitude)).toBeLessThan(0.01);
    });
  });

  describe('3D Coordinate Transformations', () => {
    test('should preserve height in 3D transformations', () => {
      const coord3D = { longitude: 116.4074, latitude: 39.9042, height: 100 };
      const result = CoordinateTransformer.transform3D(coord3D, 'WGS84', 'GCJ02');
      
      expect(result.height).toBe(100);
      expect(result.longitude).not.toBe(coord3D.longitude);
      expect(result.latitude).not.toBe(coord3D.latitude);
    });
  });

  describe('Array Transformations', () => {
    test('should transform array of coordinates', () => {
      const coordinates = [
        { longitude: 116.4074, latitude: 39.9042 },
        { longitude: 121.4737, latitude: 31.2304 },
        { longitude: 113.2644, latitude: 23.1291 }
      ];
      
      const result = CoordinateTransformer.transformArray(coordinates, 'WGS84', 'GCJ02');
      
      expect(result).toHaveLength(3);
      result.forEach((coord, index) => {
        expect(coord.longitude).not.toBe(coordinates[index].longitude);
        expect(coord.latitude).not.toBe(coordinates[index].latitude);
      });
    });
  });

  describe('Validation', () => {
    test('should validate valid coordinates', () => {
      expect(CoordinateTransformer.isValidCoordinate(beijingWGS84)).toBe(true);
      expect(CoordinateTransformer.isValidCoordinate({ longitude: 0, latitude: 0 })).toBe(true);
      expect(CoordinateTransformer.isValidCoordinate({ longitude: 180, latitude: 90 })).toBe(true);
    });

    test('should reject invalid coordinates', () => {
      expect(CoordinateTransformer.isValidCoordinate({ longitude: 200, latitude: 39.9042 })).toBe(false);
      expect(CoordinateTransformer.isValidCoordinate({ longitude: 116.4074, latitude: 100 })).toBe(false);
      expect(CoordinateTransformer.isValidCoordinate({ longitude: NaN, latitude: 39.9042 })).toBe(false);
      expect(CoordinateTransformer.isValidCoordinate({ longitude: 116.4074, latitude: Infinity })).toBe(false);
    });
  });

  describe('Distance Calculation', () => {
    test('should calculate distance between coordinates', () => {
      const coord1 = { longitude: 116.4074, latitude: 39.9042 }; // Beijing
      const coord2 = { longitude: 121.4737, latitude: 31.2304 }; // Shanghai
      
      const distance = CoordinateTransformer.calculateDistance(coord1, coord2);
      
      expect(distance).toBeGreaterThan(0);
      expect(distance).toBeLessThan(2000000); // Should be less than 2000km
    });
  });

  describe('Coordinate System Information', () => {
    test('should provide coordinate system information', () => {
      const wgs84Info = CoordinateTransformer.getCoordinateSystemInfo('WGS84');
      const gcj02Info = CoordinateTransformer.getCoordinateSystemInfo('GCJ02');
      const bd09Info = CoordinateTransformer.getCoordinateSystemInfo('BD09');
      
      expect(wgs84Info.name).toBe('WGS84');
      expect(gcj02Info.name).toBe('GCJ-02');
      expect(bd09Info.name).toBe('BD-09');
      
      expect(wgs84Info.region).toBe('Global');
      expect(gcj02Info.region).toBe('China');
      expect(bd09Info.region).toBe('China');
    });
  });

  describe('Batch Transformations', () => {
    test('should handle batch transformations with errors', () => {
      const coordinates = [
        { longitude: 116.4074, latitude: 39.9042 }, // Valid
        { longitude: 200, latitude: 39.9042 }, // Invalid
        { longitude: 121.4737, latitude: 31.2304 } // Valid
      ];
      
      const result = CoordinateTransformer.batchTransform(coordinates, 'WGS84', 'GCJ02');
      
      expect(result.success).toHaveLength(2);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].index).toBe(1);
    });
  });

  describe('Precision Options', () => {
    test('should respect precision options', () => {
      const result = CoordinateTransformer.transform(
        beijingWGS84, 
        'WGS84', 
        'GCJ02', 
        { precision: 2 }
      );
      
      const lonStr = result.longitude.toString();
      const latStr = result.latitude.toString();
      
      expect(lonStr.split('.')[1]?.length || 0).toBeLessThanOrEqual(2);
      expect(latStr.split('.')[1]?.length || 0).toBeLessThanOrEqual(2);
    });
  });
});

describe('Coordinate System Detector', () => {
  const beijingCoord = { longitude: 116.4074, latitude: 39.9042 };
  const londonCoord = { longitude: -0.1276, latitude: 51.5074 };

  describe('Detection', () => {
    test('should detect WGS84 for coordinates outside China', () => {
      const result = CoordinateSystemDetector.detect(londonCoord);
      
      expect(result.detected).toBe('WGS84');
      expect(result.confidence).toBeGreaterThan(0.5);
      expect(result.reasoning).toContain('Coordinates are outside China region');
    });

    test('should detect GCJ-02 for coordinates in China', () => {
      const result = CoordinateSystemDetector.detect(beijingCoord);
      
      expect(['GCJ02', 'BD09']).toContain(result.detected);
      expect(result.confidence).toBeGreaterThan(0.5);
      expect(result.reasoning).toContain('Coordinates are within China region');
    });

    test('should detect BD-09 with Baidu context', () => {
      const result = CoordinateSystemDetector.detect(beijingCoord, { source: 'baidu' });
      
      expect(result.detected).toBe('BD09');
      expect(result.confidence).toBeGreaterThan(0.8);
      expect(result.reasoning).toContain('Source is Baidu Maps');
    });

    test('should detect GCJ-02 with Google context', () => {
      const result = CoordinateSystemDetector.detect(beijingCoord, { source: 'google' });
      
      expect(result.detected).toBe('GCJ02');
      expect(result.confidence).toBeGreaterThan(0.8);
      expect(result.reasoning).toContain('Source is Google Maps China or Amap');
    });

    test('should detect WGS84 with GPS context', () => {
      const result = CoordinateSystemDetector.detect(londonCoord, { source: 'gps' });
      
      expect(result.detected).toBe('WGS84');
      expect(result.confidence).toBeGreaterThan(0.9);
      expect(result.reasoning).toContain('Source is GPS device');
    });
  });

  describe('Validation', () => {
    test('should validate WGS84 coordinates', () => {
      const result = CoordinateSystemDetector.validate(beijingCoord, 'WGS84');
      
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should warn about GCJ-02 coordinates outside China', () => {
      const result = CoordinateSystemDetector.validate(londonCoord, 'GCJ02');
      
      expect(result.isValid).toBe(true);
      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.warnings[0]).toContain('GCJ-02 coordinates are typically used in China region');
    });

    test('should warn about BD-09 coordinates outside China', () => {
      const result = CoordinateSystemDetector.validate(londonCoord, 'BD09');
      
      expect(result.isValid).toBe(true);
      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.warnings[0]).toContain('BD-09 coordinates are typically used in China region');
    });

    test('should validate coordinate precision', () => {
      const lowPrecisionCoord = { longitude: 116.4, latitude: 39.9 };
      const result = CoordinateSystemDetector.validate(
        lowPrecisionCoord, 
        'WGS84', 
        { expectedAccuracy: 1 }
      );
      
      expect(result.isValid).toBe(true);
      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.warnings[0]).toContain('precision');
    });
  });

  describe('Batch Detection', () => {
    test('should detect coordinate systems for array of coordinates', () => {
      const coordinates = [beijingCoord, londonCoord];
      const results = CoordinateSystemDetector.batchDetect(coordinates);
      
      expect(results).toHaveLength(2);
      expect(results[0].result.detected).toBeDefined();
      expect(results[1].result.detected).toBeDefined();
    });
  });

  describe('Dataset Statistics', () => {
    test('should provide dataset statistics', () => {
      const coordinates = [
        beijingCoord,
        { longitude: 121.4737, latitude: 31.2304 }, // Shanghai
        londonCoord
      ];
      
      const stats = CoordinateSystemDetector.getDatasetStatistics(coordinates);
      
      expect(stats.total).toBe(3);
      expect(stats.detected.WGS84).toBeGreaterThan(0);
      expect(stats.detected.GCJ02).toBeGreaterThan(0);
      expect(stats.confidence.average).toBeGreaterThan(0);
      expect(stats.confidence.distribution).toHaveLength(5);
    });
  });
});
