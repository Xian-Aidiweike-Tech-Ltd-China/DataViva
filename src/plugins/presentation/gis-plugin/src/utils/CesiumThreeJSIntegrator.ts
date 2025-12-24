/**
 * CesiumThreeJSIntegrator
 * 
 * Integrates Three.js with Cesium for real-time rendering of 3D models
 * that Cesium doesn't natively support (OBJ, STL, FBX, etc.)
 * 
 * Reference: https://cesium.com/blog/2017/10/23/integrating-cesium-with-threejs/
 * 
 * Key features:
 * - Camera synchronization between Cesium and Three.js
 * - Proper ENU coordinate transformation
 * - Real-time rendering with canvas overlay
 * - Model positioning and orientation
 * - Multiple independent 3D scenes with custom lighting and effects
 */

import * as THREE from 'three';
import { collectAnimationMixers, updateSimpleAnimation } from '../../utils/threejs/objects';
import type * as Cesium from 'cesium';

/**
 * Configuration for a single 3D model
 */
export interface ThreeJSModelConfig {
  model: THREE.Object3D;
  position: { longitude: number; latitude: number; height: number };
  scale?: number;
  rotation?: { x?: number; y?: number; z?: number };
  showBoundingBox?: boolean;
  sceneId?: string; // Optional: assign to a specific scene (defaults to main scene)
  animations?: THREE.AnimationClip[]; // Optional: animations from GLTF/FBX/etc. (auto-played if enabled)
  animationConfig?: {
    enabled?: boolean;
    loop?: boolean;
    timeScale?: number;
    clipIndex?: number; // Index of animation to play (default: 0)
  };
}

/**
 * Lighting configuration for a 3D scene
 */
export interface SceneLightingConfig {
  ambientLight?: {
    color?: number | string;
    intensity?: number;
  };
  directionalLights?: Array<{
    color?: number | string;
    intensity?: number;
    position?: { x: number; y: number; z: number };
    castShadow?: boolean;
  }>;
  pointLights?: Array<{
    color?: number | string;
    intensity?: number;
    position: { x: number; y: number; z: number };
    distance?: number;
    decay?: number;
  }>;
  spotLights?: Array<{
    color?: number | string;
    intensity?: number;
    position: { x: number; y: number; z: number };
    target: { x: number; y: number; z: number };
    angle?: number;
    penumbra?: number;
    distance?: number;
    decay?: number;
  }>;
}

/**
 * Fog configuration for a 3D scene
 */
export interface SceneFogConfig {
  type?: 'none' | 'linear' | 'exponential' | 'exponential-squared';
  color?: number | string;
  near?: number;
  far?: number;
  density?: number;
}

/**
 * Configuration for creating a new 3D scene
 */
export interface ThreeJSSceneConfig {
  id: string;
  position: { longitude: number; latitude: number; height: number };
  lighting?: SceneLightingConfig;
  fog?: SceneFogConfig;
  background?: number | string | THREE.Color | THREE.Texture | null;
  visible?: boolean;
}

/**
 * Internal scene data structure
 */
interface SceneData {
  scene: THREE.Scene;
  group: THREE.Group; // Root group for all models in this scene
  config: ThreeJSSceneConfig;
  lights: THREE.Light[];
  fog: THREE.Fog | THREE.FogExp2 | null;
  models: Set<string>; // Set of model IDs in this scene
}

export class CesiumThreeJSIntegrator {
  private cesium: typeof Cesium;
  private viewer: Cesium.Viewer;
  private threeScene: THREE.Scene; // Main/default scene (for backward compatibility)
  private threeCamera: THREE.PerspectiveCamera;
  private threeRenderer: THREE.WebGLRenderer;
  private threeCanvas: HTMLCanvasElement;
  private models: Map<string, THREE.Object3D> = new Map();
  private modelConfigs: Map<string, {
    position: { longitude: number; latitude: number; height: number };
    scale: number;
    rotation?: { x?: number; y?: number; z?: number };
    centerOffset: THREE.Vector3;
    coordinateCorrection: THREE.Matrix4;
    sceneId?: string; // Track which scene the model belongs to
  }> = new Map(); // Store model configuration for per-frame updates
  private markers: Map<string, THREE.Object3D> = new Map(); // Markers for model positions
  private boundingBoxes: Map<string, THREE.BoxHelper> = new Map(); // Bounding box helpers for debugging
  private scenes: Map<string, SceneData> = new Map(); // Multiple independent scenes
  private defaultSceneId: string = '__default__'; // ID for the default/main scene
  private animationFrameId: number | null = null;
  private isInitialized: boolean = false;
  private animationMixers: Set<THREE.AnimationMixer> = new Set(); // Track all animation mixers
  private lastAnimationTime: number = 0; // Track time for delta calculation
  private renderEventListener: (() => void) | null = null; // Cesium render event listener
  private needsRender: boolean = true; // Flag to track if rendering is needed
  private hasActiveAnimations: boolean = false; // Track if there are active animations

  /**
   * Constructor
   * 
   * @param cesium - Cesium namespace
   * @param viewer - Cesium Viewer instance
   * @param container - Container element for Three.js canvas overlay
   */
  constructor(
    cesium: typeof Cesium,
    viewer: Cesium.Viewer,
    container: HTMLElement
  ) {
    this.cesium = cesium;
    this.viewer = viewer;
    
    // Initialize main/default Three.js scene (for backward compatibility)
    this.threeScene = new THREE.Scene();
    
    // Add ambient light for basic illumination (required for materials with lighting)
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.0);
    this.threeScene.add(ambientLight);
    
