import { BaseVisualizationPlugin } from '../../BaseVisualizationPlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

// Import Cesium types
import type * as Cesium from 'cesium';

export default class GisPlugin extends BaseVisualizationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'gis-plugin',
    name: 'GIS Plugin',
    version: '1.0.0',
    type: 'map' as PluginType,
    description: '3D GIS visualization plugin using Cesium',
    author: 'Visualization Platform Team',
    capabilities: ['render', 'update', 'resize', 'interactive', '3d', 'gis'],
    configSchema: {
      type: 'object',
      properties: {
        center: {
          type: 'object',
          properties: {
            longitude: { type: 'number', default: 0 },
            latitude: { type: 'number', default: 0 },
            height: { type: 'number', default: 10000000 }
          }
        },
        zoom: { type: 'number', default: 10 },
        terrain: { type: 'boolean', default: true },
        imagery: { type: 'string', default: 'Bing' },
        entities: {
          type: 'array',
          description: '3D entities to display on the map'
        }
      }
    }
  };
  
  // Plugin state
  private viewer: Cesium.Viewer | null = null;
  private cesium: typeof Cesium | null = null;
  private eventHandlers: Map<string, ((data: any) => void)[]> = new Map();

  constructor() {
    super();
  }
  
  
  // Plugin manifest
  manifest: PluginManifest = {
    id: this.id,
    name: this.name,
    version: this.version,
    type: 'map' as PluginType,
    category: this.category,
    entry: './index.js',
    description: 'Advanced GIS and 3D mapping visualization with CesiumJS',
    author: 'Visualization Platform Team',
    capabilities: ['render', 'update', 'resize', '3d', 'geospatial', 'interactive'],
    platformVersion: '1.0.0',
    configSchema: {
      type: 'object',
      properties: {
        accessToken: {
          type: 'string',
          description: 'Cesium Ion access token for terrain and imagery'
        },
        initialView: {
          type: 'object',
          properties: {
            longitude: { 'type': 'number', 'default': -75.59777 },
            latitude: { 'type': 'number', 'default': 40.03883 },
            height: { 'type': 'number', 'default': 100000 }
          }
        },
        terrain: {
          type: 'object',
          properties: {
            provider: {
              type: 'string',
              enum: ['cesium-world-terrain', 'ellipsoid', 'none'],
              default: 'cesium-world-terrain'
            }
          }
        },
        controls: {
          type: 'object',
          properties: {
            animation: { 'type': 'boolean', 'default': false },
            timeline: { 'type': 'boolean', 'default': false },
            geocoder: { 'type': 'boolean', 'default': true },
            homeButton: { 'type': 'boolean', 'default': true },
            sceneModePicker: { 'type': 'boolean', 'default': true },
            baseLayerPicker: { 'type': 'boolean', 'default': true },
            fullscreenButton: { 'type': 'boolean', 'default': true }
          }
        },
        entities: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { 'type': 'string' },
              type: {
                type: 'string',
                enum: ['point', 'polyline', 'polygon', 'model']
              },
              position: {
                type: 'object',
                properties: {
                  longitude: { 'type': 'number' },
                  latitude: { 'type': 'number' },
                  height: { 'type': 'number', 'default': 0 }
                }
              },
              properties: { 'type': 'object' }
            }
          }
        }
      }
    },
    defaultConfig: {
      accessToken: '',
      initialView: {
        longitude: -75.59777,
        latitude: 40.03883,
        height: 100000
      },
      terrain: {
        provider: 'cesium-world-terrain'
      },
      controls: {
        animation: false,
        timeline: false,
        geocoder: true,
        homeButton: true,
        sceneModePicker: true,
        baseLayerPicker: true,
        fullscreenButton: true
      },
      entities: []
    }
  };

  async initialize(config?: any): Promise<void> {
    console.log(`[${this.metadata.id}] Initializing with config:`, config);
    this.setConfig(config || {});
    
    // Dynamically import Cesium
    try {
      this.cesium = await import('cesium');
      console.log(`[${this.metadata.id}] CesiumJS loaded successfully`);
    } catch (error) {
      console.error(`[${this.metadata.id}] Failed to load CesiumJS:`, error);
      throw new Error('CesiumJS dependency not available');
    }
    
    console.log(`[${this.metadata.id}] GisPlugin initialized`);
  }

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    console.log(`[${this.metadata.id}] Render method called with config:`, config);
    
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
    
    // Clear container
    container.innerHTML = '';
    
    // Set container dimensions
    container.style.width = '100%';
    container.style.height = '100%';
    
    console.log('[GisPlugin] Container dimensions:', {
      width: container.clientWidth,
      height: container.clientHeight
    });
    
    // Create a Vue app with CesiumMap component
    const { createApp, h } = await import('vue');
    const CesiumMap = await import('./CesiumMap.vue');
    
    // Merge config with default config
    const mergedConfig = { ...this.config, ...config };
    console.log('[GisPlugin] Merged config:', mergedConfig);
    
    // Prepare terrain provider
    let terrainProvider = undefined;
    if (mergedConfig.terrain?.provider === 'cesium-world-terrain') {
      terrainProvider = await this.cesium!.createWorldTerrainAsync();
    }

    // Create Vue app
    const app = createApp({
      render() {
        return h(CesiumMap.default, {
          config: {
            options: {
              accessToken: mergedConfig.accessToken,
              terrainProvider: terrainProvider,
              camera: {
                position: {
                  lng: mergedConfig.initialView?.longitude,
                  lat: mergedConfig.initialView?.latitude,
                  height: mergedConfig.initialView?.height
                }
              },
              entities: mergedConfig.entities || [],
              ...mergedConfig.controls
            }
          },
          dataBinding: {
            sourceId: 'gis-data',
            onUpdate: (viewer: any, data: any) => {
              this.handleDataUpdate(data);
            }
          },
          onMapReady: (viewer: any) => {
            console.log('[GisPlugin] Map ready callback triggered');
            this.viewer = viewer;
            try {
              this.setupEventHandlers();
            } catch (error) {
              console.error('[GisPlugin] Error setting up event handlers:', error);
            }
            console.log(`[${this.metadata.id}] GIS map rendered successfully`);
          },
          onEntitySelected: (entity: any) => {
            console.log('[GisPlugin] Entity selected:', entity);
            this.emitEvent('entity-selected', { entity });
          },
          onMapClick: (position: any) => {
            console.log('[GisPlugin] Map clicked:', position);
            this.emitEvent('map-click', { position });
          },
          onMapError: (error: any) => {
            console.error('[GisPlugin] Map error:', error);
            console.error(`[${this.metadata.id}] GIS map error:`, error);
          }
        });
      }
    });
    
    // Mount the app
    app.mount(container);
    
    console.log(`[${this.metadata.id}] GIS map component mounted`);
  }

  async update(data: any, config?: any): Promise<void> {
    if (!this.viewer || !this.cesium) return;
    
    this.setConfig({ ...this.getConfig(), ...config });
    
    if (data) {
      this.setData(data);
    }
    
    const Cesium = this.cesium;
    
    // Clear existing entities
    this.viewer.entities.removeAll();
    
    // Update camera if provided
    if (data?.camera) {
      this.setCameraPosition(data.camera);
    }
    
    // Add new entities
    if (data?.entities && Array.isArray(data.entities)) {
      this.addEntities(data.entities);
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
    
    this.cesium = null;
    console.log(`[${this.metadata.id}] GIS plugin destroyed`);
  }

  getContainer(): HTMLElement | null {
    return this.container;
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

  // Helper methods
  private emitEvent(event: string, data: any): void {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      handlers.forEach(handler => handler(data));
    }
    this.emit(event, data);
  }

  private handleDataUpdate(data: any): void {
    // Handle data updates from the Vue component
    if (data && Array.isArray(data)) {
      this.addEntities(data);
    }
  }


  validateConfig(config: any): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    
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
    
    return {
      valid: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined,
      warnings: warnings.length > 0 ? warnings : undefined
    };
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

  private addEntities(entities: any[]): void {
    if (!this.viewer || !this.cesium) return;
    
    const Cesium = this.cesium;
    
    entities.forEach(entityConfig => {
      try {
        const entity = this.createEntity(entityConfig);
        this.viewer?.entities.add(entity);
      } catch (error) {
        console.error(`[${this.metadata.id}] Failed to create entity ${entityConfig.id}:`, error);
      }
    });
  }

  private createEntity(entityConfig: any): any {
    if (!this.cesium) throw new Error('Cesium not available');
    
    const Cesium = this.cesium;
    const position = Cesium.Cartesian3.fromDegrees(
      entityConfig.position.longitude,
      entityConfig.position.latitude,
      entityConfig.position.height || 0
    );
    
    const entityOptions: any = {
      id: entityConfig.id,
      position: position,
      properties: entityConfig.properties || {}
    };
    
    switch (entityConfig.type) {
      case 'point':
        entityOptions.point = {
          pixelSize: 10,
          color: Cesium.Color.YELLOW,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 2
        };
        break;
        
      case 'polyline':
        if (entityConfig.positions && Array.isArray(entityConfig.positions)) {
          const positions = entityConfig.positions.map((pos: any) =>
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
        if (entityConfig.positions && Array.isArray(entityConfig.positions)) {
          const positions = entityConfig.positions.map((pos: any) =>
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
          entityOptions.model = {
            uri: entityConfig.modelUrl,
            scale: 1.0
          };
        }
        break;
    }
    
    return new Cesium.Entity(entityOptions);
  }

  private setupEventHandlers(): void {
    if (!this.viewer) return;
    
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