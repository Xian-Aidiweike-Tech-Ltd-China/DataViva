import * as THREE from 'three';
import type * as Cesium from 'cesium';

/**
 * Three.js object with geographic positioning information
 */
export interface ThreeJSObject {
  mesh: THREE.Object3D;
  minWGS84: [number, number]; // [longitude, latitude]
  maxWGS84: [number, number]; // [longitude, latitude]
  center?: [number, number, number]; // [longitude, latitude, height] - optional explicit center
}

/**
 * Integration configuration following Cesium blog approach
 * https://cesium.com/blog/2017/10/23/integrating-cesium-with-threejs/
 */
export interface IntegrationConfig {
  cesiumContainer: HTMLElement;
  threeContainer?: HTMLElement;
  syncCamera?: boolean;
  useDefaultRenderLoop?: boolean;
  threejsOptions?: {
    fov?: number;
    near?: number;
    far?: number;
    alpha?: boolean;
    antialias?: boolean;
  };
}

/**
 * Cesium-Three.js integrator following the official Cesium blog approach
 * Implements proper camera synchronization and coordinate transformation
 */
export class CesiumThreeJSIntegrator {
  private cesium: typeof Cesium;
  private cesiumViewer: Cesium.Viewer | null = null;
  private threeRenderer: THREE.WebGLRenderer | null = null;
  private threeScene: THREE.Scene | null = null;
  private threeCamera: THREE.PerspectiveCamera | null = null;
  private threeContainer: HTMLElement | null = null;
  private cesiumContainer: HTMLElement;
  private threeObjects: ThreeJSObject[] = [];
  private animationFrameId: number | null = null;
  private config: IntegrationConfig;
  private isInitialized: boolean = false;

  constructor(cesium: typeof Cesium, config: IntegrationConfig) {
    this.cesium = cesium;
    this.config = config;
    this.cesiumContainer = config.cesiumContainer;
    this.threeContainer = config.threeContainer || null;
  }

  /**
   * Initialize Cesium viewer (following blog approach)
   */
  async initializeCesium(): Promise<Cesium.Viewer> {
    const options: any = {
      useDefaultRenderLoop: this.config.useDefaultRenderLoop !== undefined 
        ? this.config.useDefaultRenderLoop 
        : false, // Disable default render loop for synchronization
      selectionIndicator: false,
      homeButton: false,
      sceneModePicker: false,
      navigationHelpButton: false,
      infoBox: false,
      navigationInstructionsInitiallyVisible: false,
      animation: false,
      timeline: false,
      fullscreenButton: false,
      geocoder: false,
      automaticallyTrackDataSourceClocks: false,
      dataSources: null,
      clock: null,
      terrainShadows: this.cesium.ShadowMode.DISABLED,
      contextOptions: {
        webgl: {
          alpha: false,
          antialias: true,
          preserveDrawingBuffer: true,
          failIfMajorPerformanceCaveat: false,
          depth: true,
          stencil: false
        }
      },
      targetFrameRate: 60,
      resolutionScale: 1.0,
      orderIndependentTranslucency: true
    };

    this.cesiumViewer = new this.cesium.Viewer(this.cesiumContainer, options);
    
    return this.cesiumViewer;
  }

