import { BasePresentationPlugin } from '../../BasePresentationPlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
// import type { ValidationResult } from '@/types/data-protocol';

// Import Cesium types
import type * as Cesium from 'cesium';

// Import hybrid model loader
import { HybridModelLoader } from './HybridModelLoader';
import { ModelFormatRegistry } from './ModelFormatRegistry';

// Import hybrid geometry renderer
import { HybridGeometryRenderer } from './HybridGeometryRenderer';

// Import coordinate transformation utilities
import { CoordinateTransformer } from './utils';
import type { CoordinateSystem } from './utils';
import { CoordinateSystemDetector } from './utils';

// Import camera utilities
import { CesiumCameraUtils } from './utils';

// Import masking utilities
import { applyMasking, removeMasking, updateMasking } from './utils';
import type { MaskingConfig } from './utils';

// Import enhanced schema
import { GIS_PLUGIN_SCHEMA, validateGISConfig } from './schemas';

export default class GisPlugin extends BasePresentationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'gis-plugin',
    name: 'GIS Plugin',
    version: '1.0.0',
    type: 'map' as PluginType,
    description: '3D GIS visualization plugin using Cesium with Three.js integration for extended 3D model support',
    author: 'Visualization Platform Team',
    capabilities: ['render', 'update', 'resize', 'interactive', '3d', 'gis', 'hybrid-models'],
    category: 'visualization',
    configSchema: GIS_PLUGIN_SCHEMA
  };
  
  // Plugin state
  private viewer: Cesium.Viewer | null = null;
  private cesium: typeof Cesium | null = null;
  // private eventHandlers: Map<string, ((data: any) => void)[]> = new Map();
  private config: any = {};
  private modelLoader: HybridModelLoader | null = null;
  private geometryRenderer: HybridGeometryRenderer | null = null;
  private eventUnsubscribers: (() => void)[] = []; // Store unsubscribe functions for cleanup

  constructor() {
    super();
  }

  /**
   * Show loading animation
   */
  private showLoadingAnimation(): void {
    if (!this.container) return;
    
    this.container.innerHTML = `
      <div style="
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        height: 100%;
        width: 100%;
        background: linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%);
        color: #e2e8f0;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        position: relative;
        overflow: hidden;
      ">
        <div style="
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: linear-gradient(45deg, transparent 30%, rgba(255,255,255,0.1) 50%, transparent 70%);
          animation: shimmer 2s infinite;
        "></div>
        <div style="
          width: 50px;
          height: 50px;
          border: 4px solid rgba(59, 130, 246, 0.3);
          border-top: 4px solid #3b82f6;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin-bottom: 20px;
          position: relative;
          z-index: 1;
        "></div>
        <div style="
          font-size: 16px;
          font-weight: 600;
          margin-bottom: 8px;
          position: relative;
          z-index: 1;
        ">Loading 3D Map...</div>
        <div style="
          font-size: 12px;
          opacity: 0.7;
          position: relative;
          z-index: 1;
        ">Initializing Cesium and loading terrain</div>
        <style>
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          @keyframes shimmer {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(100%); }
          }
        </style>
      </div>
    `;
  }

  /**
   * Hide loading animation
   */
  private hideLoadingAnimation(): void {
    // The loading animation will be replaced when the map is rendered
  }

  async initialize(_context?: any, config?: any): Promise<void> {
    // Set default configuration with Xi'an Bell Tower as center
    const defaultConfig = {
      initialView: {
        longitude: 108.94234,
        latitude: 34.26101,
        height: 1500,
        coordinateSystem: 'WGS84'
      },
      coordinateSystem: 'WGS84', // Default is WGS84 (no transformation needed)
      terrain: {
        provider: 'cesium-world-terrain'
      },
      controls: {
        geocoder: false,
        homeButton: true,
        sceneModePicker: true,
        baseLayerPicker: true,
        navigationHelpButton: false,
        animation: false,
        timeline: false,
        fullscreenButton: true,
        vrButton: false
      },
      entities: []
    };
    
    this.setConfig({ ...defaultConfig, ...config });
    
    // Dynamically import Cesium
    try {
      this.cesium = await import('cesium');
    } catch (error) {
      console.error(`[${this.metadata.id}] Failed to load CesiumJS:`, error);
      throw new Error('CesiumJS dependency not available');
    }

    // Initialize hybrid model loader
    this.modelLoader = new HybridModelLoader(this.cesium);
    
    // Initialize hybrid geometry renderer
    this.geometryRenderer = new HybridGeometryRenderer(this.cesium);
    
  }

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    
    if (!container) {
      throw new Error('Container element is required');
    }
    
    if (!this.cesium) {
      throw new Error('CesiumJS not loaded');
    }
    
    this.container = container;
    this.setConfig({ ...this.getConfig(), ...config });
    
    // Use data parameter to avoid unused variable warning
    if (data) {
      this.setData(data);
    }
    
    // Show loading animation initially
    this.showLoadingAnimation();
    
    // Set container dimensions
    container.style.width = '100%';
    container.style.height = '100%';
    
    // Create a Vue app with CesiumMap component
    const { createApp, h } = await import('vue');
    const CesiumMap = await import('./components/CesiumMap.vue');
    
    // Merge config with default config
    const mergedConfig = { ...this.config, ...config };
    
    // Prepare terrain provider
    let terrainProvider = undefined;
    if (mergedConfig.terrain?.provider === 'cesium-world-terrain') {
      try {
        terrainProvider = await this.cesium!.createWorldTerrainAsync({
          requestVertexNormals: true,
          requestWaterMask: true
        });
      } catch (error) {
        console.warn('[GisPlugin] Failed to create world terrain, using ellipsoid:', error);
        terrainProvider = new this.cesium!.EllipsoidTerrainProvider();
      }
    } else if (mergedConfig.terrain?.provider === 'arcgis-terrain') {
      try {
        const arcgisUrl = mergedConfig.terrain.url || 'https://elevation3d.arcgis.com/arcgis/rest/services/WorldElevation3D/Terrain3D/ImageServer';
        terrainProvider = await this.cesium!.ArcGISTiledElevationTerrainProvider.fromUrl(arcgisUrl, {
          token: mergedConfig.terrain.token
        });
      } catch (error) {
        console.warn('[GisPlugin] Failed to create ArcGIS terrain, using ellipsoid:', error);
        terrainProvider = new this.cesium!.EllipsoidTerrainProvider();
      }
    }

    // Create Vue app with proper context binding
    const self = this; // Capture 'this' context
    const app = createApp({
      render() {
        return h(CesiumMap.default, {
          config: {
            options: {
              accessToken: mergedConfig.accessToken,
              terrainProvider: terrainProvider,
              camera: (() => {
                const initialView = mergedConfig.initialView;
                if (!initialView) {
                  return {
                    position: { lng: 108.94234, lat: 34.26101, height: 1500 },
                    heading: 45,
                    pitch: -30,
                    range: 1000
                  };
                }
                
                // Use actual WGS84 coordinates for Xi'an Bell Tower
                let { longitude, latitude, height, heading, pitch, range, roll } = initialView;
                // ONLY use global coordinateSystem (ignore individual coordinateSystem properties)
                const coordinateSystem = typeof mergedConfig.coordinateSystem === 'string' 
                  ? mergedConfig.coordinateSystem 
                  : (mergedConfig.coordinateSystem?.input || 'WGS84');
                
                // Transform coordinates if needed
                if (coordinateSystem !== 'WGS84') {
                  const originalCoords = { longitude, latitude };
                  const transformed = CoordinateTransformer.transform(
                    { longitude, latitude },
                    coordinateSystem as any,
                    'WGS84'
                  );
                  console.log(`[GisPlugin] Transforming initialView from ${coordinateSystem} to WGS84:`, {
                    original: originalCoords,
                    transformed: { longitude: transformed.longitude, latitude: transformed.latitude },
                    height
                  });
                  longitude = transformed.longitude;
                  latitude = transformed.latitude;
                }
                
                // Validate coordinates
                if (typeof longitude !== 'number' || typeof latitude !== 'number' || typeof height !== 'number') {
                  console.error('[GisPlugin] Invalid coordinate types:', {
                    longitude: typeof longitude,
                    latitude: typeof latitude,
                    height: typeof height
                  });
                  return {
                    position: { lng: 108.94234, lat: 34.26101, height: 1500 },
                    heading: 45,
                    pitch: -30,
                    range: 1000
                  };
                }
                
                if (isNaN(longitude) || isNaN(latitude) || isNaN(height)) {
                  console.error('[GisPlugin] NaN coordinates detected:', {
                    longitude,
                    latitude,
                    height
                  });
                  return {
                    position: { lng: 108.94234, lat: 34.26101, height: 1000 },
                    heading: 45,
                    pitch: -30,
                    range: 1000
                  };
                }
                
                return {
                  position: {
                    lng: Number(longitude),
                    lat: Number(latitude),
                    height: Number(height || 1000)
                  },
                  heading: typeof heading === 'number' ? Number(heading) : 45,
                  pitch: typeof pitch === 'number' ? Number(pitch) : -30,
                  roll: typeof roll === 'number' ? Number(roll) : 0,
                  range: typeof range === 'number' ? Number(range) : 1000
                };
              })(),
              entities: [
                ...(mergedConfig.entities || [])
              ],
              masking: mergedConfig.masking,
              coordinateSystem: mergedConfig.coordinateSystem,
              showCoordinateAxes: mergedConfig.showCoordinateAxes,
              showInitialViewMarker: mergedConfig.showInitialViewMarker,
              showLookAtMarker: mergedConfig.showLookAtMarker,
              initialView: mergedConfig.initialView,
              ...mergedConfig.controls
            }
          },
          dataBinding: {
            sourceId: 'gis-data',
            onUpdate: (_viewer: any, data: any) => {
              self.handleDataUpdate(data);
            }
          },
          onMapReady: (viewer: any) => {
            self.viewer = viewer;
            // Enable collision detection to prevent camera from going underground
            viewer.scene.screenSpaceCameraController.enableCollisionDetection = true;
            viewer.scene.screenSpaceCameraController.minimumZoomDistance = 1.0;
            try {
              self.setupEventHandlers();
            } catch (error) {
              console.error('[GisPlugin] Error setting up event handlers:', error);
              self.emit('map-error', { error });
            }
          },
          onEntitySelected: (entity: any) => {
            self.emit('entity-selected', { entity });
          },
          onMapClick: (position: any) => {
            self.emit('map-click', { position });
          },
          onMapError: (error: any) => {
            console.error('[GisPlugin] Map error:', error);
            console.error(`[${self.metadata.id}] GIS map error:`, error);
            self.emit('map-error', { error });
          }
        });
      }
    });
    
    // Mount the app
    app.mount(container);
    
    // Setup event listeners for entity visibility control
    this.setupEntityVisibilityListeners();
    
    // Hide loading animation after map is mounted
    this.hideLoadingAnimation();
  }

  async update(data: any, config?: any): Promise<void> {
    if (!this.viewer || !this.cesium) return;
    
    this.setConfig({ ...this.getConfig(), ...config });
    
    if (data) {
      this.setData(data);
    }
    
    // No loading animation for updates - only show during initial render
    
    const Cesium = this.cesium;
    
    // Clear existing entities
    this.viewer.entities.removeAll();
    
    // Update camera if provided
    if (data?.camera) {
      this.setCameraPosition(data.camera);
    }
    
    // Add new entities
    if (data?.entities && Array.isArray(data.entities)) {
      await this.addEntities(data.entities);
    }
    
    // Update terrain if provided
    if (data?.terrain) {
      if (data.terrain.provider === 'cesium-world-terrain') {
        this.viewer.terrainProvider = await Cesium.createWorldTerrainAsync();
      } else if (data.terrain.provider === 'ellipsoid') {
        this.viewer.terrainProvider = new Cesium.EllipsoidTerrainProvider();
      }
    }

    // Update masking if provided in config
    if (config?.masking) {
      this.updateMasking(config.masking);
    }
    
  }

  resize(): void {
    if (this.viewer) {
      this.viewer.resize();
    }
    
    if (this.container) {
      this.handleResize({ 
        width: this.container.clientWidth, 
        height: this.container.clientHeight, 
        x: this.container.offsetLeft, 
        y: this.container.offsetTop 
      });
    }
  }

  setTheme(theme: string | object): void {
    // Theme handling can be implemented here
  }

  async destroy(): Promise<void> {
    // Unsubscribe from all event listeners
    this.eventUnsubscribers.forEach(unsubscribe => {
      try {
        unsubscribe();
      } catch (error) {
        console.warn('[GisPlugin] Error unsubscribing from event:', error);
      }
    });
    this.eventUnsubscribers = [];

    // Cleanup masking before destroying viewer
    if (this.viewer) {
      try {
        removeMasking(this.viewer.scene);
      } catch (error) {
        console.warn('[GisPlugin] Error removing masking during destroy:', error);
      }
      
      this.viewer.destroy();
      this.viewer = null;
    }
    
    if (this.container) {
      this.container.innerHTML = '';
    }
    
    if (this.modelLoader) {
      this.modelLoader.dispose();
      this.modelLoader = null;
    }
    
    if (this.geometryRenderer) {
      this.geometryRenderer.dispose();
      this.geometryRenderer = null;
    }
    
    this.cesium = null;
  }

  getContainer(): HTMLElement | null {
    return this.container || null;
  }

  async execute(data?: any): Promise<any> {
    if (data) {
      await this.update(data);
    }
    return this.viewer;
  }

  async terminate(): Promise<void> {
    this.destroy();
    this.cesium = null;
  }

  getConfig(): any {
    return this.config;
  }

  setConfig(config: any): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get supported 3D model formats
   */
  getSupportedFormats(): string[] {
    if (this.modelLoader) {
      return this.modelLoader.getSupportedFormats();
    }
    return ModelFormatRegistry.getAllFormats().map(f => f.extension);
  }

  /**
   * Get format information
   */
  getFormatInfo(extension: string) {
    return ModelFormatRegistry.getFormat(extension);
  }

  /**
   * Check if a format is supported
   */
  isFormatSupported(extension: string): boolean {
    if (this.modelLoader) {
      return this.modelLoader.isCesiumFormat(extension) || this.modelLoader.isThreeJSFormat(extension);
    }
    return ModelFormatRegistry.isSupported(extension);
  }

  /**
   * Transform coordinates between coordinate systems
   */
  transformCoordinates(
    coordinate: { longitude: number; latitude: number },
    from: CoordinateSystem,
    to: CoordinateSystem,
    options?: { precision?: number; validateInput?: boolean; validateOutput?: boolean }
  ): { longitude: number; latitude: number } {
    return CoordinateTransformer.transform(coordinate, from, to, options);
  }

  /**
   * Transform 3D coordinates (preserves height)
   */
  transformCoordinates3D(
    coordinate: { longitude: number; latitude: number; height?: number },
    from: CoordinateSystem,
    to: CoordinateSystem,
    options?: { precision?: number; validateInput?: boolean; validateOutput?: boolean }
  ): { longitude: number; latitude: number; height?: number } {
    return CoordinateTransformer.transform3D(coordinate, from, to, options);
  }

  /**
   * Detect coordinate system for given coordinates
   */
  detectCoordinateSystem(
    coordinate: { longitude: number; latitude: number },
    context?: { source?: string; region?: string; accuracy?: number }
  ) {
    return CoordinateSystemDetector.detect(coordinate, context);
  }

  /**
   * Validate coordinates for specific coordinate system
   */
  validateCoordinates(
    coordinate: { longitude: number; latitude: number },
    system: CoordinateSystem,
    context?: { expectedAccuracy?: number; region?: string }
  ) {
    return CoordinateSystemDetector.validate(coordinate, system, context);
  }

  /**
   * Get coordinate system information
   */
  getCoordinateSystemInfo(system: CoordinateSystem) {
    return CoordinateTransformer.getCoordinateSystemInfo(system);
  }

  /**
   * Validate configuration using enhanced schema
   */
  validateConfiguration(config: any): { valid: boolean; errors: string[] } {
    return validateGISConfig(config);
  }

  /**
   * Get enhanced JSON schema
   */
  getSchema() {
    return GIS_PLUGIN_SCHEMA;
  }

  /**
   * Transform entity coordinates based on plugin configuration
   */
  private transformEntityCoordinates(entityConfig: any): any {
    const coordConfig = this.config.coordinateSystem;
    if (!coordConfig) {
      return entityConfig;
    }

    // Support both string format (simple) and object format (backward compatibility)
    let inputSystem: CoordinateSystem;
    let outputSystem: CoordinateSystem = 'WGS84'; // Cesium always uses WGS84
    let transformOptions: any = {};

    if (typeof coordConfig === 'string') {
      // Simple string format: coordinateSystem is the input system
      inputSystem = coordConfig as CoordinateSystem;
    } else if (typeof coordConfig === 'object' && coordConfig.input) {
      // Object format: backward compatibility
      inputSystem = coordConfig.input as CoordinateSystem;
      if (coordConfig.output) {
        outputSystem = coordConfig.output as CoordinateSystem;
      }
      transformOptions = coordConfig.transformOptions || {};
    } else {
      // Invalid format, skip transformation
      return entityConfig;
    }

    // If input is already WGS84, no transformation needed
    if (inputSystem === 'WGS84') {
      return entityConfig;
    }

    // Transform position
    if (entityConfig.position) {
      entityConfig.position = CoordinateTransformer.transform3D(
        entityConfig.position,
        inputSystem,
        outputSystem,
        transformOptions
      );
    }

    // Transform positions array (for polylines, polygons)
    if (entityConfig.positions && Array.isArray(entityConfig.positions)) {
      entityConfig.positions = CoordinateTransformer.transformArray(
        entityConfig.positions,
        inputSystem,
        outputSystem,
        transformOptions
      );
    }

    return entityConfig;
  }

  // Helper methods
  private setupEventHandlers(): void {
    if (!this.viewer || !this.cesium) return;
    
    // Set up map click handler
    this.viewer.cesiumWidget.screenSpaceEventHandler.setInputAction((event: any) => {
      const pickedPosition = this.viewer!.camera.pickEllipsoid(event.position, this.viewer!.scene.globe.ellipsoid);
      if (pickedPosition) {
        const cartographic = this.cesium!.Cartographic.fromCartesian(pickedPosition);
        const longitude = this.cesium!.Math.toDegrees(cartographic.longitude);
        const latitude = this.cesium!.Math.toDegrees(cartographic.latitude);
        
        this.emit('map-click', { 
          position: { longitude, latitude },
          cartesian: pickedPosition
        });
      }
    }, this.cesium!.ScreenSpaceEventType.LEFT_CLICK);
    
    // Handle entity clicks
    this.viewer.screenSpaceEventHandler.setInputAction((movement: any) => {
      const pickedObject = this.viewer?.scene.pick(movement.position);
      if (pickedObject && pickedObject.id) {
        this.emit('entity-clicked', {
          entity: pickedObject.id,
          position: movement.position
        });
      }
    }, this.cesium!.ScreenSpaceEventType.LEFT_CLICK);
    
    // Handle camera changes
    this.viewer.camera.changed.addEventListener(() => {
      this.emit('camera-changed', {
        position: this.getCameraPosition()
      });
    });
    
  }

  private handleDataUpdate(data: any): void {
    // Handle data updates from the Vue component
    if (data && Array.isArray(data)) {
      this.addEntities(data);
    }
  }


  validateConfig(config: any): boolean {
    const errors: string[] = [];
    // const warnings: string[] = [];
    
    if (config.initialView) {
      if (typeof config.initialView.longitude !== 'number' || 
          config.initialView.longitude < -180 || config.initialView.longitude > 180) {
        errors.push('Initial view longitude must be between -180 and 180');
      }
      
      if (typeof config.initialView.latitude !== 'number' || 
          config.initialView.latitude < -90 || config.initialView.latitude > 90) {
        errors.push('Initial view latitude must be between -90 and 90');
      }
      
      if (typeof config.initialView.height !== 'number' || config.initialView.height < 0) {
        errors.push('Initial view height must be a positive number');
      }
    }
    
    if (config.entities && Array.isArray(config.entities)) {
      config.entities.forEach((entity: any, index: number) => {
        if (!entity.id) {
          errors.push(`Entity at index ${index} must have an id`);
        }
        
        if (!entity.type) {
          errors.push(`Entity ${entity.id} must have a type`);
        }
        
        if (!entity.position) {
          errors.push(`Entity ${entity.id} must have a position`);
        } else {
          if (typeof entity.position.longitude !== 'number') {
            errors.push(`Entity ${entity.id} position longitude must be a number`);
          }
          if (typeof entity.position.latitude !== 'number') {
            errors.push(`Entity ${entity.id} position latitude must be a number`);
          }
        }
      });
    }
    
    return errors.length === 0;
  }

  /**
   * Set camera position using CesiumCameraUtils for consistency
   * @param position - Camera position with longitude, latitude, and height
   */
  private setCameraPosition(position: any): void {
    if (!this.viewer || !this.cesium) return;
    
    // Validate position
    if (!position || 
        typeof position.longitude !== 'number' || 
        typeof position.latitude !== 'number' || 
        typeof position.height !== 'number') {
      console.warn('[GisPlugin] Invalid camera position:', position);
      return;
    }
    
    try {
      // Use CesiumCameraUtils for consistent camera positioning
      // Convert longitude/latitude to lng/lat format expected by utility
      CesiumCameraUtils.setCameraPositionSimple(
        this.viewer,
        {
          lng: position.longitude,
          lat: position.latitude,
          height: position.height
        },
        {
          heading: position.heading || 0,
          pitch: position.pitch || -0.5,
          roll: position.roll || 0
        }
      );
    } catch (error) {
      console.error('[GisPlugin] Error setting camera position:', error);
    }
  }

  private async addEntities(entities: any[]): Promise<void> {
    if (!this.viewer || !this.cesium) return;
    
    for (const entityConfig of entities) {
      try {
        const entity = await this.createEntity(entityConfig);
        this.viewer?.entities.add(entity);
      } catch (error) {
        console.error(`[${this.metadata.id}] Failed to create entity ${entityConfig.id}:`, error);
      }
    }
  }

  private async createEntity(entityConfig: any): Promise<any> {
    if (!this.cesium) throw new Error('Cesium not available');
    if (!this.modelLoader) throw new Error('Model loader not available');
    
    // Transform coordinates if needed
    const transformedEntityConfig = this.transformEntityCoordinates(entityConfig);
    
    const Cesium = this.cesium;
    
    // For polygons and polylines, position is optional or calculated from positions
    // For points and models, position is required
    let position: any = undefined;
    if (transformedEntityConfig.position) {
      position = Cesium.Cartesian3.fromDegrees(
        transformedEntityConfig.position.longitude,
        transformedEntityConfig.position.latitude,
        transformedEntityConfig.position.height || 0
      );
    } else if (transformedEntityConfig.positions && transformedEntityConfig.positions.length > 0) {
      // Calculate center position from positions for polygons/polylines
      const centerLng = transformedEntityConfig.positions.reduce((sum: number, p: any) => sum + p.longitude, 0) / transformedEntityConfig.positions.length;
      const centerLat = transformedEntityConfig.positions.reduce((sum: number, p: any) => sum + p.latitude, 0) / transformedEntityConfig.positions.length;
      const centerHeight = transformedEntityConfig.positions[0]?.height || 0;
      position = Cesium.Cartesian3.fromDegrees(centerLng, centerLat, centerHeight);
    }
    
    const entityOptions: any = {
      id: entityConfig.id,
      properties: entityConfig.properties || {}
    };
    
    // Only set position if it exists (not required for polygons/polylines)
    if (position) {
      entityOptions.position = position;
    }
    
    switch (entityConfig.type) {
      case 'point':
        entityOptions.point = {
          pixelSize: entityConfig.point?.pixelSize || 10,
          color: entityConfig.point?.color ? (Cesium.Color as any)[entityConfig.point.color] : Cesium.Color.RED,
          outlineColor: entityConfig.point?.outlineColor ? (Cesium.Color as any)[entityConfig.point.outlineColor] : Cesium.Color.WHITE,
          outlineWidth: entityConfig.point?.outlineWidth || 2
        };
        break;
        
      case 'polyline':
        if (transformedEntityConfig.positions && Array.isArray(transformedEntityConfig.positions)) {
          const positions = transformedEntityConfig.positions.map((pos: any) =>
            Cesium.Cartesian3.fromDegrees(pos.longitude, pos.latitude, pos.height || 0)
          );
          
          // Get color from material.color or style.material.color or style.color
          let lineColor = Cesium.Color.RED;
          if (transformedEntityConfig.material?.color) {
            lineColor = Cesium.Color.fromCssColorString(transformedEntityConfig.material.color);
            if (transformedEntityConfig.style?.opacity !== undefined) {
              lineColor = lineColor.withAlpha(transformedEntityConfig.style.opacity);
            }
          } else if (transformedEntityConfig.style?.material?.color) {
            lineColor = Cesium.Color.fromCssColorString(transformedEntityConfig.style.material.color);
            if (transformedEntityConfig.style.opacity !== undefined) {
              lineColor = lineColor.withAlpha(transformedEntityConfig.style.opacity);
            }
          } else if (transformedEntityConfig.style?.color) {
            lineColor = Cesium.Color.fromCssColorString(transformedEntityConfig.style.color);
            if (transformedEntityConfig.style.opacity !== undefined) {
              lineColor = lineColor.withAlpha(transformedEntityConfig.style.opacity);
            }
          }
          
          entityOptions.polyline = {
            positions: positions,
            width: transformedEntityConfig.style?.width || 5,
            material: lineColor
          };
        }
        break;
        
      case 'circle':
        if (transformedEntityConfig.position && transformedEntityConfig.circle) {
          const position = Cesium.Cartesian3.fromDegrees(
            transformedEntityConfig.position.longitude,
            transformedEntityConfig.position.latitude,
            transformedEntityConfig.position.height || 0
          );
          
          // Get radius in meters
          const radius = transformedEntityConfig.circle.radius || 100;
          
          // Get color and opacity
          let circleColor = Cesium.Color.RED.withAlpha(0.3);
          if (transformedEntityConfig.material?.color) {
            circleColor = Cesium.Color.fromCssColorString(transformedEntityConfig.material.color);
            const opacity = transformedEntityConfig.style?.opacity !== undefined 
              ? transformedEntityConfig.style.opacity 
              : 0.3;
            circleColor = circleColor.withAlpha(opacity);
          } else if (transformedEntityConfig.style?.color) {
            circleColor = Cesium.Color.fromCssColorString(transformedEntityConfig.style.color);
            const opacity = transformedEntityConfig.style.opacity !== undefined 
              ? transformedEntityConfig.style.opacity 
              : 0.3;
            circleColor = circleColor.withAlpha(opacity);
          }
          
          // Use Cesium's native ellipse support for circles (following Sandcastle example)
          // For circles, set both semiMajorAxis and semiMinorAxis to the same radius value
          entityOptions.position = position;
          entityOptions.ellipse = {
            semiMajorAxis: radius,
            semiMinorAxis: radius,
            material: circleColor,
            outline: transformedEntityConfig.style?.outline !== undefined ? transformedEntityConfig.style.outline : true,
            outlineColor: transformedEntityConfig.style?.outlineColor 
              ? Cesium.Color.fromCssColorString(transformedEntityConfig.style.outlineColor)
              : circleColor,
            height: transformedEntityConfig.height || 0,
            extrudedHeight: transformedEntityConfig.extrudedHeight,
            heightReference: transformedEntityConfig.heightReference 
              ? Cesium.HeightReference[transformedEntityConfig.heightReference as keyof typeof Cesium.HeightReference]
              : Cesium.HeightReference.NONE
          };
        }
        break;

      case 'ellipse':
        if (transformedEntityConfig.position && transformedEntityConfig.ellipse) {
          const position = Cesium.Cartesian3.fromDegrees(
            transformedEntityConfig.position.longitude,
            transformedEntityConfig.position.latitude,
            transformedEntityConfig.position.height || 0
          );
          
          const semiMajorAxis = transformedEntityConfig.ellipse.semiMajorAxis || 500;
          const semiMinorAxis = transformedEntityConfig.ellipse.semiMinorAxis || 300;
          const rotation = transformedEntityConfig.ellipse.rotation || 0;
          
          let ellipseColor = Cesium.Color.BLUE.withAlpha(0.5);
          if (transformedEntityConfig.material?.color) {
            ellipseColor = Cesium.Color.fromCssColorString(transformedEntityConfig.material.color);
            const opacity = transformedEntityConfig.style?.opacity !== undefined ? transformedEntityConfig.style.opacity : 0.5;
            ellipseColor = ellipseColor.withAlpha(opacity);
          }
          
          entityOptions.position = position;
          entityOptions.ellipse = {
            semiMajorAxis: semiMajorAxis,
            semiMinorAxis: semiMinorAxis,
            rotation: Cesium.Math.toRadians(rotation),
            material: ellipseColor,
            outline: transformedEntityConfig.style?.outline !== undefined ? transformedEntityConfig.style.outline : true,
            outlineColor: transformedEntityConfig.style?.outlineColor 
              ? Cesium.Color.fromCssColorString(transformedEntityConfig.style.outlineColor)
              : ellipseColor,
            height: transformedEntityConfig.height || 0,
            extrudedHeight: transformedEntityConfig.extrudedHeight,
            heightReference: transformedEntityConfig.heightReference 
              ? Cesium.HeightReference[transformedEntityConfig.heightReference as keyof typeof Cesium.HeightReference]
              : Cesium.HeightReference.NONE
          };
        }
        break;

      case 'box':
        if (transformedEntityConfig.position && transformedEntityConfig.box) {
          const position = Cesium.Cartesian3.fromDegrees(
            transformedEntityConfig.position.longitude,
            transformedEntityConfig.position.latitude,
            transformedEntityConfig.position.height || 0
          );
          
          const dimensions = transformedEntityConfig.box.dimensions || { x: 100, y: 100, z: 100 };
          let boxColor = Cesium.Color.YELLOW.withAlpha(0.8);
          if (transformedEntityConfig.material?.color) {
            boxColor = Cesium.Color.fromCssColorString(transformedEntityConfig.material.color);
            const opacity = transformedEntityConfig.style?.opacity !== undefined ? transformedEntityConfig.style.opacity : 0.8;
            boxColor = boxColor.withAlpha(opacity);
          }
          
          entityOptions.position = position;
          entityOptions.box = {
            dimensions: new Cesium.Cartesian3(dimensions.x, dimensions.y, dimensions.z),
            material: boxColor,
            outline: transformedEntityConfig.style?.outline !== undefined ? transformedEntityConfig.style.outline : true,
            outlineColor: transformedEntityConfig.style?.outlineColor 
              ? Cesium.Color.fromCssColorString(transformedEntityConfig.style.outlineColor)
              : Cesium.Color.BLACK
          };
        }
        break;

      case 'cylinder':
        if (transformedEntityConfig.position && transformedEntityConfig.cylinder) {
          const position = Cesium.Cartesian3.fromDegrees(
            transformedEntityConfig.position.longitude,
            transformedEntityConfig.position.latitude,
            transformedEntityConfig.position.height || 0
          );
          
          const topRadius = transformedEntityConfig.cylinder.topRadius || 50;
          const bottomRadius = transformedEntityConfig.cylinder.bottomRadius || 50;
          const length = transformedEntityConfig.cylinder.length || 100;
          let cylinderColor = Cesium.Color.CYAN.withAlpha(0.8);
          if (transformedEntityConfig.material?.color) {
            cylinderColor = Cesium.Color.fromCssColorString(transformedEntityConfig.material.color);
            const opacity = transformedEntityConfig.style?.opacity !== undefined ? transformedEntityConfig.style.opacity : 0.8;
            cylinderColor = cylinderColor.withAlpha(opacity);
          }
          
          entityOptions.position = position;
          entityOptions.cylinder = {
            topRadius: topRadius,
            bottomRadius: bottomRadius,
            length: length,
            material: cylinderColor,
            outline: transformedEntityConfig.style?.outline !== undefined ? transformedEntityConfig.style.outline : true,
            outlineColor: transformedEntityConfig.style?.outlineColor 
              ? Cesium.Color.fromCssColorString(transformedEntityConfig.style.outlineColor)
              : Cesium.Color.BLACK
          };
        }
        break;

      case 'corridor':
        if (transformedEntityConfig.positions && Array.isArray(transformedEntityConfig.positions)) {
          const positions = transformedEntityConfig.positions.map((pos: any) =>
            Cesium.Cartesian3.fromDegrees(pos.longitude, pos.latitude, pos.height || 0)
          );
          
          const width = transformedEntityConfig.corridor?.width || 100;
          let corridorColor = Cesium.Color.ORANGE.withAlpha(0.7);
          if (transformedEntityConfig.material?.color) {
            corridorColor = Cesium.Color.fromCssColorString(transformedEntityConfig.material.color);
            const opacity = transformedEntityConfig.style?.opacity !== undefined ? transformedEntityConfig.style.opacity : 0.7;
            corridorColor = corridorColor.withAlpha(opacity);
          }
          
          entityOptions.corridor = {
            positions: positions,
            width: width,
            material: corridorColor,
            outline: transformedEntityConfig.style?.outline !== undefined ? transformedEntityConfig.style.outline : true,
            outlineColor: transformedEntityConfig.style?.outlineColor 
              ? Cesium.Color.fromCssColorString(transformedEntityConfig.style.outlineColor)
              : Cesium.Color.BLACK,
            height: transformedEntityConfig.height || 0,
            extrudedHeight: transformedEntityConfig.extrudedHeight,
            heightReference: transformedEntityConfig.heightReference 
              ? Cesium.HeightReference[transformedEntityConfig.heightReference as keyof typeof Cesium.HeightReference]
              : Cesium.HeightReference.NONE
          };
        }
        break;

      case 'wall':
        if (transformedEntityConfig.positions && Array.isArray(transformedEntityConfig.positions)) {
          const positions = transformedEntityConfig.positions.map((pos: any) =>
            Cesium.Cartesian3.fromDegrees(pos.longitude, pos.latitude, pos.height || 0)
          );
          
          const maximumHeights = transformedEntityConfig.wall?.maximumHeights || positions.map(() => 100);
          const minimumHeights = transformedEntityConfig.wall?.minimumHeights || positions.map(() => 0);
          
          let wallColor = Cesium.Color.PURPLE.withAlpha(0.8);
          if (transformedEntityConfig.material?.color) {
            wallColor = Cesium.Color.fromCssColorString(transformedEntityConfig.material.color);
            const opacity = transformedEntityConfig.style?.opacity !== undefined ? transformedEntityConfig.style.opacity : 0.8;
            wallColor = wallColor.withAlpha(opacity);
          }
          
          entityOptions.wall = {
            positions: positions,
            maximumHeights: maximumHeights,
            minimumHeights: minimumHeights,
            material: wallColor,
            outline: transformedEntityConfig.style?.outline !== undefined ? transformedEntityConfig.style.outline : true,
            outlineColor: transformedEntityConfig.style?.outlineColor 
              ? Cesium.Color.fromCssColorString(transformedEntityConfig.style.outlineColor)
              : Cesium.Color.BLACK
          };
        }
        break;

      case 'rectangle':
        if (transformedEntityConfig.position && transformedEntityConfig.rectangle) {
          const position = Cesium.Cartesian3.fromDegrees(
            transformedEntityConfig.position.longitude,
            transformedEntityConfig.position.latitude,
            transformedEntityConfig.position.height || 0
          );
          
          const coordinates = transformedEntityConfig.rectangle.coordinates || {
            west: transformedEntityConfig.position.longitude - 0.01,
            south: transformedEntityConfig.position.latitude - 0.01,
            east: transformedEntityConfig.position.longitude + 0.01,
            north: transformedEntityConfig.position.latitude + 0.01
          };
          
          let rectangleColor = Cesium.Color.GREEN.withAlpha(0.7);
          if (transformedEntityConfig.material?.color) {
            rectangleColor = Cesium.Color.fromCssColorString(transformedEntityConfig.material.color);
            const opacity = transformedEntityConfig.style?.opacity !== undefined ? transformedEntityConfig.style.opacity : 0.7;
            rectangleColor = rectangleColor.withAlpha(opacity);
          }
          
          entityOptions.position = position;
          entityOptions.rectangle = {
            coordinates: Cesium.Rectangle.fromDegrees(
              coordinates.west,
              coordinates.south,
              coordinates.east,
              coordinates.north
            ),
            material: rectangleColor,
            outline: transformedEntityConfig.style?.outline !== undefined ? transformedEntityConfig.style.outline : true,
            outlineColor: transformedEntityConfig.style?.outlineColor 
              ? Cesium.Color.fromCssColorString(transformedEntityConfig.style.outlineColor)
              : Cesium.Color.BLACK,
            height: transformedEntityConfig.height || 0,
            extrudedHeight: transformedEntityConfig.extrudedHeight,
            heightReference: transformedEntityConfig.heightReference 
              ? Cesium.HeightReference[transformedEntityConfig.heightReference as keyof typeof Cesium.HeightReference]
              : Cesium.HeightReference.NONE
          };
        }
        break;

      case 'label':
        if (transformedEntityConfig.position) {
          const position = Cesium.Cartesian3.fromDegrees(
            transformedEntityConfig.position.longitude,
            transformedEntityConfig.position.latitude,
            transformedEntityConfig.position.height || 0
          );
          
          entityOptions.position = position;
          entityOptions.label = {
            text: transformedEntityConfig.label?.text || transformedEntityConfig.properties?.name || transformedEntityConfig.id,
            font: transformedEntityConfig.label?.font || '16px sans-serif',
            fillColor: transformedEntityConfig.label?.fillColor 
              ? Cesium.Color.fromCssColorString(transformedEntityConfig.label.fillColor)
              : Cesium.Color.WHITE,
            outlineColor: transformedEntityConfig.label?.outlineColor 
              ? Cesium.Color.fromCssColorString(transformedEntityConfig.label.outlineColor)
              : Cesium.Color.BLACK,
            outlineWidth: transformedEntityConfig.label?.outlineWidth || 2,
            style: transformedEntityConfig.label?.style 
              ? Cesium.LabelStyle[transformedEntityConfig.label.style as keyof typeof Cesium.LabelStyle]
              : Cesium.LabelStyle.FILL_AND_OUTLINE,
            verticalOrigin: transformedEntityConfig.label?.verticalOrigin 
              ? Cesium.VerticalOrigin[transformedEntityConfig.label.verticalOrigin as keyof typeof Cesium.VerticalOrigin]
              : Cesium.VerticalOrigin.BOTTOM,
            horizontalOrigin: transformedEntityConfig.label?.horizontalOrigin 
              ? Cesium.HorizontalOrigin[transformedEntityConfig.label.horizontalOrigin as keyof typeof Cesium.HorizontalOrigin]
              : Cesium.HorizontalOrigin.CENTER,
            pixelOffset: transformedEntityConfig.label?.pixelOffset 
              ? new Cesium.Cartesian2(transformedEntityConfig.label.pixelOffset.x || 0, transformedEntityConfig.label.pixelOffset.y || 0)
              : new Cesium.Cartesian2(0, 0),
            scale: transformedEntityConfig.label?.scale || 1.0,
            heightReference: transformedEntityConfig.heightReference 
              ? Cesium.HeightReference[transformedEntityConfig.heightReference as keyof typeof Cesium.HeightReference]
              : Cesium.HeightReference.NONE
          };
        }
        break;

      case 'billboard':
        if (transformedEntityConfig.position) {
          const position = Cesium.Cartesian3.fromDegrees(
            transformedEntityConfig.position.longitude,
            transformedEntityConfig.position.latitude,
            transformedEntityConfig.position.height || 0
          );
          
          entityOptions.position = position;
          entityOptions.billboard = {
            image: transformedEntityConfig.billboard?.image || transformedEntityConfig.billboard?.imageUrl || '',
            scale: transformedEntityConfig.billboard?.scale || 1.0,
            rotation: transformedEntityConfig.billboard?.rotation 
              ? Cesium.Math.toRadians(transformedEntityConfig.billboard.rotation)
              : 0,
            alignedAxis: transformedEntityConfig.billboard?.alignedAxis 
              ? new Cesium.Cartesian3(
                  transformedEntityConfig.billboard.alignedAxis.x || 0,
                  transformedEntityConfig.billboard.alignedAxis.y || 0,
                  transformedEntityConfig.billboard.alignedAxis.z || 0
                )
              : undefined,
            width: transformedEntityConfig.billboard?.width,
            height: transformedEntityConfig.billboard?.height,
            color: transformedEntityConfig.billboard?.color 
              ? Cesium.Color.fromCssColorString(transformedEntityConfig.billboard.color)
              : Cesium.Color.WHITE,
            verticalOrigin: transformedEntityConfig.billboard?.verticalOrigin 
              ? Cesium.VerticalOrigin[transformedEntityConfig.billboard.verticalOrigin as keyof typeof Cesium.VerticalOrigin]
              : Cesium.VerticalOrigin.CENTER,
            horizontalOrigin: transformedEntityConfig.billboard?.horizontalOrigin 
              ? Cesium.HorizontalOrigin[transformedEntityConfig.billboard.horizontalOrigin as keyof typeof Cesium.HorizontalOrigin]
              : Cesium.HorizontalOrigin.CENTER,
            pixelOffset: transformedEntityConfig.billboard?.pixelOffset 
              ? new Cesium.Cartesian2(transformedEntityConfig.billboard.pixelOffset.x || 0, transformedEntityConfig.billboard.pixelOffset.y || 0)
              : new Cesium.Cartesian2(0, 0),
            heightReference: transformedEntityConfig.heightReference 
              ? Cesium.HeightReference[transformedEntityConfig.heightReference as keyof typeof Cesium.HeightReference]
              : Cesium.HeightReference.NONE
          };
        }
        break;

      case 'polylineVolume':
        if (transformedEntityConfig.positions && Array.isArray(transformedEntityConfig.positions) && transformedEntityConfig.polylineVolume) {
          const positions = transformedEntityConfig.positions.map((pos: any) =>
            Cesium.Cartesian3.fromDegrees(pos.longitude, pos.latitude, pos.height || 0)
          );
          
          const shape = transformedEntityConfig.polylineVolume.shape || [
            new Cesium.Cartesian2(-50, -50),
            new Cesium.Cartesian2(50, -50),
            new Cesium.Cartesian2(50, 50),
            new Cesium.Cartesian2(-50, 50)
          ];
          
          let volumeColor = Cesium.Color.BLUE.withAlpha(0.7);
          if (transformedEntityConfig.material?.color) {
            volumeColor = Cesium.Color.fromCssColorString(transformedEntityConfig.material.color);
            const opacity = transformedEntityConfig.style?.opacity !== undefined ? transformedEntityConfig.style.opacity : 0.7;
            volumeColor = volumeColor.withAlpha(opacity);
          }
          
          entityOptions.polylineVolume = {
            positions: positions,
            shape: shape.map((pt: any) => 
              pt instanceof Cesium.Cartesian2 
                ? pt 
                : new Cesium.Cartesian2(pt.x || 0, pt.y || 0)
            ),
            material: volumeColor,
            outline: transformedEntityConfig.style?.outline !== undefined ? transformedEntityConfig.style.outline : true,
            outlineColor: transformedEntityConfig.style?.outlineColor 
              ? Cesium.Color.fromCssColorString(transformedEntityConfig.style.outlineColor)
              : Cesium.Color.BLACK
          };
        }
        break;
        
      case 'polygon':
        if (transformedEntityConfig.positions && Array.isArray(transformedEntityConfig.positions)) {
          // Check if we should use Three.js renderer
          const useThreeJS = this.geometryRenderer?.shouldUseThreeJS('polygon', {
            ...transformedEntityConfig,
            geometryRenderer: this.config.geometryRenderer
          }) || false;

          if (useThreeJS && this.geometryRenderer) {
            // Use Three.js for complex polygons
            try {
              const geometry = this.geometryRenderer.createPolygonGeometry(transformedEntityConfig.positions);
              
              const renderOptions = {
                color: transformedEntityConfig.material?.color || transformedEntityConfig.style?.color || '#00ff00',
                opacity: transformedEntityConfig.style?.opacity !== undefined 
                  ? transformedEntityConfig.style.opacity 
                  : 0.7,
                height: transformedEntityConfig.height || 0,
                extrudedHeight: transformedEntityConfig.extrudedHeight,
                material: transformedEntityConfig.material || transformedEntityConfig.style?.material
              };

              // Get center position for positioning
              const centerPos = transformedEntityConfig.position || {
                longitude: transformedEntityConfig.positions.reduce((sum: number, p: any) => sum + p.longitude, 0) / transformedEntityConfig.positions.length,
                latitude: transformedEntityConfig.positions.reduce((sum: number, p: any) => sum + p.latitude, 0) / transformedEntityConfig.positions.length,
                height: transformedEntityConfig.positions[0]?.height || 0
              };

              const cesiumEntity = this.geometryRenderer.renderGeometryToCesium(
                geometry,
                renderOptions,
                centerPos
              );
              return cesiumEntity;
            } catch (error) {
              console.error(`[${this.metadata.id}] Three.js rendering failed, falling back to Cesium:`, error);
              // Fall through to Cesium rendering
            }
          }

          // Use Cesium for simple polygons (default)
          // Following Cesium Sandcastle patterns: convert positions to Cartesian3
          const positions = transformedEntityConfig.positions.map((pos: any) =>
            Cesium.Cartesian3.fromDegrees(pos.longitude, pos.latitude, pos.height || 0)
          );
          
          // Get color from material.color or style.material.color or style.color
          let polygonColor = Cesium.Color.BLUE.withAlpha(0.5);
          let opacity = 0.5; // Default opacity
          
          if (transformedEntityConfig.material?.color) {
            polygonColor = Cesium.Color.fromCssColorString(transformedEntityConfig.material.color);
            opacity = transformedEntityConfig.style?.opacity !== undefined 
              ? transformedEntityConfig.style.opacity 
              : 0.7;
            polygonColor = polygonColor.withAlpha(opacity);
          } else if (transformedEntityConfig.style?.material?.color) {
            polygonColor = Cesium.Color.fromCssColorString(transformedEntityConfig.style.material.color);
            opacity = transformedEntityConfig.style.opacity !== undefined 
              ? transformedEntityConfig.style.opacity 
              : 0.7;
            polygonColor = polygonColor.withAlpha(opacity);
          } else if (transformedEntityConfig.style?.color) {
            polygonColor = Cesium.Color.fromCssColorString(transformedEntityConfig.style.color);
            opacity = transformedEntityConfig.style.opacity !== undefined 
              ? transformedEntityConfig.style.opacity 
              : 0.7;
            polygonColor = polygonColor.withAlpha(opacity);
          }
          
          // Following Cesium API: PolygonHierarchy automatically closes the polygon
          // Don't manually close - PolygonHierarchy handles it
          const hierarchy = new Cesium.PolygonHierarchy(positions);
          
          // Determine default height reference based on terrain
          // If terrain is enabled (not ellipsoid), default to CLAMP_TO_GROUND
          // Otherwise, use NONE for absolute positioning
          const isTerrainEnabled = this.viewer?.terrainProvider && 
            !(this.viewer.terrainProvider instanceof Cesium.EllipsoidTerrainProvider);
          const defaultHeightReference = isTerrainEnabled && !transformedEntityConfig.heightReference
            ? Cesium.HeightReference.CLAMP_TO_GROUND
            : transformedEntityConfig.heightReference 
              ? Cesium.HeightReference[transformedEntityConfig.heightReference as keyof typeof Cesium.HeightReference]
              : Cesium.HeightReference.NONE;

          // Following Cesium Sandcastle patterns for polygon entity creation
          entityOptions.polygon = {
            hierarchy: hierarchy,
            material: polygonColor,
            outline: transformedEntityConfig.style?.outline !== undefined ? transformedEntityConfig.style.outline : true,
            outlineColor: transformedEntityConfig.style?.outlineColor 
              ? Cesium.Color.fromCssColorString(transformedEntityConfig.style.outlineColor)
              : Cesium.Color.BLACK,
            height: transformedEntityConfig.height || 0,
            extrudedHeight: transformedEntityConfig.extrudedHeight,
            perPositionHeight: transformedEntityConfig.perPositionHeight || false,
            heightReference: defaultHeightReference
          };
        }
        break;
        
      case 'model':
        if (entityConfig.modelUrl) {
          try {
            // Use hybrid model loader for 3D models
            // Note: Don't pass geographic position (longitude/latitude/height) to Three.js loader
            // Geographic position is only used when creating the Cesium primitive
            const modelResult = await this.modelLoader.loadModel(entityConfig.modelUrl, {
              scale: entityConfig.scale || 1.0,
              // position: entityConfig.position, // Geographic position not applicable to Three.js local space
              rotation: entityConfig.rotation,
              ...this.config.modelLoader?.threejsOptions
            });

            if (modelResult.success) {
              if (this.modelLoader.isCesiumFormat(modelResult.format)) {
                // Use Cesium's native model loading
                entityOptions.model = modelResult.model;
              } else {
                // Convert Three.js model to Cesium primitive
                // Pass the user scale for billboard display size
                // Use transformedEntityConfig.position which has been transformed to WGS84
                const cesiumPrimitive = this.modelLoader.createCesiumPrimitiveFromThreeJS(
                  modelResult.model,
                  this.cesium,
                  transformedEntityConfig.position,
                  { scale: entityConfig.scale || 1.0 }
                );
                return cesiumPrimitive;
              }
            } else {
              console.error(`[${this.metadata.id}] Failed to load model:`, modelResult.error);
              // Fallback to point marker
              entityOptions.point = {
                pixelSize: 15,
                color: Cesium.Color.RED,
                outlineColor: Cesium.Color.WHITE,
                outlineWidth: 2
              };
            }
          } catch (error) {
            console.error(`[${this.metadata.id}] Error loading model ${entityConfig.modelUrl}:`, error);
            // Fallback to point marker
            entityOptions.point = {
              pixelSize: 15,
              color: Cesium.Color.RED,
              outlineColor: Cesium.Color.WHITE,
              outlineWidth: 2
            };
          }
        }
        break;
    }
    
    return new Cesium.Entity(entityOptions);
  }


  private getCameraPosition(): any {
    if (!this.viewer || !this.cesium) return null;
    
    const Cesium = this.cesium;
    const cameraPosition = this.viewer.camera.position;
    const cartographic = Cesium.Cartographic.fromCartesian(cameraPosition);
    
    return {
      longitude: Cesium.Math.toDegrees(cartographic.longitude),
      latitude: Cesium.Math.toDegrees(cartographic.latitude),
      height: cartographic.height
    };
  }

  /**
   * Apply masking to show only a specified area
   * 
   * @param config Masking configuration with polygon coordinates
   * @example
   * ```typescript
   * plugin.applyMasking({
   *   enabled: true,
   *   polygon: [
   *     { longitude: 108.9398, latitude: 34.3416 },
   *     { longitude: 108.9498, latitude: 34.3416 },
   *     { longitude: 108.9498, latitude: 34.3516 },
   *     { longitude: 108.9398, latitude: 34.3516 }
   *   ],
   *   inverse: true, // Mask outside (show only inside)
   *   edgeColor: "#ffffff",
   *   edgeWidth: 1.0
   * });
   * ```
   */
  applyMasking(config: MaskingConfig): void {
    if (!this.viewer || !this.cesium) {
      console.warn('[GisPlugin] Cannot apply masking: viewer not initialized');
      return;
    }

    try {
      // CoordinateTransformer is a static utility class
      applyMasking(this.cesium, this.viewer.scene, config, CoordinateTransformer);
      
      // Update config
      this.config.masking = config;
    } catch (error) {
      console.error('[GisPlugin] Failed to apply masking:', error);
      throw error;
    }
  }

  /**
   * Remove masking from the map
   */
  removeMasking(): void {
    if (!this.viewer) {
      console.warn('[GisPlugin] Cannot remove masking: viewer not initialized');
      return;
    }

    try {
      removeMasking(this.viewer.scene);
      
      // Update config
      if (this.config.masking) {
        this.config.masking.enabled = false;
      }
    } catch (error) {
      console.error('[GisPlugin] Failed to remove masking:', error);
      throw error;
    }
  }

  /**
   * Update masking configuration
   * 
   * @param config New masking configuration
   */
  updateMasking(config: MaskingConfig): void {
    if (!this.viewer || !this.cesium) {
      console.warn('[GisPlugin] Cannot update masking: viewer not initialized');
      return;
    }

    try {
      // CoordinateTransformer is a static utility class
      updateMasking(this.cesium, this.viewer.scene, config, CoordinateTransformer);
      
      // Update config
      this.config.masking = config;
    } catch (error) {
      console.error('[GisPlugin] Failed to update masking:', error);
      throw error;
    }
  }

  /**
   * Get current masking configuration
   * 
   * @returns Current masking configuration or null if not set
   */
  getMaskingConfig(): MaskingConfig | null {
    return this.config.masking || null;
  }

  /**
   * Setup event listeners for entity visibility control
   * Allows external plugins (e.g., button-group) to control entity visibility
   */
  private setupEntityVisibilityListeners(): void {
    // Subscribe to single entity toggle event
    const unsubscribeToggle = this.subscribeToBroadcasts('gis:entity:toggle', (payload) => {
      this.handleEntityToggle(payload);
    }, { scope: 'dashboard' });
    this.eventUnsubscribers.push(unsubscribeToggle);

    // Subscribe to single entity show event
    const unsubscribeShow = this.subscribeToBroadcasts('gis:entity:show', (payload) => {
      this.handleEntityShow(payload);
    }, { scope: 'dashboard' });
    this.eventUnsubscribers.push(unsubscribeShow);

    // Subscribe to single entity hide event
    const unsubscribeHide = this.subscribeToBroadcasts('gis:entity:hide', (payload) => {
      this.handleEntityHide(payload);
    }, { scope: 'dashboard' });
    this.eventUnsubscribers.push(unsubscribeHide);

    // Subscribe to feature type toggle event (controls multiple entities by type)
    const unsubscribeFeatureToggle = this.subscribeToBroadcasts('gis:feature:toggle', (payload) => {
      this.handleFeatureToggle(payload);
    }, { scope: 'dashboard' });
    this.eventUnsubscribers.push(unsubscribeFeatureToggle);

    console.log('[GisPlugin] Entity visibility event listeners registered');
  }

  /**
   * Handle entity toggle event
   * Supports both single entity (entityId) and multiple entities (entityIds array)
   */
  private handleEntityToggle(payload: any): void {
    if (!this.viewer) {
      console.warn('[GisPlugin] Cannot toggle entity: viewer not initialized');
      return;
    }

    try {
      // Handle single entity
      if (payload.entityId) {
        const entity = this.viewer.entities.getById(payload.entityId);
        if (entity) {
          const newVisibility = payload.visible !== undefined ? payload.visible : !entity.show;
          entity.show = newVisibility;
          console.log(`[GisPlugin] Toggled entity ${payload.entityId} visibility to ${newVisibility}`);
        } else {
          console.warn(`[GisPlugin] Entity ${payload.entityId} not found`);
        }
      }
      
      // Handle multiple entities
      if (payload.entityIds && Array.isArray(payload.entityIds)) {
        payload.entityIds.forEach((id: string) => {
          const entity = this.viewer!.entities.getById(id);
          if (entity) {
            const newVisibility = payload.visible !== undefined ? payload.visible : !entity.show;
            entity.show = newVisibility;
            console.log(`[GisPlugin] Toggled entity ${id} visibility to ${newVisibility}`);
          } else {
            console.warn(`[GisPlugin] Entity ${id} not found`);
          }
        });
      }
    } catch (error) {
      console.error('[GisPlugin] Error toggling entity visibility:', error);
    }
  }

  /**
   * Handle entity show event
   */
  private handleEntityShow(payload: any): void {
    if (!this.viewer) {
      console.warn('[GisPlugin] Cannot show entity: viewer not initialized');
      return;
    }

    try {
      if (payload.entityId) {
        const entity = this.viewer.entities.getById(payload.entityId);
        if (entity) {
          entity.show = true;
          console.log(`[GisPlugin] Showed entity ${payload.entityId}`);
        }
      }
      
      if (payload.entityIds && Array.isArray(payload.entityIds)) {
        payload.entityIds.forEach((id: string) => {
          const entity = this.viewer!.entities.getById(id);
          if (entity) {
            entity.show = true;
            console.log(`[GisPlugin] Showed entity ${id}`);
          }
        });
      }
    } catch (error) {
      console.error('[GisPlugin] Error showing entity:', error);
    }
  }

  /**
   * Handle entity hide event
   */
  private handleEntityHide(payload: any): void {
    if (!this.viewer) {
      console.warn('[GisPlugin] Cannot hide entity: viewer not initialized');
      return;
    }

    try {
      if (payload.entityId) {
        const entity = this.viewer.entities.getById(payload.entityId);
        if (entity) {
          entity.show = false;
          console.log(`[GisPlugin] Hid entity ${payload.entityId}`);
        }
      }
      
      if (payload.entityIds && Array.isArray(payload.entityIds)) {
        payload.entityIds.forEach((id: string) => {
          const entity = this.viewer!.entities.getById(id);
          if (entity) {
            entity.show = false;
            console.log(`[GisPlugin] Hid entity ${id}`);
          }
        });
      }
    } catch (error) {
      console.error('[GisPlugin] Error hiding entity:', error);
    }
  }

  /**
   * Handle feature type toggle event
   * Controls visibility of all entities of a specific type
   */
  private handleFeatureToggle(payload: any): void {
    if (!this.viewer || !payload.featureType) {
      console.warn('[GisPlugin] Cannot toggle feature: viewer not initialized or featureType missing');
      return;
    }

    try {
      const newVisibility = payload.visible !== undefined ? payload.visible : true;
      let count = 0;

      this.viewer.entities.values.forEach((entity: any) => {
        // Check entity type from properties
        const entityType = entity.properties?.entityType?.getValue();
        const featureType = entity.properties?.featureType?.getValue();
        const type = entity.properties?.type?.getValue();
        
        // Also check the entity's type property directly if available
        const matchesType = 
          entityType === payload.featureType ||
          featureType === payload.featureType ||
          type === payload.featureType ||
          entity.id?.includes(payload.featureType); // Fallback: check if ID contains the type

        if (matchesType) {
          entity.show = newVisibility;
          count++;
        }
      });

      console.log(`[GisPlugin] Toggled ${count} entities of type '${payload.featureType}' to ${newVisibility}`);
    } catch (error) {
      console.error('[GisPlugin] Error toggling feature visibility:', error);
    }
  }
}