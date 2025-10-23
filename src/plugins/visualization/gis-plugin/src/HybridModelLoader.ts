import * as THREE from 'three';
import type * as Cesium from 'cesium';

// Import Three.js loaders
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { ColladaLoader } from 'three/examples/jsm/loaders/ColladaLoader.js';
import { PLYLoader } from 'three/examples/jsm/loaders/PLYLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

export interface ModelLoadResult {
  success: boolean;
  model?: any;
  error?: string;
  format: string;
  boundingBox?: THREE.Box3;
  center?: THREE.Vector3;
}

export interface ModelLoadOptions {
  scale?: number;
  position?: { x: number; y: number; z: number };
  rotation?: { x: number; y: number; z: number };
  material?: THREE.Material;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

export class HybridModelLoader {
  private cesium: typeof Cesium | null = null;
  private loaders: Map<string, any> = new Map();
  private dracoLoader!: DRACOLoader;

  // Supported formats
  private cesiumFormats = ['gltf', 'glb'];
  private threejsFormats = [
    'obj', 'stl', 'fbx', 'dae', 'ply', '3ds', 'awd', 'bvh', 'gcode', 
    'md2', 'pmd', 'pmx', 'pdb', 'prwm', 'sea', 'wrl', 'x3d'
  ];

  constructor(cesium?: typeof Cesium) {
    this.cesium = cesium || null;
    this.initializeLoaders();
  }

  private initializeLoaders(): void {
    // Initialize DRACO loader for compressed models
    this.dracoLoader = new DRACOLoader();
    this.dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');

    // Initialize Three.js loaders
    this.loaders.set('gltf', new GLTFLoader());
    this.loaders.set('glb', new GLTFLoader());
    this.loaders.set('obj', new OBJLoader());
    this.loaders.set('stl', new STLLoader());
    this.loaders.set('fbx', new FBXLoader());
    this.loaders.set('dae', new ColladaLoader());
    this.loaders.set('ply', new PLYLoader());

    // Configure GLTF loader with DRACO support
    const gltfLoader = this.loaders.get('gltf');
    const glbLoader = this.loaders.get('glb');
    if (gltfLoader) gltfLoader.setDRACOLoader(this.dracoLoader);
    if (glbLoader) glbLoader.setDRACOLoader(this.dracoLoader);
  }

  /**
   * Detect model format from URL or file extension
   */
  detectFormat(url: string): string {
    const extension = url.split('.').pop()?.toLowerCase();
    if (!extension) {
      throw new Error('Unable to detect model format from URL');
    }
    return extension;
  }

  /**
   * Check if format is supported by Cesium
   */
  isCesiumFormat(format: string): boolean {
    return this.cesiumFormats.includes(format.toLowerCase());
  }

  /**
   * Check if format is supported by Three.js
   */
  isThreeJSFormat(format: string): boolean {
    return this.threejsFormats.includes(format.toLowerCase());
  }

  /**
   * Get all supported formats
   */
  getSupportedFormats(): string[] {
    return [...this.cesiumFormats, ...this.threejsFormats];
  }

  /**
   * Load model using appropriate loader
   */
  async loadModel(url: string, options: ModelLoadOptions = {}): Promise<ModelLoadResult> {
    try {
      const format = this.detectFormat(url);
      
      if (this.isCesiumFormat(format)) {
        return await this.loadWithCesium(url, format, options);
      } else if (this.isThreeJSFormat(format)) {
        return await this.loadWithThreeJS(url, format, options);
      } else {
        throw new Error(`Unsupported model format: ${format}`);
      }
    } catch (error) {
      console.error('Error loading model:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        format: this.detectFormat(url)
      };
    }
  }

  /**
   * Load model with Cesium (for glTF/GLB)
   */
  private async loadWithCesium(url: string, format: string, options: ModelLoadOptions): Promise<ModelLoadResult> {
    if (!this.cesium) {
      throw new Error('Cesium not available');
    }

    try {
      // For Cesium, we return the URL and let Cesium handle the loading
      // The actual loading happens in the entity creation
      return {
        success: true,
        model: {
          uri: url,
          scale: options.scale || 1.0,
          minimumPixelSize: 64,
          maximumScale: 20000
        },
        format
      };
    } catch (error) {
      throw new Error(`Failed to load ${format} model with Cesium: ${error}`);
    }
  }

  /**
   * Load model with Three.js
   */
  private async loadWithThreeJS(url: string, format: string, options: ModelLoadOptions): Promise<ModelLoadResult> {
    const loader = this.loaders.get(format);
    if (!loader) {
      throw new Error(`No loader available for format: ${format}`);
    }

    try {
      const model = await this.loadWithLoader(loader, url);
      
      // Apply transformations
      if (options.scale) {
        model.scale.setScalar(options.scale);
      }
      
      if (options.position) {
        model.position.set(options.position.x, options.position.y, options.position.z);
      }
      
      if (options.rotation) {
        model.rotation.set(
          THREE.MathUtils.degToRad(options.rotation.x),
          THREE.MathUtils.degToRad(options.rotation.y),
          THREE.MathUtils.degToRad(options.rotation.z)
        );
      }

      // Apply material if provided
      if (options.material) {
        model.traverse((child: THREE.Object3D) => {
          if (child instanceof THREE.Mesh) {
            child.material = options.material!;
          }
        });
      }

      // Configure shadows
      if (options.castShadow !== undefined) {
        model.traverse((child: THREE.Object3D) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = options.castShadow!;
          }
        });
      }