    // Add directional light to simulate sunlight (important for realistic rendering)
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.0);
    directionalLight.position.set(1, 1, 1);
    directionalLight.castShadow = false; // Disable shadows for performance
    this.threeScene.add(directionalLight);
    
    // Initialize default scene data structure
    const defaultGroup = new THREE.Group();
    this.threeScene.add(defaultGroup);
    this.scenes.set(this.defaultSceneId, {
      scene: this.threeScene,
      group: defaultGroup,
      config: {
        id: this.defaultSceneId,
        position: { longitude: 0, latitude: 0, height: 0 },
        visible: true
      },
      lights: [ambientLight, directionalLight],
      fog: null,
      models: new Set()
    });
    
    // Create Three.js camera
    this.threeCamera = new THREE.PerspectiveCamera(
      75,
      container.clientWidth / container.clientHeight,
      0.1,
      1000000
    );
    
    // Disable automatic matrix updates - we'll sync manually from Cesium camera
    this.threeCamera.matrixAutoUpdate = false;
    
    // Create Three.js renderer with canvas overlay
    this.threeCanvas = document.createElement('canvas');
    this.threeCanvas.style.position = 'absolute';
    this.threeCanvas.style.top = '0';
    this.threeCanvas.style.left = '0';
    this.threeCanvas.style.width = '100%';
    this.threeCanvas.style.height = '100%';
    this.threeCanvas.style.pointerEvents = 'none'; // Let Cesium handle interactions
    this.threeCanvas.style.zIndex = '1';
    
    this.threeRenderer = new THREE.WebGLRenderer({
      canvas: this.threeCanvas,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: false
    });
    
    this.threeRenderer.setSize(container.clientWidth, container.clientHeight);
    this.threeRenderer.setPixelRatio(window.devicePixelRatio);
    this.threeRenderer.setClearColor(0x000000, 0); // Transparent background
    
    // Append canvas to container
    // Use a more robust approach to handle Vue's DOM management
    // Vue manages the DOM, so we need to be careful about when we insert
    const appendCanvas = () => {
      if (!container) {
        console.warn('[CesiumThreeJSIntegrator] Container is null');
        return false;
      }
      
      // Check if canvas is already appended
      if (this.threeCanvas.parentNode === container) {
        return true;
      }
      
      // Check if container is in the DOM and connected
      if (!container.isConnected && !container.parentNode) {
        return false;
      }
      
      // Check if container has a parent (it should be in the DOM)
      // For Cesium, the container should be the viewer's container which is always in DOM
      try {
        // Verify container and firstChild are still valid (Vue might have removed them)
        if (!container || !container.parentNode) {
          console.warn('[CesiumThreeJSIntegrator] Container is no longer valid');
          return false;
        }
        
        // Use insertBefore with null as second argument to append at the end
        // This is more compatible with Vue's DOM patching
        const firstChild = container.firstChild;
        if (firstChild && firstChild.parentNode === container) {
          // Verify firstChild is still in the container before using it
          container.insertBefore(this.threeCanvas, firstChild);
        } else {
          container.appendChild(this.threeCanvas);
        }
        return true;
      } catch (error) {
        console.error('[CesiumThreeJSIntegrator] Failed to append canvas:', error);
        // Try fallback: just append if insertBefore fails
        try {
          if (container && container.parentNode) {
            container.appendChild(this.threeCanvas);
            return true;
          }
        } catch (fallbackError) {
          console.error('[CesiumThreeJSIntegrator] Fallback append also failed:', fallbackError);
        }
        return false;
      }
    };
    
    // Try immediate append
    if (!appendCanvas()) {
      // If immediate append fails, try after a short delay
      // This handles cases where Vue is still managing the DOM or Cesium is initializing
      const retryAppend = () => {
        if (!appendCanvas()) {
          // Try one more time after a longer delay
          setTimeout(() => {
            if (!appendCanvas()) {
              console.warn('[CesiumThreeJSIntegrator] Canvas could not be appended after multiple retries. Three.js rendering may not work.');
            }
          }, 200);
        }
      };
      setTimeout(retryAppend, 100);
    }
    
    // Handle window resize
    window.addEventListener('resize', this.handleResize.bind(this));
  }

  /**
   * Initialize and start rendering loop
   * Optimized to only render when Cesium renders, reducing GPU usage
   */
  initialize(): void {
    if (this.isInitialized) {
      console.warn('[CesiumThreeJSIntegrator] Already initialized');
      return;
    }
    
    this.isInitialized = true;
    this.lastAnimationTime = 0; // Reset animation time
    this.needsRender = true;
    this.hasActiveAnimations = false;
    
    // Hook into Cesium's render event instead of using a separate loop
    // NOTE: We must render on every Cesium frame to keep Three.js models pinned
    // during camera interactions (e.g. dragging/zooming), even when there are
    // no active animations and no explicit "needsRender" flag set.
    this.renderEventListener = () => {
      this.render();
      // Reset needsRender flag - it will be set to true when something changes
      this.needsRender = false;
    };
    
    this.viewer.scene.postRender.addEventListener(this.renderEventListener);
    
    // Also start a low-frequency check for animations (only if animations exist)
    this.startAnimationCheckLoop();
  }

  /**
   * Create a new independent 3D scene at a specific geographic location
   * 
   * @param config - Scene configuration
   * @returns The created scene ID
   */
  createScene(config: ThreeJSSceneConfig): string {
    if (this.scenes.has(config.id)) {
      console.warn(`[CesiumThreeJSIntegrator] Scene ${config.id} already exists, removing old one`);
      this.removeScene(config.id);
    }

    // Create a new Three.js scene
    const scene = new THREE.Scene();
    
    // Set background if specified
    if (config.background !== undefined) {
      if (typeof config.background === 'string' || typeof config.background === 'number') {
        scene.background = new THREE.Color(config.background);
      } else {
        scene.background = config.background;
      }
    }
    
    // Create root group for models in this scene
    const group = new THREE.Group();
    scene.add(group);
    
    // Setup lighting
    const lights: THREE.Light[] = [];
    if (config.lighting) {
      // Ambient light
      if (config.lighting.ambientLight) {
        const ambient = new THREE.AmbientLight(
          this.parseColor(config.lighting.ambientLight.color || 0xffffff),
          config.lighting.ambientLight.intensity || 1.0
        );
        scene.add(ambient);
        lights.push(ambient);
      }
      
      // Directional lights
      if (config.lighting.directionalLights) {
        config.lighting.directionalLights.forEach(lightConfig => {
          const light = new THREE.DirectionalLight(
            this.parseColor(lightConfig.color || 0xffffff),
            lightConfig.intensity || 1.0
          );
          if (lightConfig.position) {
            light.position.set(lightConfig.position.x, lightConfig.position.y, lightConfig.position.z);
          }
          light.castShadow = lightConfig.castShadow || false;
          scene.add(light);
          lights.push(light);
        });
      }
      
      // Point lights
      if (config.lighting.pointLights) {
        config.lighting.pointLights.forEach(lightConfig => {
          const light = new THREE.PointLight(
            this.parseColor(lightConfig.color || 0xffffff),
            lightConfig.intensity || 1.0,
            lightConfig.distance,
            lightConfig.decay
          );
          light.position.set(lightConfig.position.x, lightConfig.position.y, lightConfig.position.z);
          scene.add(light);
          lights.push(light);
        });
      }
      
      // Spot lights
      if (config.lighting.spotLights) {
        config.lighting.spotLights.forEach(lightConfig => {
          const light = new THREE.SpotLight(
            this.parseColor(lightConfig.color || 0xffffff),
            lightConfig.intensity || 1.0,
            lightConfig.distance,
            lightConfig.angle || Math.PI / 3,
            lightConfig.penumbra || 0,
            lightConfig.decay || 1
          );
          light.position.set(lightConfig.position.x, lightConfig.position.y, lightConfig.position.z);
          light.target.position.set(lightConfig.target.x, lightConfig.target.y, lightConfig.target.z);
          scene.add(light);
          scene.add(light.target);
          lights.push(light);
        });
      }
    } else {
      // Default lighting if none specified
      const ambient = new THREE.AmbientLight(0xffffff, 0.6);
      const directional = new THREE.DirectionalLight(0xffffff, 0.8);
      directional.position.set(1, 1, 1);
      scene.add(ambient);
      scene.add(directional);
      lights.push(ambient, directional);
    }
    
    // Setup fog
    let fog: THREE.Fog | THREE.FogExp2 | null = null;
    if (config.fog && config.fog.type !== 'none') {
      const fogColor = this.parseColor(config.fog.color || 0xffffff);
      if (config.fog.type === 'linear') {
        fog = new THREE.Fog(fogColor, config.fog.near || 1, config.fog.far || 1000);
      } else if (config.fog.type === 'exponential') {
        fog = new THREE.FogExp2(fogColor, config.fog.density || 0.00025);
      } else if (config.fog.type === 'exponential-squared') {
        fog = new THREE.FogExp2(fogColor, config.fog.density || 0.00025);
      }
      if (fog) {
        scene.fog = fog;
      }
    }
    
    // Set visibility
    group.visible = config.visible !== false;
    
    // Store scene data
    const sceneData: SceneData = {
      scene,
      group,
      config: { ...config },
      lights,
      fog,
      models: new Set()
    };
    
    this.scenes.set(config.id, sceneData);
    
    // Add scene group to main scene for rendering
    // All scenes are rendered together, but each has its own lighting/effects
    this.threeScene.add(scene);
    
    console.log(`[CesiumThreeJSIntegrator] Scene ${config.id} created at:`, config.position);
    return config.id;
  }

  /**
   * Remove a scene and all its models
   * 
   * @param sceneId - Scene identifier
   */
  removeScene(sceneId: string): void {
    if (sceneId === this.defaultSceneId) {
      console.warn('[CesiumThreeJSIntegrator] Cannot remove default scene');
      return;
    }
    
    const sceneData = this.scenes.get(sceneId);
    if (!sceneData) {
      console.warn(`[CesiumThreeJSIntegrator] Scene ${sceneId} not found`);
      return;
    }
    
    // Remove all models in this scene
    const modelIds = Array.from(sceneData.models);
    modelIds.forEach(modelId => {
      this.removeModel(modelId);
    });
    
    // Dispose of lights
    sceneData.lights.forEach(light => {
      sceneData.scene.remove(light);
      if (light instanceof THREE.SpotLight) {
        sceneData.scene.remove(light.target);
      }
      light.dispose();
    });
    
    // Remove scene from main scene
    this.threeScene.remove(sceneData.scene);
    
    // Dispose of scene
    sceneData.scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          if (Array.isArray(object.material)) {
            object.material.forEach(mat => mat.dispose());
          } else {
            object.material.dispose();
          }
        }
      }
    });
    
    this.scenes.delete(sceneId);
    console.log(`[CesiumThreeJSIntegrator] Scene ${sceneId} removed`);
  }

  /**
   * Get a scene by ID
   * 
   * @param sceneId - Scene identifier
   * @returns The Three.js scene, or null if not found
   */
  getSceneById(sceneId: string): THREE.Scene | null {
    const sceneData = this.scenes.get(sceneId);
    return sceneData ? sceneData.scene : null;
  }

  /**
   * Get all scene IDs
   * 
   * @returns Array of scene IDs
   */
  getSceneIds(): string[] {
    return Array.from(this.scenes.keys());
  }

  /**
   * Update scene configuration
   * 
   * @param sceneId - Scene identifier
   * @param updates - Partial configuration updates
   */
  updateScene(sceneId: string, updates: Partial<ThreeJSSceneConfig>): void {
    const sceneData = this.scenes.get(sceneId);
    if (!sceneData) {
      console.warn(`[CesiumThreeJSIntegrator] Scene ${sceneId} not found`);
      return;
    }
    
    // Update visibility
    if (updates.visible !== undefined) {
      sceneData.group.visible = updates.visible;
    }
    
    // Update background
    if (updates.background !== undefined) {
      if (typeof updates.background === 'string' || typeof updates.background === 'number') {
        sceneData.scene.background = new THREE.Color(updates.background);
      } else {
        sceneData.scene.background = updates.background;
      }
    }
    
    // Update fog
    if (updates.fog) {
      if (updates.fog.type === 'none') {
        sceneData.scene.fog = null;
        sceneData.fog = null;
      } else {
        const fogColor = this.parseColor(updates.fog.color || 0xffffff);
        if (updates.fog.type === 'linear') {
          sceneData.fog = new THREE.Fog(fogColor, updates.fog.near || 1, updates.fog.far || 1000);
        } else {
          sceneData.fog = new THREE.FogExp2(fogColor, updates.fog.density || 0.00025);
        }
        sceneData.scene.fog = sceneData.fog;
      }
    }
    
    // Merge config updates
    sceneData.config = { ...sceneData.config, ...updates };
    
    console.log(`[CesiumThreeJSIntegrator] Scene ${sceneId} updated`);
  }

  /**
   * Helper to parse color from various formats
   * 
   * @param color - Color value (number, string, or THREE.Color)
   * @returns THREE.Color instance
   */
  private parseColor(color: number | string | THREE.Color): THREE.Color {
    if (color instanceof THREE.Color) {
      return color;
    }
    if (typeof color === 'string') {
      return new THREE.Color(color);
    }
    return new THREE.Color(color);
  }

  /**
   * Create a marker at the specified position
   * 
   * @param position - Geographic position
   * @returns Three.js marker object
   */
  // @ts-ignore - Method kept for potential future use
  private createMarker(position: { longitude: number; latitude: number; height: number }): THREE.Object3D {
    // Create a visible marker (red sphere)
    const markerGeometry = new THREE.SphereGeometry(10, 16, 16); // 10 meter radius
    const markerMaterial = new THREE.MeshBasicMaterial({
      color: 0xff0000, // Red color
      transparent: true,
      opacity: 0.9
    });
    const marker = new THREE.Mesh(markerGeometry, markerMaterial);
    
    // Convert position to Cesium world coordinates
    const modelWorldPosition = this.cesium.Cartesian3.fromDegrees(
      position.longitude,
      position.latitude,
      position.height
    );
    
    // Create ENU frame for proper orientation
    const enuFrame = this.cesium.Transforms.eastNorthUpToFixedFrame(modelWorldPosition);
    
    // Convert Cesium matrix to Three.js matrix
    // Cesium uses column-major, Three.js uses row-major
    const cesiumMatrix = this.cesium.Matrix4.toArray(enuFrame);
    const threeMatrix = new THREE.Matrix4();
    threeMatrix.set(
      cesiumMatrix[0], cesiumMatrix[4], cesiumMatrix[8], cesiumMatrix[12],
      cesiumMatrix[1], cesiumMatrix[5], cesiumMatrix[9], cesiumMatrix[13],
      cesiumMatrix[2], cesiumMatrix[6], cesiumMatrix[10], cesiumMatrix[14],
      cesiumMatrix[3], cesiumMatrix[7], cesiumMatrix[11], cesiumMatrix[15]
    );
    
    // Apply the transformation matrix
    // The ENU frame matrix already contains the position in the translation part
    marker.matrix.copy(threeMatrix);
    marker.matrixAutoUpdate = false; // We'll update manually
    
    // Decompose to update position, rotation, scale
    marker.matrix.decompose(marker.position, marker.quaternion, marker.scale);
    
    console.log(`[CesiumThreeJSIntegrator] Marker created at:`, {
      lon: position.longitude,
      lat: position.latitude,
      height: position.height,
      threePos: marker.position,
      worldPos: modelWorldPosition
    });
    
    return marker;
  }

  /**
   * Add a Three.js model to a scene
   * 
   * @param id - Unique identifier for the model
   * @param config - Model configuration
   */
  addModel(id: string, config: ThreeJSModelConfig): void {
    if (this.models.has(id)) {
      console.warn(`[CesiumThreeJSIntegrator] Model ${id} already exists, removing old one`);
      this.removeModel(id);
    }

    const { model, position, scale = 1.0, rotation, showBoundingBox = false, sceneId } = config;
    
    // Determine which scene to add the model to
    const targetSceneId = sceneId || this.defaultSceneId;
    let sceneData = this.scenes.get(targetSceneId);
    if (!sceneData) {
      console.warn(`[CesiumThreeJSIntegrator] Scene ${targetSceneId} not found, using default scene`);
      const defaultScene = this.scenes.get(this.defaultSceneId);
      if (!defaultScene) {
        console.error('[CesiumThreeJSIntegrator] Default scene not found');
        return;
      }
      sceneData = defaultScene;
    }
    
    // Step 1: Convert cartographic coordinates to Cesium world coordinates
    console.log(`[CesiumThreeJSIntegrator] Model ${id} position:`, {
      longitude: position.longitude,
      latitude: position.latitude,
      height: position.height,
      note: 'Position height should be 0 for surface placement'
    });
    
    const modelWorldPosition = this.cesium.Cartesian3.fromDegrees(
      position.longitude,
      position.latitude,
      position.height
    );

    // Step 2: Create local ENU (East-North-Up) reference frame at the target position
    const enuFrame = this.cesium.Transforms.eastNorthUpToFixedFrame(modelWorldPosition);
    
    // Verify the ENU frame position
    const enuPosition = this.cesium.Matrix4.getTranslation(enuFrame, new this.cesium.Cartesian3());
    const cartographic = this.cesium.Cartographic.fromCartesian(enuPosition);
    console.log(`[CesiumThreeJSIntegrator] ENU frame position:`, {
      x: enuPosition.x,
      y: enuPosition.y,
      z: enuPosition.z,
      height: cartographic.height,
      note: 'ENU frame height should match position.height'
    });

    // Step 3: Reset scale to 1.0 first (scale may have been applied in HybridModelLoader)
    model.scale.set(1.0, 1.0, 1.0);
    model.rotation.set(0, 0, 0);
    model.position.set(0, 0, 0);
    
    // Step 3.5: Calculate model's bounding box to adjust height offset
    // Many models have their origin at the bottom, so we need to lift them up
    // Calculate bounding box in the model's local space (before any transformations)
    // IMPORTANT: Calculate BEFORE applying scale, as scale affects bounding box
    const box = new THREE.Box3();
    box.setFromObject(model);
    const modelSize = box.getSize(new THREE.Vector3());
    const modelCenter = box.getCenter(new THREE.Vector3());
    
    // The bounding box is in the model's unscaled local space
    // The offset we calculate will be applied in local space, then scaled
    
    // Create a visual bounding box helper for debugging (if enabled)
    if (showBoundingBox) {
      // BoxHelper automatically calculates and displays the bounding box
      const boxHelper = new THREE.BoxHelper(model, 0x00ff00); // Green wireframe
      boxHelper.material.linewidth = 2;
      // Add to the target scene (not as child) so it's always visible
      // We'll update it manually since model.matrixAutoUpdate = false
      const targetScene = sceneData || this.scenes.get(this.defaultSceneId)!;
      targetScene.scene.add(boxHelper);
      
      // Store reference to update it in render loop
      this.boundingBoxes.set(id, boxHelper);
    }
    
    // The offset needed to place the bottom of the model at the surface
    // In Three.js local space, Y is up, so box.min.y is the bottom
    // After coordinate correction (-90° X, 180° Z): Three.js Y -> ENU Z (up)
    // So translating along Three.js Y will translate along ENU Z (up direction)
    // 
    // Goal: Place the model's bottom (lowest point) at height 0 (the surface)
    // The model's origin might be at the bottom, center, or top
    // 
    // If min.y < 0: Model extends below origin, lift by -min.y to bring bottom to y=0
    // If min.y = 0: Model's bottom is at origin, no offset needed (origin is at bottom)
    // If min.y > 0: Model's bottom is above origin, lower by -min.y (negative offset)
    // 
    // However, if the model is above the surface, it might mean:
    // 1. The model's origin is at the bottom (min.y = 0), so no offset should be applied
    // 2. We're applying an offset when we shouldn't
    // 3. The position height is not 0
    // 
    // The correct approach: we want the model's bottom to sit at the surface (height 0)
    // If min.y < 0: Model extends below origin, lift by -min.y
    // If min.y = 0: Model's bottom is at origin, no offset needed
    // If min.y > 0: Model's bottom is above origin, we need to lower it by min.y (negative offset)
    // 
    // But wait - if the model is above the surface, maybe min.y is positive (bottom above origin)
    // In that case, we need a negative offset to lower it
    // Let's try: always use -min.y, which will:
    // - Lift if min.y < 0 (positive offset)
    // - Do nothing if min.y = 0 (zero offset)
    // - Lower if min.y > 0 (negative offset)
    // 
    // Note: We're now centering the model, so bottomOffset is calculated for reference only
    // The actual positioning will use the model's center point
    const bottomOffset = -box.min.y; // Reference: offset that would place bottom at origin
    console.log(`[CesiumThreeJSIntegrator] Model ${id} bounding box:`, {
      min: { x: box.min.x, y: box.min.y, z: box.min.z },
      max: { x: box.max.x, y: box.max.y, z: box.max.z },
      size: { x: modelSize.x, y: modelSize.y, z: modelSize.z },
      center: { x: modelCenter.x, y: modelCenter.y, z: modelCenter.z },
      bottomOffset: bottomOffset,
      note: 'Model will be centered - center point will align with geographic position',
      interpretation: `Model center at (${modelCenter.x.toFixed(2)}, ${modelCenter.y.toFixed(2)}, ${modelCenter.z.toFixed(2)}) will be translated to origin`
    });

    // Step 4: Orient model for Cesium's coordinate system using ENU frame
    // Convert Cesium matrix (column-major) to Three.js matrix (row-major)
    const enuMatrix = this.cesium.Matrix4.toArray(enuFrame);
    const threeMatrix = new THREE.Matrix4();
    threeMatrix.set(
      enuMatrix[0], enuMatrix[4], enuMatrix[8], enuMatrix[12],
      enuMatrix[1], enuMatrix[5], enuMatrix[9], enuMatrix[13],
      enuMatrix[2], enuMatrix[6], enuMatrix[10], enuMatrix[14],
      enuMatrix[3], enuMatrix[7], enuMatrix[11], enuMatrix[15]
    );
    
    // Step 5: Apply coordinate system correction
    // Three.js: X=right, Y=up, Z=forward
    // ENU: X=East, Y=North, Z=Up
    // Mapping: Three.js (x,y,z) -> ENU (x,z,y)
    // This requires: Y->Z (up), Z->Y (north), X->X (east)
    // Use Euler angles for clearer understanding: rotate -90° around X, then adjust
    // Actually, let's try applying correction AFTER ENU transformation
    // First apply ENU, then correct orientation in ENU space
    
    // Step 6: Apply scale transformation
    // @ts-ignore - Scale matrix calculated but applied directly
    const _scaleMatrix = new THREE.Matrix4().makeScale(scale, scale, scale);
    
    // Step 7: Apply user rotation if provided
    let rotationMatrix = new THREE.Matrix4();
    if (rotation) {
      const euler = new THREE.Euler(
        rotation.x !== undefined ? THREE.MathUtils.degToRad(rotation.x) : 0,
        rotation.y !== undefined ? THREE.MathUtils.degToRad(rotation.y) : 0,
        rotation.z !== undefined ? THREE.MathUtils.degToRad(rotation.z) : 0,
        'XYZ'
      );
      rotationMatrix.makeRotationFromEuler(euler);
    }
    
    // Step 8: Coordinate correction
    // Three.js: X=right, Y=up, Z=forward (right-handed)
    // ENU: X=East, Y=North, Z=Up (right-handed)
    // 
    // We need to transform Three.js model space to ENU space
    // Standard approach: rotate -90° around X to align Y-up with Z-up
    // This gives: (X, Y, Z) → (X, Z, -Y)
    // 
    // However, we might need additional rotation to properly align forward direction
    // Let's try: -90° X, then 180° Y to fix the Z→Y mapping
    // Even though 180° Y flips X, the ENU frame might account for this
    const rotateX = new THREE.Matrix4().makeRotationX(-Math.PI / 2); // -90° around X: Y→Z, Z→-Y
    const rotateY = new THREE.Matrix4().makeRotationY(Math.PI); // 180° around Y: fixes Z→Y, but flips X
    const coordinateCorrection = new THREE.Matrix4()
      .multiplyMatrices(rotateX, rotateY);
    // Result: (X, Y, Z) → (-X, Z, Y)
    // This flips X, but the ENU frame orientation should handle this correctly
    
    // Step 9: Center the model so its center point aligns with the geographic position
    // Calculate the offset needed to move the model's center to the origin
    // The model center is calculated from the bounding box, so we need to translate by -center
    // This ensures the model's center (not its origin) will be at the geographic position
    const centerOffset = new THREE.Vector3(
      -modelCenter.x,
      -modelCenter.y,
      -modelCenter.z
    );
    // @ts-ignore - Center offset matrix calculated but applied directly
    const _centerOffsetMatrix = centerOffset.lengthSq() > 0.0001 // Only apply if offset is significant
      ? new THREE.Matrix4().makeTranslation(centerOffset.x, centerOffset.y, centerOffset.z)
      : new THREE.Matrix4(); // Identity matrix if model is already centered
    
    // Step 10: Apply height offset to lift model so bottom sits on surface
    // After centering, the model's center is at the origin
    // The bottom position relative to center is: box.min.y - modelCenter.y
    // To place the bottom at the surface (height 0), we need to lift the model by half its height
    // But since the center is at the geographic position, we want the center at that height
    // So we don't need a height offset - the center will be at the geographic position's height
    // However, if we want the bottom to sit on the surface, we need to adjust
    // For now, we'll keep the center at the geographic position (no height offset)
    // The model will be positioned with its center at the specified height
    const heightOffset = 0; // No height offset - center aligns with geographic position
    
    // Create a translation matrix (identity since we're not applying height offset)
    // @ts-ignore - Height offset matrix calculated but applied directly
    const _heightOffsetMatrix = new THREE.Matrix4(); // Identity matrix - center at geographic position
    
    console.log(`[CesiumThreeJSIntegrator] Model ${id} centering:`, {
      modelCenter: { x: modelCenter.x, y: modelCenter.y, z: modelCenter.z },
      centerOffset: { x: centerOffset.x, y: centerOffset.y, z: centerOffset.z },
      heightOffset: heightOffset,
      note: 'Model center will align with geographic position (longitude, latitude, height)'
    });
    
    // Store model configuration for per-frame updates
    // This ensures the model stays pinned to the ground even when camera rotates
    this.modelConfigs.set(id, {
      position: { ...position },
      scale: scale,
      rotation: rotation ? { ...rotation } : undefined,
      centerOffset: centerOffset.clone(),
      coordinateCorrection: coordinateCorrection.clone(),
      sceneId: targetSceneId
    });
    
    // Set initial matrix (will be updated every frame in render loop)
    model.matrixAutoUpdate = false; // We'll update manually every frame to keep models pinned
    
    // Initial matrix calculation (will be recalculated every frame)
    this.updateModelMatrix(id);
    
    // Set userData on model and all children for click detection
    if (!model.userData) {
      model.userData = {};
    }
    model.userData.modelId = id;
    
    // Ensure all child meshes maintain their materials and textures
    model.traverse((child) => {
      // Set userData on all children for click detection
      if (!child.userData) {
        child.userData = {};
      }
      child.userData.modelId = id;
      
      if (child instanceof THREE.Mesh) {
        // Ensure material is properly set and visible
        if (child.material) {
          if (Array.isArray(child.material)) {
            child.material.forEach((mat) => {
              if (mat) {
                mat.needsUpdate = true;
                // Ensure textures are properly loaded
                if ('map' in mat && mat.map) {
                  mat.map.needsUpdate = true;
                }
              }
            });
          } else {
            child.material.needsUpdate = true;
            // Ensure textures are properly loaded
            if ('map' in child.material && child.material.map) {
              child.material.map.needsUpdate = true;
            }
          }
        }
        // Update matrix world to ensure proper rendering
        child.updateMatrixWorld(true);
      }
    });

    // Add model to the target scene's group
    const targetScene = sceneData || this.scenes.get(this.defaultSceneId)!;
    targetScene.group.add(model);
    targetScene.models.add(id);
    this.models.set(id, model);

    // Set up animations from GLTF/FBX if provided
    if (config.animations && config.animations.length > 0) {
      const animationConfig = config.animationConfig || {};
      const enabled = animationConfig.enabled !== false; // Default to true
      
      if (enabled) {
        // Create AnimationMixer for this model
        const mixer = new THREE.AnimationMixer(model);
        
        // Get the animation clip to play
        const clipIndex = animationConfig.clipIndex !== undefined ? animationConfig.clipIndex : 0;
        const clip = config.animations[clipIndex];
        
        if (clip) {
          const action = mixer.clipAction(clip);
          
          // Configure action
          // setLoop now requires 2 parameters: mode and repetitions
          if (animationConfig.loop !== undefined) {
            action.setLoop(
              animationConfig.loop ? THREE.LoopRepeat : THREE.LoopOnce,
              Infinity // repetitions
            );
          } else {
            action.setLoop(THREE.LoopRepeat, Infinity); // Default to looping
          }
          
          if (animationConfig.timeScale !== undefined) {
            action.timeScale = animationConfig.timeScale;
          }
          
          // Play the animation
          action.play();
          
          // Track the mixer
          this.animationMixers.add(mixer);
          
          // Store animation data in model's userData for reference
          if (!model.userData) {
            model.userData = {};
          }
          model.userData._gltfAnimations = {
            mixer,
            action,
            clips: config.animations,
            currentClipIndex: clipIndex
          };
          
          console.log(`[CesiumThreeJSIntegrator] Model ${id} animation setup:`, {
            clipName: clip.name,
            clipIndex,
            totalClips: config.animations.length,
            loop: animationConfig.loop !== false,
            timeScale: animationConfig.timeScale || 1.0
          });
        } else {
          console.warn(`[CesiumThreeJSIntegrator] Model ${id} animation clip index ${clipIndex} not found (total: ${config.animations.length})`);
        }
      } else {
        console.log(`[CesiumThreeJSIntegrator] Model ${id} has ${config.animations.length} animation(s) but animations are disabled`);
      }
    }
    
    // Collect and track animation mixers from this model (including any from userData)
    const mixers = collectAnimationMixers(model);
    mixers.forEach(mixer => {
      this.animationMixers.add(mixer);
    });

    console.log(`[CesiumThreeJSIntegrator] Model ${id} added at position:`, position);
    
    // Mark that rendering is needed
    this.markNeedsRender();
    
    // Log material information for debugging
    let materialCount = 0;
    let textureCount = 0;
    model.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material) {
        materialCount++;
        if (Array.isArray(child.material)) {
          child.material.forEach((mat) => {
            if (mat && 'map' in mat && mat.map) {
              textureCount++;
            }
          });
        } else if ('map' in child.material && child.material.map) {
          textureCount++;
        }
      }
    });
    console.log(`[CesiumThreeJSIntegrator] Model ${id} has ${materialCount} materials and ${textureCount} textures`);
  }

  /**
   * Remove a model from the scene
   * 
   * @param id - Model identifier
   */
  removeModel(id: string): void {
    const model = this.models.get(id);
    const config = this.modelConfigs.get(id);
    
    if (model) {
      // Remove animation mixers associated with this model
      const mixers = collectAnimationMixers(model);
      mixers.forEach(mixer => {
        // Stop all actions
        mixer.stopAllAction();
        // Remove from tracking
        this.animationMixers.delete(mixer);
      });
      
      // Remove from the scene it belongs to
      const sceneId = config?.sceneId || this.defaultSceneId;
      const sceneData = this.scenes.get(sceneId);
      if (sceneData) {
        sceneData.group.remove(model);
        sceneData.models.delete(id);
      } else {
        // Fallback: remove from main scene
      this.threeScene.remove(model);
      }
      // Dispose of geometry and materials
      model.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          if (child.geometry) {
            child.geometry.dispose();
          }
          if (child.material) {
            if (Array.isArray(child.material)) {
              child.material.forEach((mat) => mat.dispose());
            } else {
              child.material.dispose();
            }
          }
        }
      });
      this.models.delete(id);
      console.log(`[CesiumThreeJSIntegrator] Model ${id} removed`);
      
      // Mark that rendering is needed
      this.markNeedsRender();
    }
    
    // Remove associated marker
    const marker = this.markers.get(id);
    if (marker) {
      const sceneId = config?.sceneId || this.defaultSceneId;
      const sceneData = this.scenes.get(sceneId);
      if (sceneData) {
        sceneData.scene.remove(marker);
      } else {
      this.threeScene.remove(marker);
      }
      marker.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          if (child.geometry) {
            child.geometry.dispose();
          }
          if (child.material) {
            if (Array.isArray(child.material)) {
              child.material.forEach((mat) => mat.dispose());
            } else {
              child.material.dispose();
            }
          }
        }
      });
      this.markers.delete(id);
      console.log(`[CesiumThreeJSIntegrator] Marker ${id} removed`);
    }
    
    // Remove associated bounding box
    const boxHelper = this.boundingBoxes.get(id);
    if (boxHelper) {
      const sceneId = config?.sceneId || this.defaultSceneId;
      const sceneData = this.scenes.get(sceneId);
      if (sceneData) {
        sceneData.scene.remove(boxHelper);
      } else {
      this.threeScene.remove(boxHelper);
      }
      if (boxHelper.geometry) {
        boxHelper.geometry.dispose();
      }
      if (boxHelper.material) {
        boxHelper.material.dispose();
      }
      this.boundingBoxes.delete(id);
      console.log(`[CesiumThreeJSIntegrator] Bounding box ${id} removed`);
    }
    
    // Remove model configuration
    this.modelConfigs.delete(id);
  }

  /**
   * Update model position
   * 
   * @param id - Model identifier
   * @param position - New position
   */
  updateModelPosition(
    id: string,
    position: { longitude: number; latitude: number; height: number }
  ): void {
    const config = this.modelConfigs.get(id);
    if (!config) {
      console.warn(`[CesiumThreeJSIntegrator] Model ${id} configuration not found`);
      return;
    }

    // Update stored position - the matrix will be recalculated in the next render frame
    config.position = { ...position };
    
    // Mark that rendering is needed
    this.markNeedsRender();
  }

  /**
   * Synchronize Three.js camera with Cesium camera
   * This must be called every frame for proper rendering
   * 
   * Reference: https://cesium.com/blog/2017/10/23/integrating-cesium-with-threejs/
   */
  private syncCameras(): void {
    if (!this.viewer || !this.viewer.camera) {
      return;
    }

    // Get Cesium's camera view matrix (transforms from world to view space)
    // Cesium uses column-major, Three.js uses row-major
    const cvm = this.viewer.camera.viewMatrix;

    // Convert Cesium's column-major view matrix to Three.js row-major format
    // The view matrix transforms from world to view space, so we need to invert it
    // to get the camera's world transformation matrix
    // Set matrixWorldInverse directly (this is the view matrix)
    this.threeCamera.matrixWorldInverse.set(
      cvm[0], cvm[4], cvm[8], cvm[12],
      cvm[1], cvm[5], cvm[9], cvm[13],
      cvm[2], cvm[6], cvm[10], cvm[14],
      cvm[3], cvm[7], cvm[11], cvm[15]
    );

    // Invert to get the camera's world matrix (transforms from world to camera space)
    this.threeCamera.matrixWorld.copy(this.threeCamera.matrixWorldInverse).invert();
    
    // For proper rendering, we need to update the camera's local matrix
    // Since the camera has no parent, matrixWorld = matrix
    // But we still need to decompose to update position/quaternion for Three.js internals
    this.threeCamera.matrix.copy(this.threeCamera.matrixWorld);
    
    // Decompose to update camera's position and quaternion (needed for Three.js rendering)
    this.threeCamera.matrix.decompose(
      this.threeCamera.position,
      this.threeCamera.quaternion,
      this.threeCamera.scale
    );

    // Update camera projection matrix to match Cesium's exactly
    // Use Cesium's projection matrix directly to ensure perfect match
    const cesiumProjectionMatrix = this.viewer.camera.frustum.projectionMatrix;
    
    // Convert Cesium's column-major projection matrix to Three.js row-major format
    // Three.js expects the projection matrix in a specific format
    const projArray = this.cesium.Matrix4.toArray(cesiumProjectionMatrix);
    this.threeCamera.projectionMatrix.set(
      projArray[0], projArray[4], projArray[8], projArray[12],
      projArray[1], projArray[5], projArray[9], projArray[13],
      projArray[2], projArray[6], projArray[10], projArray[14],
      projArray[3], projArray[7], projArray[11], projArray[15]
    );
    
    // Invert to get the inverse projection matrix (needed for Three.js)
    this.threeCamera.projectionMatrixInverse.copy(this.threeCamera.projectionMatrix).invert();
    
    // Also update the camera's internal projection parameters for consistency
    // (though we're using the matrix directly)
    const width = this.threeCanvas.clientWidth;
    const height = this.threeCanvas.clientHeight;
    this.threeCamera.aspect = width / height;
    
    if (this.viewer.camera.frustum instanceof this.cesium.PerspectiveFrustum) {
      const cesiumFov = this.viewer.camera.frustum.fov;
      this.threeCamera.fov = cesiumFov !== undefined ? this.cesium.Math.toDegrees(cesiumFov) : 60;
    }
    
    this.threeCamera.near = this.viewer.camera.frustum.near;
    this.threeCamera.far = this.viewer.camera.frustum.far;
  }

  /**
   * Render loop - synchronizes cameras and renders Three.js scene
   */
  /**
   * Update bounding box helpers to match model transformations
   */
  private updateBoundingBoxes(): void {
    this.boundingBoxes.forEach((boxHelper, id) => {
      const model = this.models.get(id);
      if (model) {
        // BoxHelper automatically updates when we call update()
        boxHelper.update();
      }
    });
  }

  /**
   * Update a model's transformation matrix based on its stored configuration
   * This recalculates the ENU frame every frame to keep models pinned to the ground
   */
  private updateModelMatrix(id: string): void {
    const model = this.models.get(id);
    const config = this.modelConfigs.get(id);
    
    if (!model || !config) {
      return;
    }

    // Recalculate ENU frame every frame to ensure models stay pinned
    const modelWorldPosition = this.cesium.Cartesian3.fromDegrees(
      config.position.longitude,
      config.position.latitude,
      config.position.height
    );
    
    const enuFrame = this.cesium.Transforms.eastNorthUpToFixedFrame(modelWorldPosition);
    const enuMatrix = this.cesium.Matrix4.toArray(enuFrame);
    
    // Convert ENU matrix to Three.js format
    const threeMatrix = new THREE.Matrix4();
    threeMatrix.set(
      enuMatrix[0], enuMatrix[4], enuMatrix[8], enuMatrix[12],
      enuMatrix[1], enuMatrix[5], enuMatrix[9], enuMatrix[13],
      enuMatrix[2], enuMatrix[6], enuMatrix[10], enuMatrix[14],
      enuMatrix[3], enuMatrix[7], enuMatrix[11], enuMatrix[15]
    );
    
    // Apply scale transformation
    const scaleMatrix = new THREE.Matrix4().makeScale(config.scale, config.scale, config.scale);
    
    // Apply user rotation if provided
    let rotationMatrix = new THREE.Matrix4();
    if (config.rotation) {
      const euler = new THREE.Euler(
        config.rotation.x !== undefined ? THREE.MathUtils.degToRad(config.rotation.x) : 0,
        config.rotation.y !== undefined ? THREE.MathUtils.degToRad(config.rotation.y) : 0,
        config.rotation.z !== undefined ? THREE.MathUtils.degToRad(config.rotation.z) : 0,
        'XYZ'
      );
      rotationMatrix.makeRotationFromEuler(euler);
    }
    
    // Height offset (identity - center at geographic position)
    const heightOffsetMatrix = new THREE.Matrix4();
    
    // Center offset matrix
    const centerOffsetMatrix = config.centerOffset.lengthSq() > 0.0001
      ? new THREE.Matrix4().makeTranslation(config.centerOffset.x, config.centerOffset.y, config.centerOffset.z)
      : new THREE.Matrix4();
    
    // Combine transformations in correct order
    // Order: ENU * coordinateCorrection * rotation * scale * heightOffset * centerOffset
    const finalMatrix = new THREE.Matrix4()
      .copy(threeMatrix)
      .multiply(config.coordinateCorrection)
      .multiply(rotationMatrix)
      .multiply(scaleMatrix)
      .multiply(heightOffsetMatrix)
      .multiply(centerOffsetMatrix);
    
    // Update model's local matrix
    model.matrix.copy(finalMatrix);
  }

  private render(): void {
    if (!this.isInitialized) {
      return;
    }

    // Calculate delta time for animations
    const currentTime = performance.now() / 1000; // Convert to seconds
    const deltaTime = this.lastAnimationTime > 0 
      ? currentTime - this.lastAnimationTime 
      : 0.016; // Default to ~60fps on first frame
    this.lastAnimationTime = currentTime;

    // Synchronize cameras
    this.syncCameras();

    // Update all model matrices every frame to keep them pinned to the ground
    // This recalculates the ENU frame which ensures models stay correctly positioned
    // even when the camera rotates
    this.models.forEach((_model, id) => {
      this.updateModelMatrix(id);
      
      // Update simple animations (rotation, position, scale)
      updateSimpleAnimation(_model, deltaTime);
      
      // Update children animations recursively
      _model.traverse((child) => {
        if (child !== _model) {
          updateSimpleAnimation(child, deltaTime);
        }
      });
      
      _model.updateMatrixWorld(true);
    });

    // Update keyframe animations (AnimationMixer)
    this.animationMixers.forEach((mixer) => {
      mixer.update(deltaTime);
    });

    // Update bounding boxes only if they're visible
    if (this.boundingBoxes.size > 0) {
      this.updateBoundingBoxes();
    }

    // Render Three.js scene
    this.threeRenderer.render(this.threeScene, this.threeCamera);
    
    // Update animation flag - check if we have any active animations
    // This includes animation mixers or models with simple animations
    this.hasActiveAnimations = this.animationMixers.size > 0 || 
      Array.from(this.models.values()).some(model => {
        const hasSimpleAnimation = model.userData._animationData?.config?.enabled === true;
        if (hasSimpleAnimation) return true;
        // Check children
        let found = false;
        model.traverse(child => {
          if (child.userData._animationData?.config?.enabled === true) {
            found = true;
          }
        });
        return found;
      });
  }

  /**
   * Start a low-frequency animation check loop (only runs if animations exist)
   * This ensures animations continue even when Cesium isn't rendering
   */
  private startAnimationCheckLoop(): void {
    if (this.animationFrameId !== null) {
      return; // Already running
    }
    
    const checkAnimations = () => {
      if (!this.isInitialized) {
        return;
      }
      
      // Only continue loop if we have active animations
      if (this.hasActiveAnimations || this.animationMixers.size > 0) {
        // Force a render on next Cesium frame
        this.needsRender = true;
        this.animationFrameId = requestAnimationFrame(checkAnimations);
      } else {
        // No animations, stop the check loop
        this.animationFrameId = null;
      }
    };
    
    // Start with a longer interval to reduce overhead
    this.animationFrameId = requestAnimationFrame(checkAnimations);
  }

  /**
   * Stop the render loop and animation check
   */
  private stopRenderLoop(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    
    // Remove Cesium render event listener
    if (this.renderEventListener) {
      this.viewer.scene.postRender.removeEventListener(this.renderEventListener);
      this.renderEventListener = null;
    }
  }
  
  /**
   * Mark that a render is needed (call this when models are added/removed/updated)
   */
  private markNeedsRender(): void {
    this.needsRender = true;
    // Restart animation check if it stopped
    if (this.animationFrameId === null && (this.hasActiveAnimations || this.animationMixers.size > 0)) {
      this.startAnimationCheckLoop();
    }
  }

  /**
   * Handle window resize
   */
  private handleResize(): void {
    if (!this.threeCanvas || !this.threeCanvas.parentNode) {
      return;
    }

    const parent = this.threeCanvas.parentNode as HTMLElement;
    if (!parent) {
      return;
    }

    const width = parent.clientWidth;
    const height = parent.clientHeight;

    this.threeRenderer.setSize(width, height);
    this.threeCamera.aspect = width / height;
    this.threeCamera.updateProjectionMatrix();
  }

  /**
   * Get Three.js scene (for advanced usage)
   */
  getScene(): THREE.Scene {
    return this.threeScene;
  }

  /**
   * Get Three.js camera (for advanced usage)
   */
  getCamera(): THREE.PerspectiveCamera {
    return this.threeCamera;
  }

  /**
   * Get Three.js renderer (for advanced usage)
   */
  getRenderer(): THREE.WebGLRenderer {
    return this.threeRenderer;
  }

  /**
   * Dispose of all resources
   */
  dispose(): void {
    // Stop render loop
    this.stopRenderLoop();

    // Remove all models (this will also remove markers)
    this.models.forEach((_model, id) => {
      this.removeModel(id);
    });
    this.models.clear();
    this.markers.clear();
    
    // Remove all scenes (except default)
    const sceneIds = Array.from(this.scenes.keys()).filter(id => id !== this.defaultSceneId);
    sceneIds.forEach(sceneId => {
      this.removeScene(sceneId);
    });

    // Dispose of renderer
    if (this.threeRenderer) {
      this.threeRenderer.dispose();
    }

    // Remove canvas safely
    if (this.threeCanvas && this.threeCanvas.parentNode) {
      try {
        this.threeCanvas.parentNode.removeChild(this.threeCanvas);
      } catch (error) {
        console.warn('[CesiumThreeJSIntegrator] Error removing canvas:', error);
      }
    }

    // Remove resize listener
    window.removeEventListener('resize', this.handleResize.bind(this));

    this.isInitialized = false;
    console.log('[CesiumThreeJSIntegrator] Disposed');
  }
}

