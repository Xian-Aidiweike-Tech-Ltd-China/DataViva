import { BaseVisualizationPlugin } from '../../BaseVisualizationPlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
// import type { ValidationResult } from '@/types/data-protocol';

// Import Cesium types
import type * as Cesium from 'cesium';

// Import hybrid model loader
import { HybridModelLoader } from './HybridModelLoader';
import { ModelFormatRegistry } from './ModelFormatRegistry';

// Import coordinate transformation utilities
import { CoordinateTransformer } from './utils';
import type { CoordinateSystem } from './utils';
import { CoordinateSystemDetector } from './utils';

// Import enhanced schema
import { GIS_PLUGIN_SCHEMA, validateGISConfig } from './schemas';

export default class GisPlugin extends BaseVisualizationPlugin {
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
    console.log(`[${this.metadata.id}] Initializing with config:`, config);
    console.log(`[${this.metadata.id}] Default config will be applied:`, {
      initialView: {
        longitude: 108.94234,
        latitude: 34.26101,
        height: 1500,
        coordinateSystem: 'WGS84'
      }
    });
    
    // Set default configuration with Xi'an Bell Tower as center
    const defaultConfig = {
      initialView: {
        longitude: 108.94234,
        latitude: 34.26101,
        height: 1500,
        coordinateSystem: 'WGS84'
      },
      coordinateSystem: {
        input: 'GCJ02',
        output: 'WGS84',
        autoDetect: true
      },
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
      console.log(`[${this.metadata.id}] CesiumJS loaded successfully`);
    } catch (error) {
      console.error(`[${this.metadata.id}] Failed to load CesiumJS:`, error);
      throw new Error('CesiumJS dependency not available');
    }

    // Initialize hybrid model loader
    this.modelLoader = new HybridModelLoader(this.cesium);
    console.log(`[${this.metadata.id}] Hybrid model loader initialized`);
    console.log(`[${this.metadata.id}] Supported formats:`, this.modelLoader.getSupportedFormats());
    