  /**
   * Initialize Three.js renderer (following blog approach)
   */
  initializeThreeJS(): void {
    if (!this.cesiumViewer) {
      throw new Error('Cesium viewer must be initialized first');
    }

    // Create Three.js container if not provided
    if (!this.threeContainer) {
      this.threeContainer = document.createElement('div');
      this.threeContainer.style.position = 'absolute';
      this.threeContainer.style.top = '0';
      this.threeContainer.style.left = '0';
      this.threeContainer.style.width = '100%';
      this.threeContainer.style.height = '100%';
      this.threeContainer.style.pointerEvents = 'none'; // Allow Cesium controls to work
      this.cesiumContainer.appendChild(this.threeContainer);
    }

    const width = this.cesiumContainer.clientWidth;
    const height = this.cesiumContainer.clientHeight;
    const aspect = width / height;
    
    const fov = this.config.threejsOptions?.fov || 45;
    const near = this.config.threejsOptions?.near || 1;
    const far = this.config.threejsOptions?.far || 10 * 1000 * 1000; // Far enough for planet-scale

    // Initialize Three.js scene
    this.threeScene = new THREE.Scene();
    
    // Initialize Three.js camera
    this.threeCamera = new THREE.PerspectiveCamera(fov, aspect, near, far);
    
    // Initialize Three.js renderer
    this.threeRenderer = new THREE.WebGLRenderer({
      alpha: this.config.threejsOptions?.alpha !== undefined 
        ? this.config.threejsOptions.alpha 
        : true,
      antialias: this.config.threejsOptions?.antialias !== undefined
        ? this.config.threejsOptions.antialias
        : true,
      canvas: undefined // Will create its own canvas
    });
    
    this.threeRenderer.setSize(width, height);
    this.threeRenderer.setPixelRatio(window.devicePixelRatio);
    this.threeContainer.appendChild(this.threeRenderer.domElement);

    this.isInitialized = true;
  }

  /**
   * Add a Three.js object with geographic bounds
   */
  addThreeJSObject(object: ThreeJSObject): void {
    if (!this.threeScene) {
      throw new Error('Three.js scene not initialized');
    }

    // Ensure object is properly oriented for Cesium's Y-up system
    // Three.js uses Z-up, Cesium uses Y-up
    this.threeScene.add(object.mesh);
    this.threeObjects.push(object);
  }

  /**
   * Remove a Three.js object
   */
  removeThreeJSObject(mesh: THREE.Object3D): void {
    if (!this.threeScene) return;
    
    this.threeScene.remove(mesh);
    this.threeObjects = this.threeObjects.filter(obj => obj.mesh !== mesh);
  }

  /**
   * Start the render loop (following blog approach)
   */
  startRenderLoop(): void {
    if (!this.isInitialized || !this.cesiumViewer || !this.threeRenderer || !this.threeCamera) {
      throw new Error('Integrator not fully initialized');
    }

    const loop = () => {
      this.animationFrameId = requestAnimationFrame(loop);
      this.renderCesium();
      this.renderThreeJS();
    };

    loop();
  }

