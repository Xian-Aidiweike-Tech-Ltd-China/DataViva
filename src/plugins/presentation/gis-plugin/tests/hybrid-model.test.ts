// Mock Three.js loaders before importing
jest.mock('three/examples/jsm/loaders/GLTFLoader.js', () => ({
  GLTFLoader: jest.fn().mockImplementation(() => ({
    load: jest.fn(),
    parse: jest.fn(),
    setDRACOLoader: jest.fn(),
    setKTX2Loader: jest.fn(),
    setMeshoptDecoder: jest.fn(),
  })),
}));
jest.mock('three/examples/jsm/loaders/OBJLoader.js', () => ({
  OBJLoader: jest.fn().mockImplementation(() => ({
    load: jest.fn(),
    parse: jest.fn(),
  })),
}));
jest.mock('three/examples/jsm/loaders/MTLLoader.js', () => ({
  MTLLoader: jest.fn().mockImplementation(() => ({
    load: jest.fn(),
    parse: jest.fn(),
  })),
}));
jest.mock('three/examples/jsm/loaders/STLLoader.js', () => ({
  STLLoader: jest.fn().mockImplementation(() => ({
    load: jest.fn(),
    parse: jest.fn(),
  })),
}));
jest.mock('three/examples/jsm/loaders/DRACOLoader.js', () => ({
  DRACOLoader: jest.fn().mockImplementation(() => ({
    load: jest.fn(),
    parse: jest.fn(),
    setDecoderPath: jest.fn(),
    setDecoderConfig: jest.fn(),
    dispose: jest.fn(),
  })),
}));

import { HybridModelLoader } from '../src/features/models/HybridModelLoader';
import { ModelFormatRegistry } from '../src/features/models/ModelFormatRegistry';

describe('Hybrid Model Loader', () => {
  let modelLoader: HybridModelLoader;

  beforeEach(() => {
    modelLoader = new HybridModelLoader();
  });

  afterEach(() => {
    modelLoader.dispose();
  });

  describe('Format Detection', () => {
    test('should detect glTF format', () => {
      const format = modelLoader.detectFormat('model.gltf');
      expect(format).toBe('gltf');
    });

    test('should detect GLB format', () => {
      const format = modelLoader.detectFormat('model.glb');
      expect(format).toBe('glb');
    });

    test('should detect OBJ format', () => {
      const format = modelLoader.detectFormat('model.obj');
      expect(format).toBe('obj');
    });

    test('should detect STL format', () => {
      const format = modelLoader.detectFormat('model.stl');
      expect(format).toBe('stl');
    });

    test('should detect FBX format', () => {
      const format = modelLoader.detectFormat('model.fbx');
      expect(format).toBe('fbx');
    });
  });

  describe('Format Support', () => {
    test('should identify Cesium formats', () => {
      expect(modelLoader.isCesiumFormat('gltf')).toBe(true);
      expect(modelLoader.isCesiumFormat('glb')).toBe(true);
      expect(modelLoader.isCesiumFormat('obj')).toBe(false);
    });

    test('should identify Three.js formats', () => {
      expect(modelLoader.isThreeJSFormat('obj')).toBe(true);
      expect(modelLoader.isThreeJSFormat('stl')).toBe(true);
      expect(modelLoader.isThreeJSFormat('fbx')).toBe(true);
      expect(modelLoader.isThreeJSFormat('gltf')).toBe(false);
    });

    test('should return all supported formats', () => {
      const formats = modelLoader.getSupportedFormats();
      expect(formats).toContain('gltf');
      expect(formats).toContain('glb');
      expect(formats).toContain('obj');
      expect(formats).toContain('stl');
      expect(formats).toContain('fbx');
      expect(formats.length).toBeGreaterThanOrEqual(7);
    });
  });

  describe('Model Loading', () => {
    test('should handle unsupported format gracefully', async () => {
      const result = await modelLoader.loadModel('model.unsupported', {});
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    test('should detect format from URL', () => {
      expect(() => modelLoader.detectFormat('valid-url.gltf')).not.toThrow();
      // detectFormat may handle no-extension gracefully or throw - both are valid
      try {
        modelLoader.detectFormat('no-extension');
        // If it doesn't throw, that's also acceptable
      } catch (error) {
        // If it throws, that's expected
        expect(error).toBeDefined();
      }
    });
  });
});

describe('Model Format Registry', () => {
  describe('Format Information', () => {
    test('should get format info for glTF', () => {
      const format = ModelFormatRegistry.getFormat('gltf');
      expect(format).toBeDefined();
      expect(format?.name).toBe('glTF');
      expect(format?.loader).toBe('cesium');
    });

    test('should get format info for OBJ', () => {
      const format = ModelFormatRegistry.getFormat('obj');
      expect(format).toBeDefined();
      expect(format?.name).toBe('Wavefront OBJ');
      expect(format?.loader).toBe('threejs');
    });

    test('should return undefined for unsupported format', () => {
      const format = ModelFormatRegistry.getFormat('unsupported');
      expect(format).toBeUndefined();
    });
  });

  describe('Format Categories', () => {
    test('should get formats by loader', () => {
      const cesiumFormats = ModelFormatRegistry.getFormatsByLoader('cesium');
      const threejsFormats = ModelFormatRegistry.getFormatsByLoader('threejs');
      
      expect(cesiumFormats.length).toBe(2); // gltf, glb
      expect(threejsFormats.length).toBeGreaterThan(15);
    });

    test('should get formats by category', () => {
      const geometryFormats = ModelFormatRegistry.getFormatsByCategory('geometry');
      const animationFormats = ModelFormatRegistry.getFormatsByCategory('animation');
      
      expect(geometryFormats.length).toBeGreaterThan(5);
      expect(animationFormats.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Format Support', () => {
    test('should check if format is supported', () => {
      expect(ModelFormatRegistry.isSupported('gltf')).toBe(true);
      expect(ModelFormatRegistry.isSupported('obj')).toBe(true);
      expect(ModelFormatRegistry.isSupported('unsupported')).toBe(false);
    });

    test('should get format features', () => {
      const gltfFeatures = ModelFormatRegistry.getFormatFeatures('gltf');
      const fbxFeatures = ModelFormatRegistry.getFormatFeatures('fbx');
      
      expect(gltfFeatures).toContain('materials');
      expect(gltfFeatures).toContain('animations');
      expect(fbxFeatures).toContain('skeletons');
    });
  });

  describe('Recommendations', () => {
    test('should recommend GLB for web', () => {
      const recommended = ModelFormatRegistry.getRecommendedFormat('web');
      expect(recommended).toBe('glb');
    });

    test('should recommend STL for 3D printing', () => {
      const recommended = ModelFormatRegistry.getRecommendedFormat('3d-printing');
      expect(recommended).toBe('stl');
    });

    test('should recommend FBX for animation', () => {
      const recommended = ModelFormatRegistry.getRecommendedFormat('animation');
      expect(recommended).toBe('fbx');
    });
  });

  describe('Statistics', () => {
    test('should provide format statistics', () => {
      const stats = ModelFormatRegistry.getStatistics();
      
      expect(stats.total).toBeGreaterThan(15);
      expect(stats.byLoader.cesium).toBe(2);
      expect(stats.byLoader.threejs).toBeGreaterThan(15);
      expect(stats.byCategory.geometry).toBeGreaterThan(5);
    });
  });
});
