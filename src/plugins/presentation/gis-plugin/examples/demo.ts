// @ts-nocheck
/**
 * Demo script showing how to use the hybrid model loader
 * This demonstrates the integration of CesiumJS and Three.js for 3D model support
 * 
 * Note: This file contains intentionally unused variables for demonstration purposes.
 */

import { HybridModelLoader } from '../src/features/models/HybridModelLoader';
import { ModelFormatRegistry } from '../src/features/models/ModelFormatRegistry';

async function demonstrateHybridModelLoading() {

  // Initialize the hybrid model loader
  const modelLoader = new HybridModelLoader();
  
  const _supportedFormats = modelLoader.getSupportedFormats();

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
      const _isCesium = modelLoader.isCesiumFormat(format);
      const _isThreeJS = modelLoader.isThreeJSFormat(format);
      const _loader = _isCesium ? 'Cesium' : _isThreeJS ? 'Three.js' : 'Unknown';
      
    } catch (error) {
    }
  });

  // Show format categories
  const categories = ['geometry', 'animation', 'compressed', 'legacy', 'specialized'];
  
  categories.forEach(category => {
    const _formats = ModelFormatRegistry.getFormatsByCategory(category as any);
  });

  // Show recommendations
  const useCases = ['web', 'mobile', '3d-printing', 'animation', 'bim'];
  
  useCases.forEach(useCase => {
    const _recommended = ModelFormatRegistry.getRecommendedFormat(useCase as any);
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
      const _isCesium = modelLoader.isCesiumFormat(format);
      
    } catch (error) {
    }
  }

  // Show statistics
  const _stats = ModelFormatRegistry.getStatistics();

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
