import * as THREE from 'three';
import type * as Cesium from 'cesium';

// Import Three.js loaders - Core loaders (always available)
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { ColladaLoader } from 'three/examples/jsm/loaders/ColladaLoader.js';
import { PLYLoader } from 'three/examples/jsm/loaders/PLYLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

// Additional 3D model loaders - Will be loaded lazily on demand
// These may not all be available in every Three.js version

export interface ModelLoadResult {
  success: boolean;
  model?: any;
  error?: string;
  format: string;
  boundingBox?: THREE.Box3;
  center?: THREE.Vector3;
  animations?: THREE.AnimationClip[]; // Extracted animations from GLTF/FBX/etc.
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
  private loaderClasses: Map<string, Promise<any>> = new Map(); // Cache for lazy-loaded loader classes
  private dracoLoader!: DRACOLoader;

  // Supported formats
  private cesiumFormats = ['gltf', 'glb'];
  // Formats with confirmed working Three.js loaders (always available)
  private threejsFormats = [
    'obj', 'stl', 'fbx', 'dae', 'ply'
  ];
  // Formats with conditionally available Three.js loaders (lazy-loaded on demand)
  private conditionalFormats = [
    '3ds', 'bvh', 'md2', 'pdb', 'prwm', 'wrl', 'amf', 'kmz', 'ldr', 'dat', 'nrrd', 'svg'
  ];
  // Formats that require community loaders or conversion (not implemented yet)
  private unsupportedFormats = [
    'abc', 'awd', 'gcode', 'pmd', 'pmx', 'sea', 'x3d', 'ifc', 'usd', 'usdc', 'usda', 'usdz'
  ];

