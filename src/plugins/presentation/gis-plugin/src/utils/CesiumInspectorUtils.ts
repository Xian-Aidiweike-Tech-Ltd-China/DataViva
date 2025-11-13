import * as Cesium from 'cesium';

/**
 * Cesium Inspector utility functions
 * Provides debugging and visualization tools for Cesium scenes
 */

export interface InspectorConfig {
  enabled?: boolean;
  showFrustums?: boolean;
  showFrustumPlanes?: boolean;
  performanceDisplay?: boolean;
  showBoundingSpheres?: boolean;
  showReferenceFrames?: boolean;
  showOnlySelected?: boolean;
  showTerrainBoundingVolumes?: boolean;
  terrainWireframe?: boolean;
  suspendLODUpdate?: boolean;
  showTileCoordinates?: boolean;
}

/**
 * Cesium Inspector utility class
 */
export class CesiumInspectorUtils {
  private scene: Cesium.Scene;
  // SceneInspector doesn't exist in current Cesium version
  private inspector: any = null;
  private config: InspectorConfig;

  constructor(scene: Cesium.Scene, config: InspectorConfig = {}) {
    this.scene = scene;
    this.config = config;
    this.initialize();
  }

  /**
   * Initialize the inspector
   */
  private initialize(): void {
    if (!this.scene) {
      console.warn('[CesiumInspectorUtils] Scene not available');
      return;
    }

    try {
      // SceneInspector doesn't exist in current Cesium version
      // Using scene.debugShowFrustums and other debug properties instead
      // @ts-ignore - scene.inspector may not exist in type definitions
      if ((this.scene as any).inspector) {
        this.inspector = (this.scene as any).inspector;
        this.applyConfig(this.config);
      } else {
        // Inspector not available, use alternative debug methods
        console.warn('[CesiumInspectorUtils] Scene inspector not available in this Cesium version');
      }
    } catch (error) {
      console.error('[CesiumInspectorUtils] Failed to initialize inspector:', error);
    }
  }

  /**
   * Apply configuration to inspector
   */
  private applyConfig(config: InspectorConfig): void {
    if (!this.inspector) return;

    const {
      showFrustums = false,
      showFrustumPlanes = false,
      performanceDisplay = false,
      showBoundingSpheres = false,
      showReferenceFrames = false,
      showOnlySelected = false,
      showTerrainBoundingVolumes = false,
      terrainWireframe = false,
      suspendLODUpdate = false,
      showTileCoordinates = false,
    } = config;

    // General settings
    if (this.inspector.general) {
      this.inspector.general.showFrustums = showFrustums;
      this.inspector.general.showFrustumPlanes = showFrustumPlanes;
      this.inspector.general.performanceDisplay = performanceDisplay;
    }

    // Primitives settings
    if (this.inspector.primitives) {
      this.inspector.primitives.showBoundingSphere = showBoundingSpheres;
      this.inspector.primitives.showReferenceFrame = showReferenceFrames;
      this.inspector.primitives.showOnlySelected = showOnlySelected;
    }

    // Terrain settings
    if (this.inspector.terrain) {
      this.inspector.terrain.showBoundingVolume = showTerrainBoundingVolumes;
      this.inspector.terrain.wireframe = terrainWireframe;
      this.inspector.terrain.suspendLODUpdate = suspendLODUpdate;
      this.inspector.terrain.showTileCoordinates = showTileCoordinates;
    }
  }

  /**
   * Show/hide frustums
   */
  setShowFrustums(show: boolean): void {
    if (this.inspector?.general) {
      this.inspector.general.showFrustums = show;
    }
  }

  /**
   * Show/hide frustum planes
   */
  setShowFrustumPlanes(show: boolean): void {
    if (this.inspector?.general) {
      this.inspector.general.showFrustumPlanes = show;
    }
  }

  /**
   * Show/hide performance display
   */
  setPerformanceDisplay(show: boolean): void {
    if (this.inspector?.general) {
      this.inspector.general.performanceDisplay = show;
    }
  }

  /**
   * Show/hide bounding spheres
   */
  setShowBoundingSpheres(show: boolean): void {
    if (this.inspector?.primitives) {
      this.inspector.primitives.showBoundingSphere = show;
    }
  }

  /**
   * Show/hide reference frames
   */
  setShowReferenceFrames(show: boolean): void {
    if (this.inspector?.primitives) {
      this.inspector.primitives.showReferenceFrame = show;
    }
  }

  /**
   * Show/hide only selected primitives
   */
  setShowOnlySelected(show: boolean): void {
    if (this.inspector?.primitives) {
      this.inspector.primitives.showOnlySelected = show;
    }
  }

