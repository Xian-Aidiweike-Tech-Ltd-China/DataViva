<template>
  <div ref="cesiumContainer" class="cesium-container">
    <div v-if="!viewer" class="cesium-loading">
      Loading Cesium Map...
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue';
import * as Cesium from 'cesium';
import 'cesium/Build/Cesium/Widgets/widgets.css';
import { 
  CesiumCameraUtils, 
  applyMasking, 
  removeMasking, 
  updateMasking,
  Cesium3DTilesUtils,
  CesiumMaterialsUtils,
  CesiumPostProcessingUtils,
  CesiumDataSourcesUtils,
  CesiumTimeUtils,
  CesiumAdvancedRenderingUtils,
  CesiumI3SUtils,
  CesiumParticleSystemUtils,
  CesiumInspectorUtils,
  CesiumHTMLOverlayUtils,
  CesiumEntityEnhancementUtils,
  CesiumCameraFlightUtils,
  CesiumSceneTransitionUtils,
  CesiumMultiViewportUtils,
  CesiumPrimitiveUtils,
  CesiumClusteringUtils,
  CesiumImageryUtils
} from '../utils';
import type { 
  MaskingConfig,
  Tileset3DConfig,
  PostProcessingConfig,
  DataSourceConfig,
  ClockConfig,
  LightingConfig,
  FogConfig,
  AtmosphereConfig,
  I3SConfig,
  ParticleSystemConfig,
  InspectorConfig,
  HTMLOverlayConfig,
  EntityClampingConfig,
  FlightPathConfig,
  SceneTransitionConfig,
  ViewportConfig,
  CustomPrimitiveConfig,
  ClusteringConfig,
  ImageryAdjustmentConfig,
  ClippingPlaneConfig
} from '../utils';
import { HybridGeometryRenderer } from '../HybridGeometryRenderer';

const props = defineProps<{
  config: {
    options?: {
      accessToken?: string;
      terrainProvider?: any;
      imageryProvider?: any;
      scene3DOnly?: boolean;
      baseLayerPicker?: boolean;
      geocoder?: boolean;
      homeButton?: boolean;
      sceneModePicker?: boolean;
      selectionIndicator?: boolean;
      timeline?: boolean;
      navigationHelpButton?: boolean;
      animation?: boolean;
      shouldAnimate?: boolean;
      fullscreenButton?: boolean;
      baseLayer?: 'bing' | 'mapbox' | 'openstreetmap' | 'arcgis' | 'custom';
      camera?: {
        position?: {
          lng: number;
          lat: number;
          height: number;
        };
        heading?: number;
        pitch?: number;
        roll?: number;
        range?: number;
      };
      entities?: any[];
      terrain?: {
        url: string;
        requestVertexNormals?: boolean;
        requestWaterMask?: boolean;
      };
      masking?: MaskingConfig;
      tilesets?: (Tileset3DConfig & { id?: string })[];
      dataSources?: (DataSourceConfig & { id?: string })[];
      postProcessing?: PostProcessingConfig[];
      clock?: ClockConfig;
      lighting?: LightingConfig;
      fog?: FogConfig;
      atmosphere?: AtmosphereConfig;
      shadows?: boolean;
      i3sProviders?: (I3SConfig & { id?: string })[];
      particleSystems?: (ParticleSystemConfig & { id?: string })[];
      inspector?: InspectorConfig;
      htmlOverlays?: (HTMLOverlayConfig & { id?: string })[];
      customGeocoder?: {
        type: 'nominatim' | 'mapbox' | 'google' | 'pelias' | 'custom';
        url?: string;
        apiKey?: string;
        placeholder?: string;
      };
      entityClamping?: EntityClampingConfig;
      terrainClippingPlanes?: ClippingPlaneConfig[];
      sceneTransition?: SceneTransitionConfig;
      viewports?: (ViewportConfig & { id?: string })[];
      customPrimitives?: (CustomPrimitiveConfig & { id?: string })[];
      clustering?: ClusteringConfig;
      imageryAdjustments?: Array<{
        layerId?: string;
        adjustment: ImageryAdjustmentConfig;
      }>;
    };
  };
  dataBinding?: {
    sourceId: string;
    entityMapping?: Record<string, string>;
    onUpdate?: (viewer: any, data: any) => void;
  };
}>();

const emit = defineEmits(['map-ready', 'entity-selected', 'map-click', 'map-error']);

const cesiumContainer = ref<HTMLElement | null>(null);
const viewer = ref<Cesium.Viewer | null>(null);
let dataSource: Cesium.CustomDataSource | null = null;
let geometryRenderer: HybridGeometryRenderer | null = null;
let postProcessingManager: CesiumPostProcessingUtils | null = null;
let dataSources: Map<string, Cesium.DataSource> = new Map();
let tilesets: Map<string, Cesium.Cesium3DTileset> = new Map();
let i3sProviders: Map<string, Cesium.I3SDataProvider> = new Map();
let particleSystems: Map<string, Cesium.ParticleSystem> = new Map();
let inspector: CesiumInspectorUtils | null = null;
let htmlOverlayManager: CesiumHTMLOverlayUtils | null = null;
let multiViewportManager: CesiumMultiViewportUtils | null = null;
let primitives: Map<string, Cesium.Primitive> = new Map();

