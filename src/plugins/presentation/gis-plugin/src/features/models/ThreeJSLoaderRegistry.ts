import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { ColladaLoader } from 'three/examples/jsm/loaders/ColladaLoader.js';
import { PLYLoader } from 'three/examples/jsm/loaders/PLYLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

export class ThreeJSLoaderRegistry {
  private loaders: Map<string, any> = new Map();
  private loaderClasses: Map<string, Promise<any>> = new Map();
  private dracoLoader!: DRACOLoader;

  constructor() {
    this.initializeLoaders();
  }

  getLoader(format: string): any | undefined {
    return this.loaders.get(format);
  }

  hasLoader(format: string): boolean {
    return this.loaders.has(format);
  }

  private initializeLoaders(): void {
    // Initialize DRACO loader for compressed models
    this.dracoLoader = new DRACOLoader();
    this.dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');

    // Initialize Three.js loaders for all supported formats
    // Core formats (confirmed to work in Three.js 0.155+)
    this.loaders.set('gltf', new GLTFLoader());
    this.loaders.set('glb', new GLTFLoader());
    this.loaders.set('obj', new OBJLoader());
    this.loaders.set('stl', new STLLoader());
    this.loaders.set('fbx', new FBXLoader());
    this.loaders.set('dae', new ColladaLoader());
    this.loaders.set('ply', new PLYLoader());

    // Conditionally available loaders will be loaded lazily when needed
    // This avoids blocking initialization and only loads what's actually used

    // Configure GLTF loader with DRACO support
    const gltfLoader = this.loaders.get('gltf');
    const glbLoader = this.loaders.get('glb');
    if (gltfLoader) gltfLoader.setDRACOLoader(this.dracoLoader);
    if (glbLoader) glbLoader.setDRACOLoader(this.dracoLoader);
  }

  /**
   * Lazy load a loader class for a specific format
   */
  async getOrLoadConditionalLoader(format: string): Promise<any> {
    if (this.loaders.has(format)) {
      return this.loaders.get(format);
    }

    if (this.loaderClasses.has(format)) {
      const LoaderClass = await this.loaderClasses.get(format);
      if (LoaderClass) {
        const loader = new LoaderClass();
        this.loaders.set(format, loader);
        return loader;
      }
    }

    const loaderMap: Record<string, string> = {
      '3ds': 'three/examples/jsm/loaders/TDSLoader.js',
      'wrl': 'three/examples/jsm/loaders/VRMLLoader.js',
      'bvh': 'three/examples/jsm/loaders/BVHLoader.js',
      'prwm': 'three/examples/jsm/loaders/PRWMLoader.js',
      'md2': 'three/examples/jsm/loaders/MD2Loader.js',
      'pdb': 'three/examples/jsm/loaders/PDBLoader.js',
      'amf': 'three/examples/jsm/loaders/AMFLoader.js',
      'kmz': 'three/examples/jsm/loaders/KMZLoader.js',
      'ldr': 'three/examples/jsm/loaders/LDrawLoader.js',
      'dat': 'three/examples/jsm/loaders/LDrawLoader.js',
      'nrrd': 'three/examples/jsm/loaders/NRRDLoader.js',
      'svg': 'three/examples/jsm/loaders/SVGLoader.js'
    };

    const loaderPath = loaderMap[format];
    if (!loaderPath) {
      throw new Error(`No loader path configured for format: ${format}`);
    }

    const loaderPromise = (async () => {
      try {
        // @vite-ignore - Dynamic import for optional loaders that may not exist
        const module = await import(/* @vite-ignore */ loaderPath);
        const loaderNames: Record<string, string> = {
          '3ds': 'TDSLoader',
          'wrl': 'VRMLLoader',
          'bvh': 'BVHLoader',
          'prwm': 'PRWMLoader',
          'md2': 'MD2Loader',
          'pdb': 'PDBLoader',
          'amf': 'AMFLoader',
          'kmz': 'KMZLoader',
          'ldr': 'LDrawLoader',
          'dat': 'LDrawLoader',
          'nrrd': 'NRRDLoader',
          'svg': 'SVGLoader'
        };
        const loaderName = loaderNames[format];
        const LoaderClass = module[loaderName] || module.default || module[Object.keys(module)[0]];
        return LoaderClass;
      } catch (e) {
        console.warn(`[HybridModelLoader] Failed to load loader for ${format}:`, e);
        return null;
      }
    })();

    this.loaderClasses.set(format, loaderPromise);
    const LoaderClass = await loaderPromise;

    if (!LoaderClass) {
      throw new Error(`Loader for format ${format} is not available`);
    }

    const loader = new LoaderClass();
    this.loaders.set(format, loader);
    console.log(`[HybridModelLoader] Lazy-loaded and initialized loader for ${format}`);
    return loader;
  }

  dispose(): void {
    this.dracoLoader.dispose();
    this.loaders.clear();
    this.loaderClasses.clear();
  }
}