  /**
   * Show/hide terrain bounding volumes
   */
  setShowTerrainBoundingVolumes(show: boolean): void {
    if (this.inspector?.terrain) {
      this.inspector.terrain.showBoundingVolume = show;
    }
  }

  /**
   * Enable/disable terrain wireframe
   */
  setTerrainWireframe(enabled: boolean): void {
    if (this.inspector?.terrain) {
      this.inspector.terrain.wireframe = enabled;
    }
  }

  /**
   * Suspend/resume LOD updates
   */
  setSuspendLODUpdate(suspend: boolean): void {
    if (this.inspector?.terrain) {
      this.inspector.terrain.suspendLODUpdate = suspend;
    }
  }

  /**
   * Show/hide tile coordinates
   */
  setShowTileCoordinates(show: boolean): void {
    if (this.inspector?.terrain) {
      this.inspector.terrain.showTileCoordinates = show;
    }
  }

  /**
   * Get performance statistics
   */
  getPerformanceStats(): {
    framesPerSecond: number;
    frameTime: number;
    drawCommands: number;
    triangles: number;
    geometries: number;
    textures: number;
    primitives: number;
  } {
    if (!this.scene) {
      return {
        framesPerSecond: 0,
        frameTime: 0,
        drawCommands: 0,
        triangles: 0,
        geometries: 0,
        textures: 0,
        primitives: 0,
      };
    }

    // frameState may not be directly accessible, use alternative methods
    // @ts-ignore - frameState may not exist in type definitions
    const frameState = this.scene.frameState;
    // @ts-ignore - statistics may not exist in type definitions
    const stats = frameState?.statistics;

    return {
      framesPerSecond: frameState ? 1000 / frameState.timeSinceLastFrame : 0,
      frameTime: frameState ? frameState.timeSinceLastFrame : 0,
      drawCommands: stats ? stats.drawCommands : 0,
      triangles: stats ? stats.triangles : 0,
      geometries: stats ? stats.geometries : 0,
      textures: stats ? stats.textures : 0,
      primitives: stats ? stats.primitives : 0,
    };
  }

  /**
   * Get rendering statistics
   */
  getRenderingStats(): {
    lastFrameNumber: number;
    commandsLength: number;
    overDrawStats: any;
  } {
    if (!this.scene) {
      return {
        lastFrameNumber: 0,
        commandsLength: 0,
        overDrawStats: null,
      };
    }

    // @ts-ignore - frameState may not exist in type definitions
    const frameState = this.scene.frameState;

    return {
      lastFrameNumber: frameState ? frameState.frameNumber : 0,
      commandsLength: frameState ? (frameState.commandList?.length || 0) : 0,
      overDrawStats: null, // OverDraw stats require additional setup
    };
  }

  /**
   * Get memory usage statistics
   */
  getMemoryStats(): {
    geometryMemoryMB: number;
    textureMemoryMB: number;
    batchTableMemoryMB: number;
  } {
    if (!this.scene) {
      return {
        geometryMemoryMB: 0,
        textureMemoryMB: 0,
        batchTableMemoryMB: 0,
      };
    }

    // Get statistics from 3D Tilesets if available
    let geometryMemory = 0;
    let textureMemory = 0;
    let batchTableMemory = 0;

    const primitives = this.scene.primitives;
    for (let i = 0; i < primitives.length; i++) {
      const primitive = primitives.get(i);
      if (primitive instanceof Cesium.Cesium3DTileset) {
        // @ts-ignore - statistics may not exist in type definitions
        const stats = primitive.statistics;
        if (stats) {
          geometryMemory += (stats.geometryByteLength || 0) / (1024 * 1024);
          textureMemory += (stats.texturesByteLength || 0) / (1024 * 1024);
          batchTableMemory += (stats.batchTableByteLength || 0) / (1024 * 1024);
        }
      }
    }

    return {
      geometryMemoryMB: geometryMemory,
      textureMemoryMB: textureMemory,
      batchTableMemoryMB: batchTableMemory,
    };
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<InspectorConfig>): void {
    this.config = { ...this.config, ...config };
    this.applyConfig(this.config);
  }

  /**
   * Enable inspector
   */
  enable(): void {
    this.config.enabled = true;
    this.initialize();
  }

  /**
   * Disable inspector
   */
  disable(): void {
    this.config.enabled = false;
    if (this.inspector) {
      // Reset to default values
      this.applyConfig({
        showFrustums: false,
        showFrustumPlanes: false,
        performanceDisplay: false,
        showBoundingSpheres: false,
        showReferenceFrames: false,
        showOnlySelected: false,
        showTerrainBoundingVolumes: false,
        terrainWireframe: false,
        suspendLODUpdate: false,
        showTileCoordinates: false,
      });
    }
  }

  /**
   * Get inspector instance
   */
  getInspector(): any {
    return this.inspector;
  }
}

