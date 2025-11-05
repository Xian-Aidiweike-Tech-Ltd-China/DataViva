/**
 * Demo script showing how to use the hybrid model loader
 * This demonstrates the integration of CesiumJS and Three.js for 3D model support
 */

import { HybridModelLoader } from '../src/HybridModelLoader';
import { ModelFormatRegistry } from '../src/ModelFormatRegistry';

async function demonstrateHybridModelLoading() {

  // Initialize the hybrid model loader
  const modelLoader = new HybridModelLoader();
  
  const supportedFormats = modelLoader.getSupportedFormats();

  // Show format information
  const sampleFormats = ['gltf', 'glb', 'obj', 'stl', 'fbx', 'dae', 'ifc'];
  
  sampleFormats.forEach(ext => {
    const format = ModelFormatRegistry.getFormat(ext);
    if (format) {
    }
  });

  // Demonstrate format detection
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
      
    } catch (error) {
    }
  });

  // Show format categories
  const categories = ['geometry', 'animation', 'compressed', 'legacy', 'specialized'];
  
  categories.forEach(category => {
    const formats = ModelFormatRegistry.getFormatsByCategory(category as any);
  });

  // Show recommendations
  const useCases = ['web', 'mobile', '3d-printing', 'animation', 'bim'];
  
  useCases.forEach(useCase => {
    const recommended = ModelFormatRegistry.getRecommendedFormat(useCase as any);
  });

  // Demonstrate model loading (simulated)
  const testModels = [
    { url: 'model.glb', scale: 1.0 },
    { url: 'building.obj', scale: 2.0 },
    { url: 'animation.fbx', scale: 0.5 }
  ];

  for (const model of testModels) {
    
    try {
      // In a real scenario, this would load the actual model
      const format = modelLoader.detectFormat(model.url);
      const isCesium = modelLoader.isCesiumFormat(format);
      
    } catch (error) {
    }
  }

  // Show statistics
  const stats = ModelFormatRegistry.getStatistics();

  // Cleanup
  modelLoader.dispose();
}

// Run the demo
if (typeof window === 'undefined') {
  // Node.js environment
  demonstrateHybridModelLoading().catch(console.error);
} else {
  // Browser environment
}

export { demonstrateHybridModelLoading };
