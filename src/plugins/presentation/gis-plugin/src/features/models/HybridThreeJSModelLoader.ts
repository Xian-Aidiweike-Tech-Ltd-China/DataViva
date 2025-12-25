import * as THREE from 'three';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js';
import type { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';

import type { ModelLoadOptions, ModelLoadResult } from './types';
import type { ThreeJSLoaderRegistry } from './ThreeJSLoaderRegistry';

export class HybridThreeJSModelLoader {
  constructor(
    private registry: ThreeJSLoaderRegistry,
    private conditionalFormats: string[]
  ) {}

  /**
   * Load model with Three.js
   */
  async loadWithThreeJS(url: string, format: string, options: ModelLoadOptions): Promise<ModelLoadResult> {
    let loader = this.registry.getLoader(format);
    if (!loader && this.conditionalFormats.includes(format)) {
      loader = await this.registry.getOrLoadConditionalLoader(format);
    }

    if (!loader) {
      throw new Error(`No loader available for format: ${format}`);
    }

    try {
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
      if (
        options.position &&
        typeof options.position.x === 'number' &&
        typeof options.position.y === 'number' &&
        typeof options.position.z === 'number' &&
        !('longitude' in (options.position as any))
      ) {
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
        animations
      };
    } catch (error) {
      throw new Error(`Failed to load ${format} model with Three.js: ${error}`);
    }
  }

  /**
   * Load OBJ file with MTL materials if available
   */
  private async loadOBJWithMaterials(objUrl: string, objLoader: OBJLoader): Promise<THREE.Object3D> {
    const baseUrl = objUrl.substring(0, objUrl.lastIndexOf('/') + 1);
    const objFileName = objUrl.substring(objUrl.lastIndexOf('/') + 1);
    const mtlFileName = objFileName.replace(/\.obj$/i, '.mtl');
    const mtlUrl = baseUrl + mtlFileName;

    try {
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
            console.warn(`[HybridModelLoader] MTL file not found or failed to load: ${mtlUrl}`, error);
            resolve(null as any);
          }
        );
      });

      if (materials) {
        objLoader.setMaterials(materials);
      }

      const loadResult = await this.loadWithLoader(objLoader, objUrl);
      return loadResult.model;
    } catch (error) {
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
  private loadWithLoader(
    loader: any,
    url: string,
    _format?: string
  ): Promise<{ model: THREE.Object3D; animations?: THREE.AnimationClip[] }> {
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

          let animations: THREE.AnimationClip[] | undefined;
          if (
            result &&
            'animations' in result &&
            Array.isArray(result.animations) &&
            result.animations &&
            result.animations.length > 0
          ) {
            animations = result.animations;
            console.log(`[HybridModelLoader] Extracted ${animations?.length || 0} animation(s) from: ${url}`);
          }

          let model: THREE.Object3D;

          if (result instanceof THREE.BufferGeometry) {
            const material = new THREE.MeshStandardMaterial({
              color: 0x808080,
              metalness: 0.3,
              roughness: 0.7
            });
            model = new THREE.Mesh(result, material);
            console.log(`[HybridModelLoader] Wrapped BufferGeometry in Mesh for: ${url}`);
          } else if (result?.scene instanceof THREE.Scene) {
            model = result.scene;
            console.log(`[HybridModelLoader] Extracted scene from result for: ${url}`);
          } else if (result?.object instanceof THREE.Object3D) {
            model = result.object;
            console.log(`[HybridModelLoader] Extracted object from result for: ${url}`);
          } else if (result instanceof THREE.Object3D) {
            model = result;
            console.log(`[HybridModelLoader] Using Object3D directly for: ${url} (type: ${result.constructor.name})`);
          } else if (result?.children && Array.isArray(result.children) && result.children.length > 0) {
            const group = new THREE.Group();
            result.children.forEach((child: THREE.Object3D) => {
              if (child instanceof THREE.Object3D) {
                group.add(child);
              }
            });
            model = group;
            console.log(`[HybridModelLoader] Wrapped children array in Group for: ${url}`);
          } else {
            console.warn(`[HybridModelLoader] Unexpected loader response format for ${url}, attempting to use as-is:`, {
              resultType: result?.constructor?.name,
              resultKeys: result ? Object.keys(result) : [],
              result
            });
            model = result as THREE.Object3D;
          }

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
}
