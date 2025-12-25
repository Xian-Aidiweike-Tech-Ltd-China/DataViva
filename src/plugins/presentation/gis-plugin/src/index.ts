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
import { CameraManager } from './features/camera';
import { EntityVisibilityController } from './features/entities';

// Import coordinate transformation utilities (still needed for some operations)
import { CoordinateTransformer, CoordinateSystemDetector } from './utils';
import type { CoordinateSystem } from './utils';

// Import camera utilities
import { CesiumCameraUtils } from './utils';

// Import masking utilities
import { applyMasking, removeMasking, updateMasking } from './utils';
import type { MaskingConfig } from './utils';

// Import data sanitizer to prevent DataCloneError
import { sanitizeEntityConfig, sanitizeEntityArray, sanitizeCesiumData } from './utils';

// Import enhanced schema
import { GIS_PLUGIN_SCHEMA, validateGISConfig } from './schemas';

// Import default configuration
import { gisDefaults, DEFAULT_ACCESS_TOKEN } from './config/defaults';

import { TransformationRegistry } from '@/core/data/transformation-registry';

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

  private getValueByPath(obj: any, path: any): any {
    if (path === undefined || path === null) return undefined;
    if (typeof path !== 'string') return path;
    const trimmed = path.trim();
    if (!trimmed.startsWith('$.')) return undefined;
    const parts = trimmed.slice(2).split('.').filter(Boolean);
    let cur: any = obj;
    for (const part of parts) {
      if (cur === null || cur === undefined) return undefined;
      const match = /^(.+?)\[(\d+)\]$/.exec(part);
      if (match) {
        const key = match[1];
        const idx = Number(match[2]);
        cur = (cur as any)[key];
        if (!Array.isArray(cur) || idx < 0 || idx >= cur.length) return undefined;
        cur = cur[idx];
      } else {
        cur = (cur as any)[part];
      }
    }
    return cur;
  }

  private setValueByPath(obj: any, path: string, value: any): void {
    const parts = path.split('.').filter(Boolean);
    if (parts.length === 0) return;
    let cur: any = obj;
    for (let i = 0; i < parts.length - 1; i++) {
      const key = parts[i];
      if (cur[key] === undefined || cur[key] === null || typeof cur[key] !== 'object') {
        cur[key] = {};
      }
      cur = cur[key];
    }
    cur[parts[parts.length - 1]] = value;
  }

  private runTransformsPipeline(input: any, transforms: any[]): any {
    let cur = input;
    const pipeline = Array.isArray(transforms) ? transforms : [];
    for (const step of pipeline) {
      if (!step || typeof step !== 'object') continue;
      const type = step.type;
      if (type === 'pick') {
        const from = step.from;
        cur = this.getValueByPath(cur, from);
        continue;
      }

      if (type === 'custom') {
        const id = step.id;
        const from = step.from;
        const value = from ? this.getValueByPath(cur, from) : cur;
        cur = this.runBindingTransform(id, value, step.config);
        continue;
      }
    }
    return cur;
  }

  private applyMapToEntity(entityBase: any, mapToEntity: Record<string, any>, pipelineResult: any): any {
    const next = JSON.parse(JSON.stringify(entityBase));
    const mapper = mapToEntity && typeof mapToEntity === 'object' ? mapToEntity : {};
    for (const [targetPath, sourceSpec] of Object.entries(mapper)) {
      // '$' means the whole pipeline output
      if (sourceSpec === '$') {
        this.setValueByPath(next, targetPath, pipelineResult);
        continue;
      }

      if (typeof sourceSpec === 'string') {
        if (sourceSpec === '$') {
          this.setValueByPath(next, targetPath, pipelineResult);
        } else if (sourceSpec.startsWith('$.')) {
          const v = this.getValueByPath(pipelineResult, sourceSpec);
          if (v !== undefined) this.setValueByPath(next, targetPath, v);
        } else {
          // treat as a direct key on result
          const v = (pipelineResult as any)?.[sourceSpec];
          if (v !== undefined) this.setValueByPath(next, targetPath, v);
        }
        continue;
      }

      // object spec: { from: '$.x.y', default: ... }
      if (sourceSpec && typeof sourceSpec === 'object') {
        const from = (sourceSpec as any).from;
        let v = from === '$' ? pipelineResult : this.getValueByPath(pipelineResult, from);
        if (v === undefined && 'default' in (sourceSpec as any)) v = (sourceSpec as any).default;
        if (v !== undefined) this.setValueByPath(next, targetPath, v);
      }
    }
    return next;
  }

  private applyBindings(entityBase: any, bindings: Record<string, any>, data: any): any {
    const next = JSON.parse(JSON.stringify(entityBase));
    for (const [targetPath, specRaw] of Object.entries(bindings || {})) {
      const spec: any = typeof specRaw === 'string' ? { from: specRaw } : (specRaw || {});
      let value: any;

      if (spec.transform) {
        const t = typeof spec.transform === 'string' ? { id: spec.transform } : spec.transform;
        const input = t?.from ? this.getValueByPath(data, t.from) : (spec.from ? this.getValueByPath(data, spec.from) : data);
        value = this.runBindingTransform(t?.id, input, t?.config);
      } else if (spec.from) {
        value = this.getValueByPath(data, spec.from);
      }

      if (value === undefined && 'default' in spec) {
        value = spec.default;
      }
      if (value === undefined) continue;

      this.setValueByPath(next, targetPath, value);
    }
    return next;
  }

  private runBindingTransform(id: string, value: any, config?: any): any {
    if (!id) return undefined;
    return TransformationRegistry.apply(id, value, config);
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
    if (this.viewer && this.cesium) {
      try {
        removeMasking(this.cesium, this.viewer, this.viewer.scene);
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
    if (!this.cameraManager) {
      console.warn('[GisPlugin] Camera manager not available');
      return;
    }

    const { destination, orientation, duration } = payload;
    
    if (destination) {
      // Transform coordinates if coordinate system is configured
      let longitude = destination.longitude || destination.lng;
      let latitude = destination.latitude || destination.lat;
      const height = destination.height || destination.altitude || 1000;
      
      // Get coordinate system from config
      const coordinateSystem = typeof this.config.coordinateSystem === 'string' 
        ? this.config.coordinateSystem 
        : (this.config.coordinateSystem?.input || 'WGS84');
      
      // Transform coordinates if needed (from configured system to WGS84 for Cesium)
      if (coordinateSystem && coordinateSystem !== 'WGS84') {
        const transformed = CoordinateTransformer.transform(
          { longitude, latitude },
          coordinateSystem as any,
          'WGS84'
        );
        longitude = transformed.longitude;
        latitude = transformed.latitude;
        console.log(`[GisPlugin] Transforming camera flyTo destination from ${coordinateSystem} to WGS84:`, {
          original: { longitude: destination.longitude || destination.lng, latitude: destination.latitude || destination.lat },
          transformed: { longitude, latitude }
        });
      }
      
      this.cameraManager.flyTo({
        destination: {
          longitude,
          latitude,
          height
        },
        orientation: orientation ? {
          heading: orientation.heading,
          pitch: orientation.pitch,
          roll: orientation.roll
        } : undefined,
        duration: duration || 2.0
      });
    }
  }

  /**
   * Handle camera setView event (immediate positioning)
   */
  private handleCameraSetView(payload: any): void {
    if (!this.cameraManager) {
      console.warn('[GisPlugin] Camera manager not available');
      return;
    }

    const { position, orientation } = payload;
    
    if (position) {
      // Transform coordinates if coordinate system is configured
      let longitude = position.longitude || position.lng;
      let latitude = position.latitude || position.lat;
      const height = position.height || position.altitude || 1000;
      
      // Get coordinate system from config
      const coordinateSystem = typeof this.config.coordinateSystem === 'string' 
        ? this.config.coordinateSystem 
        : (this.config.coordinateSystem?.input || 'WGS84');
      
      // Transform coordinates if needed (from configured system to WGS84 for Cesium)
      if (coordinateSystem && coordinateSystem !== 'WGS84') {
        const transformed = CoordinateTransformer.transform(
          { longitude, latitude },
          coordinateSystem as any,
          'WGS84'
        );
        longitude = transformed.longitude;
        latitude = transformed.latitude;
        console.log(`[GisPlugin] Transforming camera setView position from ${coordinateSystem} to WGS84:`, {
          original: { longitude: position.longitude || position.lng, latitude: position.latitude || position.lat },
          transformed: { longitude, latitude }
        });
      }
      
      this.cameraManager.setPosition({
        longitude,
        latitude,
        height,
        heading: orientation?.heading,
        pitch: orientation?.pitch,
        roll: orientation?.roll
      });
    }
  }

  /**
   * Handle camera lookAt event (positions camera to look at target point, matching initial view behavior)
   */
  private handleCameraLookAt(payload: any): void {
    if (!this.viewer || !this.cesium) {
      console.warn('[GisPlugin] Viewer or Cesium not available');
      return;
    }

    const { target, orientation, preserveHeight } = payload;
    
    if (target) {
      // Transform coordinates if coordinate system is configured
      let longitude = target.longitude || target.lng;
      let latitude = target.latitude || target.lat;
      const height = target.height || target.altitude || 0;
      
      // Get coordinate system from config
      const coordinateSystem = typeof this.config.coordinateSystem === 'string' 
        ? this.config.coordinateSystem 
        : (this.config.coordinateSystem?.input || 'WGS84');
      
      // Transform coordinates if needed (from configured system to WGS84 for Cesium)
      if (coordinateSystem && coordinateSystem !== 'WGS84') {
        const transformed = CoordinateTransformer.transform(
          { longitude, latitude },
          coordinateSystem as any,
          'WGS84'
        );
        longitude = transformed.longitude;
        latitude = transformed.latitude;
        console.log(`[GisPlugin] Transforming camera lookAt target from ${coordinateSystem} to WGS84:`, {
          original: { longitude: target.longitude || target.lng, latitude: target.latitude || target.lat },
          transformed: { longitude, latitude }
        });
      }
      
      // Use CesiumCameraUtils.setCameraToLookAtTarget to match initial view behavior
      
      const targetPoint = {
        lng: longitude,
        lat: latitude,
        height: height
      };
      
      const cameraOrientation = {
        heading: orientation?.heading || 0,
        pitch: orientation?.pitch || -45,
        range: orientation?.range || 0, // Will use default calculation if 0
        roll: orientation?.roll || 0
      };
      
      // Use preserveHeight from payload or from initialView config
      const heightToPreserve = preserveHeight !== undefined 
        ? preserveHeight 
        : (this.config.initialView?.height !== undefined ? this.config.initialView.height : undefined);
      
      CesiumCameraUtils.setCameraToLookAtTarget(
        this.viewer,
        targetPoint,
        cameraOrientation,
        heightToPreserve
      );
    }
  }

  /**
   * Handle view switch event (fly to look at target)
   */
  private handleViewSwitch(payload: any): void {
    if (!this.cameraManager) {
      console.warn('[GisPlugin] Camera manager not available');
      return;
    }

    const { target, options } = payload;
    
    if (target) {
      // Transform coordinates if coordinate system is configured
      let longitude = target.longitude || target.lng;
      let latitude = target.latitude || target.lat;
      const height = target.height || target.altitude || 0;
      
      // Get coordinate system from config
      const coordinateSystem = typeof this.config.coordinateSystem === 'string' 
        ? this.config.coordinateSystem 
        : (this.config.coordinateSystem?.input || 'WGS84');
      
      // Transform coordinates if needed (from configured system to WGS84 for Cesium)
      if (coordinateSystem && coordinateSystem !== 'WGS84') {
        const transformed = CoordinateTransformer.transform(
          { longitude, latitude },
          coordinateSystem as any,
          'WGS84'
        );
        longitude = transformed.longitude;
        latitude = transformed.latitude;
        console.log(`[GisPlugin] Transforming view switch target from ${coordinateSystem} to WGS84:`, {
          original: { longitude: target.longitude || target.lng, latitude: target.latitude || target.lat },
          transformed: { longitude, latitude }
        });
      }
      
      this.cameraManager.flyToLookAt({
        longitude,
        latitude,
        height
      }, {
        heading: options?.heading,
        pitch: options?.pitch,
        range: options?.range,
        roll: options?.roll,
        duration: options?.duration
      });
    }
  }

  private handleDataUpdate(data: any): void {
    // Handle data updates from the Vue component
    // Note: called from Vue dataBinding.onUpdate; must not throw.
    this.handleDataUpdateSafe(data);
  }

  private handleDataUpdateSafe(data: any): void {
    try {
      void this.handleDataUpdateAsync(data);
    } catch (error) {
      console.error('[GisPlugin] handleDataUpdateSafe failed:', error);
    }
  }

  private resolveGlobalCoordinateSystem(): string {
    const csRaw = (this.config as any)?.coordinateSystem;
    if (typeof csRaw === 'string') return csRaw;
    if (csRaw && typeof csRaw === 'object' && typeof (csRaw as any).input === 'string') return (csRaw as any).input;
    return 'WGS84';
  }

  private parseRunwayParamsFromData(data: any): {
    A?: { longitude: number; latitude: number; height?: number };
    B?: { longitude: number; latitude: number; height?: number };
    widthMeters?: number;
    slopeDeg?: number;
    heightA?: number;
    heightB?: number;
  } {
    const root = data && typeof data === 'object' ? data : {};
    const runway = (root.runway || root.runwayParams || root.path || root) as any;

    const A = runway.A || runway.a || runway.start || runway.from;
    const B = runway.B || runway.b || runway.end || runway.to;

    const normalizePos = (p: any) => {
      if (!p || typeof p !== 'object') return undefined;
      const longitude = p.longitude ?? p.lon ?? p.lng;
      const latitude = p.latitude ?? p.lat;
      const height = p.height ?? p.alt ?? p.elevation;
      if (typeof longitude !== 'number' || typeof latitude !== 'number') return undefined;
      return { longitude, latitude, height: typeof height === 'number' ? height : undefined };
    };

    const widthMeters = runway.widthMeters ?? runway.width ?? runway.w;
    const slopeDeg = runway.slopeDeg ?? runway.glideSlopeDeg ?? runway.pitchDeg;
    const heightA = runway.heightA;
    const heightB = runway.heightB;

    return {
      A: normalizePos(A),
      B: normalizePos(B),
      widthMeters: typeof widthMeters === 'number' ? widthMeters : undefined,
      slopeDeg: typeof slopeDeg === 'number' ? slopeDeg : undefined,
      heightA: typeof heightA === 'number' ? heightA : undefined,
      heightB: typeof heightB === 'number' ? heightB : undefined,
    };
  }

  private async handleDataUpdateAsync(data: any): Promise<boolean> {
    if (!this.viewer || !this.cesium) return false;

    // Backward compatible behavior: accept entity array pushes
    if (data && Array.isArray(data)) {
      await this.addEntities(data);
      return true;
    }
    if (data && data.entities && Array.isArray(data.entities)) {
      await this.addEntities(data.entities);
      return true;
    }

    const allowDirectDataDrivenPolygon = (this.config as any)?.allowDirectDataDrivenPolygon === true;
    if (!allowDirectDataDrivenPolygon) {
      return false;
    }

    const Cesium = this.cesium;
    const { A, B, widthMeters, slopeDeg, heightA, heightB } = this.parseRunwayParamsFromData(data);
    if (!A || !B || typeof widthMeters !== 'number') {
      console.warn('[GisPlugin] Runway polygon update skipped: missing A/B/widthMeters', {
        hasA: Boolean(A),
        hasB: Boolean(B),
        widthMeters,
        data,
      });
      return false;
    }

    const globalCS = this.resolveGlobalCoordinateSystem();
    const transformToWgs84 = (pos: { longitude: number; latitude: number; height?: number }) => {
      if (globalCS && globalCS !== 'WGS84') {
        const transformed = CoordinateTransformer.transform(
          { longitude: pos.longitude, latitude: pos.latitude },
          globalCS as any,
          'WGS84'
        );
        return { longitude: transformed.longitude, latitude: transformed.latitude, height: pos.height };
      }
      return pos;
    };

    const Aw = transformToWgs84(A);
    const Bw = transformToWgs84(B);

    const cartA = Cesium.Cartesian3.fromDegrees(Aw.longitude, Aw.latitude, 0);
    const cartB = Cesium.Cartesian3.fromDegrees(Bw.longitude, Bw.latitude, 0);
    const geodesic = new Cesium.EllipsoidGeodesic(
      Cesium.Cartographic.fromDegrees(Aw.longitude, Aw.latitude),
      Cesium.Cartographic.fromDegrees(Bw.longitude, Bw.latitude)
    );
    const distanceMeters = geodesic.surfaceDistance;

    const aH = typeof heightA === 'number' ? heightA : (typeof Aw.height === 'number' ? Aw.height : 0);
    let bH: number;
    if (typeof heightB === 'number') {
      bH = heightB;
    } else if (typeof Bw.height === 'number') {
      bH = Bw.height;
    } else if (typeof slopeDeg === 'number') {
      bH = aH + Math.tan((slopeDeg * Math.PI) / 180) * distanceMeters;
    } else {
      bH = aH;
    }

    const halfW = widthMeters / 2;
    const enu = Cesium.Transforms.eastNorthUpToFixedFrame(cartA);
    const invEnu = Cesium.Matrix4.inverse(enu, new Cesium.Matrix4());
    const vABFixed = Cesium.Cartesian3.subtract(cartB, cartA, new Cesium.Cartesian3());
    const vABEnu = Cesium.Matrix4.multiplyByPointAsVector(invEnu, vABFixed, new Cesium.Cartesian3());

    const east = vABEnu.x;
    const north = vABEnu.y;
    const heading = Math.atan2(east, north);
    const leftEast = Math.cos(heading);
    const leftNorth = -Math.sin(heading);

    const makeCorner = (alongMeters: number, sideMeters: number, heightMeters: number) => {
      const offsetEnu = new Cesium.Cartesian3(
        Math.sin(heading) * alongMeters + leftEast * sideMeters,
        Math.cos(heading) * alongMeters + leftNorth * sideMeters,
        0
      );
      const cornerFixed = Cesium.Matrix4.multiplyByPoint(enu, offsetEnu, new Cesium.Cartesian3());
      const carto = Cesium.Cartographic.fromCartesian(cornerFixed);
      return Cesium.Cartesian3.fromRadians(carto.longitude, carto.latitude, heightMeters);
    };

    // Corners order: A-left, A-right, B-right, B-left
    const corners = [
      makeCorner(0, halfW, aH),
      makeCorner(0, -halfW, aH),
      makeCorner(distanceMeters, -halfW, bH),
      makeCorner(distanceMeters, halfW, bH),
    ];

    const polygonId = 'runway-poly-dynamic';
    let entity = this.viewer.entities.getById(polygonId);
    if (!entity) {
      entity = this.viewer.entities.add({ id: polygonId } as any);
    }

    (entity as any).polygon = {
      hierarchy: new Cesium.PolygonHierarchy(corners),
      material: Cesium.Color.RED.withAlpha(0.7),
      outline: true,
      outlineColor: Cesium.Color.WHITE,
      perPositionHeight: true,
      heightReference: Cesium.HeightReference.NONE,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    } as any;

    console.log('[GisPlugin] ✅ Updated sloped runway polygon from data:', {
      coordinateSystem: globalCS,
      A,
      B,
      Aw,
      Bw,
      widthMeters,
      slopeDeg,
      heightA: aH,
      heightB: bH,
      distanceMeters,
      polygonId,
    });

    return true;
  }
  
  /**
   * Set up data source integration
   * Fetches initial data and sets up update callbacks
   */
  private async setupDataSource(config: any, _initialData?: any): Promise<void> {
    // Clean up existing data source callback
    if (this.dataSourceCallbackCleanup) {
      this.dataSourceCallbackCleanup();
      this.dataSourceCallbackCleanup = undefined;
    }

    this.subscribedDataSourceConfigs.clear();
    this.boundEntities = [];

    const dataSourceRefs: any[] = [];
    if (config.dataSource) dataSourceRefs.push(config.dataSource);

    const entitiesFromConfig: any[] = Array.isArray(config.entities) ? config.entities : [];
    for (const e of entitiesFromConfig) {
      if (e && typeof e === 'object' && (e.bindings || (Array.isArray(e.transforms) && e.mapToEntity))) {
        const ds = e.dataSource || config.dataSource;
        if (ds) dataSourceRefs.push(ds);
      }
    }

    if (dataSourceRefs.length === 0) {
      this.dataSourceConfig = null;
      return;
    }
    
    try {
      const { dataSourceManager } = await import('@/core/data-sources/DataSourceManager');
      
      const dashboardStore = await import('@/stores/dashboard');
      const dashboard = dashboardStore.useDashboardStore().currentDashboard;
      const dashboardDataSources = dashboard && (dashboard as any).dataSources ? (dashboard as any).dataSources : undefined;

      const resolveDataSourceConfig = (ref: any): any | null => {
        if (!ref) return null;
        if (typeof ref === 'string') {
          if (!dashboardDataSources) return null;
          return dashboardDataSources[ref] || null;
        }
        if (typeof ref === 'object') return ref;
        return null;
      };

      // Resolve and dedupe data source configs
      for (const ref of dataSourceRefs) {
        const dsConfig = resolveDataSourceConfig(ref);
        if (!dsConfig || !dsConfig.id) continue;
        if (!this.subscribedDataSourceConfigs.has(dsConfig.id)) {
          this.subscribedDataSourceConfigs.set(dsConfig.id, dsConfig);
        }
      }

      // Keep backward-compatible plugin-level dataSourceConfig
      const primaryRef = config.dataSource;
      const primaryConfig = resolveDataSourceConfig(primaryRef);
      this.dataSourceConfig = primaryConfig;

      // Build bound entity registry (entities with bindings or transforms)
      for (const e of entitiesFromConfig) {
        if (!e || typeof e !== 'object' || !e.id) continue;
        const hasBindings = Boolean((e as any).bindings);
        const hasTransforms = Array.isArray((e as any).transforms) && Boolean((e as any).mapToEntity);
        if (!hasBindings && !hasTransforms) continue;

        const ds = e.dataSource || (primaryConfig && primaryConfig.id) || (typeof primaryRef === 'string' ? primaryRef : undefined);
        if (!ds || typeof ds !== 'string') continue;

        const baseConfig = { ...e };
        delete (baseConfig as any).dataSource;

        if (hasTransforms) {
          delete (baseConfig as any).transforms;
          delete (baseConfig as any).mapToEntity;
          this.boundEntities.push({
            id: e.id,
            baseConfig,
            dataSourceId: ds,
            mode: 'transforms',
            transforms: (e as any).transforms,
            mapToEntity: (e as any).mapToEntity,
          });
        } else if (hasBindings) {
          delete (baseConfig as any).bindings;
          this.boundEntities.push({ id: e.id, baseConfig, dataSourceId: ds, mode: 'bindings', bindings: (e as any).bindings });
        }
      }
      
      // FULLY EVENT-DRIVEN: Set up event listener FIRST (before triggering initial fetch)
      // Both initial fetch and periodic updates use the same event-driven mechanism
      // This ensures we catch the initial data event when it's emitted
      const { eventBus } = await import('@/core/event-bus');
      const { DataTransformer } = await import('@/core/data/transformer');
      
      const handleDataUpdateEvent = async (event: any) => {
        const sourceId = event?.pluginId;
        if (!sourceId || !this.subscribedDataSourceConfigs.has(sourceId)) return;

        const rawPayload =
          event?.data &&
          typeof event.data === 'object' &&
          Array.isArray((event.data as any).data) &&
          (event.data as any).data.length > 0
            ? (event.data as any).data[0]?.value
            : event?.data;

        console.log(`[${this.metadata.id}] 📥 Received data update event from data source ${sourceId}`);

        const boundForSource = this.boundEntities.filter(b => b.dataSourceId === sourceId);
        if (boundForSource.length > 0) {
          for (const bound of boundForSource) {
            try {
              if (bound.mode === 'bindings') {
                const updatedConfig = this.applyBindings(bound.baseConfig, bound.bindings, rawPayload);
                await this.addEntities([updatedConfig]);
              } else {
                const pipelineResult = this.runTransformsPipeline(rawPayload, bound.transforms);
                const updatedConfig = this.applyMapToEntity(bound.baseConfig, bound.mapToEntity, pipelineResult);
                await this.addEntities([updatedConfig]);
              }
            } catch (error) {
              console.error(`[${this.metadata.id}] Failed to apply bindings for entity ${bound.id}:`, error);
            }
          }
          return;
        }

        const dataSourceConfig = this.subscribedDataSourceConfigs.get(sourceId);
        if (!dataSourceConfig) return;

          // 1) Try to drive dynamic runway polygon update from RAW event data first.
          // This supports payloads like: { runway: { A, B, widthMeters, slopeDeg, ... } }
          // and avoids forcing everything into point-entity transformation.
          if ((this.config as any)?.allowDirectDataDrivenPolygon === true) {
            try {
              const updated = await this.handleDataUpdateAsync(rawPayload);
              if (updated) {
                return;
              }
            } catch (error) {
              console.error(`[${this.metadata.id}] Failed to apply runway polygon update from raw data:`, error);
            }
          }
          
          // Transform event data to UnifiedDataSet if needed
          let unifiedData: any;
          if (event.data && typeof event.data === 'object' && 'data' in event.data && Array.isArray(event.data.data)) {
            // Already in UnifiedDataSet format
            unifiedData = event.data;
          } else {
            // Transform raw event data to UnifiedDataSet format (same as DataSourceManager does)
            try {
              unifiedData = DataTransformer.toUnifiedFormat(event.data, dataSourceConfig.type, {
                dataId: dataSourceConfig.id,
                dataName: dataSourceConfig.id,
                source: dataSourceConfig.endpoint || 'unknown',
                version: '1.0.0'
              });
            } catch (error) {
              console.error(`[${this.metadata.id}] Failed to transform event data:`, error);
              return;
            }
          }
          
          const entities = this.transformUnifiedDataToEntities(unifiedData, config);
          if (entities && entities.length > 0 && this.viewer) {
            // Add/update entities from datasource without clearing the whole scene
            // (clearing would remove static scene entities and the dynamic runway polygon)
            await this.addEntities(entities);
          } else if (entities && entities.length > 0) {
            // Viewer not ready yet, store entities to be added when viewer is ready
            this.storedEntities = entities;
          }
      };
      
      // Register event listener FIRST (before triggering fetch)
      // This ensures we catch the event even if fetch completes immediately (cached data)
      eventBus.onTyped('data:updated', handleDataUpdateEvent);
      
      // Store cleanup function
      this.dataSourceCallbackCleanup = () => {
        eventBus.offTyped('data:updated', handleDataUpdateEvent);
      };
      
      // Trigger initial fetch AFTER listener is registered
      // Use setTimeout to defer fetch to next tick, ensuring listener is fully registered
      // This prevents race condition where fetch completes before listener is ready
      const ids = Array.from(this.subscribedDataSourceConfigs.keys());
      console.log(`[${this.metadata.id}] 📡 Triggering initial data fetch for data sources`, ids);
      
      // Defer fetch to next event loop tick to ensure listener is registered
      setTimeout(async () => {
        try {
          // Call fetchData - it will emit an event that our listener will catch
          // Even if it returns immediately (cached), the event will be emitted asynchronously
          for (const dsConfig of this.subscribedDataSourceConfigs.values()) {
            await dataSourceManager.fetchData(dsConfig);
          }
          // Note: We don't use the return value - events handle all updates for consistency
        } catch (error) {
          console.error(`[${this.metadata.id}] Failed to trigger initial fetch:`, error);
        }
      }, 0);
      
    } catch (error) {
      console.error(`[${this.metadata.id}] Failed to set up data source:`, error);
      this.dataSourceConfig = null;
    }
  }
  
  /**
   * Transform unified data format to entity arrays for GIS visualization
   */
  private transformUnifiedDataToEntities(unifiedData: any, config: any): any[] {
    if (!unifiedData) {
      return [];
    }
    
    // Sanitize input data first to prevent DataCloneError
    const sanitizedData = sanitizeCesiumData(unifiedData);
    
    // If data is already an array of entities, sanitize and return it
    if (Array.isArray(sanitizedData)) {
      return sanitizeEntityArray(sanitizedData);
    }
    
    // If data has entities property, sanitize and return it
    if (sanitizedData.entities && Array.isArray(sanitizedData.entities)) {
      return sanitizeEntityArray(sanitizedData.entities);
    }
    
    // If data has data property (UnifiedDataSet format), transform it
    if (unifiedData.data && Array.isArray(unifiedData.data)) {
      const entities: any[] = [];
      
      for (const dataPoint of unifiedData.data) {
        // Extract coordinates from data point
        const value = dataPoint.value || dataPoint;
        
        // Try to extract position information
        let position: any = null;
        
        // Check for various coordinate formats
        if (value.longitude !== undefined && value.latitude !== undefined) {
          position = {
            longitude: value.longitude,
            latitude: value.latitude,
            height: value.height || value.altitude || 0
          };
        } else if (value.lng !== undefined && value.lat !== undefined) {
          position = {
            longitude: value.lng,
            latitude: value.lat,
            height: value.height || value.altitude || 0
          };
        } else if (value.coordinates && Array.isArray(value.coordinates)) {
          // GeoJSON-style coordinates [lng, lat] or [lng, lat, height]
          position = {
            longitude: value.coordinates[0],
            latitude: value.coordinates[1],
            height: value.coordinates[2] || 0
          };
        } else if (value.position) {
          position = value.position;
        }
        
        if (position) {
          // Create entity configuration
          const entity: any = {
            id: dataPoint.id || value.id || `entity-${entities.length}`,
            type: value.type || config.defaultEntityType || 'point',
            position: position,
            properties: {
              ...(dataPoint.metadata || {}),
              ...(value.properties || {}),
              ...(value.metadata || {})
            }
          };
          
          // Add entity-specific properties
          if (value.name || dataPoint.name) {
            entity.properties.name = value.name || dataPoint.name;
          }
          
          // Add point styling if it's a point
          if (entity.type === 'point') {
            entity.point = value.point || config.defaultPointStyle || {
              pixelSize: 10,
              color: '#FF0000',
              outlineColor: '#FFFFFF',
              outlineWidth: 2
            };
          }
          
          // Add label if name is available
          if (entity.properties.name) {
            entity.label = value.label || config.defaultLabelStyle || {
              text: entity.properties.name,
              font: '14px sans-serif',
              fillColor: '#FFFFFF',
              outlineColor: '#000000',
              outlineWidth: 2
            };
          }
          
          entities.push(entity);
        }
      }
      
      return entities;
    }
    
    // If data is a single object with position, wrap it in an array
    if (unifiedData.longitude !== undefined && unifiedData.latitude !== undefined) {
      return [{
        id: unifiedData.id || 'entity-0',
        type: unifiedData.type || 'point',
        position: {
          longitude: unifiedData.longitude,
          latitude: unifiedData.latitude,
          height: unifiedData.height || unifiedData.altitude || 0
        },
        properties: unifiedData.properties || {}
      }];
    }
    
    return [];
  }
  
  /**
   * Extract entity data from Cesium Entity object for broadcasting
   */
  private extractEntityData(entity: any): any {
    if (!entity) {
      return null;
    }
    
    // If entity is already a plain object, return it
    if (typeof entity === 'object' && !entity.id && !entity.properties) {
      return entity;
    }
    
    // Extract basic properties
    const entityData: any = {
      id: entity.id || entity.id,
      name: entity.name || entity.name,
      properties: {},
      type: null
    };
    
    // Extract properties from Cesium Entity
    if (entity.properties) {
      // Cesium Entity properties can be a PropertyBag or plain object
      if (entity.properties.getValue) {
        // It's a PropertyBag, get all property values
        const propertyNames = entity.properties.propertyNames;
        if (propertyNames && propertyNames.length > 0) {
          for (let i = 0; i < propertyNames.length; i++) {
            const propName = propertyNames[i];
            try {
              entityData.properties[propName] = entity.properties.getValue(propName);
            } catch (e) {
              // Property might not be available, skip it
            }
          }
        }
      } else if (typeof entity.properties === 'object') {
        // Plain object, use directly
        entityData.properties = { ...entity.properties };
      }
    }
    
    // Extract position if available
    if (entity.position) {
      try {
        // Cesium position can be a Property, get its value
        const position = entity.position.getValue ? entity.position.getValue() : entity.position;
        
        if (position && this.cesium) {
          const Cesium = this.cesium;
          // Convert Cartesian3 to Cartographic (longitude, latitude, height)
          const cartographic = Cesium.Cartographic.fromCartesian(position);
          entityData.position = {
            longitude: Cesium.Math.toDegrees(cartographic.longitude),
            latitude: Cesium.Math.toDegrees(cartographic.latitude),
            height: cartographic.height
          };
        } else if (position && position.longitude !== undefined) {
          // Already in lat/lng format
          entityData.position = {
            longitude: position.longitude,
            latitude: position.latitude,
            height: position.height || 0
          };
        }
      } catch (e) {
        console.warn(`[${this.metadata.id}] Failed to extract position from entity:`, e);
      }
    }
    
    // Determine entity type based on available graphics
    if (entity.point) {
      entityData.type = 'point';
    } else if (entity.polyline) {
      entityData.type = 'polyline';
    } else if (entity.polygon) {
      entityData.type = 'polygon';
    } else if (entity.model) {
      entityData.type = 'model';
    } else if (entity.label) {
      entityData.type = 'label';
    } else if (entity.billboard) {
      entityData.type = 'billboard';
    } else {
      entityData.type = 'point'; // Default
    }
    
    // Extract description if available
    if (entity.description) {
      try {
        const description = entity.description.getValue ? entity.description.getValue() : entity.description;
        if (description) {
          entityData.description = typeof description === 'string' ? description : description.toString();
        }
      } catch (e) {
        // Ignore description extraction errors
      }
    }
    
    return entityData;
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
    if (!this.viewer || !this.cesium) return;
    
    // Sanitize entities array to prevent DataCloneError when Cesium uses workers
    const sanitizedEntities = sanitizeEntityArray(entities);
    
    for (const entityConfig of sanitizedEntities) {
      try {
        const id = entityConfig?.id;
        if (id) {
          const existing = this.viewer.entities.getById(id);
          if (existing) {
            this.viewer.entities.remove(existing);
          }
        }
        // Sanitize individual entity config before creating
        const sanitizedConfig = sanitizeEntityConfig(entityConfig);
        const entity = await this.createEntity(sanitizedConfig);
        this.viewer?.entities.add(entity);
      } catch (error) {
        console.error(`[${this.metadata.id}] Failed to create entity ${entityConfig?.id || 'unknown'}:`, error);
      }
    }
  }

  private async createEntity(entityConfig: any): Promise<any> {
    if (!this.cesium) throw new Error('Cesium not available');
    if (!this.modelLoader) throw new Error('Model loader not available');
    
    // Transform coordinates if needed
    const transformedEntityConfig = this.coordinateManager?.transformEntityCoordinates(entityConfig) || entityConfig;
    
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
    if (!this.viewer || !this.cesium) {
      console.warn('[GisPlugin] Cannot apply masking: viewer not initialized');
      return;
    }

    try {
      // Get global coordinateSystem
      const globalCoordSystem = typeof this.config.coordinateSystem === 'string' 
        ? this.config.coordinateSystem 
        : (this.config.coordinateSystem?.input || 'WGS84');
      
      // CoordinateTransformer is a static utility class
      // Pass viewer for background masking support
      applyMasking(this.cesium, this.viewer, this.viewer.scene, config, CoordinateTransformer, globalCoordSystem);
      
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
      if (!this.cesium) {
        console.warn('[GisPlugin] Cannot remove masking: cesium not initialized');
        return;
      }
      // Pass cesium and viewer for background masking cleanup
      removeMasking(this.cesium, this.viewer, this.viewer.scene);
      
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
      // Get global coordinateSystem
      const globalCoordSystem = typeof this.config.coordinateSystem === 'string' 
        ? this.config.coordinateSystem 
        : (this.config.coordinateSystem?.input || 'WGS84');

      // CoordinateTransformer is a static utility class
      // Pass viewer for background masking support
      applyMasking(this.cesium, this.viewer, this.viewer.scene, config, CoordinateTransformer, globalCoordSystem);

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

}