// Initialize Cesium viewer
const initViewer = () => {
  
  if (!cesiumContainer.value) {
    console.warn('[CesiumMap] Container not ready');
    return;
  }

  try {
    
    
    // Set Cesium Ion access token if provided
    if (props.config?.options?.accessToken) {
      Cesium.Ion.defaultAccessToken = props.config.options.accessToken;
    } else {
      console.warn('[CesiumMap] No Cesium Ion access token provided');
    }

    // Configure default options
    const options: any = {
      baseLayerPicker: false,
      geocoder: false,
      homeButton: false,
      sceneModePicker: false,
      selectionIndicator: false,
      timeline: false,
      navigationHelpButton: false,
      animation: false,
      shouldAnimate: true,
      fullscreenButton: false,
      ...props.config?.options,
    };
    
    // Remove baseLayer if it's a string to avoid type conflicts
    if (typeof options.baseLayer === 'string') {
      delete options.baseLayer;
    }

    // Add terrain provider if specified
    if (props.config?.options?.terrainProvider) {
      options.terrainProvider = props.config.options.terrainProvider;
    } else {
      // Use simple ellipsoid terrain for now to avoid async issues
      options.terrainProvider = new Cesium.EllipsoidTerrainProvider();
    }

    // Add imagery provider if specified, otherwise use Cesium default
    if (props.config?.options?.imageryProvider) {
      options.imageryProvider = props.config.options.imageryProvider;
    }

    
    // Create the Cesium Viewer
    try {
      viewer.value = new Cesium.Viewer(cesiumContainer.value, options);
      console.log('[CesiumMap] Cesium viewer created successfully');
      
      // Set camera position immediately after viewer creation
      if (props.config?.options?.camera?.position) {
        const { position } = props.config.options.camera;
        console.log('[CesiumMap] Setting camera position immediately:', position);
        console.log('[CesiumMap] Position details - lng:', position.lng, 'lat:', position.lat, 'height:', position.height);
        
        // Validate coordinates
        if (typeof position.lng !== 'number' || typeof position.lat !== 'number' || typeof position.height !== 'number') {
          console.error('[CesiumMap] Invalid coordinate types:', {
            lng: typeof position.lng, 
            lat: typeof position.lat, 
            height: typeof position.height
          });
          return;
        }
        
        if (isNaN(position.lng) || isNaN(position.lat) || isNaN(position.height)) {
          console.error('[CesiumMap] NaN coordinates detected:', {
            lng: position.lng, 
            lat: position.lat, 
            height: position.height
          });
          return;
        }
        
        // Validate coordinate ranges
        if (position.lng < -180 || position.lng > 180 || position.lat < -90 || position.lat > 90) {
          console.error('[CesiumMap] Coordinates out of valid range:', {
            lng: position.lng, 
            lat: position.lat
          });
          return;
        }
        
        const destination = Cesium.Cartesian3.fromDegrees(position.lng, position.lat, position.height);
        console.log('[CesiumMap] Camera destination:', destination);
        console.log('[CesiumMap] Destination x:', destination.x, 'y:', destination.y, 'z:', destination.z);
        
        // Validate destination
        if (isNaN(destination.x) || isNaN(destination.y) || isNaN(destination.z)) {
          console.error('[CesiumMap] Invalid destination coordinates:', destination);
          return;
        }
        
        try {
          // Use camera utility for positioning
          const cameraPosition = {
            lng: position.lng,
            lat: position.lat,
            height: position.height
          };
          
          const cameraOrientation = {
            heading: props.config?.options?.camera?.heading || 45,
            pitch: props.config?.options?.camera?.pitch || -30,
            range: props.config?.options?.camera?.range || 1000
          };
          
          CesiumCameraUtils.setCameraPosition(viewer.value, cameraPosition, cameraOrientation);
          
          console.log('[CesiumMap] Camera positioned using utility');
          console.log('[CesiumMap] Target position:', cameraPosition);
          console.log('[CesiumMap] Current camera position:', viewer.value.camera.position);
          
        } catch (error) {
          console.error('[CesiumMap] Error setting camera position:', error);
        }
      }
    } catch (error) {
      console.error('[CesiumMap] Failed to create Cesium viewer:', error);
      emit('map-error', error);
      return;
    }
    
    // Clear the loading state by setting viewer to a truthy value
    // This will hide the "Loading Cesium Map..." message

    // Disable default event handlers if needed
    (viewer.value.cesiumWidget.creditContainer as HTMLElement).style.display = 'none';
    viewer.value.scene.screenSpaceCameraController.enableCollisionDetection = false;
    
    // Disable home button and other controls that might interfere
    if (viewer.value.homeButton) {
      viewer.value.homeButton.viewModel.command.beforeExecute.addEventListener(() => {
        console.log('[CesiumMap] Home button clicked - preventing default behavior');
        return false; // Prevent default home behavior
      });
    }

    // Set up camera controller for mouse interaction
    viewer.value.scene.screenSpaceCameraController.enableRotate = true;
    viewer.value.scene.screenSpaceCameraController.enableZoom = true;
    viewer.value.scene.screenSpaceCameraController.enableTranslate = true;
    viewer.value.scene.screenSpaceCameraController.enableTilt = true;
    viewer.value.scene.screenSpaceCameraController.enableLook = true;

    // Add terrain
    if (props.config?.options?.terrain) {
      const { url, requestVertexNormals = true, requestWaterMask = true } = props.config.options.terrain;
      viewer.value.terrainProvider = new Cesium.CesiumTerrainProvider({
        url,
        requestVertexNormals,
        requestWaterMask,
      } as any);
    }

    // Add data source for dynamic entities
    dataSource = new Cesium.CustomDataSource('custom-data');
    viewer.value.dataSources.add(dataSource);

    // Initialize hybrid geometry renderer
    geometryRenderer = new HybridGeometryRenderer(Cesium);

    // Apply masking if configured
    if (props.config?.options?.masking?.enabled) {
      console.log('[CesiumMap] Applying masking configuration');
      applyMasking(Cesium, viewer.value.scene, props.config.options.masking);
    }

    // Initialize post-processing manager
    postProcessingManager = new CesiumPostProcessingUtils(viewer.value.scene);
    
    // Apply post-processing effects if configured
    if (props.config?.options?.postProcessing) {
      console.log('[CesiumMap] Applying post-processing effects');
      props.config.options.postProcessing.forEach((effect: PostProcessingConfig) => {
        postProcessingManager?.addEffect(effect);
      });
    }

    // Configure clock if provided
    if (props.config?.options?.clock) {
      console.log('[CesiumMap] Configuring clock');
      const clockConfig = props.config.options.clock;
      // Update existing clock properties instead of replacing the clock
      if (clockConfig.startTime) {
        viewer.value.clock.startTime = CesiumTimeUtils.toJulianDate(clockConfig.startTime as any);
      }
      if (clockConfig.stopTime) {
        viewer.value.clock.stopTime = CesiumTimeUtils.toJulianDate(clockConfig.stopTime as any);
      }
      if (clockConfig.currentTime) {
        viewer.value.clock.currentTime = CesiumTimeUtils.toJulianDate(clockConfig.currentTime as any);
      }
      if (clockConfig.clockRange !== undefined) {
        viewer.value.clock.clockRange = clockConfig.clockRange;
      }
      if (clockConfig.clockStep !== undefined) {
        viewer.value.clock.clockStep = clockConfig.clockStep;
      }
      if (clockConfig.multiplier !== undefined) {
        viewer.value.clock.multiplier = clockConfig.multiplier;
      }
      if (clockConfig.shouldAnimate !== undefined) {
        viewer.value.clock.shouldAnimate = clockConfig.shouldAnimate;
      }
    }

    // Configure advanced rendering features
    if (props.config?.options?.lighting) {
      console.log('[CesiumMap] Configuring lighting');
      CesiumAdvancedRenderingUtils.configureLighting(viewer.value.scene, props.config.options.lighting);
    }

    if (props.config?.options?.fog) {
      console.log('[CesiumMap] Configuring fog');
      CesiumAdvancedRenderingUtils.configureFog(viewer.value.scene, props.config.options.fog);
    }

    if (props.config?.options?.atmosphere) {
      console.log('[CesiumMap] Configuring atmosphere');
      CesiumAdvancedRenderingUtils.configureAtmosphere(viewer.value.scene, props.config.options.atmosphere);
    }

    if (props.config?.options?.shadows !== undefined) {
      console.log('[CesiumMap] Configuring shadows');
      CesiumAdvancedRenderingUtils.enableShadows(viewer.value.scene, props.config.options.shadows);
    }

    // Load 3D Tilesets if configured
    if (props.config?.options?.tilesets && Array.isArray(props.config.options.tilesets)) {
      console.log('[CesiumMap] Loading 3D Tilesets');
      props.config.options.tilesets.forEach(async (tilesetConfig: Tileset3DConfig & { id?: string }) => {
        try {
          const tileset = Cesium3DTilesUtils.createTileset(tilesetConfig);
          viewer.value?.scene.primitives.add(tileset);
          if (tilesetConfig.id) {
            tilesets.set(tilesetConfig.id, tileset);
          }
          console.log('[CesiumMap] 3D Tileset loaded:', tilesetConfig.url);
        } catch (error) {
          console.error('[CesiumMap] Failed to load 3D Tileset:', error);
        }
      });
    }

    // Load data sources if configured
    if (props.config?.options?.dataSources && Array.isArray(props.config.options.dataSources)) {
      console.log('[CesiumMap] Loading data sources');
      props.config.options.dataSources.forEach(async (dataSourceConfig: DataSourceConfig & { id?: string }) => {
        try {
          const ds = await CesiumDataSourcesUtils.loadDataSource(dataSourceConfig);
          viewer.value?.dataSources.add(ds);
          if (dataSourceConfig.id) {
            dataSources.set(dataSourceConfig.id, ds);
          }
          
          // Apply clustering if configured
          if (props.config?.options?.clustering) {
            CesiumClusteringUtils.enableClustering(ds, props.config.options.clustering);
          }
          
          console.log('[CesiumMap] Data source loaded:', dataSourceConfig.type, dataSourceConfig.url);
        } catch (error) {
          console.error('[CesiumMap] Failed to load data source:', error);
        }
      });
    }

    // Load I3S providers if configured
    if (props.config?.options?.i3sProviders && Array.isArray(props.config.options.i3sProviders)) {
      console.log('[CesiumMap] Loading I3S providers');
      props.config.options.i3sProviders.forEach(async (i3sConfig: I3SConfig & { id?: string }) => {
        try {
          const provider = await CesiumI3SUtils.createI3SProvider(i3sConfig);
          viewer.value?.scene.primitives.add(provider);
          if (i3sConfig.id) {
            i3sProviders.set(i3sConfig.id, provider);
          }
          console.log('[CesiumMap] I3S provider loaded:', i3sConfig.url);
        } catch (error) {
          console.error('[CesiumMap] Failed to load I3S provider:', error);
        }
      });
    }

    // Create particle systems if configured
    if (props.config?.options?.particleSystems && Array.isArray(props.config.options.particleSystems)) {
      console.log('[CesiumMap] Creating particle systems');
      props.config.options.particleSystems.forEach((particleConfig: ParticleSystemConfig & { id?: string }) => {
        try {
          const particleSystem = CesiumParticleSystemUtils.createParticleSystem(particleConfig);
          viewer.value?.scene.primitives.add(particleSystem);
          if (particleConfig.id) {
            particleSystems.set(particleConfig.id, particleSystem);
          }
          console.log('[CesiumMap] Particle system created:', particleConfig.type, particleConfig.id);
        } catch (error) {
          console.error('[CesiumMap] Failed to create particle system:', error);
        }
      });
    }

    // Initialize inspector if configured
    if (props.config?.options?.inspector) {
      console.log('[CesiumMap] Initializing inspector');
      inspector = new CesiumInspectorUtils(viewer.value.scene, props.config.options.inspector);
    }

    // Initialize HTML overlay manager
    htmlOverlayManager = new CesiumHTMLOverlayUtils(viewer.value);
    
    // Create HTML overlays if configured
    if (props.config?.options?.htmlOverlays && Array.isArray(props.config.options.htmlOverlays)) {
      console.log('[CesiumMap] Creating HTML overlays');
      if (htmlOverlayManager) {
        props.config.options.htmlOverlays.forEach((overlayConfig: HTMLOverlayConfig & { id?: string }) => {
          try {
            htmlOverlayManager!.createOverlay({
            ...overlayConfig,
            options: {
              ...overlayConfig.options,
              id: overlayConfig.options?.id || overlayConfig.id,
            },
            });
            console.log('[CesiumMap] HTML overlay created:', overlayConfig.options?.id || overlayConfig.id);
          } catch (error) {
            console.error('[CesiumMap] Failed to create HTML overlay:', error);
          }
        });
      }
    }

    // Configure custom geocoder if provided
    // Note: Cesium viewer geocoder is read-only, so we can't replace it directly
    // The custom geocoder would need to be set during viewer creation
    if (props.config?.options?.customGeocoder) {
      console.log('[CesiumMap] Custom geocoder configuration noted (requires viewer recreation to apply)');
      // Custom geocoder would need to be passed in viewer options during creation
      // This is a limitation of Cesium - geocoder is set during viewer construction
    }

    // Apply terrain clipping planes if configured
    if (props.config?.options?.terrainClippingPlanes && Array.isArray(props.config.options.terrainClippingPlanes)) {
      console.log('[CesiumMap] Applying terrain clipping planes');
      CesiumAdvancedRenderingUtils.createTerrainClippingPlanes(
        viewer.value.scene,
        props.config.options.terrainClippingPlanes
      );
    }

    // Initialize multi-viewport manager
    multiViewportManager = new CesiumMultiViewportUtils(viewer.value.scene);
    
    // Create viewports if configured
    if (props.config?.options?.viewports && Array.isArray(props.config.options.viewports)) {
      console.log('[CesiumMap] Creating viewports');
      if (multiViewportManager) {
        props.config.options.viewports.forEach((viewportConfig: ViewportConfig & { id?: string }) => {
          try {
            multiViewportManager!.createViewport({
            ...viewportConfig,
              id: viewportConfig.id || `viewport-${Date.now()}`,
            });
            console.log('[CesiumMap] Viewport created:', viewportConfig.id);
          } catch (error) {
            console.error('[CesiumMap] Failed to create viewport:', error);
          }
        });
      }
    }

    // Create custom primitives if configured
    if (props.config?.options?.customPrimitives && Array.isArray(props.config.options.customPrimitives)) {
      console.log('[CesiumMap] Creating custom primitives');
      props.config.options.customPrimitives.forEach((primitiveConfig: CustomPrimitiveConfig & { id?: string }) => {
        try {
          const primitive = CesiumPrimitiveUtils.createCustomPrimitive(primitiveConfig);
          viewer.value?.scene.primitives.add(primitive);
          if (primitiveConfig.id) {
            primitives.set(primitiveConfig.id, primitive);
          }
          console.log('[CesiumMap] Custom primitive created:', primitiveConfig.id);
        } catch (error) {
          console.error('[CesiumMap] Failed to create custom primitive:', error);
        }
      });
    }

    // Apply imagery adjustments if configured
    if (props.config?.options?.imageryAdjustments && Array.isArray(props.config.options.imageryAdjustments)) {
      console.log('[CesiumMap] Applying imagery adjustments');
      props.config.options.imageryAdjustments.forEach((adjustmentConfig) => {
        try {
          const layers = viewer.value?.imageryLayers;
          if (layers && layers.length > 0) {
            // Find layer by ID or use first layer
            let layer: Cesium.ImageryLayer | undefined;
            if (adjustmentConfig.layerId) {
              // Try to find layer by matching provider
              for (let i = 0; i < layers.length; i++) {
                const candidateLayer = layers.get(i);
                if (candidateLayer && (candidateLayer as any).id === adjustmentConfig.layerId) {
                  layer = candidateLayer;
                  break;
                }
              }
            }
            
            // Use first layer if no match found
            if (!layer && layers.length > 0) {
              layer = layers.get(0);
            }
            
            if (layer) {
              CesiumImageryUtils.applyImageryAdjustment(layer, adjustmentConfig.adjustment);
            }
          }
        } catch (error) {
          console.error('[CesiumMap] Failed to apply imagery adjustment:', error);
        }
      });
    }

    // Add entities from config
    console.log('[CesiumMap] Full config structure:', props.config);
    console.log('[CesiumMap] Config options:', props.config?.options);
    console.log('[CesiumMap] Entities in config:', props.config?.options?.entities);
    
    if (props.config?.options?.entities && Array.isArray(props.config.options.entities)) {
      console.log('[CesiumMap] Adding entities from config:', props.config.options.entities);
      props.config.options.entities.forEach((entityConfig: any) => {
        try {
          const entity = createEntityFromConfig(entityConfig);
          if (entity) {
            // Apply entity clamping if configured
            if (props.config?.options?.entityClamping) {
              CesiumEntityEnhancementUtils.clampEntityToTerrain(entity, props.config.options.entityClamping);
            }

            // Apply entity availability if configured
            if (entityConfig.availability) {
              CesiumEntityEnhancementUtils.setEntityAvailability(entity, entityConfig.availability);
            }

            // Set entity parent if configured
            if (entityConfig.parentId && dataSource) {
              const parent = dataSource.entities.getById(entityConfig.parentId);
              if (parent) {
                CesiumEntityEnhancementUtils.setEntityParent(entity, parent);
              }
            }

            dataSource?.entities.add(entity);
            console.log('[CesiumMap] Added entity:', entityConfig.id, 'Position:', entity.position);
            console.log('[CesiumMap] Entity model:', entity.model);
            console.log('[CesiumMap] Entity readyPromise:', (entity as any).readyPromise);
            
            // Add model load event handler for debugging
            if (entityConfig.type === 'model' && entity.model) {
              console.log('[CesiumMap] Setting up model load handler for:', entityConfig.id);
              // Note: readyPromise is available on the entity, not the model graphics
              if ((entity as any).readyPromise) {
                (entity as any).readyPromise.then(() => {
                  console.log('[CesiumMap] Model loaded successfully:', entityConfig.id);
                  console.log('[CesiumMap] Model position:', entity.position);
                }).catch((error: any) => {
                  console.error('[CesiumMap] Model failed to load:', entityConfig.id, error);
                });
              }
            }
          }
        } catch (error) {
          console.error('[CesiumMap] Failed to create entity:', entityConfig.id, error);
        }
      });
    }

    // Add event handlers
    setupEventHandlers();

    // Emit ready event
    emit('map-ready', viewer.value);
    console.log('[CesiumMap] Map initialization completed');
    
  } catch (error) {
    console.error('[CesiumMap] Failed to initialize Cesium viewer:', error);
    // Emit error event
    emit('map-error', error);
  }
};

