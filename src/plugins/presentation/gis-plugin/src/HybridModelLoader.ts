import * as THREE from 'three';
import type * as Cesium from 'cesium';

// Import Three.js loaders
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js';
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
      // For OBJ files, try to load MTL materials if available
      let model: THREE.Object3D;
      if (format === 'obj') {
        model = await this.loadOBJWithMaterials(url, loader as OBJLoader);
      } else {
        model = await this.loadWithLoader(loader, url);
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
        center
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
      const materials = await new Promise<THREE.MaterialCreator>((resolve) => {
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
      return await this.loadWithLoader(objLoader, objUrl);
    } catch (error) {
      // If MTL loading fails, just load OBJ without materials
      console.warn(`[HybridModelLoader] Failed to load materials, loading OBJ without materials:`, error);
      return await this.loadWithLoader(objLoader, objUrl);
    }
  }

  /**
   * Generic loader wrapper with Promise support
   */
  private loadWithLoader(loader: any, url: string): Promise<THREE.Object3D> {
    return new Promise((resolve, reject) => {
      loader.load(
        url,
        (object: THREE.Object3D) => {
          console.log(`[HybridModelLoader] Successfully loaded model from: ${url}`);
          resolve(object);
        },
        (progress: any) => {
          if (progress.lengthComputable) {
            const percentComplete = (progress.loaded / progress.total) * 100;
            console.log(`[HybridModelLoader] Loading progress: ${percentComplete.toFixed(2)}%`);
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