  /**
   * Stop the render loop
   */
  stopRenderLoop(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  /**
   * Render Cesium (following blog approach)
   */
  private renderCesium(): void {
    if (this.cesiumViewer) {
      this.cesiumViewer.render();
    }
  }

  /**
   * Render Three.js objects synchronized with Cesium camera (following blog approach)
   */
  private renderThreeJS(): void {
    if (!this.cesiumViewer || !this.threeRenderer || !this.threeCamera || !this.threeScene) {
      return;
    }

    // Update Three.js camera FOV to match Cesium (following blog approach)
    const cesiumFov = this.cesium.Math.toDegrees(this.cesiumViewer.camera.frustum.fovy);
    this.threeCamera.fov = cesiumFov;
    this.threeCamera.updateProjectionMatrix();

    // Helper function to convert Cesium Cartesian3 to Three.js Vector3
    const cartToVec = (cart: any): THREE.Vector3 => {
      return new THREE.Vector3(cart.x, cart.y, cart.z);
    };

    // Configure Three.js meshes to stand against globe center position (following blog approach)
    for (const obj of this.threeObjects) {
      const minWGS84 = obj.minWGS84;
      const maxWGS84 = obj.maxWGS84;

      // Use explicit center if provided, otherwise calculate from bounds
      let center: any;
      if (obj.center) {
        center = this.cesium.Cartesian3.fromDegrees(
          obj.center[0],
          obj.center[1],
          obj.center[2] || 0
        );
      } else {
        // Convert lat/long center position to Cartesian3
        center = this.cesium.Cartesian3.fromDegrees(
          (minWGS84[0] + maxWGS84[0]) / 2,
          (minWGS84[1] + maxWGS84[1]) / 2,
          0
        );
      }

      // Get forward direction for orienting model
      const centerHigh = this.cesium.Cartesian3.fromDegrees(
        obj.center ? obj.center[0] : (minWGS84[0] + maxWGS84[0]) / 2,
        obj.center ? obj.center[1] : (minWGS84[1] + maxWGS84[1]) / 2,
        (obj.center ? obj.center[2] : 0) + 1
      );

      // Use direction from bottom left to top left as up-vector (ENU - East-North-Up)
      const bottomLeft = cartToVec(
        this.cesium.Cartesian3.fromDegrees(minWGS84[0], minWGS84[1])
      );
      const topLeft = cartToVec(
        this.cesium.Cartesian3.fromDegrees(minWGS84[0], maxWGS84[1])
      );
      const latDir = new THREE.Vector3().subVectors(bottomLeft, topLeft).normalize();

      // Configure entity position and orientation (following blog approach)
      obj.mesh.position.copy(center);
      obj.mesh.lookAt(centerHigh);
      obj.mesh.up.copy(latDir);
    }

    // Clone Cesium Camera projection position (following blog approach)
    // This ensures Three.js objects appear at the same place as on the Cesium Globe
    this.threeCamera.matrixAutoUpdate = false;
    const cvm = this.cesiumViewer.camera.viewMatrix;
    const civm = this.cesiumViewer.camera.inverseViewMatrix;
    
    // Set Three.js camera matrix from Cesium's inverse view matrix
    this.threeCamera.matrixWorld.set(
      civm[0], civm[4], civm[8], civm[12],
      civm[1], civm[5], civm[9], civm[13],
      civm[2], civm[6], civm[10], civm[14],
      civm[3], civm[7], civm[11], civm[15]
    );
    
    // Set inverse matrix from Cesium's view matrix
    this.threeCamera.matrixWorldInverse.set(
      cvm[0], cvm[4], cvm[8], cvm[12],
      cvm[1], cvm[5], cvm[9], cvm[13],
      cvm[2], cvm[6], cvm[10], cvm[14],
      cvm[3], cvm[7], cvm[11], cvm[15]
    );
    
    this.threeCamera.lookAt(new THREE.Vector3(0, 0, 0));

    // Update camera aspect ratio and render size
    const width = this.cesiumContainer.clientWidth;
    const height = this.cesiumContainer.clientHeight;
    const aspect = width / height;
    
    this.threeCamera.aspect = aspect;
    this.threeCamera.updateProjectionMatrix();
    
    this.threeRenderer.setSize(width, height);
    this.threeRenderer.render(this.threeScene, this.threeCamera);
  }

  /**
   * Get Cesium viewer
   */
  getCesiumViewer(): Cesium.Viewer | null {
    return this.cesiumViewer;
  }

  /**
   * Get Three.js scene
   */
  getThreeScene(): THREE.Scene | null {
    return this.threeScene;
  }

  /**
   * Get Three.js camera
   */
  getThreeCamera(): THREE.PerspectiveCamera | null {
    return this.threeCamera;
  }

  /**
   * Get Three.js renderer
   */
  getThreeRenderer(): THREE.WebGLRenderer | null {
    return this.threeRenderer;
  }

  /**
   * Dispose of resources
   */
  dispose(): void {
    this.stopRenderLoop();

    if (this.threeRenderer) {
      this.threeRenderer.dispose();
      this.threeRenderer = null;
    }

    if (this.threeScene) {
      // Dispose of all meshes
      this.threeObjects.forEach(obj => {
        if (obj.mesh instanceof THREE.Mesh) {
          obj.mesh.geometry.dispose();
          if (Array.isArray(obj.mesh.material)) {
            obj.mesh.material.forEach(mat => mat.dispose());
          } else {
            obj.mesh.material.dispose();
          }
        }
      });
      this.threeScene.clear();
      this.threeScene = null;
    }

    if (this.threeContainer && this.threeContainer.parentNode) {
      this.threeContainer.parentNode.removeChild(this.threeContainer);
      this.threeContainer = null;
    }

    this.threeObjects = [];
    this.isInitialized = false;
  }

  /**
   * Initialize complete integration (convenience method)
   */
  async initialize(): Promise<void> {
    await this.initializeCesium();
    this.initializeThreeJS();
    if (this.config.syncCamera !== false) {
      this.startRenderLoop();
    }
  }
}