// Create entity from config
const createEntityFromConfig = (entityConfig: any): Cesium.Entity | null => {
  console.log('[CesiumMap] createEntityFromConfig called for:', entityConfig.id, 'type:', entityConfig.type);
  
  if (!Cesium) return null;

  const entityOptions: any = {
    id: entityConfig.id,
    name: entityConfig.name || entityConfig.id,
    description: entityConfig.description || entityConfig.properties?.description || '',
    properties: entityConfig.properties || {}
  };

  // For polygons and polylines, position is optional - they use positions array
  // For points and models, position is required
  if (entityConfig.position) {
    // Use coordinates directly (WGS84 for Xi'an Bell Tower)
    let { longitude, latitude, height } = entityConfig.position;
    const coordinateSystem = entityConfig.position.coordinateSystem || 'WGS84';
    
    console.log(`[CesiumMap] Creating entity ${entityConfig.id} at coordinates:`, { longitude, latitude, height, coordinateSystem });
    
    // Apply coordinate transformation for entities if needed
    if (coordinateSystem === 'GCJ02') {
      console.log(`[CesiumMap] Transforming entity ${entityConfig.id} from GCJ02 to WGS84`);
      try {
        const coordtransform = require('coordtransform');
        const [wgs84Lng, wgs84Lat] = coordtransform.gcj02towgs84(longitude, latitude);
        longitude = wgs84Lng;
        latitude = wgs84Lat;
        console.log(`[CesiumMap] Transformed ${entityConfig.id}: GCJ02(${entityConfig.position.longitude}, ${entityConfig.position.latitude}) -> WGS84(${longitude}, ${latitude})`);
      } catch (error) {
        console.warn(`[CesiumMap] Failed to transform coordinates for ${entityConfig.id}:`, error);
      }
    } else if (coordinateSystem === 'BD09') {
      console.log(`[CesiumMap] Transforming entity ${entityConfig.id} from BD09 to WGS84`);
      try {
        const coordtransform = require('coordtransform');
        const [wgs84Lng, wgs84Lat] = coordtransform.bd09towgs84(longitude, latitude);
        longitude = wgs84Lng;
        latitude = wgs84Lat;
        console.log(`[CesiumMap] Transformed ${entityConfig.id}: BD09(${entityConfig.position.longitude}, ${entityConfig.position.latitude}) -> WGS84(${longitude}, ${latitude})`);
      } catch (error) {
        console.warn(`[CesiumMap] Failed to transform coordinates for ${entityConfig.id}:`, error);
      }
    }
    
    console.log(`[CesiumMap] FINAL entity coordinates for ${entityConfig.id}:`, { longitude, latitude, height });

    const position = Cesium.Cartesian3.fromDegrees(
      longitude,
      latitude,
      height || 0
    );
    entityOptions.position = position;
  } else if (entityConfig.positions && entityConfig.positions.length > 0) {
    // For polygons/polylines, calculate center position (optional, but useful for labels)
    const centerLng = entityConfig.positions.reduce((sum: number, p: any) => sum + (p.longitude || 0), 0) / entityConfig.positions.length;
    const centerLat = entityConfig.positions.reduce((sum: number, p: any) => sum + (p.latitude || 0), 0) / entityConfig.positions.length;
    const centerHeight = entityConfig.positions[0]?.height || 0;
    entityOptions.position = Cesium.Cartesian3.fromDegrees(centerLng, centerLat, centerHeight);
  }

  switch (entityConfig.type) {
    case 'point':
      entityOptions.point = {
        pixelSize: entityConfig.point?.pixelSize || 20,
        color: entityConfig.point?.color ? (Cesium.Color as any)[entityConfig.point.color] || Cesium.Color.RED : Cesium.Color.RED,
        outlineColor: entityConfig.point?.outlineColor ? (Cesium.Color as any)[entityConfig.point.outlineColor] || Cesium.Color.WHITE : Cesium.Color.WHITE,
        outlineWidth: entityConfig.point?.outlineWidth || 3,
        heightReference: entityConfig.point?.heightReference ? Cesium.HeightReference[entityConfig.point.heightReference] : undefined
      };
      
      if (entityConfig.label) {
        entityOptions.label = {
          text: entityConfig.label.text || entityConfig.properties?.name || entityConfig.id,
          font: entityConfig.label.font || '16px sans-serif',
          fillColor: entityConfig.label.fillColor ? (Cesium.Color as any)[entityConfig.label.fillColor] || Cesium.Color.WHITE : Cesium.Color.WHITE,
          outlineColor: entityConfig.label.outlineColor ? (Cesium.Color as any)[entityConfig.label.outlineColor] || Cesium.Color.BLACK : Cesium.Color.BLACK,
          outlineWidth: entityConfig.label.outlineWidth || 2,
          style: entityConfig.label.style ? Cesium.LabelStyle[entityConfig.label.style] || Cesium.LabelStyle.FILL_AND_OUTLINE : Cesium.LabelStyle.FILL_AND_OUTLINE,
          verticalOrigin: entityConfig.label.verticalOrigin ? Cesium.VerticalOrigin[entityConfig.label.verticalOrigin] || Cesium.VerticalOrigin.BOTTOM : Cesium.VerticalOrigin.BOTTOM,
          horizontalOrigin: entityConfig.label.horizontalOrigin ? Cesium.HorizontalOrigin[entityConfig.label.horizontalOrigin] || Cesium.HorizontalOrigin.CENTER : Cesium.HorizontalOrigin.CENTER,
          pixelOffset: entityConfig.label.pixelOffset ? new Cesium.Cartesian2(entityConfig.label.pixelOffset.x || 0, entityConfig.label.pixelOffset.y || -25) : new Cesium.Cartesian2(0, -25),
        };
      } else {
        entityOptions.label = {
          text: entityConfig.properties?.name || entityConfig.id,
          font: '16px sans-serif',
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          pixelOffset: new Cesium.Cartesian2(0, -25),
        };
      }
      break;

    case 'polyline':
      if (entityConfig.positions && Array.isArray(entityConfig.positions)) {
        const positions = entityConfig.positions.map((pos: any) =>
          Cesium.Cartesian3.fromDegrees(pos.longitude, pos.latitude, pos.height || 0)
        );
        
        // Support advanced materials for polylines
        let material: Cesium.Material | Cesium.Color = Cesium.Color.RED;
        if (entityConfig.material) {
          try {
            material = CesiumMaterialsUtils.createMaterial({
              type: entityConfig.material.type || 'color',
              options: entityConfig.material.options || {}
            });
          } catch (error) {
            console.warn('[CesiumMap] Failed to create material for polyline, using default color:', error);
            material = entityConfig.material.color 
              ? Cesium.Color.fromCssColorString(entityConfig.material.color)
              : Cesium.Color.RED;
          }
        }
        
        entityOptions.polyline = {
          positions: positions,
          width: entityConfig.polyline?.width || 5,
          material: material,
          clampToGround: entityConfig.polyline?.clampToGround || false,
          heightReference: entityConfig.polyline?.heightReference 
            ? Cesium.HeightReference[entityConfig.polyline.heightReference as keyof typeof Cesium.HeightReference]
            : undefined,
          shadows: entityConfig.polyline?.shadows 
            ? Cesium.ShadowMode[entityConfig.polyline.shadows as keyof typeof Cesium.ShadowMode]
            : undefined
        };
      }
      break;

    case 'circle':
      if (entityConfig.position && entityConfig.circle) {
        console.log('[CesiumMap] Processing circle:', entityConfig.id);
        
        // Transform coordinates if needed
        let { longitude, latitude, height } = entityConfig.position;
        const coordinateSystem = entityConfig.position.coordinateSystem || 'WGS84';
        
        if (coordinateSystem === 'GCJ02') {
          try {
            const coordtransform = require('coordtransform');
            const [wgs84Lng, wgs84Lat] = coordtransform.gcj02towgs84(longitude, latitude);
            longitude = wgs84Lng;
            latitude = wgs84Lat;
          } catch (error) {
            console.warn(`[CesiumMap] Failed to transform circle position from GCJ02:`, error);
          }
        } else if (coordinateSystem === 'BD09') {
          try {
            const coordtransform = require('coordtransform');
            const [wgs84Lng, wgs84Lat] = coordtransform.bd09towgs84(longitude, latitude);
            longitude = wgs84Lng;
            latitude = wgs84Lat;
          } catch (error) {
            console.warn(`[CesiumMap] Failed to transform circle position from BD09:`, error);
          }
        }
        
        const position = Cesium.Cartesian3.fromDegrees(longitude, latitude, height || 0);
        
        // Get radius in meters
        const radius = entityConfig.circle.radius || 100;
        
        // Get color and opacity
        let circleColor = entityConfig.material?.color 
          ? Cesium.Color.fromCssColorString(entityConfig.material.color) 
          : Cesium.Color.RED;
        const opacity = entityConfig.style?.opacity !== undefined 
          ? entityConfig.style.opacity 
          : 0.3;
        circleColor = circleColor.withAlpha(opacity);
        
        console.log('[CesiumMap] Creating circle with Cesium:', entityConfig.id, {
          position: { longitude, latitude, height },
          radius: radius,
          color: circleColor.toCssColorString()
        });
        
        // Use Cesium's native ellipse support for circles (following Sandcastle example)
        // For circles, set both semiMajorAxis and semiMinorAxis to the same radius value
        entityOptions.position = position;
        entityOptions.ellipse = {
          semiMajorAxis: radius,
          semiMinorAxis: radius,
          material: circleColor,
          outline: entityConfig.style?.outline !== undefined ? entityConfig.style.outline : true,
          outlineColor: entityConfig.style?.outlineColor 
            ? Cesium.Color.fromCssColorString(entityConfig.style.outlineColor)
            : circleColor,
          height: entityConfig.height || 0,
          extrudedHeight: entityConfig.extrudedHeight,
          heightReference: entityConfig.heightReference 
            ? Cesium.HeightReference[entityConfig.heightReference as keyof typeof Cesium.HeightReference]
            : Cesium.HeightReference.NONE
        };
      } else {
        console.warn('[CesiumMap] Circle entity missing position or circle config:', entityConfig.id);
      }
      break;

    case 'ellipse':
      if (entityConfig.position && entityConfig.ellipse) {
        console.log('[CesiumMap] Processing ellipse:', entityConfig.id);
        
        // Transform coordinates if needed
        let { longitude, latitude, height } = entityConfig.position;
        const coordinateSystem = entityConfig.position.coordinateSystem || 'WGS84';
        
        if (coordinateSystem === 'GCJ02') {
          try {
            const coordtransform = require('coordtransform');
            const [wgs84Lng, wgs84Lat] = coordtransform.gcj02towgs84(longitude, latitude);
            longitude = wgs84Lng;
            latitude = wgs84Lat;
          } catch (error) {
            console.warn(`[CesiumMap] Failed to transform ellipse position from GCJ02:`, error);
          }
        } else if (coordinateSystem === 'BD09') {
          try {
            const coordtransform = require('coordtransform');
            const [wgs84Lng, wgs84Lat] = coordtransform.bd09towgs84(longitude, latitude);
            longitude = wgs84Lng;
            latitude = wgs84Lat;
          } catch (error) {
            console.warn(`[CesiumMap] Failed to transform ellipse position from BD09:`, error);
          }
        }
        
        const position = Cesium.Cartesian3.fromDegrees(longitude, latitude, height || 0);
        
        // Get semi-major and semi-minor axes in meters
        const semiMajorAxis = entityConfig.ellipse.semiMajorAxis || 500;
        const semiMinorAxis = entityConfig.ellipse.semiMinorAxis || 300;
        const rotation = entityConfig.ellipse.rotation || 0;
        
        // Get color and opacity
        let ellipseColor = entityConfig.material?.color 
          ? Cesium.Color.fromCssColorString(entityConfig.material.color) 
          : Cesium.Color.BLUE;
        const opacity = entityConfig.style?.opacity !== undefined 
          ? entityConfig.style.opacity 
          : 0.5;
        ellipseColor = ellipseColor.withAlpha(opacity);
        
        entityOptions.position = position;
        entityOptions.ellipse = {
          semiMajorAxis: semiMajorAxis,
          semiMinorAxis: semiMinorAxis,
          rotation: Cesium.Math.toRadians(rotation),
          material: ellipseColor,
          outline: entityConfig.style?.outline !== undefined ? entityConfig.style.outline : true,
          outlineColor: entityConfig.style?.outlineColor 
            ? Cesium.Color.fromCssColorString(entityConfig.style.outlineColor)
            : ellipseColor,
          height: entityConfig.height || 0,
          extrudedHeight: entityConfig.extrudedHeight,
          heightReference: entityConfig.heightReference 
            ? Cesium.HeightReference[entityConfig.heightReference as keyof typeof Cesium.HeightReference]
            : Cesium.HeightReference.NONE
        };
      }
      break;

    case 'box':
      if (entityConfig.position && entityConfig.box) {
        console.log('[CesiumMap] Processing box:', entityConfig.id);
        
        let { longitude, latitude, height } = entityConfig.position;
        const coordinateSystem = entityConfig.position.coordinateSystem || 'WGS84';
        
        if (coordinateSystem === 'GCJ02') {
          try {
            const coordtransform = require('coordtransform');
            const [wgs84Lng, wgs84Lat] = coordtransform.gcj02towgs84(longitude, latitude);
            longitude = wgs84Lng;
            latitude = wgs84Lat;
          } catch (error) {
            console.warn(`[CesiumMap] Failed to transform box position from GCJ02:`, error);
          }
        } else if (coordinateSystem === 'BD09') {
          try {
            const coordtransform = require('coordtransform');
            const [wgs84Lng, wgs84Lat] = coordtransform.bd09towgs84(longitude, latitude);
            longitude = wgs84Lng;
            latitude = wgs84Lat;
          } catch (error) {
            console.warn(`[CesiumMap] Failed to transform box position from BD09:`, error);
          }
        }
        
        const position = Cesium.Cartesian3.fromDegrees(longitude, latitude, height || 0);
        
        const dimensions = entityConfig.box.dimensions || { x: 100, y: 100, z: 100 };
        let boxColor = entityConfig.material?.color 
          ? Cesium.Color.fromCssColorString(entityConfig.material.color) 
          : Cesium.Color.YELLOW;
        const opacity = entityConfig.style?.opacity !== undefined ? entityConfig.style.opacity : 0.8;
        boxColor = boxColor.withAlpha(opacity);
        
        entityOptions.position = position;
        entityOptions.box = {
          dimensions: new Cesium.Cartesian3(dimensions.x, dimensions.y, dimensions.z),
          material: boxColor,
          outline: entityConfig.style?.outline !== undefined ? entityConfig.style.outline : true,
          outlineColor: entityConfig.style?.outlineColor 
            ? Cesium.Color.fromCssColorString(entityConfig.style.outlineColor)
            : Cesium.Color.BLACK
        };
      }
      break;

    case 'cylinder':
      if (entityConfig.position && entityConfig.cylinder) {
        console.log('[CesiumMap] Processing cylinder:', entityConfig.id);
        
        let { longitude, latitude, height } = entityConfig.position;
        const coordinateSystem = entityConfig.position.coordinateSystem || 'WGS84';
        
        if (coordinateSystem === 'GCJ02') {
          try {
            const coordtransform = require('coordtransform');
            const [wgs84Lng, wgs84Lat] = coordtransform.gcj02towgs84(longitude, latitude);
            longitude = wgs84Lng;
            latitude = wgs84Lat;
          } catch (error) {
            console.warn(`[CesiumMap] Failed to transform cylinder position from GCJ02:`, error);
          }
        } else if (coordinateSystem === 'BD09') {
          try {
            const coordtransform = require('coordtransform');
            const [wgs84Lng, wgs84Lat] = coordtransform.bd09towgs84(longitude, latitude);
            longitude = wgs84Lng;
            latitude = wgs84Lat;
          } catch (error) {
            console.warn(`[CesiumMap] Failed to transform cylinder position from BD09:`, error);
          }
        }
        
        const position = Cesium.Cartesian3.fromDegrees(longitude, latitude, height || 0);
        
        const topRadius = entityConfig.cylinder.topRadius || 50;
        const bottomRadius = entityConfig.cylinder.bottomRadius || 50;
        const length = entityConfig.cylinder.length || 100;
        let cylinderColor = entityConfig.material?.color 
          ? Cesium.Color.fromCssColorString(entityConfig.material.color) 
          : Cesium.Color.CYAN;
        const opacity = entityConfig.style?.opacity !== undefined ? entityConfig.style.opacity : 0.8;
        cylinderColor = cylinderColor.withAlpha(opacity);
        
        entityOptions.position = position;
        entityOptions.cylinder = {
          topRadius: topRadius,
          bottomRadius: bottomRadius,
          length: length,
          material: cylinderColor,
          outline: entityConfig.style?.outline !== undefined ? entityConfig.style.outline : true,
          outlineColor: entityConfig.style?.outlineColor 
            ? Cesium.Color.fromCssColorString(entityConfig.style.outlineColor)
            : Cesium.Color.BLACK
        };
      }
      break;

    case 'corridor':
      if (entityConfig.positions && Array.isArray(entityConfig.positions)) {
        console.log('[CesiumMap] Processing corridor:', entityConfig.id);
        
        const transformedPositions = entityConfig.positions.map((pos: any) => {
          let { longitude, latitude, height } = pos;
          const coordinateSystem = pos.coordinateSystem || 'WGS84';
          
          if (coordinateSystem === 'GCJ02') {
            try {
              const coordtransform = require('coordtransform');
              const [wgs84Lng, wgs84Lat] = coordtransform.gcj02towgs84(longitude, latitude);
              longitude = wgs84Lng;
              latitude = wgs84Lat;
            } catch (error) {
              console.warn(`[CesiumMap] Failed to transform corridor position from GCJ02:`, error);
            }
          } else if (coordinateSystem === 'BD09') {
            try {
              const coordtransform = require('coordtransform');
              const [wgs84Lng, wgs84Lat] = coordtransform.bd09towgs84(longitude, latitude);
              longitude = wgs84Lng;
              latitude = wgs84Lat;
            } catch (error) {
              console.warn(`[CesiumMap] Failed to transform corridor position from BD09:`, error);
            }
          }
          
          return Cesium.Cartesian3.fromDegrees(longitude, latitude, height || 0);
        });
        
        const width = entityConfig.corridor?.width || 100;
        let corridorColor = entityConfig.material?.color 
          ? Cesium.Color.fromCssColorString(entityConfig.material.color) 
          : Cesium.Color.ORANGE;
        const opacity = entityConfig.style?.opacity !== undefined ? entityConfig.style.opacity : 0.7;
        corridorColor = corridorColor.withAlpha(opacity);
        
        entityOptions.corridor = {
          positions: transformedPositions,
          width: width,
          material: corridorColor,
          outline: entityConfig.style?.outline !== undefined ? entityConfig.style.outline : true,
          outlineColor: entityConfig.style?.outlineColor 
            ? Cesium.Color.fromCssColorString(entityConfig.style.outlineColor)
            : Cesium.Color.BLACK,
          height: entityConfig.height || 0,
          extrudedHeight: entityConfig.extrudedHeight,
          heightReference: entityConfig.heightReference 
            ? Cesium.HeightReference[entityConfig.heightReference as keyof typeof Cesium.HeightReference]
            : Cesium.HeightReference.NONE
        };
      }
      break;

    case 'wall':
      if (entityConfig.positions && Array.isArray(entityConfig.positions)) {
        console.log('[CesiumMap] Processing wall:', entityConfig.id);
        
        const transformedPositions = entityConfig.positions.map((pos: any) => {
          let { longitude, latitude, height } = pos;
          const coordinateSystem = pos.coordinateSystem || 'WGS84';
          
          if (coordinateSystem === 'GCJ02') {
            try {
              const coordtransform = require('coordtransform');
              const [wgs84Lng, wgs84Lat] = coordtransform.gcj02towgs84(longitude, latitude);
              longitude = wgs84Lng;
              latitude = wgs84Lat;
            } catch (error) {
              console.warn(`[CesiumMap] Failed to transform wall position from GCJ02:`, error);
            }
          } else if (coordinateSystem === 'BD09') {
            try {
              const coordtransform = require('coordtransform');
              const [wgs84Lng, wgs84Lat] = coordtransform.bd09towgs84(longitude, latitude);
              longitude = wgs84Lng;
              latitude = wgs84Lat;
            } catch (error) {
              console.warn(`[CesiumMap] Failed to transform wall position from BD09:`, error);
            }
          }
          
          return Cesium.Cartesian3.fromDegrees(longitude, latitude, height || 0);
        });
        
        const maximumHeights = entityConfig.wall?.maximumHeights || transformedPositions.map(() => 100);
        const minimumHeights = entityConfig.wall?.minimumHeights || transformedPositions.map(() => 0);
        
        let wallColor = entityConfig.material?.color 
          ? Cesium.Color.fromCssColorString(entityConfig.material.color) 
          : Cesium.Color.PURPLE;
        const opacity = entityConfig.style?.opacity !== undefined ? entityConfig.style.opacity : 0.8;
        wallColor = wallColor.withAlpha(opacity);
        
        entityOptions.wall = {
          positions: transformedPositions,
          maximumHeights: maximumHeights,
          minimumHeights: minimumHeights,
          material: wallColor,
          outline: entityConfig.style?.outline !== undefined ? entityConfig.style.outline : true,
          outlineColor: entityConfig.style?.outlineColor 
            ? Cesium.Color.fromCssColorString(entityConfig.style.outlineColor)
            : Cesium.Color.BLACK
        };
      }
      break;

    case 'rectangle':
      if (entityConfig.position && entityConfig.rectangle) {
        console.log('[CesiumMap] Processing rectangle:', entityConfig.id);
        
        let { longitude, latitude, height } = entityConfig.position;
        const coordinateSystem = entityConfig.position.coordinateSystem || 'WGS84';
        
        if (coordinateSystem === 'GCJ02') {
          try {
            const coordtransform = require('coordtransform');
            const [wgs84Lng, wgs84Lat] = coordtransform.gcj02towgs84(longitude, latitude);
            longitude = wgs84Lng;
            latitude = wgs84Lat;
          } catch (error) {
            console.warn(`[CesiumMap] Failed to transform rectangle position from GCJ02:`, error);
          }
        } else if (coordinateSystem === 'BD09') {
          try {
            const coordtransform = require('coordtransform');
            const [wgs84Lng, wgs84Lat] = coordtransform.bd09towgs84(longitude, latitude);
            longitude = wgs84Lng;
            latitude = wgs84Lat;
          } catch (error) {
            console.warn(`[CesiumMap] Failed to transform rectangle position from BD09:`, error);
          }
        }
        
        const position = Cesium.Cartesian3.fromDegrees(longitude, latitude, height || 0);
        
        const coordinates = entityConfig.rectangle.coordinates || {
          west: longitude - 0.01,
          south: latitude - 0.01,
          east: longitude + 0.01,
          north: latitude + 0.01
        };
        
        let rectangleColor = entityConfig.material?.color 
          ? Cesium.Color.fromCssColorString(entityConfig.material.color) 
          : Cesium.Color.GREEN;
        const opacity = entityConfig.style?.opacity !== undefined ? entityConfig.style.opacity : 0.7;
        rectangleColor = rectangleColor.withAlpha(opacity);
        
        entityOptions.position = position;
        entityOptions.rectangle = {
          coordinates: Cesium.Rectangle.fromDegrees(
            coordinates.west,
            coordinates.south,
            coordinates.east,
            coordinates.north
          ),
          material: rectangleColor,
          outline: entityConfig.style?.outline !== undefined ? entityConfig.style.outline : true,
          outlineColor: entityConfig.style?.outlineColor 
            ? Cesium.Color.fromCssColorString(entityConfig.style.outlineColor)
            : Cesium.Color.BLACK,
          height: entityConfig.height || 0,
          extrudedHeight: entityConfig.extrudedHeight,
          heightReference: entityConfig.heightReference 
            ? Cesium.HeightReference[entityConfig.heightReference as keyof typeof Cesium.HeightReference]
            : Cesium.HeightReference.NONE
        };
      }
      break;

    case 'label':
      if (entityConfig.position) {
        console.log('[CesiumMap] Processing label:', entityConfig.id);
        
        let { longitude, latitude, height } = entityConfig.position;
        const coordinateSystem = entityConfig.position.coordinateSystem || 'WGS84';
        
        if (coordinateSystem === 'GCJ02') {
          try {
            const coordtransform = require('coordtransform');
            const [wgs84Lng, wgs84Lat] = coordtransform.gcj02towgs84(longitude, latitude);
            longitude = wgs84Lng;
            latitude = wgs84Lat;
          } catch (error) {
            console.warn(`[CesiumMap] Failed to transform label position from GCJ02:`, error);
          }
        } else if (coordinateSystem === 'BD09') {
          try {
            const coordtransform = require('coordtransform');
            const [wgs84Lng, wgs84Lat] = coordtransform.bd09towgs84(longitude, latitude);
            longitude = wgs84Lng;
            latitude = wgs84Lat;
          } catch (error) {
            console.warn(`[CesiumMap] Failed to transform label position from BD09:`, error);
          }
        }
        
        const position = Cesium.Cartesian3.fromDegrees(longitude, latitude, height || 0);
        
        entityOptions.position = position;
        entityOptions.label = {
          text: entityConfig.label?.text || entityConfig.properties?.name || entityConfig.id,
          font: entityConfig.label?.font || '16px sans-serif',
          fillColor: entityConfig.label?.fillColor 
            ? Cesium.Color.fromCssColorString(entityConfig.label.fillColor)
            : Cesium.Color.WHITE,
          outlineColor: entityConfig.label?.outlineColor 
            ? Cesium.Color.fromCssColorString(entityConfig.label.outlineColor)
            : Cesium.Color.BLACK,
          outlineWidth: entityConfig.label?.outlineWidth || 2,
          style: entityConfig.label?.style 
            ? Cesium.LabelStyle[entityConfig.label.style as keyof typeof Cesium.LabelStyle]
            : Cesium.LabelStyle.FILL_AND_OUTLINE,
          verticalOrigin: entityConfig.label?.verticalOrigin 
            ? Cesium.VerticalOrigin[entityConfig.label.verticalOrigin as keyof typeof Cesium.VerticalOrigin]
            : Cesium.VerticalOrigin.BOTTOM,
          horizontalOrigin: entityConfig.label?.horizontalOrigin 
            ? Cesium.HorizontalOrigin[entityConfig.label.horizontalOrigin as keyof typeof Cesium.HorizontalOrigin]
            : Cesium.HorizontalOrigin.CENTER,
          pixelOffset: entityConfig.label?.pixelOffset 
            ? new Cesium.Cartesian2(entityConfig.label.pixelOffset.x || 0, entityConfig.label.pixelOffset.y || 0)
            : new Cesium.Cartesian2(0, 0),
          scale: entityConfig.label?.scale || 1.0,
          heightReference: entityConfig.heightReference 
            ? Cesium.HeightReference[entityConfig.heightReference as keyof typeof Cesium.HeightReference]
            : Cesium.HeightReference.NONE
        };
      }
      break;

    case 'billboard':
      if (entityConfig.position) {
        console.log('[CesiumMap] Processing billboard:', entityConfig.id);
        
        let { longitude, latitude, height } = entityConfig.position;
        const coordinateSystem = entityConfig.position.coordinateSystem || 'WGS84';
        
        if (coordinateSystem === 'GCJ02') {
          try {
            const coordtransform = require('coordtransform');
            const [wgs84Lng, wgs84Lat] = coordtransform.gcj02towgs84(longitude, latitude);
            longitude = wgs84Lng;
            latitude = wgs84Lat;
          } catch (error) {
            console.warn(`[CesiumMap] Failed to transform billboard position from GCJ02:`, error);
          }
        } else if (coordinateSystem === 'BD09') {
          try {
            const coordtransform = require('coordtransform');
            const [wgs84Lng, wgs84Lat] = coordtransform.bd09towgs84(longitude, latitude);
            longitude = wgs84Lng;
            latitude = wgs84Lat;
          } catch (error) {
            console.warn(`[CesiumMap] Failed to transform billboard position from BD09:`, error);
          }
        }
        
        const position = Cesium.Cartesian3.fromDegrees(longitude, latitude, height || 0);
        
        entityOptions.position = position;
        entityOptions.billboard = {
          image: entityConfig.billboard?.image || entityConfig.billboard?.imageUrl || '',
          scale: entityConfig.billboard?.scale || 1.0,
          rotation: entityConfig.billboard?.rotation 
            ? Cesium.Math.toRadians(entityConfig.billboard.rotation)
            : 0,
          alignedAxis: entityConfig.billboard?.alignedAxis 
            ? new Cesium.Cartesian3(
                entityConfig.billboard.alignedAxis.x || 0,
                entityConfig.billboard.alignedAxis.y || 0,
                entityConfig.billboard.alignedAxis.z || 0
              )
            : undefined,
          width: entityConfig.billboard?.width,
          height: entityConfig.billboard?.height,
          color: entityConfig.billboard?.color 
            ? Cesium.Color.fromCssColorString(entityConfig.billboard.color)
            : Cesium.Color.WHITE,
          verticalOrigin: entityConfig.billboard?.verticalOrigin 
            ? Cesium.VerticalOrigin[entityConfig.billboard.verticalOrigin as keyof typeof Cesium.VerticalOrigin]
            : Cesium.VerticalOrigin.CENTER,
          horizontalOrigin: entityConfig.billboard?.horizontalOrigin 
            ? Cesium.HorizontalOrigin[entityConfig.billboard.horizontalOrigin as keyof typeof Cesium.HorizontalOrigin]
            : Cesium.HorizontalOrigin.CENTER,
          pixelOffset: entityConfig.billboard?.pixelOffset 
            ? new Cesium.Cartesian2(entityConfig.billboard.pixelOffset.x || 0, entityConfig.billboard.pixelOffset.y || 0)
            : new Cesium.Cartesian2(0, 0),
          heightReference: entityConfig.heightReference 
            ? Cesium.HeightReference[entityConfig.heightReference as keyof typeof Cesium.HeightReference]
            : Cesium.HeightReference.NONE
        };
      }
      break;

    case 'polylineVolume':
      if (entityConfig.positions && Array.isArray(entityConfig.positions) && entityConfig.polylineVolume) {
        console.log('[CesiumMap] Processing polylineVolume:', entityConfig.id);
        
        const transformedPositions = entityConfig.positions.map((pos: any) => {
          let { longitude, latitude, height } = pos;
          const coordinateSystem = pos.coordinateSystem || 'WGS84';
          
          if (coordinateSystem === 'GCJ02') {
            try {
              const coordtransform = require('coordtransform');
              const [wgs84Lng, wgs84Lat] = coordtransform.gcj02towgs84(longitude, latitude);
              longitude = wgs84Lng;
              latitude = wgs84Lat;
            } catch (error) {
              console.warn(`[CesiumMap] Failed to transform polylineVolume position from GCJ02:`, error);
            }
          } else if (coordinateSystem === 'BD09') {
            try {
              const coordtransform = require('coordtransform');
              const [wgs84Lng, wgs84Lat] = coordtransform.bd09towgs84(longitude, latitude);
              longitude = wgs84Lng;
              latitude = wgs84Lat;
            } catch (error) {
              console.warn(`[CesiumMap] Failed to transform polylineVolume position from BD09:`, error);
            }
          }
          
          return Cesium.Cartesian3.fromDegrees(longitude, latitude, height || 0);
        });
        
        const shape = entityConfig.polylineVolume.shape || [
          new Cesium.Cartesian2(-50, -50),
          new Cesium.Cartesian2(50, -50),
          new Cesium.Cartesian2(50, 50),
          new Cesium.Cartesian2(-50, 50)
        ];
        
        let volumeColor = entityConfig.material?.color 
          ? Cesium.Color.fromCssColorString(entityConfig.material.color) 
          : Cesium.Color.BLUE;
        const opacity = entityConfig.style?.opacity !== undefined ? entityConfig.style.opacity : 0.7;
        volumeColor = volumeColor.withAlpha(opacity);
        
        entityOptions.polylineVolume = {
          positions: transformedPositions,
          shape: shape.map((pt: any) => 
            pt instanceof Cesium.Cartesian2 
              ? pt 
              : new Cesium.Cartesian2(pt.x || 0, pt.y || 0)
          ),
          material: volumeColor,
          outline: entityConfig.style?.outline !== undefined ? entityConfig.style.outline : true,
          outlineColor: entityConfig.style?.outlineColor 
            ? Cesium.Color.fromCssColorString(entityConfig.style.outlineColor)
            : Cesium.Color.BLACK
        };
      }
      break;

    case 'polygon':
      if (entityConfig.positions && Array.isArray(entityConfig.positions)) {
        console.log('[CesiumMap] Processing polygon:', entityConfig.id, 'with', entityConfig.positions.length, 'positions');
        
        // Transform positions coordinates if needed
        const transformedPositions = entityConfig.positions.map((pos: any) => {
          let { longitude, latitude, height } = pos;
          const coordinateSystem = pos.coordinateSystem || 'WGS84';
          
          // Apply coordinate transformation if needed
          if (coordinateSystem === 'GCJ02') {
            try {
              const coordtransform = require('coordtransform');
              const [wgs84Lng, wgs84Lat] = coordtransform.gcj02towgs84(longitude, latitude);
              longitude = wgs84Lng;
              latitude = wgs84Lat;
            } catch (error) {
              console.warn(`[CesiumMap] Failed to transform polygon position from GCJ02:`, error);
            }
          } else if (coordinateSystem === 'BD09') {
            try {
              const coordtransform = require('coordtransform');
              const [wgs84Lng, wgs84Lat] = coordtransform.bd09towgs84(longitude, latitude);
              longitude = wgs84Lng;
              latitude = wgs84Lat;
            } catch (error) {
              console.warn(`[CesiumMap] Failed to transform polygon position from BD09:`, error);
            }
          }
          
          return { longitude, latitude, height: height || 0 };
        });
        
        // Check if we should use Three.js renderer
        const useThreeJS = geometryRenderer?.shouldUseThreeJS('polygon', entityConfig) || false;

        if (useThreeJS && geometryRenderer) {
          // Use Three.js for complex polygons
          try {
            console.log('[CesiumMap] Using Three.js renderer for polygon', entityConfig.id);
            const geometry = geometryRenderer.createPolygonGeometry(transformedPositions);
            
            const renderOptions = {
              color: entityConfig.material?.color || entityConfig.style?.color || '#00ff00',
              opacity: entityConfig.style?.opacity !== undefined ? entityConfig.style.opacity : 0.7,
              height: entityConfig.height || 0,
              extrudedHeight: entityConfig.extrudedHeight,
              material: entityConfig.material || entityConfig.style?.material
            };

            // Get center position
            const centerPos = entityConfig.position || {
              longitude: transformedPositions.reduce((sum: number, p: any) => sum + p.longitude, 0) / transformedPositions.length,
              latitude: transformedPositions.reduce((sum: number, p: any) => sum + p.latitude, 0) / transformedPositions.length,
              height: transformedPositions[0]?.height || 0
            };

            const cesiumEntity = geometryRenderer.renderGeometryToCesium(
              geometry,
              renderOptions,
              centerPos
            );
            return cesiumEntity;
          } catch (error) {
            console.error('[CesiumMap] Three.js rendering failed, falling back to Cesium:', error);
            // Fall through to Cesium rendering
          }
        }

        // Use Cesium for simple polygons (default)
        // Following Cesium Sandcastle patterns: convert positions to Cartesian3
        const positions = transformedPositions.map((pos: any) =>
          Cesium.Cartesian3.fromDegrees(pos.longitude, pos.latitude, pos.height || 0)
        );
        
        // Following Cesium API: PolygonHierarchy automatically closes the polygon
        // Don't manually close - PolygonHierarchy handles it
        const hierarchy = new Cesium.PolygonHierarchy(positions);
        
        let polygonColor = entityConfig.material?.color ? 
          Cesium.Color.fromCssColorString(entityConfig.material.color) : 
          Cesium.Color.BLUE;
        
        // Apply opacity from style if provided
        const opacity = entityConfig.style?.opacity !== undefined 
          ? entityConfig.style.opacity 
          : 0.7;
        polygonColor = polygonColor.withAlpha(opacity);
        
        console.log('[CesiumMap] Creating polygon with Cesium:', entityConfig.id, {
          positionsCount: positions.length,
          color: polygonColor.toCssColorString(),
          opacity: opacity,
          height: entityConfig.height,
          extrudedHeight: entityConfig.extrudedHeight
        });
        
        // Following Cesium Sandcastle patterns for polygon entity creation
        entityOptions.polygon = {
          hierarchy: hierarchy,
          material: polygonColor,
          outline: entityConfig.style?.outline !== undefined ? entityConfig.style.outline : true,
          outlineColor: entityConfig.style?.outlineColor 
            ? Cesium.Color.fromCssColorString(entityConfig.style.outlineColor)
            : Cesium.Color.BLACK,
          height: entityConfig.height || 0,
          extrudedHeight: entityConfig.extrudedHeight,
          perPositionHeight: entityConfig.perPositionHeight || false,
          heightReference: entityConfig.heightReference 
            ? Cesium.HeightReference[entityConfig.heightReference as keyof typeof Cesium.HeightReference]
            : Cesium.HeightReference.NONE
        };
        
        console.log('[CesiumMap] Polygon entity created:', {
          id: entityConfig.id,
          positionsCount: positions.length,
          hierarchy: hierarchy,
          polygon: entityOptions.polygon,
          material: polygonColor.toCssColorString()
        });
      } else {
        console.warn('[CesiumMap] Polygon entity missing positions:', entityConfig.id);
      }
      break;

    case 'model':
      console.log('[CesiumMap] Processing model entity config:', entityConfig);
      if (entityConfig.modelUrl) {
        console.log('[CesiumMap] Creating model entity:', entityConfig.id, 'URL:', entityConfig.modelUrl);
        
        // Check if it's a Cesium-supported format
        const extension = entityConfig.modelUrl.split('.').pop()?.toLowerCase();
        const cesiumFormats = ['gltf', 'glb'];
        
        if (extension && cesiumFormats.includes(extension)) {
          // Use Cesium's native model loading
          entityOptions.model = {
            uri: entityConfig.modelUrl,
            scale: entityConfig.scale || 1.0,
            minimumPixelSize: 64,
            maximumScale: 20000
          };
          console.log('[CesiumMap] Using Cesium native model loading');
          console.log('[CesiumMap] Model options:', entityOptions.model);
          console.log('[CesiumMap] Entity position:', entityOptions.position);
        } else {
          // For other formats, we'll handle them in the main plugin
          // This is a fallback for when the Vue component is used directly
          console.warn('[CesiumMap] Non-Cesium format detected, should be handled by main plugin:', extension);
          entityOptions.point = {
            pixelSize: 15,
            color: Cesium.Color.ORANGE,
            outlineColor: Cesium.Color.WHITE,
            outlineWidth: 2
          };
        }
        
        console.log('[CesiumMap] Model entity options:', entityOptions.model);
      } else {
        console.warn('[CesiumMap] Model entity missing modelUrl:', entityConfig);
      }
      break;

    default:
      console.warn('[CesiumMap] Unknown entity type:', entityConfig.type);
      return null;
  }

  const entity = new Cesium.Entity(entityOptions);
  console.log('[CesiumMap] Entity created:', {
    id: entity.id,
    name: entity.name,
    polygon: entity.polygon,
    polyline: entity.polyline,
    point: entity.point,
    model: entity.model
  });
  return entity;
};