  constructor(cesium?: typeof Cesium) {
    this.cesium = cesium || null;
    this.initializeLoaders();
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
   * Includes conditional formats that can be lazy-loaded
   */
  isThreeJSFormat(format: string): boolean {
    const lowerFormat = format.toLowerCase();
    return this.threejsFormats.includes(lowerFormat) || 
           this.conditionalFormats.includes(lowerFormat);
  }

  /**
   * Get all supported formats
   */
  getSupportedFormats(): string[] {
    const supported = [...this.cesiumFormats, ...this.threejsFormats];
    // Add conditionally available formats that have loaders initialized
    this.conditionalFormats.forEach(format => {
      if (this.loaders.has(format)) {
        supported.push(format);
      }
    });
    return supported;
  }

  /**
   * Load model using appropriate loader
   */
  async loadModel(url: string, options: ModelLoadOptions = {}): Promise<ModelLoadResult> {
    try {
      const format = this.detectFormat(url);
      
      // Check if format is unsupported (requires community loaders)
      if (this.unsupportedFormats.includes(format.toLowerCase())) {
        throw new Error(
          `Format ${format} is not yet supported. ` +
          `Supported formats: ${[...this.cesiumFormats, ...this.threejsFormats].join(', ')}. ` +
          `Please convert to glTF/GLB or use a supported format.`
        );
      }
      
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
   * Lazy load a loader class for a specific format
   */
  private async getLoaderForFormat(format: string): Promise<any> {
    // Check if loader is already initialized
    if (this.loaders.has(format)) {
      return this.loaders.get(format);
    }
    
    // Check if we're already loading this loader
    if (this.loaderClasses.has(format)) {
      const LoaderClass = await this.loaderClasses.get(format);
      if (LoaderClass) {
        const loader = new LoaderClass();
        this.loaders.set(format, loader);
        return loader;
      }
    }
    
    // Map of format to loader path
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
    
    // Create a promise for loading the loader class
    const loaderPromise = (async () => {
      try {
        // @vite-ignore - Dynamic import for optional loaders that may not exist
        const module = await import(/* @vite-ignore */ loaderPath);
        // Try to get the loader class by name or as default export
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

  /**
   * Load model with Three.js
   */
  private async loadWithThreeJS(url: string, format: string, options: ModelLoadOptions): Promise<ModelLoadResult> {
    // Try to get existing loader or lazy-load it
    let loader = this.loaders.get(format);
    if (!loader && this.conditionalFormats.includes(format)) {
      loader = await this.getLoaderForFormat(format);
    }
    
    if (!loader) {
      throw new Error(`No loader available for format: ${format}`);
    }

    try {
      // For OBJ files, try to load MTL materials if available
      let model: THREE.Object3D;
      let animations: THREE.AnimationClip[] | undefined;
      
      if (format === 'obj') {
        model = await this.loadOBJWithMaterials(url, loader as OBJLoader);
      } else {
        const loadResult = await this.loadWithLoader(loader, url, format);
        model = loadResult.model;
        animations = loadResult.animations;
      }
      
      // Apply transformations
      // Note: Geographic position (longitude/latitude/height) should NOT be applied here
      // as it's used for Cesium positioning, not Three.js local space
      // Note: Scale is applied to model geometry, but for billboard rendering,
      // the final display size is controlled by the billboard scale in createCesiumPrimitiveFromThreeJS
      if (options.scale) {
        model.scale.setScalar(options.scale);
      }
      
      // Only apply position if it's in Three.js local space format (x, y, z)
      // Geographic positions (longitude, latitude, height) are handled in createCesiumPrimitiveFromThreeJS
      if (options.position && 
          typeof options.position.x === 'number' && 
          typeof options.position.y === 'number' && 
          typeof options.position.z === 'number' &&
          !('longitude' in options.position)) {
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
        center,
        animations // Include extracted animations
      };
    } catch (error) {
      throw new Error(`Failed to load ${format} model with Three.js: ${error}`);
    }
  }

  /**
   * Load OBJ file with MTL materials if available
   */
  private async loadOBJWithMaterials(objUrl: string, objLoader: OBJLoader): Promise<THREE.Object3D> {
    // Try to find MTL file in the same directory
    const baseUrl = objUrl.substring(0, objUrl.lastIndexOf('/') + 1);
    const objFileName = objUrl.substring(objUrl.lastIndexOf('/') + 1);
    const mtlFileName = objFileName.replace(/\.obj$/i, '.mtl');
    const mtlUrl = baseUrl + mtlFileName;

    try {
      // Try to load MTL file first
      const mtlLoader = new MTLLoader();
      mtlLoader.setPath(baseUrl);
      const materials = await new Promise<any>((resolve) => {
        mtlLoader.load(
          mtlFileName,
          (materials) => {
            materials.preload();
            console.log(`[HybridModelLoader] Successfully loaded MTL materials from: ${mtlUrl}`);
            resolve(materials);
          },
          undefined,
          (error) => {
            // MTL file not found or failed to load - continue without materials
            console.warn(`[HybridModelLoader] MTL file not found or failed to load: ${mtlUrl}`, error);
            resolve(null as any);
          }
        );
      });

      if (materials) {
        // Set materials on OBJ loader
        objLoader.setMaterials(materials);
      }

      // Load OBJ file
      const loadResult = await this.loadWithLoader(objLoader, objUrl);
      return loadResult.model;
    } catch (error) {
      // If MTL loading fails, just load OBJ without materials
      console.warn(`[HybridModelLoader] Failed to load materials, loading OBJ without materials:`, error);
      const loadResult = await this.loadWithLoader(objLoader, objUrl);
      return loadResult.model;
    }
  }

  /**
   * Generic loader wrapper with Promise support
   * Handles different loader response formats (some return objects directly, others return scenes or groups)
   * 
   * Supported return types:
   * - THREE.Object3D (includes Group, Mesh, Scene) - OBJ, FBX, 3DS, MD2, PDB, AMF, LDraw
   * - THREE.BufferGeometry - STL, PLY, PRWM (wrapped in Mesh)
   * - { scene: THREE.Scene, animations: AnimationClip[] } - GLTF/GLB (animations extracted)
   * - { scene: THREE.Scene } - COLLADA/DAE, KMZ
   * - { object: THREE.Object3D } - Some legacy loaders
   * - { children: THREE.Object3D[] } - Wrapped in Group
   */
  private loadWithLoader(loader: any, url: string, _format?: string): Promise<{ model: THREE.Object3D; animations?: THREE.AnimationClip[] }> {
    return new Promise((resolve, reject) => {
      loader.load(
        url,
        (result: any) => {
          console.log(`[HybridModelLoader] Successfully loaded model from: ${url}`, {
            resultType: result?.constructor?.name,
            isObject3D: result instanceof THREE.Object3D,
            isBufferGeometry: result instanceof THREE.BufferGeometry,
            hasScene: !!result?.scene,
            hasAnimations: !!result?.animations,
            hasObject: !!result?.object,
            hasChildren: !!result?.children,
            animationCount: result?.animations?.length || 0
          });
          
          // Extract animations first (before processing model)
          let animations: THREE.AnimationClip[] | undefined;
          if (result && 'animations' in result && Array.isArray(result.animations) && result.animations && result.animations.length > 0) {
            animations = result.animations;
            console.log(`[HybridModelLoader] Extracted ${animations?.length || 0} animation(s) from: ${url}`);
          }
          
          // Handle different loader response formats
          // Some loaders return THREE.Object3D directly, others return scenes, groups, or geometry
          let model: THREE.Object3D;
          
          // Check for BufferGeometry first (STL, PLY, PRWM loaders)
          // This must come before Object3D check since BufferGeometry is not an Object3D
          if (result instanceof THREE.BufferGeometry) {
            // STLLoader, PLYLoader, PRWMLoader return BufferGeometry - need to wrap in Mesh
            const material = new THREE.MeshStandardMaterial({
              color: 0x808080,
              metalness: 0.3,
              roughness: 0.7
            });
            model = new THREE.Mesh(result, material);
            console.log(`[HybridModelLoader] Wrapped BufferGeometry in Mesh for: ${url}`);
          } 
          // Check for objects with scene property (GLTF/GLB, COLLADA/DAE, KMZ)
          else if (result?.scene instanceof THREE.Scene) {
            // GLTFLoader returns { scene: THREE.Scene, animations: AnimationClip[] }
            // ColladaLoader, KMZLoader return { scene: THREE.Scene }
            model = result.scene;
            console.log(`[HybridModelLoader] Extracted scene from result for: ${url}`);
          } 
          // Check for objects with object property (some legacy loaders)
          else if (result?.object instanceof THREE.Object3D) {
            // Some loaders return { object: THREE.Object3D }
            model = result.object;
            console.log(`[HybridModelLoader] Extracted object from result for: ${url}`);
          } 
          // Check for Object3D directly (OBJ, FBX, 3DS, MD2, PDB, AMF, LDraw, VRML)
          // This includes Group, Mesh, Scene, and other Object3D subclasses
          else if (result instanceof THREE.Object3D) {
            // Direct Object3D (OBJ returns Group, FBX returns Group, 3DS returns Group, etc.)
            model = result;
            console.log(`[HybridModelLoader] Using Object3D directly for: ${url} (type: ${result.constructor.name})`);
          } 
          // Check for objects with children array (wrap in Group)
          else if (result?.children && Array.isArray(result.children) && result.children.length > 0) {
            // If result has children, wrap in a group
            const group = new THREE.Group();
            result.children.forEach((child: THREE.Object3D) => {
              if (child instanceof THREE.Object3D) {
                group.add(child);
              }
            });
            model = group;
            console.log(`[HybridModelLoader] Wrapped children array in Group for: ${url}`);
          } 
          // Fallback: try to use result as-is (with warning)
          else {
            console.warn(`[HybridModelLoader] Unexpected loader response format for ${url}, attempting to use as-is:`, {
              resultType: result?.constructor?.name,
              resultKeys: result ? Object.keys(result) : [],
              result
            });
            model = result as THREE.Object3D;
          }
          
          // Validate that we have a valid model
          if (!model || !(model instanceof THREE.Object3D)) {
            reject(new Error(`Failed to extract valid THREE.Object3D from loader result for: ${url}`));
            return;
          }
          
          resolve({ model, animations });
        },
        (progress: any) => {
          if (progress && progress.lengthComputable) {
            const percentComplete = (progress.loaded / progress.total) * 100;
            console.log(`[HybridModelLoader] Loading progress: ${percentComplete.toFixed(2)}%`);
          } else if (progress && typeof progress === 'number') {
            // Some loaders report progress as a number
            console.log(`[HybridModelLoader] Loading progress: ${progress}%`);
          }
        },
        (error: any) => {
          console.error(`[HybridModelLoader] Failed to load model from: ${url}`, error);
          reject(error);
        }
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
   * Following Cesium blog approach: https://cesium.com/blog/2017/10/23/integrating-cesium-with-threejs/
   * 
   * For proper integration, Three.js models should be positioned using:
   * - ENU (East-North-Up) coordinate transformation
   * - Proper orientation against globe center
   * - Camera synchronization for real-time rendering
   * 
   * Note: This method provides a simplified conversion. For full Three.js integration
   * with synchronized rendering, use CesiumThreeJSIntegrator.
   */
  createCesiumPrimitiveFromThreeJS(
    threeModel: THREE.Object3D, 
    cesium: typeof Cesium,
    position: { longitude: number; latitude: number; height: number },
    options?: {
      useBillboard?: boolean; // Use billboard (simpler) or proper 3D conversion
      scale?: number;
    }
  ): any {
    if (!cesium) {
      throw new Error('Cesium not available');
    }

    // For complex models, we have two approaches:
    // 1. Billboard approach (simpler, faster) - render to texture
    // 2. Geometry conversion (more accurate, but complex)
    
    if (options?.useBillboard !== false) {
      // Billboard approach - render Three.js model to texture
      const canvas = document.createElement('canvas');
      canvas.width = 1024; // Higher resolution for better quality
      canvas.height = 1024;
      
      const renderer = new THREE.WebGLRenderer({ 
        canvas, 
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: true
      });
      
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);
      
      // Center and scale the model for better viewing
      // Note: The model may already have a scale applied from loadWithThreeJS
      // We need to calculate the bounding box with the current scale, then apply viewport fit
      const box = new THREE.Box3().setFromObject(threeModel);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z);
      
      // Calculate viewport fit scale (to fit model in camera view)
      // This is independent of the user-specified scale which was already applied
      const viewportFitScale = maxDim > 0 ? (2.0 / maxDim) : 1.0;
      
      // Center the model
      threeModel.position.sub(center);
      
      // Apply viewport fit scale (this is for rendering to texture, not the final display scale)
      // The final billboard scale controls the display size in Cesium
      threeModel.scale.multiplyScalar(viewportFitScale);
      
      scene.add(threeModel);
      camera.position.set(0, 0, 5);
      camera.lookAt(0, 0, 0);
      
      renderer.setClearColor(0x000000, 0); // Transparent background
      renderer.render(scene, camera);
      
      // Extract image data before disposing
      const imageData = canvas.toDataURL();
      
      // Clean up Three.js resources
      renderer.dispose();
      scene.clear();
      // Note: canvas will be garbage collected after use
      
      // Create Cesium billboard with the rendered texture
      return new cesium.Entity({
        position: cesium.Cartesian3.fromDegrees(
          position.longitude,
          position.latitude,
          position.height
        ),
        billboard: {
          image: imageData,
          // Use the user-specified scale for the billboard display size
          // This controls how large the rendered texture appears in Cesium
          scale: options?.scale || 1.0,
          verticalOrigin: cesium.VerticalOrigin.CENTER,
          horizontalOrigin: cesium.HorizontalOrigin.CENTER
        }
      });
    } else {
      // Geometry conversion approach - convert Three.js geometry to Cesium
      // Using proper ENU (East-North-Up) coordinate transformation
      // Reference: https://cesium.com/blog/2017/10/23/integrating-cesium-with-threejs/
      
      // Step 1: Convert cartographic coordinates to Cesium world coordinates
      const modelWorldPosition = cesium.Cartesian3.fromDegrees(
        position.longitude,
        position.latitude,
        position.height
      );
      
      // Step 2: Create local ENU (East-North-Up) reference frame at the target position
      // This establishes a local coordinate system aligned with the Earth's surface
      const enuFrame = cesium.Transforms.eastNorthUpToFixedFrame(modelWorldPosition);
      
      // Step 3: Convert Three.js model vertices to Cesium positions using ENU transformation
      const cesiumPositions: any[] = [];
      const cesiumIndices: number[] = [];
      let indexOffset = 0;
      
      threeModel.traverse((child) => {
        if (child instanceof THREE.Mesh && child.geometry) {
          const geometry = child.geometry;
          if (geometry.attributes.position) {
            const positions = geometry.attributes.position;
            const modelMatrix = new THREE.Matrix4();
            child.updateMatrixWorld(true);
            modelMatrix.copy(child.matrixWorld);
            
            // Get indices if available
            const hasIndices = geometry.index !== null;
            const index = geometry.index;
            
            for (let i = 0; i < positions.count; i++) {
              // Get vertex in Three.js local space
              const vertex = new THREE.Vector3();
              vertex.fromBufferAttribute(positions, i);
              
              // Apply model's world matrix to get world-space position
              vertex.applyMatrix4(modelMatrix);
              
              // Transform from Three.js local space to Cesium geocentric using ENU frame
              // Three.js coordinates (x, y, z) are in meters relative to model origin
              // We need to transform them to Cesium's geocentric coordinate system
              
              // Create a local offset vector in ENU space
              // Three.js: X=East, Y=Up, Z=North (right-handed)
              // ENU: X=East, Y=North, Z=Up (right-handed)
              // So we need to map: Three.js (x,y,z) -> ENU (x,z,y)
              const enuOffset = new cesium.Cartesian3(
                vertex.x,  // East (meters)
                vertex.z,  // North (meters) - swapped from Three.js Y
                vertex.y   // Up (meters) - swapped from Three.js Z
              );
              
              // Transform ENU offset to geocentric coordinates using the ENU frame matrix
              // The ENU frame matrix transforms local ENU coordinates to geocentric
              const geocentricOffset = cesium.Matrix4.multiplyByPoint(
                enuFrame,
                enuOffset,
                new cesium.Cartesian3()
              );
              
              // Add to world position to get final geocentric position
              const finalPos = cesium.Cartesian3.add(
                modelWorldPosition,
                geocentricOffset,
                new cesium.Cartesian3()
              );
              
              cesiumPositions.push(finalPos);
            }
            
            // Handle indices for proper triangle formation
            if (hasIndices && index) {
              for (let i = 0; i < index.count; i++) {
                cesiumIndices.push(index.getX(i) + indexOffset);
              }
              indexOffset += positions.count;
            } else {
              // Generate indices for non-indexed geometry (triangles)
              const vertexCount = positions.count;
              for (let i = 0; i < vertexCount - 2; i += 3) {
                cesiumIndices.push(
                  indexOffset + i,
                  indexOffset + i + 1,
                  indexOffset + i + 2
                );
              }
              indexOffset += vertexCount;
            }
          }
        }
      });
      
      if (cesiumPositions.length === 0) {
        // Fallback to billboard if conversion fails
        return this.createCesiumPrimitiveFromThreeJS(threeModel, cesium, position, { useBillboard: true });
      }
      
      // Create Cesium geometry from converted positions
      // Note: This creates a simplified point cloud representation
      // For full mesh rendering with proper triangles, you would need to create
      // a Cesium.Polygon or use Cesium.Primitive with proper geometry attributes
      const color = cesium.Color.WHITE;
      return new cesium.Entity({
        position: modelWorldPosition,
        // For now, use point cloud representation
        // Full mesh conversion would require constructing proper Cesium geometry
        // with positions, indices, normals, and texture coordinates
        point: {
          pixelSize: 2,
          color: color,
          outlineColor: cesium.Color.BLACK,
          outlineWidth: 1
        }
      });
    }
  }

  /**
   * Get Three.js object with geographic bounds for proper integration
   * Following Cesium blog approach: https://cesium.com/blog/2017/10/23/integrating-cesium-with-threejs/
   */
  createThreeJSObjectWithBounds(
    threeModel: THREE.Object3D,
    center: { longitude: number; latitude: number; height: number },
    bounds?: { minLng: number; minLat: number; maxLng: number; maxLat: number }
  ): {
    mesh: THREE.Object3D;
    minWGS84: [number, number];
    maxWGS84: [number, number];
    center: [number, number, number];
  } {
    // Calculate bounds from model if not provided
    let minWGS84: [number, number] = [center.longitude - 0.01, center.latitude - 0.01];
    let maxWGS84: [number, number] = [center.longitude + 0.01, center.latitude + 0.01];
    
    if (bounds) {
      minWGS84 = [bounds.minLng, bounds.minLat];
      maxWGS84 = [bounds.maxLng, bounds.maxLat];
    }
    
    // Ensure Three.js model is oriented for Cesium's Y-up system
    // Three.js uses Z-up, Cesium uses Y-up
    // Rotate model appropriately if needed
    const orientedModel = new THREE.Group();
    orientedModel.add(threeModel);
    
    // Apply rotation for Cesium's coordinate system (following blog approach)
    // This ensures proper orientation when rendered on the globe
    orientedModel.rotation.x = Math.PI / 2; // Rotate for Y-up system
    
    return {
      mesh: orientedModel,
      minWGS84,
      maxWGS84,
      center: [center.longitude, center.latitude, center.height || 0]
    };
  }

  /**
   * Dispose of resources
   */
  dispose(): void {
    this.dracoLoader.dispose();
    this.loaders.clear();
  }
}