    console.log(`[${this.metadata.id}] GisPlugin initialized`);
  }

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    console.log(`[${this.metadata.id}] Render method called with config:`, config);
    console.log(`[${this.metadata.id}] Current plugin config:`, this.getConfig());
    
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
    
    console.log('[GisPlugin] Container prepared:', {
      width: container.clientWidth,
      height: container.clientHeight,
      innerHTML: container.innerHTML
    });
    
    console.log('[GisPlugin] Container dimensions:', {
      width: container.clientWidth,
      height: container.clientHeight
    });
    
    // Create a Vue app with CesiumMap component
    const { createApp, h } = await import('vue');
    const CesiumMap = await import('./components/CesiumMap.vue');
    
    // Merge config with default config
    const mergedConfig = { ...this.config, ...config };
    console.log('[GisPlugin] Merged config:', mergedConfig);
    
    // Prepare terrain provider
    let terrainProvider = undefined;
    if (mergedConfig.terrain?.provider === 'cesium-world-terrain') {
      terrainProvider = await this.cesium!.createWorldTerrainAsync();
    }

    // Create Vue app with proper context binding
    const self = this; // Capture 'this' context
    console.log('[GisPlugin] Creating Vue app with CesiumMap component');
    const app = createApp({
      render() {
        console.log('[GisPlugin] Vue render function called');
        return h(CesiumMap.default, {
          config: {
            options: {
              accessToken: mergedConfig.accessToken,
              terrainProvider: terrainProvider,
              camera: {
                position: (() => {
                  const initialView = mergedConfig.initialView;
                  if (!initialView) return { lng: 108.94234, lat: 34.26101, height: 1500 };
                  
                  // Use actual WGS84 coordinates for Xi'an Bell Tower
                  let { longitude, latitude, height } = initialView;
                  const coordinateSystem = initialView.coordinateSystem || 'WGS84';
                  
                  console.log('[GisPlugin] Using coordinates from config:', { longitude, latitude, height, coordinateSystem });
                  
                  // Validate coordinates
                  if (typeof longitude !== 'number' || typeof latitude !== 'number' || typeof height !== 'number') {
                    console.error('[GisPlugin] Invalid coordinate types:', {
                      longitude: typeof longitude,
                      latitude: typeof latitude,
                      height: typeof height
                    });
                    return { lng: 108.94234, lat: 34.26101, height: 1500 };
                  }
                  
                  if (isNaN(longitude) || isNaN(latitude) || isNaN(height)) {
                    console.error('[GisPlugin] NaN coordinates detected:', {
                      longitude,
                      latitude,
                      height
                    });
                    return { lng: 108.94234, lat: 34.26101, height: 1000 };
                  }
                  
                  const finalPosition = {
                    lng: Number(longitude),
                    lat: Number(latitude),
                    height: Number(height || 1000)
                  };
                  console.log('[GisPlugin] Final camera position:', finalPosition);
                  console.log('[GisPlugin] Final position types:', {
                    lng: typeof finalPosition.lng,
                    lat: typeof finalPosition.lat,
                    height: typeof finalPosition.height
                  });
                  return finalPosition;
                })()
              },
              entities: [
                ...(mergedConfig.entities || [])
              ],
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
            console.log('[GisPlugin] Map ready callback triggered');
            self.viewer = viewer;
            try {
              self.setupEventHandlers();
              console.log(`[${self.metadata.id}] GIS map rendered successfully`);
            } catch (error) {
              console.error('[GisPlugin] Error setting up event handlers:', error);
              self.emit('map-error', { error });
            }
          },
          onEntitySelected: (entity: any) => {
            console.log('[GisPlugin] Entity selected:', entity);
            self.emit('entity-selected', { entity });
          },
          onMapClick: (position: any) => {
            console.log('[GisPlugin] Map clicked:', position);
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
    console.log('[GisPlugin] Mounting Vue app to container:', container);
    app.mount(container);
    
    // Hide loading animation after map is mounted
    this.hideLoadingAnimation();
    
    console.log(`[${this.metadata.id}] GIS map component mounted`);
    console.log('[GisPlugin] Container after mount:', {
      innerHTML: container.innerHTML,
      children: container.children.length
    });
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
    
    console.log(`[${this.metadata.id}] GIS map updated`);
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
    console.log(`[${this.metadata.id}] Setting theme:`, theme);
  }

  async destroy(): Promise<void> {
    if (this.viewer) {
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
    
    this.cesium = null;
    console.log(`[${this.metadata.id}] GIS plugin destroyed`);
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
    if (!coordConfig || !coordConfig.input || !coordConfig.output) {
      return entityConfig;
    }

    const inputSystem = coordConfig.input as CoordinateSystem;
    const outputSystem = coordConfig.output as CoordinateSystem;
    const transformOptions = coordConfig.transformOptions || {};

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
    
    console.log(`[${this.metadata.id}] Event handlers setup complete`);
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

  private setCameraPosition(position: any): void {
    if (!this.viewer || !this.cesium) return;
    
    const Cesium = this.cesium;
    
    this.viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(
        position.longitude,
        position.latitude,
        position.height
      )
    });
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
    const position = Cesium.Cartesian3.fromDegrees(
      transformedEntityConfig.position.longitude,
      transformedEntityConfig.position.latitude,
      transformedEntityConfig.position.height || 0
    );
    
    const entityOptions: any = {
      id: entityConfig.id,
      position: position,
      properties: entityConfig.properties || {}
    };
    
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
          entityOptions.polyline = {
            positions: positions,
            width: 5,
            material: Cesium.Color.RED
          };
        }
        break;
        
      case 'polygon':
        if (transformedEntityConfig.positions && Array.isArray(transformedEntityConfig.positions)) {
          const positions = transformedEntityConfig.positions.map((pos: any) =>
            Cesium.Cartesian3.fromDegrees(pos.longitude, pos.latitude, pos.height || 0)
          );
          entityOptions.polygon = {
            hierarchy: positions,
            material: Cesium.Color.BLUE.withAlpha(0.5),
            outline: true,
            outlineColor: Cesium.Color.BLACK
          };
        }
        break;
        
      case 'model':
        if (entityConfig.modelUrl) {
          try {
            // Use hybrid model loader for 3D models
            const modelResult = await this.modelLoader.loadModel(entityConfig.modelUrl, {
              scale: entityConfig.scale || 1.0,
              position: entityConfig.position,
              rotation: entityConfig.rotation,
              ...this.config.modelLoader?.threejsOptions
            });

            if (modelResult.success) {
              if (this.modelLoader.isCesiumFormat(modelResult.format)) {
                // Use Cesium's native model loading
                entityOptions.model = modelResult.model;
              } else {
                // Convert Three.js model to Cesium primitive
                const cesiumPrimitive = this.modelLoader.createCesiumPrimitiveFromThreeJS(
                  modelResult.model,
                  this.cesium,
                  entityConfig.position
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
}