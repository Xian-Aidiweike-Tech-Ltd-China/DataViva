import { BasePresentationPlugin } from '../../BasePresentationPlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
// import type { ValidationResult } from '@/types/data-protocol';

// Import Cesium types
import type * as Cesium from 'cesium';

// Import feature modules
import { HybridModelLoader, ModelFormatRegistry } from './features/models';
import { HybridGeometryRenderer } from './features/geometry';
import { CoordinateManager } from './features/coordinates';
import {
  CameraManager,
  handleCameraFlyToDestination,
  handleCameraLookAt,
  handleCameraSetView,
  handleViewSwitch,
  handleViewerFlyTo
} from './features/camera';
import {
  addEntities as addEntitiesFn,
  createEntity as createEntityFn,
  EntityVisibilityController,
  extractEntityData as extractEntityDataFn,
  transformUnifiedDataToEntities as transformUnifiedDataToEntitiesFn
} from './features/entities';

 import {
  handleApplyMasking,
  handleMaskingCleanupOnDestroy,
  handleRemoveMasking,
  handleUpdateMasking
 } from './features/masking';

 import {
  handleDataUpdateAsync,
  handleDataUpdateSafe,
 } from './features/data';

 import {
  applyBindings as applyBindingsFn,
  applyMapToEntity as applyMapToEntityFn,
  runTransformsPipeline as runTransformsPipelineFn,
  setupDataSource
 } from './features/dataSource';

// Import coordinate transformation utilities (still needed for some operations)
import { CoordinateTransformer, CoordinateSystemDetector } from './utils';
import type { CoordinateSystem } from './utils';

// Import masking utilities
import type { MaskingConfig } from './utils';

// Import data sanitizer to prevent DataCloneError
import { sanitizeCesiumData } from './utils';

// Import enhanced schema
import { GIS_PLUGIN_SCHEMA, validateGISConfig } from './schemas';

// Import default configuration
import { gisDefaults, DEFAULT_ACCESS_TOKEN } from './config/defaults';

