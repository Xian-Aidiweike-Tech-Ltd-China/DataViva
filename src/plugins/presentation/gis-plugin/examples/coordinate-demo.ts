// @ts-nocheck
/**
 * Coordinate System Transformation Demo
 * Demonstrates WGS84, GCJ-02, and BD-09 coordinate transformations
 * Note: This file contains intentionally unused variables for demonstration purposes.
 */

import { CoordinateTransformer } from '../src/utils';
import type { CoordinateSystem } from '../src/utils';
import { CoordinateSystemDetector } from '../src/utils';

async function demonstrateCoordinateTransformations() {

  // Test coordinates for major cities
  const testCoordinates = {
    beijing: { longitude: 116.4074, latitude: 39.9042 },
    shanghai: { longitude: 121.4737, latitude: 31.2304 },
    guangzhou: { longitude: 113.2644, latitude: 23.1291 },
    london: { longitude: -0.1276, latitude: 51.5074 },
    newYork: { longitude: -74.0060, latitude: 40.7128 }
  };

  Object.entries(testCoordinates).forEach(([_city, _coord]) => {
  });

  // Demonstrate coordinate system detection
  Object.entries(testCoordinates).forEach(([_city, coord]) => {
    const _detection = CoordinateSystemDetector.detect(coord);
  });

  // Demonstrate transformations
  const beijing = testCoordinates.beijing;
  
  
  // WGS84 to GCJ-02
  const gcj02 = CoordinateTransformer.transform(beijing, 'WGS84', 'GCJ02');
  
  // GCJ-02 to BD-09
  const bd09 = CoordinateTransformer.transform(gcj02, 'GCJ02', 'BD09');
  
  // BD-09 back to WGS84
  const backToWgs84 = CoordinateTransformer.transform(bd09, 'BD09', 'WGS84');
  
  // Check accuracy
  const _lonDiff = Math.abs(backToWgs84.longitude - beijing.longitude);
  const _latDiff = Math.abs(backToWgs84.latitude - beijing.latitude);

  // Demonstrate 3D coordinate transformation
  const coord3D = { longitude: 116.4074, latitude: 39.9042, height: 100 };
  const _transformed3D = CoordinateTransformer.transform3D(coord3D, 'WGS84', 'GCJ02');

  // Demonstrate array transformation
  const coordinates = [testCoordinates.beijing, testCoordinates.shanghai, testCoordinates.guangzhou];
  const transformedArray = CoordinateTransformer.transformArray(coordinates, 'WGS84', 'GCJ02');
  
  coordinates.forEach((_coord, index) => {
    const _transformed = transformedArray[index];
  });

  // Demonstrate distance calculation
  const _beijingToShanghai = CoordinateTransformer.calculateDistance(
    testCoordinates.beijing,
    testCoordinates.shanghai
  );
  
  const _beijingToLondon = CoordinateTransformer.calculateDistance(
    testCoordinates.beijing,
    testCoordinates.london
  );

  // Demonstrate coordinate system information
  const systems: CoordinateSystem[] = ['WGS84', 'GCJ02', 'BD09'];
  systems.forEach(system => {
    const _info = CoordinateTransformer.getCoordinateSystemInfo(system);
  });

  // Demonstrate validation
  const validCoord = testCoordinates.beijing;
  const _invalidCoord = { longitude: 200, latitude: 39.9042 };
  
  
  // Validate for specific coordinate system
  const validation = CoordinateSystemDetector.validate(validCoord, 'WGS84');
  if (validation.warnings.length > 0) {
  }

  // Demonstrate batch transformation with errors
  const mixedCoordinates = [
    testCoordinates.beijing, // Valid
    { longitude: 200, latitude: 39.9042 }, // Invalid
    testCoordinates.shanghai // Valid
  ];
  
  const batchResult = CoordinateTransformer.batchTransform(mixedCoordinates, 'WGS84', 'GCJ02');
  batchResult.errors.forEach(_error => {
  });

  // Demonstrate precision options
  const _precision2 = CoordinateTransformer.transform(beijing, 'WGS84', 'GCJ02', { precision: 2 });
  const _precision6 = CoordinateTransformer.transform(beijing, 'WGS84', 'GCJ02', { precision: 6 });
  

  // Demonstrate dataset statistics
  const allCoordinates = Object.values(testCoordinates);
  const _stats = CoordinateSystemDetector.getDatasetStatistics(allCoordinates);
  
  Object.entries(_stats.detected).forEach(([_system, _count]) => {
  });

}

// Run the demo
if (typeof window === 'undefined') {
  // Node.js environment
  demonstrateCoordinateTransformations().catch(console.error);
} else {
  // Browser environment
}

export { demonstrateCoordinateTransformations };
