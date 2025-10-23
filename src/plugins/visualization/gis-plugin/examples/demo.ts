/**
 * Demo script showing how to use the hybrid model loader
 * This demonstrates the integration of CesiumJS and Three.js for 3D model support
 */

import { HybridModelLoader } from '../src/HybridModelLoader';
import { ModelFormatRegistry } from '../src/ModelFormatRegistry';

async function demonstrateHybridModelLoading() {
  console.log('🚀 GIS Plugin Hybrid Model Loading Demo');
  console.log('=====================================\n');

  // Initialize the hybrid model loader
  const modelLoader = new HybridModelLoader();
  
  console.log('📋 Supported Formats:');
  const supportedFormats = modelLoader.getSupportedFormats();
  console.log(`Total: ${supportedFormats.length} formats`);
  console.log('Formats:', supportedFormats.join(', '));
  console.log();

  // Show format information
  console.log('📊 Format Information:');
  const sampleFormats = ['gltf', 'glb', 'obj', 'stl', 'fbx', 'dae', 'ifc'];
  
  sampleFormats.forEach(ext => {
    const format = ModelFormatRegistry.getFormat(ext);
    if (format) {
      console.log(`  ${ext.toUpperCase()}: ${format.name} (${format.loader})`);
      console.log(`    Description: ${format.description}`);
      console.log(`    Features: ${format.features.join(', ')}`);
      console.log();
    }
  });

  // Demonstrate format detection
  console.log('🔍 Format Detection:');
  const testUrls = [
    'https://example.com/model.glb',
    'https://example.com/building.obj',
    'https://example.com/animation.fbx',
    'https://example.com/pointcloud.ply',
    'https://example.com/bim.ifc'
  ];

  testUrls.forEach(url => {
    try {
      const format = modelLoader.detectFormat(url);
      const isCesium = modelLoader.isCesiumFormat(format);
      const isThreeJS = modelLoader.isThreeJSFormat(format);
      const loader = isCesium ? 'Cesium' : isThreeJS ? 'Three.js' : 'Unknown';
      
      console.log(`  ${url} → ${format.toUpperCase()} (${loader})`);
    } catch (error) {
      console.log(`  ${url} → Error: ${error}`);
    }
  });
  console.log();

  // Show format categories
  console.log('📁 Format Categories:');
  const categories = ['geometry', 'animation', 'compressed', 'legacy', 'specialized'];
  
  categories.forEach(category => {
    const formats = ModelFormatRegistry.getFormatsByCategory(category as any);
    console.log(`  ${category}: ${formats.length} formats`);
    console.log(`    ${formats.map(f => f.extension).join(', ')}`);
  });
  console.log();

  // Show recommendations
  console.log('💡 Format Recommendations:');
  const useCases = ['web', 'mobile', '3d-printing', 'animation', 'bim'];
  
  useCases.forEach(useCase => {
    const recommended = ModelFormatRegistry.getRecommendedFormat(useCase as any);
    console.log(`  ${useCase}: ${recommended.toUpperCase()}`);
  });
  console.log();

  // Demonstrate model loading (simulated)
  console.log('🔄 Model Loading Simulation:');
  const testModels = [
    { url: 'model.glb', scale: 1.0 },
    { url: 'building.obj', scale: 2.0 },
    { url: 'animation.fbx', scale: 0.5 }
  ];

  for (const model of testModels) {
    console.log(`  Loading ${model.url}...`);
    
    try {
      // In a real scenario, this would load the actual model
      const format = modelLoader.detectFormat(model.url);
      const isCesium = modelLoader.isCesiumFormat(format);
      
      console.log(`    Format: ${format.toUpperCase()}`);
      console.log(`    Loader: ${isCesium ? 'Cesium (native)' : 'Three.js (converted)'}`);
      console.log(`    Scale: ${model.scale}`);
      console.log(`    Status: ✅ Ready for rendering`);
    } catch (error) {
      console.log(`    Status: ❌ Error: ${error}`);
    }
    console.log();
  }

  // Show statistics
  console.log('📈 Statistics:');
  const stats = ModelFormatRegistry.getStatistics();
  console.log(`  Total formats: ${stats.total}`);
  console.log(`  Cesium formats: ${stats.byLoader.cesium}`);
  console.log(`  Three.js formats: ${stats.byLoader.threejs}`);
  console.log(`  Categories: ${Object.keys(stats.byCategory).length}`);
  console.log();

  // Cleanup
  modelLoader.dispose();
  console.log('🧹 Cleanup completed');
  console.log('✅ Demo finished successfully!');
}

// Run the demo
if (typeof window === 'undefined') {
  // Node.js environment
  demonstrateHybridModelLoading().catch(console.error);
} else {
  // Browser environment
  console.log('Run this demo in Node.js to see the full output');
}

export { demonstrateHybridModelLoading };