export default class GisPlugin extends BasePresentationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'gis',
    name: 'GIS Plugin',
    version: '1.0.0',
    type: 'map' as PluginType,
    description: '3D GIS visualization plugin using Cesium with Three.js integration for extended 3D model support',
    author: 'DataViva Team',
    capabilities: ['render', 'update', 'resize', 'interactive', '3d', 'gis', 'hybrid-models'],
    category: 'presentation',
    configSchema: GIS_PLUGIN_SCHEMA
  };
  
  // Plugin state
  private viewer: Cesium.Viewer | null = null;
  private cesium: typeof Cesium | null = null;
  // private eventHandlers: Map<string, ((data: any) => void)[]> = new Map();
  private config: any = {};
  private modelLoader: HybridModelLoader | null = null;
  private geometryRenderer: HybridGeometryRenderer | null = null;
  
  // Feature managers
  private coordinateManager: CoordinateManager | null = null;
  private cameraManager: CameraManager | null = null;
  private entityVisibilityController: EntityVisibilityController | null = null;
  
  // Event unsubscribers for cleanup
  private eventUnsubscribers: (() => void)[] = [];

  // Data source management
  private dataSourceConfig: any = null;
  private dataSourceCallbackCleanup: (() => void) | undefined = undefined;
  private storedEntities: any[] = []; // Store entities separately since UnifiedDataSet doesn't support entities property

  private boundEntities: Array<
    | {
        id: string;
        baseConfig: any;
        dataSourceId: string;
        mode: 'bindings';
        bindings: Record<string, any>;
      }
    | {
        id: string;
        baseConfig: any;
        dataSourceId: string;
        mode: 'transforms';
        transforms: any[];
        mapToEntity: Record<string, any>;
      }
  > = [];

  private subscribedDataSourceConfigs: Map<string, any> = new Map();

  constructor() {
    super();
  }

  private runTransformsPipeline(input: any, transforms: any[]): any {
    return runTransformsPipelineFn(input, transforms);
  }

  private applyMapToEntity(entityBase: any, mapToEntity: Record<string, any>, pipelineResult: any): any {
    return applyMapToEntityFn(entityBase, mapToEntity, pipelineResult);
  }

  private applyBindings(entityBase: any, bindings: Record<string, any>, data: any): any {
    return applyBindingsFn(entityBase, bindings, data);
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

  /**
   * Deep merge helper for nested objects
   * @private
   */
  private deepMergeGISObjects(target: any, source: any): any {
    if (!source || typeof source !== 'object' || Array.isArray(source)) {
      return source !== undefined ? source : target;
    }
    
    if (!target || typeof target !== 'object' || Array.isArray(target)) {
      return { ...source };
    }
    
    const result = { ...target };
    
    Object.keys(source).forEach(key => {
      if (source[key] !== undefined && source[key] !== null) {
        if (
          typeof source[key] === 'object' &&
          !Array.isArray(source[key]) &&
          typeof target[key] === 'object' &&
          !Array.isArray(target[key]) &&
          target[key] !== null
        ) {
          // Recursively merge nested objects
          result[key] = this.deepMergeGISObjects(target[key], source[key]);
        } else {
          // Override with source value
          result[key] = source[key];
        }
      }
    });
    
    return result;
  }

  /**
   * Merge GIS configuration with proper priority:
   * 1. Default values (gisDefaults) - lowest priority
   * 2. Built-in theme (theme.commonStyles.gis) - medium priority
   * 3. Dashboard JSON schema (config) - highest priority
   * 
   * This ensures that dashboard JSON schema overrides built-in theme and default values,
   * and built-in theme overrides default values.
   * 
   * @param config - Dashboard JSON schema configuration (highest priority)
   * @returns Merged configuration with proper priority applied
   * @protected
   */
  protected mergeGISConfig(config?: any): any {
    // Step 1: Start with default values (lowest priority)
    let merged: any = { ...gisDefaults };
    
    // Step 2: Merge with built-in theme (medium priority)
    // Theme overrides defaults
    if (this.theme && typeof this.theme === 'object' && 'commonStyles' in this.theme) {
      const themeGIS = (this.theme as any).commonStyles?.gis;
      if (themeGIS && typeof themeGIS === 'object') {
        // Deep merge theme properties
        merged = this.deepMergeGISObjects(merged, themeGIS);
      }
    }
    
    // Step 3: Merge with dashboard JSON schema (highest priority)
    // Dashboard JSON overrides both theme and defaults
    if (config && typeof config === 'object') {
      merged = this.deepMergeGISObjects(merged, config);
    }
    
    // Ensure accessToken is set (use default if not provided or explicitly undefined)
    if (!merged.accessToken) {
      merged.accessToken = DEFAULT_ACCESS_TOKEN;
    }
    
    return merged;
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
    
    // Initialize coordinate manager (will be updated when config is set)
    this.coordinateManager = new CoordinateManager();
    
  }

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    
    if (!container) {
      throw new Error('Container element is required');
    }
    
    if (!this.cesium) {
      throw new Error('CesiumJS not loaded');
    }
    
    this.container = container;
    const newConfig = { ...this.getConfig(), ...config };
    this.setConfig(newConfig);
    
    // Update coordinate manager with new config
    if (this.coordinateManager) {
      this.coordinateManager.updateConfig(newConfig.coordinateSystem);
    }
    
    // Handle data source configuration
    await this.setupDataSource(newConfig, data);
    
    // Use data parameter if provided and no data source is configured
    if (data && !this.dataSourceConfig) {
      // Sanitize data before storing to prevent DataCloneError
      const sanitizedData = sanitizeCesiumData(data);
      this.setData(sanitizedData);
      // Process entities if data is provided directly
      if (sanitizedData.entities && Array.isArray(sanitizedData.entities)) {
        // Data will be processed after viewer is ready
      }
    }
    
    // Show loading animation initially
    this.showLoadingAnimation();
    
    // Setup container (simplified approach)
    this.setupContainer(container);
    
    // Create a Vue app with CesiumMap component
    const { createApp, h } = await import('vue');
    const CesiumMap = await import('./components/CesiumMap.vue');
    
    // Merge config with proper priority: defaults < theme < dashboard JSON
    // First merge with data source defaults (via mergeConfig), then merge with plugin defaults and theme
    const mergedWithDataSourceDefaults = this.mergeConfig(config);
    const mergedConfig = this.mergeGISConfig(mergedWithDataSourceDefaults);
    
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
          onMapReady: async (viewer: any) => {
            self.viewer = viewer;
            // Initialize camera manager
            if (self.cesium) {
              self.cameraManager = new CameraManager(viewer, self.cesium);
            }
            // Enable collision detection to prevent camera from going underground
            viewer.scene.screenSpaceCameraController.enableCollisionDetection = true;
            viewer.scene.screenSpaceCameraController.minimumZoomDistance = 1.0;
            try {
              self.setupEventHandlers();
              
              // If we have stored entities from data source that was stored before viewer was ready, add them now
              if (self.storedEntities && self.storedEntities.length > 0) {
                await self.addEntities(self.storedEntities);
                self.storedEntities = []; // Clear after adding
              } else {
                // Fallback: try to get data and transform it
                const storedData = self.getData();
                if (storedData) {
                  const transformedEntities = self.transformUnifiedDataToEntities(storedData, mergedConfig);
                  if (transformedEntities && transformedEntities.length > 0) {
                    await self.addEntities(transformedEntities);
                  }
                }
              }
            } catch (error) {
              console.error('[GisPlugin] Error setting up event handlers:', error);
              self.emit('map-error', { error });
            }
          },
          onEntitySelected: (entity: any) => {
            // Emit standard entity-selected event (internal event)
            self.emit('entity-selected', { entity });
            
            // Extract entity data for broadcasting
            // Entity can be a Cesium Entity object, so we need to extract its properties
            const entityData = self.extractEntityData(entity);
            console.log('[GisPlugin] Entity selected, extracted data:', entityData);

            // Per-entity click event dispatch (optional)
            // If entity has properties.events.onClick.eventName, broadcast that specific event.
            // This enables different entities to trigger different events on click.
            const perEntityClickEventName = entityData?.properties?.events?.onClick?.eventName;
            if (typeof perEntityClickEventName === 'string' && perEntityClickEventName.length > 0) {
              const perEntityClickEventData = entityData?.properties?.events?.onClick?.data;
              console.log(`[GisPlugin] Broadcasting per-entity click event: ${perEntityClickEventName}`, {
                entity: entityData,
                data: perEntityClickEventData
              });
              self.broadcastToPlugins(perEntityClickEventName, {
                entity: entityData,
                data: perEntityClickEventData,
                timestamp: Date.now()
              }, { scope: 'dashboard' });
              return;
            }
            
            // Check if onEvent mapping exists in config
            // Use the standard GIS event naming pattern: gis:entity:selected
            const config = self.getConfig();
            const eventName = 'gis:entity:selected';
            console.log('[GisPlugin] Config onEvent:', config?.onEvent);
            
            if (config?.onEvent && config.onEvent[eventName]) {
              // Broadcast the mapped event with entity data
              const targetEvent = config.onEvent[eventName];
              console.log(`[GisPlugin] Broadcasting mapped event: ${targetEvent}`, { entity: entityData });
              self.broadcastToPlugins(targetEvent, {
                entity: entityData,
                timestamp: Date.now()
              }, { scope: 'dashboard' });
            } else {
              // If no mapping, still broadcast the standard GIS event for consistency
              // This allows other plugins to listen to gis:entity:selected directly
              console.log(`[GisPlugin] No onEvent mapping found, broadcasting standard event: ${eventName}`, { entity: entityData });
              self.broadcastToPlugins(eventName, {
                entity: entityData,
                timestamp: Date.now()
              }, { scope: 'dashboard' });
            }
          },
          onEntityDoubleclick: (payload: any) => {
            const entity = payload?.entity;
            if (!entity) {
              return;
            }

            self.emit('entity-doubleclick', { entity, payload });

            const entityData = self.extractEntityData(entity);
            console.log('[GisPlugin] Entity double-clicked, extracted data:', entityData);

            const perEntityDblClickEventName = entityData?.properties?.events?.onDoubleClick?.eventName;
            if (typeof perEntityDblClickEventName === 'string' && perEntityDblClickEventName.length > 0) {
              const perEntityDblClickEventData = entityData?.properties?.events?.onDoubleClick?.data;
              const perEntityDblClickEventDataObject =
                (perEntityDblClickEventData && typeof perEntityDblClickEventData === 'object')
                  ? perEntityDblClickEventData
                  : undefined;

              const mergedData = {
                name: (perEntityDblClickEventDataObject as any)?.name ?? entityData?.properties?.name ?? (entityData as any)?.name,
                description: (perEntityDblClickEventDataObject as any)?.description ?? entityData?.properties?.description ?? (entityData as any)?.description,
                format: (perEntityDblClickEventDataObject as any)?.format ?? entityData?.properties?.format ?? (entityData as any)?.format,
                category: (perEntityDblClickEventDataObject as any)?.category ?? entityData?.properties?.category ?? (entityData as any)?.category,
                ...(perEntityDblClickEventDataObject ? perEntityDblClickEventDataObject : {})
              };

              // IMPORTANT: ModalPlugin forwards only payload.entity to its children.
              // To allow Card valueField like "data.name", attach mergedData onto entity.
              const entityWithData = {
                ...(entityData && typeof entityData === 'object' ? entityData : {}),
                data: mergedData
              };

              console.log(`[GisPlugin] Broadcasting per-entity double-click event: ${perEntityDblClickEventName}`, {
                entity: entityData,
                data: perEntityDblClickEventData
              });
              self.broadcastToPlugins(perEntityDblClickEventName, {
                ...entityWithData,
                ...mergedData,
                entity: entityWithData,
                data: mergedData,
                position: payload?.position,
                timestamp: Date.now()
              }, { scope: 'dashboard' });
              return;
            }

            const config = self.getConfig();
            const eventName = 'gis:entity:doubleclick';
            console.log('[GisPlugin] Config onEvent:', config?.onEvent);

            const perEntityDblClickEventData = entityData?.properties?.events?.onDoubleClick?.data;
            const perEntityDblClickEventDataObject =
              (perEntityDblClickEventData && typeof perEntityDblClickEventData === 'object')
                ? perEntityDblClickEventData
                : undefined;

            const mergedData = {
              name: (perEntityDblClickEventDataObject as any)?.name ?? entityData?.properties?.name ?? (entityData as any)?.name,
              description: (perEntityDblClickEventDataObject as any)?.description ?? entityData?.properties?.description ?? (entityData as any)?.description,
              format: (perEntityDblClickEventDataObject as any)?.format ?? entityData?.properties?.format ?? (entityData as any)?.format,
              category: (perEntityDblClickEventDataObject as any)?.category ?? entityData?.properties?.category ?? (entityData as any)?.category,
              ...(perEntityDblClickEventDataObject ? perEntityDblClickEventDataObject : {})
            };

            const entityWithData = {
              ...(entityData && typeof entityData === 'object' ? entityData : {}),
              data: mergedData
            };

            const basePayload = {
              ...entityWithData,
              ...mergedData,
              entity: entityWithData,
              data: mergedData,
              position: payload?.position,
              timestamp: Date.now()
            };

            if (config?.onEvent && config.onEvent[eventName]) {
              const targetEvent = config.onEvent[eventName];
              console.log(`[GisPlugin] Broadcasting mapped event: ${targetEvent}`, { entity: entityData });
              self.broadcastToPlugins(targetEvent, basePayload, { scope: 'dashboard' });
            } else {
              console.log(`[GisPlugin] No onEvent mapping found, broadcasting standard event: ${eventName}`, { entity: entityData });
              self.broadcastToPlugins(eventName, basePayload, { scope: 'dashboard' });
            }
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
    
    // Setup entity visibility controller
    if (this.viewer) {
      this.entityVisibilityController = new EntityVisibilityController(this.viewer);
      this.entityVisibilityController.setupListeners(
        (topic, callback, options) => this.subscribeToBroadcasts(topic, callback, options)
      );
    }
    
    // Hide loading animation after map is mounted
    this.hideLoadingAnimation();
  }

  async update(data: any, config?: any): Promise<void> {
    if (!this.viewer || !this.cesium) return;
    
    // Only update config if explicitly provided - preserve existing styling during data-only refreshes (simplified approach)
    let mergedConfig = this.getConfig();
    if (!this.shouldPreserveConfig(config) && config) {
      // Merge config with proper priority: defaults < theme < dashboard JSON
      const mergedWithDataSourceDefaults = this.mergeConfig(config);
      mergedConfig = this.mergeGISConfig(mergedWithDataSourceDefaults);
      this.setConfig(mergedConfig);
    }
    
    // Handle data source configuration changes
    if (config?.dataSource !== undefined) {
      await this.setupDataSource(mergedConfig, data);
    }
    
    if (data) {
      this.setData(data);
    }
    
    // No loading animation for updates - only show during initial render
    
    const Cesium = this.cesium;
    
    // Clear existing entities only if we're not using a data source (data source handles its own updates)
    if (!this.dataSourceConfig) {
    this.viewer.entities.removeAll();
    }
    
    // Update camera if provided
    if (data?.camera) {
      if (data.camera && this.cameraManager) {
        this.cameraManager.setPosition(data.camera);
      }
    }
    
    // Add new entities (only if not using data source, as data source handles its own updates)
    if (data?.entities && Array.isArray(data.entities) && !this.dataSourceConfig) {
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

  setTheme(_theme: string | object): void {
    // Theme handling can be implemented here
  }

  async destroy(): Promise<void> {
    // Cleanup data source callback
    if (this.dataSourceCallbackCleanup) {
      this.dataSourceCallbackCleanup();
      this.dataSourceCallbackCleanup = undefined;
    }
    
    // Cleanup entity visibility controller
    if (this.entityVisibilityController) {
      this.entityVisibilityController.destroy();
      this.entityVisibilityController = null;
    }
    
    // Clean up event listeners
    this.eventUnsubscribers.forEach(unsubscribe => unsubscribe());
    this.eventUnsubscribers = [];
    
    // Cleanup masking before destroying viewer
    handleMaskingCleanupOnDestroy({
      viewer: this.viewer,
      cesium: this.cesium
    });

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
        position: this.cameraManager?.getPosition() || null
      });
    });
    
    // Set up event listeners for view switching from button group
    this.setupViewSwitchingListeners();
  }

  /**
   * Set up event listeners for view switching
   * Listens to events from button-group-plugin to switch camera views
   */
  private setupViewSwitchingListeners(): void {
    // Listen for camera view switching events
    const unsubscribe1 = this.subscribeToBroadcasts('gis:camera:flyTo', (payload: any) => {
      this.handleCameraFlyTo(payload);
    }, { scope: 'dashboard' });
    this.eventUnsubscribers.push(unsubscribe1);

    const unsubscribe2 = this.subscribeToBroadcasts('gis:camera:setView', (payload: any) => {
      this.handleCameraSetView(payload);
    }, { scope: 'dashboard' });
    this.eventUnsubscribers.push(unsubscribe2);

    const unsubscribe3 = this.subscribeToBroadcasts('gis:camera:lookAt', (payload: any) => {
      this.handleCameraLookAt(payload);
    }, { scope: 'dashboard' });
    this.eventUnsubscribers.push(unsubscribe3);

    const unsubscribe4 = this.subscribeToBroadcasts('gis:view:switch', (payload: any) => {
      this.handleViewSwitch(payload);
    }, { scope: 'dashboard' });
    this.eventUnsubscribers.push(unsubscribe4);
  }

  /**
   * Handle camera flyTo event
   */
  private handleCameraFlyTo(payload: any): void {
    // Support two payload shapes:
    // 1) Direct: { destination, orientation, duration }
    // 2) Entity click forwarded: { entity, data: { destination, orientation, duration, requestId, onComplete } }
    const flyToPayload = (payload && typeof payload === 'object' && payload.data && typeof payload.data === 'object')
      ? payload.data
      : payload;

    const useInitialView: boolean = !!(flyToPayload && typeof flyToPayload === 'object' && (flyToPayload as any).useInitialView);

    // Allow callers (e.g. button-group) to request flying back to the configured initialView
    // without duplicating the destination/orientation in the button payload.
    const resolvedFromInitialView = (() => {
      if (!useInitialView) return null;
      const initialView = this.config?.initialView;
      if (!initialView || typeof initialView !== 'object') return null;

      const longitude = (initialView as any).longitude;
      const latitude = (initialView as any).latitude;
      const height = (initialView as any).height;
      if (typeof longitude !== 'number' || typeof latitude !== 'number' || typeof height !== 'number') return null;

      return {
        destination: { longitude, latitude, height },
        orientation: {
          heading: typeof (initialView as any).heading === 'number' ? (initialView as any).heading : undefined,
          pitch: typeof (initialView as any).pitch === 'number' ? (initialView as any).pitch : undefined,
          roll: typeof (initialView as any).roll === 'number' ? (initialView as any).roll : undefined,
        }
      };
    })();

    const { destination, orientation, duration, target } = {
      ...(flyToPayload || {}),
      ...(resolvedFromInitialView || {})
    };
    const requestId: string =
      (typeof flyToPayload?.requestId === 'string' && flyToPayload.requestId.length > 0)
        ? flyToPayload.requestId
        : `flyto-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const onComplete = flyToPayload?.onComplete;

    const fireComplete = () => {
      console.log('[GisPlugin] flyTo complete', {
        requestId,
        entity: payload?.entity,
        nextEventName: onComplete?.eventName
      });
      this.broadcastToPlugins('gis:camera:flyTo:complete', {
        requestId,
        entity: payload?.entity,
        timestamp: Date.now()
      }, { scope: 'dashboard' });

      const nextEventName = onComplete?.eventName;
      if (typeof nextEventName === 'string' && nextEventName.length > 0) {
        const nextEventData = onComplete?.eventData;
        this.broadcastToPlugins(nextEventName, {
          ...(nextEventData && typeof nextEventData === 'object' ? nextEventData : {}),
          requestId,
          entity: payload?.entity,
          timestamp: Date.now()
        }, { scope: 'dashboard' });
      }
    };

    const fireError = (error: any) => {
      console.warn('[GisPlugin] flyTo error', {
        requestId,
        entity: payload?.entity,
        error
      });
      this.broadcastToPlugins('gis:camera:flyTo:error', {
        requestId,
        entity: payload?.entity,
        error,
        timestamp: Date.now()
      }, { scope: 'dashboard' });
    };

    const mode: string =
      (typeof flyToPayload?.mode === 'string' && flyToPayload.mode.length > 0)
        ? flyToPayload.mode
        : 'auto';

    const resolvedMode = mode === 'auto'
      ? (destination ? 'camera' : (target || flyToPayload?.entityId || payload?.entity ? 'viewer' : 'camera'))
      : mode;

    console.log('[GisPlugin] handleCameraFlyTo', {
      requestId,
      mode,
      resolvedMode,
      hasDestination: !!destination,
      target,
      entityId: flyToPayload?.entityId,
      payloadEntityId: payload?.entity?.id
    });

    if (resolvedMode === 'viewer') {
      if (!this.viewer || !this.cesium) {
        console.warn('[GisPlugin] Viewer or Cesium not available');
        return;
      }

      handleViewerFlyTo({
        viewer: this.viewer,
        cesium: this.cesium,
        cameraManager: this.cameraManager,
        payload,
        flyToPayload,
        requestId,
        duration,
        target,
        fireComplete,
        fireError
      });

      return;
    }

    if (!this.cameraManager) {
      console.warn('[GisPlugin] Camera manager not available');
      return;
    }

    if (destination) {
      handleCameraFlyToDestination({
        viewer: this.viewer,
        cesium: this.cesium,
        config: this.config,
        destination,
        orientation,
        duration,
        fireComplete
      });
    }
  }

  /**
   * Handle camera setView event (immediate positioning)
   */
  private handleCameraSetView(payload: any): void {
    handleCameraSetView({
      cameraManager: this.cameraManager,
      config: this.config,
      payload
    });
  }

  /**
   * Handle camera lookAt event (positions camera to look at target point, matching initial view behavior)
   */
  private handleCameraLookAt(payload: any): void {
    handleCameraLookAt({
      viewer: this.viewer,
      cesium: this.cesium,
      config: this.config,
      payload
    });
  }

  /**
   * Handle view switch event (fly to look at target)
   */
  private handleViewSwitch(payload: any): void {
    handleViewSwitch({
      cameraManager: this.cameraManager,
      config: this.config,
      payload
    });
  }

  private handleDataUpdate(data: any): void {
    // Handle data updates from the Vue component
    // Note: called from Vue dataBinding.onUpdate; must not throw.
    this.handleDataUpdateSafe(data);
  }

  private handleDataUpdateSafe(data: any): void {
    handleDataUpdateSafe({
      data,
      runAsync: (d: any) => this.handleDataUpdateAsync(d)
    });
  }

  private async handleDataUpdateAsync(data: any): Promise<boolean> {
    return handleDataUpdateAsync({
      viewer: this.viewer,
      cesium: this.cesium,
      config: this.config,
      data,
      addEntities: (entities: any[]) => this.addEntities(entities)
    });
  }
  
  /**
   * Set up data source integration
   * Fetches initial data and sets up update callbacks
   */
  private async setupDataSource(config: any, _initialData?: any): Promise<void> {
    await setupDataSource({
      pluginId: this.metadata.id,
      config,
      getViewer: () => this.viewer,

      dataSourceCallbackCleanup: this.dataSourceCallbackCleanup,
      setDataSourceCallbackCleanup: (fn) => {
        this.dataSourceCallbackCleanup = fn;
      },

      subscribedDataSourceConfigs: this.subscribedDataSourceConfigs,

      boundEntities: this.boundEntities as any,

      setDataSourceConfig: (c) => {
        this.dataSourceConfig = c;
      },

      setStoredEntities: (entities: any[]) => {
        this.storedEntities = entities;
      },

      applyBindings: (entityBase: any, bindings: Record<string, any>, data: any) => this.applyBindings(entityBase, bindings, data),
      runTransformsPipeline: (input: any, transforms: any[]) => this.runTransformsPipeline(input, transforms),
      applyMapToEntity: (entityBase: any, mapToEntity: Record<string, any>, pipelineResult: any) => this.applyMapToEntity(entityBase, mapToEntity, pipelineResult),

      addEntities: (entities: any[]) => this.addEntities(entities),
      transformUnifiedDataToEntities: (unifiedData: any, cfg: any) => this.transformUnifiedDataToEntities(unifiedData, cfg),

      handleRawDataUpdate: (rawPayload: any) => this.handleDataUpdateAsync(rawPayload),
    });
  }
  
  /**
   * Transform unified data format to entity arrays for GIS visualization
   */
  private transformUnifiedDataToEntities(unifiedData: any, config: any): any[] {
    return transformUnifiedDataToEntitiesFn({ unifiedData, config });
  }
  
  /**
   * Extract entity data from Cesium Entity object for broadcasting
   */
  private extractEntityData(entity: any): any {
    return extractEntityDataFn({
      cesium: this.cesium,
      metadataId: this.metadata.id,
      entity
    });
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

  private async addEntities(entities: any[]): Promise<void> {
    await addEntitiesFn({
      viewer: this.viewer,
      cesium: this.cesium,
      metadataId: this.metadata.id,
      entities,
      createEntity: (entityConfig: any) => this.createEntity(entityConfig)
    });
  }

  private async createEntity(entityConfig: any): Promise<any> {
    return createEntityFn({
      viewer: this.viewer,
      cesium: this.cesium,
      modelLoader: this.modelLoader,
      geometryRenderer: this.geometryRenderer,
      coordinateManager: this.coordinateManager,
      config: this.config,
      metadataId: this.metadata.id,
      entityConfig
    });
  }



  /**
   * Apply masking to show only a specified area
   * 
   * @param config Masking configuration with polygon coordinates
   * @example
   * ```typescript
   * // Clip masking (default) - hides areas outside polygon
   * plugin.applyMasking({
   *   enabled: true,
   *   type: 'clip',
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
   * 
   * // Background masking - dims areas outside polygon with semi-transparent overlay
   * plugin.applyMasking({
   *   enabled: true,
   *   type: 'background',
   *   polygon: [
   *     { longitude: 108.9398, latitude: 34.3416 },
   *     { longitude: 108.9498, latitude: 34.3416 },
   *     { longitude: 108.9498, latitude: 34.3516 },
   *     { longitude: 108.9398, latitude: 34.3516 }
   *   ],
   *   backgroundColor: '#000000', // Black overlay
   *   backgroundAlpha: 0.4, // 40% opacity
   *   extrudedHeight: 800 // Optional: extrude polygon to this height
   * });
   * ```
   */
  applyMasking(config: MaskingConfig): void {
    handleApplyMasking({
      viewer: this.viewer,
      cesium: this.cesium,
      config: this.config,
      masking: config
    });
  }

  /**
   * Remove masking from the map
   */
  removeMasking(): void {
    handleRemoveMasking({
      viewer: this.viewer,
      cesium: this.cesium,
      config: this.config
    });
  }

  /**
   * Update masking configuration
   * 
   * @param config New masking configuration
   */
  updateMasking(config: MaskingConfig): void {
    handleUpdateMasking({
      viewer: this.viewer,
      cesium: this.cesium,
      config: this.config,
      masking: config
    });
  }

  /**
   * Get current masking configuration
   * 
   * @returns Current masking configuration or null if not set
   */
  getMaskingConfig(): MaskingConfig | null {
    return this.config.masking || null;
  }

}