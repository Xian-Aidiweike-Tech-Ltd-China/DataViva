/**
 * Coordinate System Transformation Demo
 * Demonstrates WGS84, GCJ-02, and BD-09 coordinate transformations
 */

import { CoordinateTransformer } from '../src/utils';
import type { CoordinateSystem } from '../src/utils';
import { CoordinateSystemDetector } from '../src/utils';

async function demonstrateCoordinateTransformations() {
  console.log('🌍 Coordinate System Transformation Demo');
  console.log('=====================================\n');

  // Test coordinates for major cities
  const testCoordinates = {
    beijing: { longitude: 116.4074, latitude: 39.9042 },
    shanghai: { longitude: 121.4737, latitude: 31.2304 },
    guangzhou: { longitude: 113.2644, latitude: 23.1291 },
    london: { longitude: -0.1276, latitude: 51.5074 },
    newYork: { longitude: -74.0060, latitude: 40.7128 }
  };

  console.log('📍 Test Coordinates:');
  Object.entries(testCoordinates).forEach(([city, coord]) => {
    console.log(`  ${city}: ${coord.longitude}, ${coord.latitude}`);
  });
  console.log();

  // Demonstrate coordinate system detection
  console.log('🔍 Coordinate System Detection:');
  Object.entries(testCoordinates).forEach(([city, coord]) => {
    const detection = CoordinateSystemDetector.detect(coord);
    console.log(`  ${city}: ${detection.detected} (confidence: ${detection.confidence.toFixed(2)})`);
    console.log(`    Reasoning: ${detection.reasoning.join(', ')}`);
  });
  console.log();

  // Demonstrate transformations
  console.log('🔄 Coordinate Transformations:');
  const beijing = testCoordinates.beijing;
  
  console.log('Beijing coordinates transformations:');
  console.log(`  Original (WGS84): ${beijing.longitude}, ${beijing.latitude}`);
  
  // WGS84 to GCJ-02
  const gcj02 = CoordinateTransformer.transform(beijing, 'WGS84', 'GCJ02');
  console.log(`  GCJ-02: ${gcj02.longitude.toFixed(6)}, ${gcj02.latitude.toFixed(6)}`);
  
  // GCJ-02 to BD-09
  const bd09 = CoordinateTransformer.transform(gcj02, 'GCJ02', 'BD09');
  console.log(`  BD-09: ${bd09.longitude.toFixed(6)}, ${bd09.latitude.toFixed(6)}`);
  
  // BD-09 back to WGS84
  const backToWgs84 = CoordinateTransformer.transform(bd09, 'BD09', 'WGS84');
  console.log(`  Back to WGS84: ${backToWgs84.longitude.toFixed(6)}, ${backToWgs84.latitude.toFixed(6)}`);
  
  // Check accuracy
  const lonDiff = Math.abs(backToWgs84.longitude - beijing.longitude);
  const latDiff = Math.abs(backToWgs84.latitude - beijing.latitude);
  console.log(`  Round-trip accuracy: lon diff=${lonDiff.toFixed(6)}, lat diff=${latDiff.toFixed(6)}`);
  console.log();

  // Demonstrate 3D coordinate transformation
  console.log('📐 3D Coordinate Transformation:');
  const coord3D = { longitude: 116.4074, latitude: 39.9042, height: 100 };
  const transformed3D = CoordinateTransformer.transform3D(coord3D, 'WGS84', 'GCJ02');
  console.log(`  Original: ${coord3D.longitude}, ${coord3D.latitude}, height: ${coord3D.height}`);
  console.log(`  Transformed: ${transformed3D.longitude.toFixed(6)}, ${transformed3D.latitude.toFixed(6)}, height: ${transformed3D.height}`);
  console.log();

  // Demonstrate array transformation
  console.log('📊 Array Transformation:');
  const coordinates = [testCoordinates.beijing, testCoordinates.shanghai, testCoordinates.guangzhou];
  const transformedArray = CoordinateTransformer.transformArray(coordinates, 'WGS84', 'GCJ02');
  
  coordinates.forEach((coord, index) => {
    const transformed = transformedArray[index];
    console.log(`  Point ${index + 1}: ${coord.longitude}, ${coord.latitude} -> ${transformed.longitude.toFixed(6)}, ${transformed.latitude.toFixed(6)}`);
  });
  console.log();

  // Demonstrate distance calculation
  console.log('📏 Distance Calculation:');
  const beijingToShanghai = CoordinateTransformer.calculateDistance(
    testCoordinates.beijing,
    testCoordinates.shanghai
  );
  console.log(`  Beijing to Shanghai: ${(beijingToShanghai / 1000).toFixed(2)} km`);
  
  const beijingToLondon = CoordinateTransformer.calculateDistance(
    testCoordinates.beijing,
    testCoordinates.london
  );
  console.log(`  Beijing to London: ${(beijingToLondon / 1000).toFixed(2)} km`);
  console.log();

  // Demonstrate coordinate system information
  console.log('ℹ️ Coordinate System Information:');
  const systems: CoordinateSystem[] = ['WGS84', 'GCJ02', 'BD09'];
  systems.forEach(system => {
    const info = CoordinateTransformer.getCoordinateSystemInfo(system);
    console.log(`  ${info.name}:`);
    console.log(`    Description: ${info.description}`);
    console.log(`    Region: ${info.region}`);
    console.log(`    Accuracy: ${info.accuracy}`);
    console.log(`    Usage: ${info.usage.join(', ')}`);
  });
  console.log();

  // Demonstrate validation
  console.log('✅ Coordinate Validation:');
  const validCoord = testCoordinates.beijing;
  const invalidCoord = { longitude: 200, latitude: 39.9042 };
  
  console.log(`  Valid coordinate (${validCoord.longitude}, ${validCoord.latitude}): ${CoordinateTransformer.isValidCoordinate(validCoord)}`);
  console.log(`  Invalid coordinate (${invalidCoord.longitude}, ${invalidCoord.latitude}): ${CoordinateTransformer.isValidCoordinate(invalidCoord)}`);
  
  // Validate for specific coordinate system
  const validation = CoordinateSystemDetector.validate(validCoord, 'WGS84');
  console.log(`  WGS84 validation: ${validation.isValid ? 'Valid' : 'Invalid'}`);
  if (validation.warnings.length > 0) {
    console.log(`    Warnings: ${validation.warnings.join(', ')}`);
  }
  console.log();

  // Demonstrate batch transformation with errors
  console.log('🔄 Batch Transformation with Error Handling:');
  const mixedCoordinates = [
    testCoordinates.beijing, // Valid
    { longitude: 200, latitude: 39.9042 }, // Invalid
    testCoordinates.shanghai // Valid
  ];
  
  const batchResult = CoordinateTransformer.batchTransform(mixedCoordinates, 'WGS84', 'GCJ02');
  console.log(`  Successful transformations: ${batchResult.success.length}`);
  console.log(`  Errors: ${batchResult.errors.length}`);
  batchResult.errors.forEach(error => {
    console.log(`    Index ${error.index}: ${error.error}`);
  });
  console.log();

  // Demonstrate precision options
  console.log('🎯 Precision Options:');
  const precision2 = CoordinateTransformer.transform(beijing, 'WGS84', 'GCJ02', { precision: 2 });
  const precision6 = CoordinateTransformer.transform(beijing, 'WGS84', 'GCJ02', { precision: 6 });
  
  console.log(`  Precision 2: ${precision2.longitude}, ${precision2.latitude}`);
  console.log(`  Precision 6: ${precision6.longitude}, ${precision6.latitude}`);
  console.log();

  // Demonstrate dataset statistics
  console.log('📈 Dataset Statistics:');
  const allCoordinates = Object.values(testCoordinates);
  const stats = CoordinateSystemDetector.getDatasetStatistics(allCoordinates);
  
  console.log(`  Total coordinates: ${stats.total}`);
  console.log(`  Detected systems:`);
  Object.entries(stats.detected).forEach(([system, count]) => {
    console.log(`    ${system}: ${count}`);
  });
  console.log(`  Average confidence: ${stats.confidence.average.toFixed(2)}`);
  console.log(`  Recommendations: ${stats.recommendations.join(', ')}`);
  console.log();

  console.log('✅ Demo completed successfully!');
  console.log('\nKey Takeaways:');
  console.log('- WGS84 is the global standard used by GPS');
  console.log('- GCJ-02 is used by Chinese mapping services (Google Maps China, Amap)');
  console.log('- BD-09 is used by Baidu Maps');
  console.log('- Transformations maintain high accuracy for round-trip conversions');
  console.log('- The plugin automatically handles coordinate system transformations');
}

// Run the demo
if (typeof window === 'undefined') {
  // Node.js environment
  demonstrateCoordinateTransformations().catch(console.error);
} else {
  // Browser environment
  console.log('Run this demo in Node.js to see the full output');
}

export { demonstrateCoordinateTransformations };
