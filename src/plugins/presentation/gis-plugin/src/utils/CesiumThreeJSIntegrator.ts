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
 */

import * as THREE from 'three';
import type * as Cesium from 'cesium';

export interface ThreeJSModelConfig {
  model: THREE.Object3D;
  position: { longitude: number; latitude: number; height: number };
  scale?: number;
  rotation?: { x?: number; y?: number; z?: number };
}

export class CesiumThreeJSIntegrator {
  private cesium: typeof Cesium;
  private viewer: Cesium.Viewer;
  private threeScene: THREE.Scene;
  private threeCamera: THREE.PerspectiveCamera;
  private threeRenderer: THREE.WebGLRenderer;
  private threeCanvas: HTMLCanvasElement;
  private models: Map<string, THREE.Object3D> = new Map();
  private animationFrameId: number | null = null;
  private isInitialized: boolean = false;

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
    
    // Initialize Three.js scene
    this.threeScene = new THREE.Scene();
    
    // Create Three.js camera
    this.threeCamera = new THREE.PerspectiveCamera(
      75,
      container.clientWidth / container.clientHeight,
      0.1,
      1000000
    );
    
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
    container.appendChild(this.threeCanvas);
    
    // Handle window resize
    window.addEventListener('resize', this.handleResize.bind(this));
  }

  /**
   * Initialize and start rendering loop
   */
  initialize(): void {
    if (this.isInitialized) {
      console.warn('[CesiumThreeJSIntegrator] Already initialized');
      return;
    }
    
    this.isInitialized = true;
    this.startRenderLoop();
  }

  /**
   * Add a Three.js model to the scene
   * 
   * @param id - Unique identifier for the model
   * @param config - Model configuration
   */
  addModel(id: string, config: ThreeJSModelConfig): void {
    if (this.models.has(id)) {
      console.warn(`[CesiumThreeJSIntegrator] Model ${id} already exists, removing old one`);
      this.removeModel(id);
    }

    const { model, position, scale = 1.0, rotation } = config;

    // Step 1: Convert cartographic coordinates to Cesium world coordinates
    const modelWorldPosition = this.cesium.Cartesian3.fromDegrees(
      position.longitude,
      position.latitude,
      position.height
    );

    // Step 2: Create local ENU (East-North-Up) reference frame at the target position
    const enuFrame = this.cesium.Transforms.eastNorthUpToFixedFrame(modelWorldPosition);

    // Step 3: Convert Cesium world position to Three.js coordinates
    // Cesium uses geocentric coordinates (meters from Earth center)
    // Three.js uses local Cartesian coordinates
    // We use the ENU frame to transform local offsets, but the position itself
    // comes from the world position converted to Three.js space
    const modelPosition = new THREE.Vector3(
      modelWorldPosition.x,
      modelWorldPosition.y,
      modelWorldPosition.z
    );

    // Step 4: Position the model
    model.position.copy(modelPosition);

    // Step 5: Apply scale
    if (scale !== 1.0) {
      model.scale.setScalar(scale);
    }

    // Step 6: Apply rotation if provided
    if (rotation) {
      if (rotation.x !== undefined) {
        model.rotation.x = THREE.MathUtils.degToRad(rotation.x);
      }
      if (rotation.y !== undefined) {
        model.rotation.y = THREE.MathUtils.degToRad(rotation.y);
      }
      if (rotation.z !== undefined) {
        model.rotation.z = THREE.MathUtils.degToRad(rotation.z);
      }
    }

    // Step 7: Orient model for Cesium's coordinate system using ENU frame
    // The ENU frame matrix contains the orientation information
    // Extract rotation matrix from ENU frame (first 3x3 submatrix)
    const enuMatrix = this.cesium.Matrix4.toArray(enuFrame);
    const enuRotation = new THREE.Matrix4();
    enuRotation.set(
      enuMatrix[0], enuMatrix[1], enuMatrix[2], 0,   // X axis (East)
      enuMatrix[4], enuMatrix[5], enuMatrix[6], 0,   // Y axis (North)
      enuMatrix[8], enuMatrix[9], enuMatrix[10], 0, // Z axis (Up)
      0, 0, 0, 1
    );
    
    // Apply ENU orientation to model
    // Combine rotation with position and scale
    model.matrix.copy(enuRotation);
    model.matrix.setPosition(modelPosition);
    model.matrix.decompose(model.position, model.quaternion, model.scale);

    // Add model to scene
    this.threeScene.add(model);
    this.models.set(id, model);

    console.log(`[CesiumThreeJSIntegrator] Model ${id} added at position:`, position);
  }

  /**
   * Remove a model from the scene
   * 
   * @param id - Model identifier
   */
  removeModel(id: string): void {
    const model = this.models.get(id);
    if (model) {
      this.threeScene.remove(model);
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
    }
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
    const model = this.models.get(id);
    if (!model) {
      console.warn(`[CesiumThreeJSIntegrator] Model ${id} not found`);
      return;
    }

    // Convert to world coordinates
    const modelWorldPosition = this.cesium.Cartesian3.fromDegrees(
      position.longitude,
      position.latitude,
      position.height
    );

    // Create ENU frame
    const enuFrame = this.cesium.Transforms.eastNorthUpToFixedFrame(modelWorldPosition);
    const enuMatrix = this.cesium.Matrix4.toArray(enuFrame);

    // Update position
    const newPosition = new THREE.Vector3(
      enuMatrix[12],
      enuMatrix[13],
      enuMatrix[14]
    );
    model.position.copy(newPosition);

    // Update orientation
    const enuRotation = new THREE.Matrix4();
    enuRotation.set(
      enuMatrix[0], enuMatrix[1], enuMatrix[2], 0,
      enuMatrix[4], enuMatrix[5], enuMatrix[6], 0,
      enuMatrix[8], enuMatrix[9], enuMatrix[10], 0,
      0, 0, 0, 1
    );
    model.matrix.copy(enuRotation);
    model.matrix.setPosition(newPosition);
    model.matrix.decompose(model.position, model.quaternion, model.scale);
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

    // Get Cesium's camera view matrix
    const cvm = this.viewer.camera.viewMatrix;

    // Apply the inverse view matrix to the Three.js camera to synchronize viewpoints
    // Cesium's view matrix transforms from world to view space
    // We need to invert it to get the world-to-view transformation for Three.js
    // The view matrix is column-major, so we transpose it for row-major Three.js
    this.threeCamera.matrixWorld.set(
      cvm[0], cvm[4], cvm[8], cvm[12],
      cvm[1], cvm[5], cvm[9], cvm[13],
      cvm[2], cvm[6], cvm[10], cvm[14],
      cvm[3], cvm[7], cvm[11], cvm[15]
    );

    // Invert to get view-to-world transformation
    this.threeCamera.matrixWorldInverse.copy(this.threeCamera.matrixWorld).invert();

    // Update camera projection matrix to match Cesium's
    const width = this.threeCanvas.clientWidth;
    const height = this.threeCanvas.clientHeight;
    const aspect = width / height;
    
    // Get FOV from Cesium camera frustum
    let fov: number;
    if (this.viewer.camera.frustum instanceof this.cesium.PerspectiveFrustum) {
      fov = this.cesium.Math.toDegrees(this.viewer.camera.frustum.fov);
    } else {
      // Fallback for other frustum types
      fov = 60; // Default FOV
    }
    
    this.threeCamera.aspect = aspect;
    this.threeCamera.fov = fov;
    this.threeCamera.near = this.viewer.camera.frustum.near;
    this.threeCamera.far = this.viewer.camera.frustum.far;
    this.threeCamera.updateProjectionMatrix();
  }

  /**
   * Render loop - synchronizes cameras and renders Three.js scene
   */
  private render(): void {
    if (!this.isInitialized) {
      return;
    }

    // Synchronize cameras
    this.syncCameras();

    // Render Three.js scene
    this.threeRenderer.render(this.threeScene, this.threeCamera);

    // Continue render loop
    this.animationFrameId = requestAnimationFrame(() => this.render());
  }

  /**
   * Start the render loop
   */
  private startRenderLoop(): void {
    if (this.animationFrameId !== null) {
      return; // Already running
    }
    this.render();
  }

  /**
   * Stop the render loop
   */
  private stopRenderLoop(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  /**
   * Handle window resize
   */
  private handleResize(): void {
    if (!this.threeCanvas || !this.threeCanvas.parentElement) {
      return;
    }

    const width = this.threeCanvas.parentElement.clientWidth;
    const height = this.threeCanvas.parentElement.clientHeight;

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

    // Remove all models
    this.models.forEach((model, id) => {
      this.removeModel(id);
    });
    this.models.clear();

    // Dispose of renderer
    if (this.threeRenderer) {
      this.threeRenderer.dispose();
    }

    // Remove canvas
    if (this.threeCanvas && this.threeCanvas.parentElement) {
      this.threeCanvas.parentElement.removeChild(this.threeCanvas);
    }

    // Remove resize listener
    window.removeEventListener('resize', this.handleResize.bind(this));

    this.isInitialized = false;
    console.log('[CesiumThreeJSIntegrator] Disposed');
  }
}