      if (options.receiveShadow !== undefined) {
        model.traverse((child: THREE.Object3D) => {
          if (child instanceof THREE.Mesh) {
            child.receiveShadow = options.receiveShadow!;
          }
        });
      }

      // Calculate bounding box and center
      const box = new THREE.Box3().setFromObject(model);
      const center = box.getCenter(new THREE.Vector3());

      return {
        success: true,
        model,
        format,
        boundingBox: box,
        center
      };
    } catch (error) {
      throw new Error(`Failed to load ${format} model with Three.js: ${error}`);
    }
  }

  /**
   * Generic loader wrapper with Promise support
   */
  private loadWithLoader(loader: any, url: string): Promise<THREE.Object3D> {
    return new Promise((resolve, reject) => {
      loader.load(
        url,
        (object: THREE.Object3D) => resolve(object),
        (progress: any) => {
          console.log('Loading progress:', (progress.loaded / progress.total * 100) + '%');
        },
        (error: any) => reject(error)
      );
    });
  }

  /**
   * Convert Three.js model to Cesium geometry (for simple models)
   */
  convertThreeJSToCesium(threeModel: THREE.Object3D, cesium: typeof Cesium): any {
    if (!cesium) {
      throw new Error('Cesium not available');
    }

    const geometries: any[] = [];
    
    threeModel.traverse((child) => {
      if (child instanceof THREE.Mesh && child.geometry) {
        const geometry = this.convertMeshToCesiumGeometry(child, cesium);
        if (geometry) {
          geometries.push(geometry);
        }
      }
    });

    return geometries;
  }

  /**
   * Convert Three.js mesh to Cesium geometry
   */
  private convertMeshToCesiumGeometry(mesh: THREE.Mesh, cesium: typeof Cesium): any {
    const geometry = mesh.geometry;
    const position = mesh.position;
    // const _rotation = mesh.rotation;
    const scale = mesh.scale;

    if (!geometry.attributes.position) {
      return null;
    }

    const positions = geometry.attributes.position.array;
    const indices = geometry.index ? geometry.index.array : null;
    
    // Convert positions to Cesium format
    const cesiumPositions: number[] = [];
    for (let i = 0; i < positions.length; i += 3) {
      const x = positions[i] * scale.x + position.x;
      const y = positions[i + 1] * scale.y + position.y;
      const z = positions[i + 2] * scale.z + position.z;
      
      // Convert to Cesium Cartesian3
      const cartesian = cesium.Cartesian3.fromArray([x, y, z], 0);
      cesiumPositions.push(cartesian.x, cartesian.y, cartesian.z);
    }

    // Create Cesium geometry
    const cesiumGeometry = new cesium.Geometry({
      attributes: {
        position: new cesium.GeometryAttribute({
          componentDatatype: cesium.ComponentDatatype.DOUBLE,
          componentsPerAttribute: 3,
          values: new Float64Array(cesiumPositions)
        })
      } as any,
      indices: indices ? new Uint32Array(indices) : undefined,
      primitiveType: cesium.PrimitiveType.TRIANGLES,
      boundingSphere: cesium.BoundingSphere.fromPoints(
        cesiumPositions.map((_, i) => 
          cesium.Cartesian3.fromArray(cesiumPositions, i * 3)
        )
      )
    });

    return cesiumGeometry;
  }

  /**
   * Create Cesium primitive from Three.js model
   */
  createCesiumPrimitiveFromThreeJS(
    threeModel: THREE.Object3D, 
    cesium: typeof Cesium,
    position: { longitude: number; latitude: number; height: number }
  ): any {
    if (!cesium) {
      throw new Error('Cesium not available');
    }

    // For complex models, we'll render to texture and use as a billboard
    // This is a simplified approach - for production, you'd want more sophisticated integration
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    
    const renderer = new THREE.WebGLRenderer({ 
      canvas, 
      alpha: true,
      antialias: true 
    });
    
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);
    
    scene.add(threeModel);
    camera.position.set(0, 0, 5);
    camera.lookAt(0, 0, 0);
    
    renderer.render(scene, camera);
    
    // Create Cesium billboard with the rendered texture
    const texture = new (cesium as any).Texture({
      source: canvas
    });
    
    return new cesium.Entity({
      position: cesium.Cartesian3.fromDegrees(
        position.longitude,
        position.latitude,
        position.height
      ),
      billboard: {
        image: texture,
        scale: 1.0,
        verticalOrigin: cesium.VerticalOrigin.BOTTOM
      }
    });
  }

  /**
   * Dispose of resources
   */
  dispose(): void {
    this.dracoLoader.dispose();
    this.loaders.clear();
  }
}