// Set up event handlers
const setupEventHandlers = () => {
  if (!viewer.value) return;

  // Handle entity selection
  const handler = new Cesium.ScreenSpaceEventHandler(viewer.value.scene.canvas);
  handler.setInputAction((movement: any) => {
    const pickedObject = viewer.value?.scene.pick(movement.position);
    if (Cesium.defined(pickedObject) && pickedObject.id) {
      emit('entity-selected', pickedObject.id);
    } else {
      const cartesian = viewer.value?.camera.pickEllipsoid(
        movement.position,
        viewer.value.scene.globe.ellipsoid
      );
      if (cartesian) {
        const cartographic = Cesium.Cartographic.fromCartesian(cartesian);
        const lng = Cesium.Math.toDegrees(cartographic.longitude);
        const lat = Cesium.Math.toDegrees(cartographic.latitude);
        emit('map-click', { lng, lat, position: cartesian });
      }
    }
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
};

// Update entities when data changes
const updateEntities = async (data: any) => {
  if (!viewer.value || !dataSource) return;

  // Clear existing entities
  await dataSource.entities.removeAll();

  // Add new entities
  if (Array.isArray(data)) {
    data.forEach((item: any) => {
      const entity = new Cesium.Entity({
        id: item.id || Cesium.createGuid(),
        name: item.name,
        position: Cesium.Cartesian3.fromDegrees(
          item.lng || item.longitude || 0,
          item.lat || item.latitude || 0,
          item.height || item.altitude || 0
        ),
        point: {
          pixelSize: 10,
          color: Cesium.Color.RED,
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 2,
        },
        label: {
          text: item.name || '',
          font: '14px sans-serif',
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          pixelOffset: new Cesium.Cartesian2(0, -9),
        },
        ...item.properties,
      });

      dataSource?.entities.add(entity);
    });
  }
};

// Watch for config changes
watch(
  () => props.config,
  (newConfig) => {
    if (viewer.value && newConfig?.options?.camera) {
      const { position, heading = 0, pitch = -30, roll = 0 } = newConfig.options.camera;
      if (position) {
        console.log('[CesiumMap] Config changed - updating camera position:', position);
        
        const destination = Cesium.Cartesian3.fromDegrees(
          position.lng,
          position.lat,
          position.height
        );
        
        // Use setView for immediate positioning
        viewer.value.camera.setView({
          destination: destination,
          orientation: {
            heading: Cesium.Math.toRadians(heading),
            pitch: Cesium.Math.toRadians(pitch),
            roll: Cesium.Math.toRadians(roll),
          },
        });
        
        // Also try flyTo as backup
        // viewer.value.camera.flyTo({
        //   destination: destination,
        //   orientation: {
        //     heading: Cesium.Math.toRadians(heading),
        //     pitch: Cesium.Math.toRadians(pitch),
        //     roll: Cesium.Math.toRadians(roll),
        //   },
        //   duration: 0 // Instant
        // });
        
        console.log('[CesiumMap] Config change camera update completed');
      }
    }
  },
  { deep: true }
);

// Initialize on mount
onMounted(() => {
  console.log('[CesiumMap] Component mounted, initializing viewer...');
  console.log('[CesiumMap] Cesium object:', Cesium);
  console.log('[CesiumMap] Container element:', cesiumContainer.value);
  console.log('[CesiumMap] Props config:', props.config);
  console.log('[CesiumMap] Camera position from props:', props.config?.options?.camera?.position);
  
  // Add a small delay to ensure the container is fully rendered
  setTimeout(() => {
    console.log('[CesiumMap] Timeout reached, calling initViewer...');
    initViewer();
  }, 100);
});

// Cleanup on unmount
onUnmounted(() => {
  if (viewer.value) {
    // Remove masking
    removeMasking(viewer.value.scene);
    
    // Cleanup post-processing
    if (postProcessingManager) {
      postProcessingManager.destroy();
      postProcessingManager = null;
    }
    
    // Cleanup data sources
    dataSources.forEach((ds) => {
      viewer.value?.dataSources.remove(ds);
    });
    dataSources.clear();
    
    // Cleanup tilesets
    tilesets.forEach((tileset) => {
      viewer.value?.scene.primitives.remove(tileset);
    });
    tilesets.clear();

    // Cleanup I3S providers
    i3sProviders.forEach((provider) => {
      viewer.value?.scene.primitives.remove(provider);
    });
    i3sProviders.clear();

    // Cleanup particle systems
    particleSystems.forEach((particleSystem) => {
      viewer.value?.scene.primitives.remove(particleSystem);
    });
    particleSystems.clear();

    // Cleanup inspector
    if (inspector) {
      inspector.disable();
      inspector = null;
    }

    // Cleanup HTML overlays
    if (htmlOverlayManager) {
      htmlOverlayManager.destroy();
      htmlOverlayManager = null;
    }

    // Cleanup multi-viewport
    if (multiViewportManager) {
      multiViewportManager.clearAll();
      multiViewportManager = null;
    }

    // Cleanup custom primitives
    primitives.forEach((primitive) => {
      viewer.value?.scene.primitives.remove(primitive);
    });
    primitives.clear();
    
    viewer.value.destroy();
    viewer.value = null;
  }
  dataSource = null;
  geometryRenderer = null;
});

// Watch for masking configuration changes
watch(() => props.config?.options?.masking, (newMasking, oldMasking) => {
  if (!viewer.value) return;
  
  if (newMasking?.enabled) {
    console.log('[CesiumMap] Updating masking configuration');
    updateMasking(Cesium, viewer.value.scene, newMasking);
  } else if (oldMasking?.enabled) {
    console.log('[CesiumMap] Removing masking');
    removeMasking(viewer.value.scene);
  }
}, { deep: true });

// Expose methods to parent component
const flyTo = (options: any) => {
  if (viewer.value) {
    viewer.value.camera.flyTo(options);
  }
};

const addEntity = (entity: any) => {
  if (dataSource) {
    return dataSource.entities.add(entity);
  }
  return null;
};

const removeEntity = (entity: any) => {
  if (dataSource) {
    dataSource.entities.remove(entity);
  }
};

// Expose additional methods for advanced features
const addTileset = (config: Tileset3DConfig & { id?: string }) => {
  if (!viewer.value) return null;
  try {
    const tileset = Cesium3DTilesUtils.createTileset(config);
    viewer.value.scene.primitives.add(tileset);
    if (config.id) {
      tilesets.set(config.id, tileset);
    }
    return tileset;
  } catch (error) {
    console.error('[CesiumMap] Failed to add tileset:', error);
    return null;
  }
};

const removeTileset = (id: string) => {
  const tileset = tilesets.get(id);
  if (tileset && viewer.value) {
    viewer.value.scene.primitives.remove(tileset);
    tilesets.delete(id);
  }
};

const addDataSource = async (config: DataSourceConfig & { id?: string }) => {
  if (!viewer.value) return null;
  try {
    const ds = await CesiumDataSourcesUtils.loadDataSource(config);
    viewer.value.dataSources.add(ds);
    if (config.id) {
      dataSources.set(config.id, ds);
    }
    return ds;
  } catch (error) {
    console.error('[CesiumMap] Failed to add data source:', error);
    return null;
  }
};

const removeDataSource = (id: string) => {
  const ds = dataSources.get(id);
  if (ds && viewer.value) {
    viewer.value.dataSources.remove(ds);
    dataSources.delete(id);
  }
};

const addPostProcessingEffect = (config: PostProcessingConfig) => {
  return postProcessingManager?.addEffect(config) || null;
};

const removePostProcessingEffect = (type: string) => {
  postProcessingManager?.removeEffect(type);
};

const setPostProcessingEnabled = (type: string, enabled: boolean) => {
  postProcessingManager?.setEffectEnabled(type, enabled);
};

// I3S methods
const addI3SProvider = async (config: I3SConfig & { id?: string }) => {
  if (!viewer.value) return null;
  try {
    const provider = await CesiumI3SUtils.createI3SProvider(config);
    viewer.value.scene.primitives.add(provider);
    if (config.id) {
      i3sProviders.set(config.id, provider);
    }
    return provider;
  } catch (error) {
    console.error('[CesiumMap] Failed to add I3S provider:', error);
    return null;
  }
};

const removeI3SProvider = (id: string) => {
  const provider = i3sProviders.get(id);
  if (provider && viewer.value) {
    viewer.value.scene.primitives.remove(provider);
    i3sProviders.delete(id);
  }
};

// Particle system methods
const addParticleSystem = (config: ParticleSystemConfig & { id?: string }) => {
  if (!viewer.value) return null;
  try {
    const particleSystem = CesiumParticleSystemUtils.createParticleSystem(config);
    viewer.value.scene.primitives.add(particleSystem);
    if (config.id) {
      particleSystems.set(config.id, particleSystem);
    }
    return particleSystem;
  } catch (error) {
    console.error('[CesiumMap] Failed to add particle system:', error);
    return null;
  }
};

const removeParticleSystem = (id: string) => {
  const particleSystem = particleSystems.get(id);
  if (particleSystem && viewer.value) {
    viewer.value.scene.primitives.remove(particleSystem);
    particleSystems.delete(id);
  }
};

// HTML overlay methods
const addHTMLOverlay = (config: HTMLOverlayConfig & { id?: string }) => {
  if (!htmlOverlayManager) return null;
  try {
    return htmlOverlayManager.createOverlay({
      ...config,
      options: {
        ...config.options,
        id: config.options?.id || config.id,
      },
    });
  } catch (error) {
    console.error('[CesiumMap] Failed to add HTML overlay:', error);
    return null;
  }
};

const removeHTMLOverlay = (id: string) => {
  htmlOverlayManager?.removeOverlay(id);
};

// Inspector methods
const enableInspector = (config?: InspectorConfig) => {
  if (!viewer.value) return;
  inspector = new CesiumInspectorUtils(viewer.value.scene, config || {});
};

const disableInspector = () => {
  inspector?.disable();
  inspector = null;
};

// Camera flight path methods
const flyToPath = (config: FlightPathConfig) => {
  if (!viewer.value) return Promise.resolve();
  return CesiumCameraFlightUtils.createFlightPath(viewer.value, config);
};

// Scene transition methods
const transitionScene = (config: SceneTransitionConfig) => {
  if (!viewer.value) return Promise.resolve();
  return CesiumSceneTransitionUtils.transitionToMode(viewer.value.scene, config);
};

// Viewport methods
const addViewport = (config: ViewportConfig & { id?: string }) => {
  if (!multiViewportManager) return null;
  try {
    return multiViewportManager.createViewport({
      ...config,
      id: config.id || `viewport-${Date.now()}`,
    });
  } catch (error) {
    console.error('[CesiumMap] Failed to add viewport:', error);
    return null;
  }
};

const removeViewport = (id: string) => {
  multiViewportManager?.removeViewport(id);
};

// Primitive methods
const addPrimitive = (config: CustomPrimitiveConfig & { id?: string }) => {
  if (!viewer.value) return null;
  try {
    const primitive = CesiumPrimitiveUtils.createCustomPrimitive(config);
    viewer.value.scene.primitives.add(primitive);
    if (config.id) {
      primitives.set(config.id, primitive);
    }
    return primitive;
  } catch (error) {
    console.error('[CesiumMap] Failed to add primitive:', error);
    return null;
  }
};

const removePrimitive = (id: string) => {
  const primitive = primitives.get(id);
  if (primitive && viewer.value) {
    viewer.value.scene.primitives.remove(primitive);
    primitives.delete(id);
  }
};

defineExpose({
  viewer: () => viewer.value,
  flyTo,
  addEntity,
  removeEntity,
  updateEntities,
  addTileset,
  removeTileset,
  addDataSource,
  removeDataSource,
  addPostProcessingEffect,
  removePostProcessingEffect,
  setPostProcessingEnabled,
  addI3SProvider,
  removeI3SProvider,
  addParticleSystem,
  removeParticleSystem,
  addHTMLOverlay,
  removeHTMLOverlay,
  enableInspector,
  disableInspector,
  flyToPath,
  transitionScene,
  addViewport,
  removeViewport,
  addPrimitive,
  removePrimitive,
});
</script>

<style scoped>
.cesium-container {
  width: 100%;
  height: 100%;
  min-height: 400px;
  position: relative;
}

.cesium-loading {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: white;
  background: rgba(0, 0, 0, 0.7);
  padding: 10px 20px;
  border-radius: 4px;
  z-index: 1000;
}

:deep(.cesium-viewer) {
  width: 100%;
  height: 100%;
}

:deep(.cesium-viewer-bottom) {
  display: none;
}
</style>

