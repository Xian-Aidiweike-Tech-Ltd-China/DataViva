import { ref, watch, type Ref } from 'vue';
import * as Cesium from 'cesium';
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
  CesiumImageryUtils,
  CesiumCoordinateAxesUtils,
  CesiumManualAnimationUtils,
  CoordinateTransformer
} from '../utils';
import type { 
  Tileset3DConfig,
  PostProcessingConfig,
  DataSourceConfig,
  I3SConfig,
  ParticleSystemConfig,
  InspectorConfig,
  HTMLOverlayConfig,
  FlightPathConfig,
  SceneTransitionConfig,
  ViewportConfig,
  CustomPrimitiveConfig,
  CoordinateAxesConfig,
  ManualAnimationConfig
} from '../utils';
import { HybridGeometryRenderer } from '../features/geometry';
import { HybridModelLoader } from '../features/models';
import { CesiumThreeJSIntegrator } from '../utils';
import { DEFAULT_ACCESS_TOKEN } from '../config/defaults';
import type { CesiumMapProps, CesiumMapEmits } from '../types/CesiumMapComponent';

export interface CesiumMapController {
  viewer: Ref<Cesium.Viewer | null>;
  initViewer: (container: HTMLElement | null) => Promise<void>;
  destroyViewer: () => void;
  flyTo: (options: any) => void;
  addEntity: (entity: any) => Cesium.Entity | null;
  removeEntity: (entity: any) => void;
  updateEntities: (data: any) => Promise<void>;
  addTileset: (config: Tileset3DConfig & { id?: string }) => Cesium.Cesium3DTileset | null;
  removeTileset: (id: string) => void;
  addDataSource: (config: DataSourceConfig & { id?: string }) => Promise<Cesium.DataSource | null>;
  removeDataSource: (id: string) => void;
  addPostProcessingEffect: (config: PostProcessingConfig) => any;
  removePostProcessingEffect: (type: string) => void;
  setPostProcessingEnabled: (type: string, enabled: boolean) => void;
  addI3SProvider: (config: I3SConfig & { id?: string }) => Promise<Cesium.I3SDataProvider | null>;
  removeI3SProvider: (id: string) => void;
  addParticleSystem: (config: ParticleSystemConfig & { id?: string }) => Cesium.ParticleSystem | null;
  removeParticleSystem: (id: string) => void;
  addHTMLOverlay: (config: HTMLOverlayConfig & { id?: string }) => any;
  removeHTMLOverlay: (id: string) => void;
  enableInspector: (config?: InspectorConfig) => void;
  disableInspector: () => void;
  flyToPath: (config: FlightPathConfig) => Promise<void>;
  transitionScene: (config: SceneTransitionConfig) => Promise<void>;
  addViewport: (config: ViewportConfig & { id?: string }) => any;
  removeViewport: (id: string) => void;
  addPrimitive: (config: CustomPrimitiveConfig & { id?: string }) => Cesium.Primitive | null;
  removePrimitive: (id: string) => void;
}

export function useCesiumMapController(
  props: Readonly<CesiumMapProps>,
  emit: CesiumMapEmits
): CesiumMapController {
  const viewer = ref<Cesium.Viewer | null>(null);
  let containerEl: HTMLElement | null = null;

/**
 * Get the coordinate system to use for a coordinate
 * Always uses the global coordinateSystem from config (ignores individual coordinateSystem properties)
 */
const getCoordinateSystem = (_coordinate: any): string => {
  // Always use global coordinateSystem from config
  const globalCoordSystem = (props.config?.options as any)?.coordinateSystem ?? (props.config as any)?.coordinateSystem;
  if (typeof globalCoordSystem === 'string') {
    return globalCoordSystem;
  } else if (globalCoordSystem?.input) {
    return globalCoordSystem.input;
  }
  
  // Default to WGS84
  return 'WGS84';
};

/**
 * Transform a single coordinate to WGS84 if needed
 */
const transformCoordinate = (coordinate: any): { longitude: number; latitude: number; height?: number } => {
  if (!coordinate || typeof coordinate.longitude !== 'number' || typeof coordinate.latitude !== 'number') {
    return coordinate;
  }
  
  const coordinateSystem = getCoordinateSystem(coordinate);
  
  // If already WGS84, no transformation needed
  if (coordinateSystem === 'WGS84') {
    return coordinate;
  }
  
  // Transform to WGS84
  try {
    const transformed = CoordinateTransformer.transform(
      { longitude: coordinate.longitude, latitude: coordinate.latitude },
      coordinateSystem as any,
      'WGS84'
    );
    return {
      ...coordinate,
      longitude: transformed.longitude,
      latitude: transformed.latitude
    };
  } catch (error) {
    console.warn(`[CesiumMap] Failed to transform coordinate from ${coordinateSystem}:`, error);
    return coordinate;
  }
};

/**
 * Ray casting algorithm to check if a point lies inside a polygon
 */
const isPointInsidePolygon = (
  point: { longitude: number; latitude: number },
  polygon: Array<{ longitude: number; latitude: number }>
): boolean => {
  if (!polygon || polygon.length < 3) {
    return true;
  }

  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].longitude;
    const yi = polygon[i].latitude;
    const xj = polygon[j].longitude;
    const yj = polygon[j].latitude;

    const intersects =
      yi > point.latitude !== yj > point.latitude &&
      point.longitude < ((xj - xi) * (point.latitude - yi)) / ((yj - yi) || Number.EPSILON) + xi;

    if (intersects) {
      inside = !inside;
    }
  }

  return inside;
};

/**
 * Determine if a location is within the visible mask area (inverse masking hole)
 */
const isPointInsideMaskVisibleArea = (longitude: number, latitude: number): boolean => {
  const masking = props.config?.options?.masking;
  if (!masking?.enabled || masking.type !== 'inverse') {
    return true;
  }

  const polygon = masking.polygon;
  if (!polygon || polygon.length < 3) {
    return true;
  }

  const transformedPolygon = polygon
    .map((point: any) => transformCoordinate(point))
    .filter((point: any) => typeof point?.longitude === 'number' && typeof point?.latitude === 'number');

  if (transformedPolygon.length < 3) {
    return true;
  }

  return isPointInsidePolygon({ longitude, latitude }, transformedPolygon);
};
let dataSource: Cesium.CustomDataSource | null = null;
let geometryRenderer: HybridGeometryRenderer | null = null;
let modelLoader: HybridModelLoader | null = null;
let threeJSIntegrator: CesiumThreeJSIntegrator | null = null;
let postProcessingManager: CesiumPostProcessingUtils | null = null;
let dataSources: Map<string, Cesium.DataSource> = new Map();

const getTrackedEntityId = (): string | undefined => {
  return (props.config?.options as any)?.trackedEntityId;
};

const setTrackedEntity = () => {
  const trackedId = getTrackedEntityId();
  if (!trackedId || !viewer.value) {
    return;
  }

  const trySet = (entity?: Cesium.Entity | null) => {
    if (entity) {
      viewer.value!.trackedEntity = entity;
      return true;
    }
    return false;
  };

  if (dataSource && trySet(dataSource.entities.getById(trackedId))) {
    return;
  }

  for (const ds of dataSources.values()) {
    if (trySet(ds.entities.getById(trackedId))) {
      return;
    }
  }

  trySet(viewer.value.entities.getById(trackedId));
};
let tilesets: Map<string, Cesium.Cesium3DTileset> = new Map();
let i3sProviders: Map<string, Cesium.I3SDataProvider> = new Map();
let particleSystems: Map<string, Cesium.ParticleSystem> = new Map();
let inspector: CesiumInspectorUtils | null = null;
let htmlOverlayManager: CesiumHTMLOverlayUtils | null = null;
let multiViewportManager: CesiumMultiViewportUtils | null = null;
let primitives: Map<string, Cesium.Primitive> = new Map();
let cameraLookAtMark: Cesium.Entity | null = null;
let cameraChangedListener: Cesium.Event.RemoveCallback | null = null;
let initialViewMarker: Cesium.Entity | null = null;
let eventHandler: Cesium.ScreenSpaceEventHandler | null = null;

// Initialize Cesium viewer
const initViewer = async (container?: HTMLElement | null) => {
  
  if (container) {
    containerEl = container;
  }

  if (!containerEl) {
    console.warn('[CesiumMap] Container not ready');
    return;
  }

  try {
    
    
    // Set Cesium Ion access token (use provided or default from schema)
    const accessToken = props.config?.options?.accessToken || DEFAULT_ACCESS_TOKEN;
    Cesium.Ion.defaultAccessToken = accessToken;
    if (!props.config?.options?.accessToken) {
      console.log('[CesiumMap] Using default Cesium Ion access token from schema');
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
    // But keep it if it's a Promise (ImageryLayer.fromProviderAsync)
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

    // Add imagery provider if specified, otherwise use ArcGIS Satellite as default
    if (props.config?.options?.imageryProvider) {
      options.imageryProvider = props.config.options.imageryProvider;
    } else {
      // Use ArcGIS Satellite imagery as default
      options.baseLayer = Cesium.ImageryLayer.fromProviderAsync(
        Cesium.ArcGisMapServerImageryProvider.fromBasemapType(
          Cesium.ArcGisBaseMapType.SATELLITE
        )
      );
    }

    
    // Create the Cesium Viewer
    try {
      viewer.value = new Cesium.Viewer(containerEl, options);
      
      // Set camera position immediately after viewer creation
      if (props.config?.options?.camera?.position) {
        const { position } = props.config.options.camera;
        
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
        
        // Validate destination
        if (isNaN(destination.x) || isNaN(destination.y) || isNaN(destination.z)) {
          console.error('[CesiumMap] Invalid destination coordinates:', destination);
          return;
        }
        
        try {
          // Get the target point (initial view point) - this is where we want the camera to look at
          const targetPoint = {
            lng: position.lng,
            lat: position.lat,
            height: position.height
          };
          
          const cameraOrientation = {
            heading: props.config?.options?.camera?.heading || 45,
            pitch: props.config?.options?.camera?.pitch || -30,
            roll: props.config?.options?.camera?.roll || 0,
            range: props.config?.options?.camera?.range || 1000
          };
          
          // Get the height from initialView to preserve it for the camera
          const initialView = props.config?.options?.initialView;
          const preserveHeight = initialView?.height !== undefined ? initialView.height : position.height;
          
          // Set camera position so that the look-at point (center of screen) matches the target point
          // and preserve the height from initialView
          CesiumCameraUtils.setCameraToLookAtTarget(viewer.value, targetPoint, cameraOrientation, preserveHeight);
          
          // Add a marker at the initial view point if enabled
          if (viewer.value && props.config?.options?.showInitialViewMarker === true) {
            const testMarkerPosition = Cesium.Cartesian3.fromDegrees(
              position.lng,
              position.lat,
              position.height
            );
            
            initialViewMarker = viewer.value.entities.add({
              id: 'test-marker-initial-view',
              name: 'Initial View Point',
              position: testMarkerPosition,
              point: {
                pixelSize: 20,
                color: Cesium.Color.YELLOW,
                outlineColor: Cesium.Color.RED,
                outlineWidth: 3,
                heightReference: Cesium.HeightReference.CLAMP_TO_GROUND
              },
              label: {
                text: 'Initial View',
                show: false
              }
            });
          }
          
        } catch (error) {
          console.error('[CesiumMap] Error setting camera position:', error);
        }
      }
      
      // Also check initialView as fallback for initial view marker
      if (viewer.value && props.config?.options?.showInitialViewMarker === true && !initialViewMarker) {
        const initialView = props.config?.options?.initialView;
        if (initialView && initialView.longitude !== undefined && initialView.latitude !== undefined) {
          // Transform coordinate if needed
          let lng = initialView.longitude;
          let lat = initialView.latitude;
          const height = initialView.height || 0;
          
          const coordinateSystem = getCoordinateSystem(initialView);
          if (coordinateSystem !== 'WGS84') {
            try {
              const transformed = CoordinateTransformer.transform(
                { longitude: lng, latitude: lat },
                coordinateSystem as any,
                'WGS84'
              );
              lng = transformed.longitude;
              lat = transformed.latitude;
            } catch (error) {
              console.warn('[CesiumMap] Failed to transform initialView for marker:', error);
            }
          }
          
          const testMarkerPosition = Cesium.Cartesian3.fromDegrees(lng, lat, height);
          
          initialViewMarker = viewer.value.entities.add({
            id: 'test-marker-initial-view',
            name: 'Initial View Point',
            position: testMarkerPosition,
            point: {
              pixelSize: 20,
              color: Cesium.Color.YELLOW,
              outlineColor: Cesium.Color.RED,
              outlineWidth: 3,
              heightReference: Cesium.HeightReference.CLAMP_TO_GROUND
            },
            label: {
              text: 'Initial View',
              show: false
            }
          });
        }
      }
    } catch (error) {
      console.error('[CesiumMap] Failed to create Cesium viewer:', error);
      emit('map-error', error);
      // Call prop callback if provided
      if (props.onMapError) {
        props.onMapError(error);
      }
      return;
    }
    
    // Clear the loading state by setting viewer to a truthy value
    // This will hide the "Loading Cesium Map..." message

    // Disable default event handlers if needed
    (viewer.value.cesiumWidget.creditContainer as HTMLElement).style.display = 'none';
    
    // Enable collision detection to prevent camera from going underground
    const cameraController = viewer.value.scene.screenSpaceCameraController;
    cameraController.enableCollisionDetection = true;
    // Set minimum zoom distance to keep camera above terrain (in meters)
    cameraController.minimumZoomDistance = 1.0;
    
    // Disable home button and other controls that might interfere
    if (viewer.value.homeButton) {
      viewer.value.homeButton.viewModel.command.beforeExecute.addEventListener(() => {
        return false; // Prevent default home behavior
      });
    }

    // Set up camera controller for mouse interaction
    viewer.value.scene.screenSpaceCameraController.enableRotate = true;
    viewer.value.scene.screenSpaceCameraController.enableZoom = true;
    viewer.value.scene.screenSpaceCameraController.enableTranslate = true;
    viewer.value.scene.screenSpaceCameraController.enableTilt = true;
    viewer.value.scene.screenSpaceCameraController.enableLook = true;

    // Add terrain (if terrainProvider wasn't already set during viewer creation)
    // Note: terrainProvider should already be set from options if provided
    // This block handles terrain from terrain.url configuration (custom terrain)
    if (props.config?.options?.terrain && 
        (!viewer.value.terrainProvider || 
         viewer.value.terrainProvider instanceof Cesium.EllipsoidTerrainProvider)) {
      const terrainConfig = props.config.options.terrain;
      if (terrainConfig.provider === 'arcgis-terrain') {
        // ArcGIS terrain provider
        const arcgisUrl = terrainConfig.url || 'https://elevation3d.arcgis.com/arcgis/rest/services/WorldElevation3D/Terrain3D/ImageServer';
        Cesium.ArcGISTiledElevationTerrainProvider.fromUrl(arcgisUrl, {
          token: terrainConfig.token
        }).then((terrain) => {
          if (viewer.value) {
            viewer.value.terrainProvider = terrain;
          }
        }).catch((error) => {
          console.warn('[CesiumMap] Failed to load ArcGIS Terrain:', error);
          // Fallback to ellipsoid terrain
          if (viewer.value) {
            viewer.value.terrainProvider = new Cesium.EllipsoidTerrainProvider();
          }
        });
      } else if (terrainConfig.url) {
        // Custom terrain provider from URL
        viewer.value.terrainProvider = new Cesium.CesiumTerrainProvider({
          url: terrainConfig.url,
          requestVertexNormals: terrainConfig.requestVertexNormals !== false,
          requestWaterMask: terrainConfig.requestWaterMask !== false,
        } as any);
      } else if (terrainConfig.provider === 'cesium-world-terrain') {
        // Create world terrain if not already created
        Cesium.createWorldTerrainAsync().then((terrain) => {
          if (viewer.value) {
            viewer.value.terrainProvider = terrain;
          }
        }).catch((error) => {
          console.warn('[CesiumMap] Failed to load Cesium World Terrain:', error);
        });
      }
    }
    
    // Ensure terrain lighting is enabled for better visibility
    if (viewer.value.terrainProvider && 
        !(viewer.value.terrainProvider instanceof Cesium.EllipsoidTerrainProvider)) {
      viewer.value.scene.globe.enableLighting = true;
      viewer.value.scene.globe.dynamicAtmosphereLighting = true;
      // Enable depth testing for terrain
      viewer.value.scene.globe.depthTestAgainstTerrain = true;
    }

    // Add data source for dynamic entities
    dataSource = new Cesium.CustomDataSource('custom-data');
    viewer.value.dataSources.add(dataSource);
    setTrackedEntity();

    // Initialize hybrid geometry renderer
    geometryRenderer = new HybridGeometryRenderer(Cesium);
    
    // Initialize hybrid model loader
    modelLoader = new HybridModelLoader(Cesium);
    
    // Initialize Three.js integrator for real-time rendering of unsupported formats
    // Use nextTick to ensure DOM is ready
    if (containerEl && viewer.value) {
      // Wait for next tick to ensure Cesium has finished initializing
      setTimeout(async () => {
        if (containerEl && viewer.value) {
          try {
            threeJSIntegrator = new CesiumThreeJSIntegrator(
              Cesium,
              viewer.value,
              containerEl
            );
            threeJSIntegrator.initialize();
            console.log('[CesiumMap] Three.js integrator initialized');
            
            // Process threejsScenes from config if provided
            if ((props.config?.options as any)?.threejsScenes && Array.isArray((props.config.options as any).threejsScenes)) {
              try {
                const { buildScenesFromJSON } = await import('../../utils/threejs');
                const sceneIds = await buildScenesFromJSON(threeJSIntegrator, (props.config.options as any).threejsScenes);
                console.log('[CesiumMap] Three.js scenes loaded from config:', sceneIds.length, 'scenes');
              } catch (error) {
                console.error('[CesiumMap] Failed to load Three.js scenes from config:', error);
              }
            }
          } catch (error) {
            console.error('[CesiumMap] Failed to initialize Three.js integrator:', error);
          }
        }
      }, 100);
    }

    // Apply masking if configured
    if (props.config?.options?.masking?.enabled) {
      // Get global coordinateSystem
      const globalCoordSystem = typeof (props.config?.options as any)?.coordinateSystem === 'string' 
        ? (props.config.options as any).coordinateSystem
        : ((props.config?.options as any)?.coordinateSystem?.input || 'WGS84');
      // CoordinateTransformer is a static utility, pass the class itself
      // Pass viewer for background masking support
      applyMasking(Cesium, viewer.value, viewer.value.scene, props.config.options.masking, CoordinateTransformer, globalCoordSystem);
    }

    // Initialize post-processing manager
    postProcessingManager = new CesiumPostProcessingUtils(viewer.value.scene);
    
    // Apply post-processing effects if configured
    if (props.config?.options?.postProcessing) {
      props.config.options.postProcessing.forEach((effect: PostProcessingConfig) => {
        postProcessingManager?.addEffect(effect);
      });
    }

    // Configure clock if provided
    if (props.config?.options?.clock) {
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
      CesiumAdvancedRenderingUtils.configureLighting(viewer.value.scene, props.config.options.lighting);
    }

    if (props.config?.options?.fog) {
      CesiumAdvancedRenderingUtils.configureFog(viewer.value.scene, props.config.options.fog);
    }

    if (props.config?.options?.atmosphere) {
      CesiumAdvancedRenderingUtils.configureAtmosphere(viewer.value.scene, props.config.options.atmosphere);
    }

    if (props.config?.options?.shadows !== undefined) {
      CesiumAdvancedRenderingUtils.enableShadows(viewer.value.scene, props.config.options.shadows);
    }

    // Load 3D Tilesets if configured
    if (props.config?.options?.tilesets && Array.isArray(props.config.options.tilesets)) {
      props.config.options.tilesets.forEach(async (tilesetConfig: Tileset3DConfig & { id?: string }) => {
        try {
          const tileset = Cesium3DTilesUtils.createTileset(tilesetConfig);
          viewer.value?.scene.primitives.add(tileset);
          if (tilesetConfig.id) {
            tilesets.set(tilesetConfig.id, tileset);
          }
        } catch (error) {
          console.error('[CesiumMap] Failed to load 3D Tileset:', error);
        }
      });
    }

    // Load data sources if configured
    if (props.config?.options?.dataSources && Array.isArray(props.config.options.dataSources)) {
      props.config.options.dataSources.forEach(async (dataSourceConfig: DataSourceConfig & { id?: string }) => {
        try {
          // Pass viewer for CZML clock configuration
          const ds = await CesiumDataSourcesUtils.loadDataSource(dataSourceConfig, viewer.value || undefined);
          viewer.value?.dataSources.add(ds);
          if (dataSourceConfig.id) {
            dataSources.set(dataSourceConfig.id, ds);
          }
          setTrackedEntity();
          
          // Apply clustering if configured
          if (props.config?.options?.clustering) {
            CesiumClusteringUtils.enableClustering(ds, props.config.options.clustering);
          }
          
        } catch (error) {
          console.error('[CesiumMap] Failed to load data source:', error);
        }
      });
    }

    // Load I3S providers if configured
    if (props.config?.options?.i3sProviders && Array.isArray(props.config.options.i3sProviders)) {
      props.config.options.i3sProviders.forEach(async (i3sConfig: I3SConfig & { id?: string }) => {
        try {
          const provider = await CesiumI3SUtils.createI3SProvider(i3sConfig);
          viewer.value?.scene.primitives.add(provider);
          if (i3sConfig.id) {
            i3sProviders.set(i3sConfig.id, provider);
          }
        } catch (error) {
          console.error('[CesiumMap] Failed to load I3S provider:', error);
        }
      });
    }

    // Create particle systems if configured
    if (props.config?.options?.particleSystems && Array.isArray(props.config.options.particleSystems)) {
      props.config.options.particleSystems.forEach((particleConfig: ParticleSystemConfig & { id?: string }) => {
        try {
          const particleSystem = CesiumParticleSystemUtils.createParticleSystem(particleConfig);
          viewer.value?.scene.primitives.add(particleSystem);
          if (particleConfig.id) {
            particleSystems.set(particleConfig.id, particleSystem);
          }
        } catch (error) {
          console.error('[CesiumMap] Failed to create particle system:', error);
        }
      });
    }

    // Initialize inspector if configured
    if (props.config?.options?.inspector) {
      inspector = new CesiumInspectorUtils(viewer.value.scene, props.config.options.inspector);
    }

    // Initialize HTML overlay manager
    htmlOverlayManager = new CesiumHTMLOverlayUtils(viewer.value);
    
    // Create HTML overlays if configured
    if (props.config?.options?.htmlOverlays && Array.isArray(props.config.options.htmlOverlays)) {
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
      // Custom geocoder would need to be passed in viewer options during creation
      // This is a limitation of Cesium - geocoder is set during viewer construction
    }

    // Apply terrain clipping planes if configured
    if (props.config?.options?.terrainClippingPlanes && Array.isArray(props.config.options.terrainClippingPlanes)) {
      CesiumAdvancedRenderingUtils.createTerrainClippingPlanes(
        viewer.value.scene,
        props.config.options.terrainClippingPlanes
      );
    }

    // Initialize multi-viewport manager
    multiViewportManager = new CesiumMultiViewportUtils(viewer.value.scene);
    
    // Create viewports if configured
    if (props.config?.options?.viewports && Array.isArray(props.config.options.viewports)) {
      if (multiViewportManager) {
        props.config.options.viewports.forEach((viewportConfig: ViewportConfig & { id?: string }) => {
          try {
            multiViewportManager!.createViewport({
            ...viewportConfig,
              id: viewportConfig.id || `viewport-${Date.now()}`,
            });
          } catch (error) {
            console.error('[CesiumMap] Failed to create viewport:', error);
          }
        });
      }
    }

    // Create custom primitives if configured
    if (props.config?.options?.customPrimitives && Array.isArray(props.config.options.customPrimitives)) {
      props.config.options.customPrimitives.forEach((primitiveConfig: CustomPrimitiveConfig & { id?: string }) => {
        try {
          const primitive = CesiumPrimitiveUtils.createCustomPrimitive(primitiveConfig);
          viewer.value?.scene.primitives.add(primitive);
          if (primitiveConfig.id) {
            primitives.set(primitiveConfig.id, primitive);
          }
        } catch (error) {
          console.error('[CesiumMap] Failed to create custom primitive:', error);
        }
      });
    }

    // Apply imagery adjustments if configured
    if (props.config?.options?.imageryAdjustments && Array.isArray(props.config.options.imageryAdjustments)) {
      props.config.options.imageryAdjustments.forEach((adjustmentConfig: any) => {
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
    
    if (props.config?.options?.entities && Array.isArray(props.config.options.entities)) {
      // Sanitize entities array to prevent DataCloneError
      const { sanitizeEntityArray, sanitizeEntityConfig } = await import('../utils/CesiumDataSanitizer');
      const sanitizedEntities = sanitizeEntityArray(props.config.options.entities);
      
      // Use for...of loop to handle async properly
      for (const entityConfig of sanitizedEntities) {
        try {
          // Sanitize individual entity config before creating
          const sanitizedConfig = sanitizeEntityConfig(entityConfig);
          const entity = await createEntityFromConfig(sanitizedConfig);
          if (entity) {
            // Apply entity clamping if configured
            if (props.config?.options?.entityClamping) {
              CesiumEntityEnhancementUtils.clampEntityToTerrain(entity, props.config.options.entityClamping);
            }

            // Apply entity availability if configured
            if (sanitizedConfig.availability) {
              CesiumEntityEnhancementUtils.setEntityAvailability(entity, sanitizedConfig.availability);
            }

            // Set entity parent if configured
            if (sanitizedConfig.parentId && dataSource) {
              const parent = dataSource.entities.getById(sanitizedConfig.parentId);
              if (parent) {
                CesiumEntityEnhancementUtils.setEntityParent(entity, parent);
              }
            }

            dataSource?.entities.add(entity);
            
            // Add model load event handler for debugging and manual animation setup
            if (entityConfig.type === 'model' && entity.model) {
              // Setup manual animation control if configured
              const manualAnimationConfig = (entityConfig as any).manualAnimation as ManualAnimationConfig | undefined;
              
              // Wait for the model to be ready
              // The entity's primitive property will contain the actual Model instance after loading
              const checkModelReady = () => {
                // @ts-ignore - primitive property may not be in type definitions
                const primitive = (entity as any).primitive;
                if (primitive && primitive instanceof Cesium.Model) {
                  if (manualAnimationConfig?.enabled) {
                    CesiumManualAnimationUtils.setupManualAnimation(
                      entityConfig.id,
                      primitive,
                      manualAnimationConfig
                    ).then((controllers) => {
                      console.log(`[CesiumMap] Manual animation controllers created for ${entityConfig.id}:`, controllers.size);
                    }).catch((error) => {
                      console.error(`[CesiumMap] Failed to setup manual animation for ${entityConfig.id}:`, error);
                    });
                  }
                  return true;
                }
                return false;
              };

              // Try immediately (model might already be loaded)
              if (!checkModelReady()) {
                // If not ready, wait for the model to load
                // @ts-ignore - readyPromise may be available on the entity or model graphics
                const readyPromise = (entity as any).readyPromise || (entity.model as any).readyPromise;
                if (readyPromise) {
                  readyPromise.then(() => {
                    // Model is ready, try again after a short delay to ensure primitive is set
                    setTimeout(() => {
                      if (!checkModelReady()) {
                        console.warn(`[CesiumMap] Model primitive not found for ${entityConfig.id} after ready`);
                      }
                    }, 100);
                  }).catch((error: any) => {
                    console.error('[CesiumMap] Model failed to load:', entityConfig.id, error);
                  });
                } else {
                  // Fallback: check periodically
                  let attempts = 0;
                  const maxAttempts = 50; // 5 seconds max
                  const checkInterval = setInterval(() => {
                    attempts++;
                    if (checkModelReady() || attempts >= maxAttempts) {
                      clearInterval(checkInterval);
                    }
                  }, 100);
                }
              }
            }
          }
        } catch (error) {
          console.error('[CesiumMap] Failed to create entity:', entityConfig.id, error);
        }
      }
    }

    // Create coordinate axes if enabled
    if (props.config?.options?.showCoordinateAxes && viewer.value) {
      try {
        // Get the look-at point (where the camera is looking) as the origin for coordinate axes
        // This ensures the zero point coincides with the look-at point
        const lookAtPoint = CesiumCameraUtils.getCameraLookAtPoint(viewer.value);
        
        if (!lookAtPoint) {
          console.warn('[CesiumMap] Cannot create coordinate axes: unable to determine look-at point');
          // Fallback to initialView if look-at point cannot be determined
          const initialView = props.config?.options?.initialView;
          if (!initialView || initialView.longitude === undefined || initialView.latitude === undefined) {
            console.warn('[CesiumMap] Cannot create coordinate axes: initialView is required as fallback');
            return;
          }
          
          // Use initialView as fallback
          let originLongitude = initialView.longitude;
          let originLatitude = initialView.latitude;
          const originHeight = 0;
          
          const globalCoordSystem = getCoordinateSystem({ longitude: originLongitude, latitude: originLatitude });
          if (globalCoordSystem !== 'WGS84') {
            try {
              const transformed = CoordinateTransformer.transform(
                { longitude: originLongitude, latitude: originLatitude },
                globalCoordSystem as any,
                'WGS84'
              );
              originLongitude = transformed.longitude;
              originLatitude = transformed.latitude;
            } catch (error) {
              console.error('[CesiumMap] Failed to transform initialView coordinates for coordinate axes:', error);
              return;
            }
          }
          
          const axesConfig: CoordinateAxesConfig = {
            enabled: true,
            origin: {
              longitude: originLongitude,
              latitude: originLatitude,
              height: originHeight
            },
            axisLength: 500,
            ...props.config?.options?.coordinateAxes
          };
          
          CesiumCoordinateAxesUtils.createCoordinateAxes(viewer.value, axesConfig);
          return;
        }
        
        // Convert look-at point from Cartesian3 to longitude/latitude
        const cartographic = Cesium.Cartographic.fromCartesian(lookAtPoint);
        const originLongitude = Cesium.Math.toDegrees(cartographic.longitude);
        const originLatitude = Cesium.Math.toDegrees(cartographic.latitude);
        const originHeight = cartographic.height;
        
        // Create coordinate axes with the zero point at the look-at point
        const axesConfig: CoordinateAxesConfig = {
          enabled: true,
          origin: {
            longitude: originLongitude,
            latitude: originLatitude,
            height: originHeight
          },
          axisLength: 500, // 500 meters as specified
          ...props.config?.options?.coordinateAxes
        };
        
        console.log('[CesiumMap] Creating coordinate axes at look-at point:', axesConfig.origin);
        CesiumCoordinateAxesUtils.createCoordinateAxes(viewer.value, axesConfig);
      } catch (error) {
        console.error('[CesiumMap] Failed to create coordinate axes:', error);
      }
    }

    // Add event handlers
    setupEventHandlers();

    // Set up camera look-at mark with a delay to ensure camera is fully positioned
    // The camera positioning happens asynchronously, so we need to wait a bit
    setTimeout(async () => {
      await setupCameraLookAtMark();
    }, 500);

    // Emit ready event
    emit('map-ready', viewer.value);
    // Call prop callback if provided
    if (props.onMapReady) {
      await props.onMapReady(viewer.value);
    }
    setTrackedEntity();
    
  } catch (error) {
    console.error('[CesiumMap] Failed to initialize Cesium viewer:', error);
    // Emit error event
    emit('map-error', error);
    // Call prop callback if provided
    if (props.onMapError) {
      props.onMapError(error);
    }
  }
};

// Create entity from config
const createEntityFromConfig = async (entityConfig: any): Promise<Cesium.Entity | null> => {
  
  if (!Cesium) return null;

  // Helper function to check if terrain is enabled
  const isTerrainEnabled = (): boolean => {
    if (!viewer.value) return false;
    const terrainProvider = viewer.value.terrainProvider;
    if (!terrainProvider) return false;
    // Check if it's not an EllipsoidTerrainProvider (which means real terrain is enabled)
    return !(terrainProvider instanceof Cesium.EllipsoidTerrainProvider);
  };

  // Helper function to get default height reference
  const getDefaultHeightReference = (explicitHeightReference?: string): Cesium.HeightReference => {
    if (explicitHeightReference) {
      return Cesium.HeightReference[explicitHeightReference as keyof typeof Cesium.HeightReference];
    }
    // If terrain is enabled, default to CLAMP_TO_GROUND
    return isTerrainEnabled() 
      ? Cesium.HeightReference.CLAMP_TO_GROUND 
      : Cesium.HeightReference.NONE;
  };

  const entityOptions: any = {
    id: entityConfig.id,
    name: entityConfig.name || entityConfig.id,
    description: entityConfig.description || entityConfig.properties?.description || '',
    properties: entityConfig.properties || {}
  };

  // Get global coordinate system
  const globalCoordSystem = typeof (props.config?.options as any)?.coordinateSystem === 'string' 
    ? (props.config.options as any).coordinateSystem 
    : ((props.config?.options as any)?.coordinateSystem?.input || 'WGS84');

  // Handle animation properties (sampled properties, path animations, etc.)
  let sampledPositionProperty: any = null;
  let sampledRotationProperty: any = null;
  let sampledScaleProperty: any = null;

  // Check for sampled position (time-varying position)
  if (entityConfig.sampledPosition || (entityConfig.position && entityConfig.position.type === 'sampled')) {
    try {
      const { buildSampledPosition } = await import('../utils/CesiumAnimationUtils');
      const sampledConfig = entityConfig.sampledPosition || entityConfig.position;
      sampledPositionProperty = buildSampledPosition(sampledConfig, globalCoordSystem);
      entityOptions.position = sampledPositionProperty;
    } catch (error) {
      console.error('[CesiumMap] Failed to build sampled position:', error);
    }
  }
  // Check for path animation
  else if (entityConfig.path) {
    try {
      const { buildPathAnimation } = await import('../utils/CesiumAnimationUtils');
      const pathResult = buildPathAnimation(entityConfig.path, globalCoordSystem);
      sampledPositionProperty = pathResult.position;
      entityOptions.position = pathResult.position;
      
      // Add path graphics if enabled
      if (pathResult.path) {
        entityOptions.path = pathResult.path;
      }
      
      // Set orientation based on velocity if enabled
      if (pathResult.velocityOrientation) {
        entityOptions.orientation = pathResult.velocityOrientation;
      }
    } catch (error) {
      console.error('[CesiumMap] Failed to build path animation:', error);
    }
  }
  // Static position (existing logic)
  else if (entityConfig.position) {
    // Transform coordinate using global coordinateSystem if needed
    const transformed = transformCoordinate(entityConfig.position);
    const position = Cesium.Cartesian3.fromDegrees(
      transformed.longitude,
      transformed.latitude,
      transformed.height || 0
    );
    entityOptions.position = position;
  } else if (entityConfig.positions && entityConfig.positions.length > 0) {
    // For polygons/polylines, calculate center position (optional, but useful for labels)
    // Transform all positions first, then calculate center
    const transformedPositions = entityConfig.positions.map((pos: any) => transformCoordinate(pos));
    const centerLng = transformedPositions.reduce((sum: number, p: any) => sum + (p.longitude || 0), 0) / transformedPositions.length;
    const centerLat = transformedPositions.reduce((sum: number, p: any) => sum + (p.latitude || 0), 0) / transformedPositions.length;
    const centerHeight = transformedPositions[0]?.height || 0;
    entityOptions.position = Cesium.Cartesian3.fromDegrees(centerLng, centerLat, centerHeight);
  }

  // Handle sampled rotation
  if (entityConfig.sampledRotation || (entityConfig.rotation && entityConfig.rotation.type === 'sampled')) {
    try {
      const { buildSampledRotation } = await import('../utils/CesiumAnimationUtils');
      const sampledConfig = entityConfig.sampledRotation || entityConfig.rotation;
      sampledRotationProperty = buildSampledRotation(sampledConfig);
      entityOptions.orientation = sampledRotationProperty;
    } catch (error) {
      console.error('[CesiumMap] Failed to build sampled rotation:', error);
    }
  }

  // Handle sampled scale
  if (entityConfig.sampledScale || (entityConfig.scale && typeof entityConfig.scale === 'object' && entityConfig.scale.type === 'sampled')) {
    try {
      const { buildSampledScale } = await import('../utils/CesiumAnimationUtils');
      const sampledConfig = entityConfig.sampledScale || entityConfig.scale;
      sampledScaleProperty = buildSampledScale(sampledConfig);
      // Scale will be applied to model/entity after creation
      entityOptions._sampledScale = sampledScaleProperty;
    } catch (error) {
      console.error('[CesiumMap] Failed to build sampled scale:', error);
    }
  }

  // Handle velocity configuration
  if (entityConfig.velocity && sampledPositionProperty) {
    try {
      if (entityConfig.velocity.useForOrientation) {
        entityOptions.orientation = CesiumTimeUtils.createVelocityOrientationProperty(sampledPositionProperty);
      }
      // Velocity vector visualization would be added as a separate entity or polyline
      // This is handled separately if needed
    } catch (error) {
      console.error('[CesiumMap] Failed to build velocity orientation:', error);
    }
  }

  // Handle time-varying material
  if (entityConfig.timeVaryingMaterial) {
    try {
      const { buildTimeVaryingMaterial } = await import('../utils/CesiumAnimationUtils');
      const materialProperty = buildTimeVaryingMaterial(entityConfig.timeVaryingMaterial);
      // Material will be applied in the entity type-specific code below
      entityOptions._timeVaryingMaterial = materialProperty;
      entityOptions._timeVaryingMaterialProperty = entityConfig.timeVaryingMaterial.property;
    } catch (error) {
      console.error('[CesiumMap] Failed to build time-varying material:', error);
    }
  }

  switch (entityConfig.type) {
    case 'point':
      // Determine default height reference based on terrain
      const defaultPointHeightReference = entityConfig.point?.heightReference
        ? Cesium.HeightReference[entityConfig.point.heightReference]
        : (isTerrainEnabled() ? Cesium.HeightReference.CLAMP_TO_GROUND : undefined);

      entityOptions.point = {
        pixelSize: entityConfig.point?.pixelSize || 20,
        color: entityConfig.point?.color ? (Cesium.Color as any)[entityConfig.point.color] || Cesium.Color.RED : Cesium.Color.RED,
        outlineColor: entityConfig.point?.outlineColor ? (Cesium.Color as any)[entityConfig.point.outlineColor] || Cesium.Color.WHITE : Cesium.Color.WHITE,
        outlineWidth: entityConfig.point?.outlineWidth || 3,
        heightReference: defaultPointHeightReference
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
        
        // Determine default clampToGround based on terrain
        const defaultClampToGround = entityConfig.polyline?.clampToGround !== undefined
          ? entityConfig.polyline.clampToGround
          : isTerrainEnabled();

        // Apply time-varying material if configured
        let finalMaterial = material;
        if (entityOptions._timeVaryingMaterial && entityOptions._timeVaryingMaterialProperty === 'color') {
          finalMaterial = entityOptions._timeVaryingMaterial;
        }

        entityOptions.polyline = {
          positions: positions,
          width: entityConfig.polyline?.width || 5,
          material: finalMaterial,
          clampToGround: defaultClampToGround,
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
        // Transform coordinate using global coordinateSystem if needed
        const transformed = transformCoordinate(entityConfig.position);
        const position = Cesium.Cartesian3.fromDegrees(transformed.longitude, transformed.latitude, transformed.height || 0);
        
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
          heightReference: getDefaultHeightReference(entityConfig.heightReference)
        };
      } else {
        console.warn('[CesiumMap] Circle entity missing position or circle config:', entityConfig.id);
      }
      break;

    case 'ellipse':
      if (entityConfig.position && entityConfig.ellipse) {
        // Transform coordinate using global coordinateSystem if needed
        const transformed = transformCoordinate(entityConfig.position);
        const position = Cesium.Cartesian3.fromDegrees(transformed.longitude, transformed.latitude, transformed.height || 0);
        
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
          heightReference: getDefaultHeightReference(entityConfig.heightReference)
        };
      }
      break;

    case 'box':
      if (entityConfig.position && entityConfig.box) {
        // Transform coordinate using global coordinateSystem if needed
        const transformed = transformCoordinate(entityConfig.position);
        const position = Cesium.Cartesian3.fromDegrees(transformed.longitude, transformed.latitude, transformed.height || 0);
        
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
            : Cesium.Color.BLACK,
          heightReference: getDefaultHeightReference(entityConfig.heightReference)
        };
      }
      break;

    case 'cylinder':
      if (entityConfig.position && entityConfig.cylinder) {
        // Transform coordinate using global coordinateSystem if needed
        const transformed = transformCoordinate(entityConfig.position);
        const position = Cesium.Cartesian3.fromDegrees(transformed.longitude, transformed.latitude, transformed.height || 0);
        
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
            : Cesium.Color.BLACK,
          heightReference: getDefaultHeightReference(entityConfig.heightReference)
        };
      }
      break;

    case 'corridor':
      if (entityConfig.positions && Array.isArray(entityConfig.positions)) {
        
        // Transform all positions using global coordinateSystem if needed
        const transformedPositions = entityConfig.positions.map((pos: any) => {
          const transformed = transformCoordinate(pos);
          return Cesium.Cartesian3.fromDegrees(transformed.longitude, transformed.latitude, transformed.height || 0);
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
          heightReference: getDefaultHeightReference(entityConfig.heightReference)
        };
      }
      break;

    case 'wall':
      if (entityConfig.positions && Array.isArray(entityConfig.positions)) {
        
        // Transform all positions using global coordinateSystem if needed
        const transformedPositions = entityConfig.positions.map((pos: any) => {
          const transformed = transformCoordinate(pos);
          return Cesium.Cartesian3.fromDegrees(transformed.longitude, transformed.latitude, transformed.height || 0);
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
        // Transform coordinate using global coordinateSystem if needed
        const transformed = transformCoordinate(entityConfig.position);
        const position = Cesium.Cartesian3.fromDegrees(transformed.longitude, transformed.latitude, transformed.height || 0);
        
        const coordinates = entityConfig.rectangle.coordinates || {
          west: transformed.longitude - 0.01,
          south: transformed.latitude - 0.01,
          east: transformed.longitude + 0.01,
          north: transformed.latitude + 0.01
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
          heightReference: getDefaultHeightReference(entityConfig.heightReference)
        };
      }
      break;

    case 'label':
      if (entityConfig.position) {
        // Transform coordinate using global coordinateSystem if needed
        const transformed = transformCoordinate(entityConfig.position);
        const position = Cesium.Cartesian3.fromDegrees(transformed.longitude, transformed.latitude, transformed.height || 0);
        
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
        // Transform coordinate using global coordinateSystem if needed
        const transformed = transformCoordinate(entityConfig.position);
        const position = Cesium.Cartesian3.fromDegrees(transformed.longitude, transformed.latitude, transformed.height || 0);
        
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
        
        // Transform all positions using global coordinateSystem if needed
        const transformedPositions = entityConfig.positions.map((pos: any) => {
          const transformed = transformCoordinate(pos);
          return Cesium.Cartesian3.fromDegrees(transformed.longitude, transformed.latitude, transformed.height || 0);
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
        
        // Transform all positions using global coordinateSystem if needed
        const transformedPositions = entityConfig.positions.map((pos: any) => {
          const transformed = transformCoordinate(pos);
          return { longitude: transformed.longitude, latitude: transformed.latitude, height: transformed.height || 0 };
        });
        
        // Check if we should use Three.js renderer
        const useThreeJS = geometryRenderer?.shouldUseThreeJS('polygon', entityConfig) || false;

        if (useThreeJS && geometryRenderer) {
          // Use Three.js for complex polygons
          try {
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
        
        // Apply time-varying material if configured
        let finalPolygonMaterial: Cesium.Color | Cesium.Property = polygonColor;
        if (entityOptions._timeVaryingMaterial && entityOptions._timeVaryingMaterialProperty === 'color') {
          finalPolygonMaterial = entityOptions._timeVaryingMaterial;
        }
        
        // Following Cesium Sandcastle patterns for polygon entity creation
        entityOptions.polygon = {
          hierarchy: hierarchy,
          material: finalPolygonMaterial,
          outline: entityConfig.style?.outline !== undefined ? entityConfig.style.outline : true,
          outlineColor: entityConfig.style?.outlineColor 
            ? Cesium.Color.fromCssColorString(entityConfig.style.outlineColor)
            : Cesium.Color.BLACK,
          height: entityConfig.height || 0,
          extrudedHeight: entityConfig.extrudedHeight,
          perPositionHeight: entityConfig.perPositionHeight || false,
          heightReference: getDefaultHeightReference(entityConfig.heightReference)
        };
      } else {
        console.warn('[CesiumMap] Polygon entity missing positions:', entityConfig.id);
      }
      break;

    case 'model':
      if (entityConfig.modelUrl) {
        // Use hybrid model loader for all formats
        if (modelLoader) {
          // Load model asynchronously - this will be handled by the async wrapper
          // For now, we'll create a placeholder and load it asynchronously
          const extension = entityConfig.modelUrl.split('.').pop()?.toLowerCase();
          const cesiumFormats = ['gltf', 'glb'];
          
          if (extension && cesiumFormats.includes(extension)) {
            // Use Cesium's native model loading
            entityOptions.model = {
              uri: entityConfig.modelUrl,
              scale: sampledScaleProperty || (typeof entityConfig.scale === 'number' ? entityConfig.scale : 1.0),
              minimumPixelSize: 64,
              maximumScale: 20000
            };
          } else {
            // For Three.js formats, we need to load asynchronously
            // Create a placeholder point first, then replace with model
            entityOptions.point = {
              pixelSize: 10,
              color: Cesium.Color.YELLOW,
              outlineColor: Cesium.Color.WHITE,
              outlineWidth: 2
            };
            
            // Load model asynchronously
            // Note: Don't pass geographic position (longitude/latitude/height) to Three.js loader
            // Geographic position is only used when creating the Cesium primitive
            console.log('[CesiumMap] Loading model from URL:', entityConfig.modelUrl);
            modelLoader.loadModel(entityConfig.modelUrl, {
              scale: entityConfig.scale || 1.0,
              // position: entityConfig.position, // Geographic position not applicable to Three.js local space
              rotation: entityConfig.rotation,
              ...(props.config?.options as any)?.modelLoader?.threejsOptions
            }).then((modelResult) => {
              console.log('[CesiumMap] Model load result:', modelResult);
              if (modelResult.success && modelResult.model) {
                // Check if we should use real-time Three.js rendering or billboard
                const useRealTimeRendering = (props.config?.options as any)?.modelLoader?.useRealTimeRendering !== false;
                
                if (useRealTimeRendering && threeJSIntegrator) {
                  // Use real-time Three.js rendering with camera synchronization
                  try {
                    console.log('[CesiumMap] Model rendering path: realtime', {
                      id: entityConfig.id,
                      scale: entityConfig.scale || 1.0
                    });
                    // Transform coordinate using global coordinateSystem if needed
                    const position = entityConfig.position || { longitude: 0, latitude: 0, height: 0 };
                    const transformedPosition = transformCoordinate({
                      longitude: position.longitude,
                      latitude: position.latitude,
                      height: position.height ?? 0
                    }) as { longitude: number; latitude: number; height: number };
                    
                    // Get animation configuration from entity config or model type settings
                    const animationConfig = entityConfig.modelTypeSettings?.animation || {};
                    const animationsEnabled = animationConfig.enabled !== false; // Default to true for GLTF/GLB
                    
                    threeJSIntegrator.addModel(entityConfig.id, {
                      model: modelResult.model,
                      position: transformedPosition,
                      scale: entityConfig.scale || 1.0,
                      rotation: entityConfig.rotation,
                      showBoundingBox: entityConfig.showBoundingBox || false,
                      animations: modelResult.animations, // Pass extracted animations
                      animationConfig: animationsEnabled ? {
                        enabled: true,
                        loop: animationConfig.loop !== false,
                        timeScale: animationConfig.speed || 1.0,
                        clipIndex: 0 // Play first animation by default
                      } : { enabled: false }
                    });
                    
                    // Remove the placeholder point
                    if (dataSource) {
                      const entity = dataSource.entities.getById(entityConfig.id);
                      if (entity) {
                        entity.point = undefined;
                        console.log('[CesiumMap] Model loaded successfully with real-time Three.js rendering');
                      }
                    }
                  } catch (error) {
                    console.error('[CesiumMap] Failed to add model to Three.js integrator:', error);
                    // Fallback to billboard approach
                    fallbackToBillboard();
                  }
                } else {
                  // Use billboard approach (render to texture)
                  fallbackToBillboard();
                }
                
                function fallbackToBillboard() {
                console.log('[CesiumMap] Model rendering path: billboard', {
                  id: entityConfig.id,
                  scale: entityConfig.scale || 1.0,
                  useRealTimeRendering,
                  hasThreeJSIntegrator: Boolean(threeJSIntegrator)
                });
                // Convert Three.js model to Cesium primitive
                // Pass the user scale for billboard display size
                const cesiumPrimitive = modelLoader!.createCesiumPrimitiveFromThreeJS(
                  modelResult.model,
                  Cesium,
                  entityConfig.position || { longitude: 0, latitude: 0, height: 0 },
                  { scale: entityConfig.scale || 1.0 }
                );
                
                // Find and update the entity
                if (dataSource) {
                  const entity = dataSource.entities.getById(entityConfig.id);
                  if (entity) {
                    // Remove the placeholder point
                    entity.point = undefined;
                    // Add the model as a billboard or entity
                    if (cesiumPrimitive instanceof Cesium.Entity) {
                      // Copy properties from the primitive to the existing entity
                      if (cesiumPrimitive.billboard) {
                        entity.billboard = cesiumPrimitive.billboard;
                        console.log('[CesiumMap] Model loaded successfully as billboard');
                      } else if (cesiumPrimitive.point) {
                        entity.point = cesiumPrimitive.point;
                        console.log('[CesiumMap] Model loaded successfully as point');
                      }
                    }
                  } else {
                    console.warn('[CesiumMap] Entity not found after model load:', entityConfig.id);
                    }
                  }
                }
              } else {
                console.error('[CesiumMap] Failed to load model:', modelResult.error);
              }
            }).catch((error) => {
              console.error('[CesiumMap] Error loading model:', error);
            });
          }
        } else {
          console.warn('[CesiumMap] Model loader not available');
          entityOptions.point = {
            pixelSize: 15,
            color: Cesium.Color.ORANGE,
            outlineColor: Cesium.Color.WHITE,
            outlineWidth: 2
          };
        }
      } else {
        console.warn('[CesiumMap] Model entity missing modelUrl:', entityConfig);
      }
      break;

    default:
      console.warn('[CesiumMap] Unknown entity type:', entityConfig.type);
      return null;
  }

  const entity = new Cesium.Entity(entityOptions);
  return entity;
};

/**
 * Helper function to pick an entity at a given screen position
 * Works for both Cesium-rendered models and Three.js rendered models
 * @param position - Screen position (Cesium.Cartesian2)
 * @returns The picked entity or null
 */
const pickEntity = async (position: Cesium.Cartesian2): Promise<Cesium.Entity | null> => {
  if (!viewer.value) return null;

  // First, try Cesium's native picking (works for Cesium-rendered models like GLTF/GLB)
  const pickedObject = viewer.value.scene.pick(position);
  if (Cesium.defined(pickedObject) && pickedObject.id) {
    // Skip mask entities - they should not intercept clicks
    const entity = pickedObject.id;
    if (entity && entity.name && (entity.name === 'inverse-mask' || entity.name === 'inverse-mask-test')) {
      // Mask entity was picked, try to pick something behind it or return null
      const pickedObjects = viewer.value.scene.drillPick(position);
      if (pickedObjects && pickedObjects.length > 0) {
        for (const obj of pickedObjects) {
          if (obj && obj.id) {
            const e = obj.id;
            if (!e.name || (e.name !== 'inverse-mask' && e.name !== 'inverse-mask-test')) {
              return e;
            }
          }
        }
      }
      return null; // Only mask was picked, don't trigger entity click
    }
    return entity;
  }

  // Try drill picking to find entities that might be occluded
  const pickedObjects = viewer.value.scene.drillPick(position);
  if (pickedObjects && pickedObjects.length > 0) {
    // Filter out mask entities
    for (const obj of pickedObjects) {
      if (obj && obj.id) {
        const entity = obj.id;
        if (!entity.name || (entity.name !== 'inverse-mask' && entity.name !== 'inverse-mask-test')) {
          return entity;
        }
      }
    }
  }

  // Try Three.js raycasting for Three.js rendered models
  if (threeJSIntegrator) {
    try {
      const THREE = await import('three');
      const threeScene = threeJSIntegrator.getScene();
      const threeCamera = threeJSIntegrator.getCamera();
      const threeRenderer = threeJSIntegrator.getRenderer();

      if (threeScene && threeCamera && threeRenderer && viewer.value) {
        // Convert screen coordinates to normalized device coordinates
        const canvas = viewer.value.scene.canvas;
        const mouse = new THREE.Vector2();

        const screenX = position.x;
        const screenY = position.y;

        // Normalize to [-1, 1] range for Three.js
        mouse.x = (screenX / canvas.width) * 2 - 1;
        mouse.y = -(screenY / canvas.height) * 2 + 1;

        // Clamp to valid range
        mouse.x = Math.max(-1, Math.min(1, mouse.x));
        mouse.y = Math.max(-1, Math.min(1, mouse.y));

        // Perform raycasting
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouse, threeCamera);
        raycaster.params.Points = { threshold: 0.1 };
        raycaster.params.Line = { threshold: 0.1 };

        const intersects = raycaster.intersectObjects(threeScene.children, true);

        // If no intersections, try with offset rays
        let finalIntersects = intersects;
        if (intersects.length === 0) {
          const offsetMouse = mouse.clone();
          const offsets = [
            { x: 0.01, y: 0 },
            { x: -0.01, y: 0 },
            { x: 0, y: 0.01 },
            { x: 0, y: -0.01 }
          ];

          for (const offset of offsets) {
            offsetMouse.set(mouse.x + offset.x, mouse.y + offset.y);
            raycaster.setFromCamera(offsetMouse, threeCamera);
            const offsetIntersects = raycaster.intersectObjects(threeScene.children, true);
            if (offsetIntersects.length > 0) {
              finalIntersects = offsetIntersects;
              break;
            }
          }
        }

        // Find clicked object
        let modelId: string | null = null;
        let clickedObject: THREE.Object3D | null = null;

        if (finalIntersects.length > 0) {
          finalIntersects.sort((a, b) => a.distance - b.distance);
          clickedObject = finalIntersects[0].object;
        } else {
          // Try bounding box/sphere intersection
          const ray = raycaster.ray;
          let closestDistance = Infinity;
          let closestObject: THREE.Object3D | null = null;

          const checkObject = (obj: THREE.Object3D) => {
            if (!obj.visible) return;

            if (obj.parent) {
              obj.updateMatrixWorld(true);
            }

            if (obj instanceof THREE.Mesh || obj instanceof THREE.Group || obj instanceof THREE.Object3D) {
              const box = new THREE.Box3().setFromObject(obj);
              if (box.isEmpty() === false) {
                const intersectionPoint = new THREE.Vector3();
                const intersection = ray.intersectBox(box, intersectionPoint);
                if (intersection) {
                  const distance = ray.origin.distanceTo(intersectionPoint);
                  if (distance < closestDistance) {
                    closestDistance = distance;
                    closestObject = obj;
                  }
                }
              }

              const sphere = new THREE.Sphere();
              box.getBoundingSphere(sphere);
              const sphereIntersection = ray.intersectSphere(sphere, new THREE.Vector3());
              if (sphereIntersection) {
                const distance = ray.origin.distanceTo(sphereIntersection);
                if (distance < closestDistance) {
                  closestDistance = distance;
                  closestObject = obj;
                }
              }
            }

            obj.children.forEach(child => checkObject(child));
          };

          threeScene.children.forEach(child => checkObject(child));

          if (closestObject) {
            clickedObject = closestObject;
          }
        }

        // Find the model ID from the clicked object
        if (clickedObject) {
          let obj: THREE.Object3D | null = clickedObject;
          let depth = 0;
          const maxDepth = 10;

          while (obj && !modelId && depth < maxDepth) {
            if (obj.userData && obj.userData.modelId) {
              modelId = obj.userData.modelId;
              break;
            }
            obj = obj.parent as THREE.Object3D | null;
            depth++;
          }

          if (modelId) {
            // Find the entity by ID from dataSource
            let foundEntity = null;

            if (dataSource) {
              foundEntity = dataSource.entities.getById(modelId);
            }

            if (!foundEntity && dataSources && dataSources.size > 0) {
              for (const [, ds] of dataSources.entries()) {
                foundEntity = ds.entities.getById(modelId);
                if (foundEntity) {
                  break;
                }
              }
            }

            if (foundEntity) {
              return foundEntity;
            }
          }
        }
      }
    } catch (error) {
      console.error('[CesiumMap] Error during Three.js raycasting:', error);
    }
  }

  return null;
};

// Track the currently hovered entity for mouseenter/mouseleave events
let hoveredEntity: Cesium.Entity | null = null;

// Set up event handlers
const setupEventHandlers = () => {
  if (!viewer.value) return;

  // Clean up existing handler if any
  if (eventHandler) {
    eventHandler.destroy();
    eventHandler = null;
  }

  eventHandler = new Cesium.ScreenSpaceEventHandler(viewer.value.scene.canvas);
  const handler = eventHandler;

  // Handle left click
  handler.setInputAction(async (movement: any) => {
    const entity = await pickEntity(movement.position);
    if (entity) {
      console.log('[CesiumMap] Entity clicked:', entity.id || entity);
      emit('entity-selected', entity);
      // Call prop callback if provided
      if (props.onEntitySelected) {
        props.onEntitySelected(entity);
      }
    } else {
      const cartesian = viewer.value?.camera.pickEllipsoid(
        movement.position,
        viewer.value.scene.globe.ellipsoid
      );
      if (cartesian) {
        const cartographic = Cesium.Cartographic.fromCartesian(cartesian);
        const lng = Cesium.Math.toDegrees(cartographic.longitude);
        const lat = Cesium.Math.toDegrees(cartographic.latitude);
        if (isPointInsideMaskVisibleArea(lng, lat)) {
          emit('map-click', { lng, lat, position: cartesian });
          // Call prop callback if provided
          if (props.onMapClick) {
            props.onMapClick({ lng, lat, position: cartesian });
          }
        } else {
          console.log('[CesiumMap] Map click ignored because it is outside the mask hole');
        }
      }
    }
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

  // Handle right click
  handler.setInputAction(async (movement: any) => {
    const entity = await pickEntity(movement.position);
    if (entity) {
      console.log('[CesiumMap] Entity right-clicked:', entity.id || entity);
      emit('entity-rightclick', {
        entity,
        position: movement.position,
        button: 2
      });
    }
  }, Cesium.ScreenSpaceEventType.RIGHT_CLICK);

  // Handle double click
  handler.setInputAction(async (movement: any) => {
    const entity = await pickEntity(movement.position);
    if (entity) {
      console.log('[CesiumMap] Entity double-clicked:', entity.id || entity);
      emit('entity-doubleclick', {
        entity,
        position: movement.position
      });
    }
  }, Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);

  // Handle mouse move (for hover and mousemove events)
  handler.setInputAction(async (movement: any) => {
    const entity = await pickEntity(movement.endPosition);
    
    // Emit mousemove event if entity is found
    if (entity) {
      emit('entity-mousemove', {
        entity,
        position: movement.endPosition
      });
    }

    // Handle mouseenter/mouseleave events
    if (entity !== hoveredEntity) {
      // Mouse leave previous entity
      if (hoveredEntity) {
        emit('entity-mouseleave', {
          entity: hoveredEntity,
          position: movement.endPosition
        });
      }

      // Mouse enter new entity
      if (entity) {
        emit('entity-mouseenter', {
          entity,
          position: movement.endPosition
        });
      }

      hoveredEntity = entity;
    }

    // Emit hover event (alias for mousemove when entity is present)
    if (entity) {
      emit('entity-hover', {
        entity,
        position: movement.endPosition
      });
    }
  }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);

  // Handle mouse wheel
  handler.setInputAction(async (movement: any) => {
    const entity = await pickEntity(movement.position);
    if (entity) {
      emit('entity-wheel', {
        entity,
        position: movement.position,
        delta: movement.delta
      });
    }
  }, Cesium.ScreenSpaceEventType.WHEEL);
};

/**
 * Set up camera look-at mark to show the current camera look-at point
 * The marker updates its position to always point to where the camera is looking
 */
const setupCameraLookAtMark = async () => {
  if (!viewer.value || !dataSource) return;
  
  // Check if look-at marker is enabled (default to false if not specified)
  if (props.config?.options?.showLookAtMarker !== true) {
    return;
  }
  
  // Don't create if already exists
  if (cameraLookAtMark) {
    return;
  }

  // Get the initial look-at point
  // Retry a few times in case camera is still positioning
  let initialLookAtPoint: Cesium.Cartesian3 | null = null;
  let retries = 0;
  const maxRetries = 5;
  
  while (!initialLookAtPoint && retries < maxRetries) {
    initialLookAtPoint = CesiumCameraUtils.getCameraLookAtPoint(viewer.value);
    if (!initialLookAtPoint && retries < maxRetries - 1) {
      // Wait a bit before retrying
      await new Promise(resolve => setTimeout(resolve, 100));
      retries++;
    } else {
      break;
    }
  }
  
  if (!initialLookAtPoint) {
    console.warn('[CesiumMap] Cannot create look-at marker: unable to determine initial look-at point after retries');
    return;
  }

  // Create the mark entity
  cameraLookAtMark = dataSource.entities.add({
    id: 'camera-look-at-mark',
    name: 'Look-At Point',
    position: initialLookAtPoint, // Initial position, will be updated
    point: {
      pixelSize: 10, // Smaller marker
      color: Cesium.Color.CYAN,
      outlineColor: Cesium.Color.WHITE,
      outlineWidth: 2,
      heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      disableDepthTestDistance: Number.POSITIVE_INFINITY // Always visible
    },
    label: {
      text: 'Look-At Point',
      show: false // Hide label for cleaner look
    }
  });

  // Update function to refresh the mark position to current camera look-at point
  const updateLookAtMark = () => {
    if (!viewer.value || !cameraLookAtMark) return;

    const lookAtPoint = CesiumCameraUtils.getCameraLookAtPoint(viewer.value);
    if (lookAtPoint) {
      // position needs to be PositionProperty, wrap in ConstantPositionProperty
      cameraLookAtMark.position = new Cesium.ConstantPositionProperty(lookAtPoint) as any;
      cameraLookAtMark.show = new Cesium.ConstantProperty(true) as any;
    } else {
      cameraLookAtMark.show = false;
    }
  };

  // Listen to camera changes and update the mark position
  cameraChangedListener = viewer.value.camera.changed.addEventListener(() => {
    updateLookAtMark();
  });

  // Initial update
  updateLookAtMark();
  
  console.log('[CesiumMap] Look-at marker created and will update with camera movement');
};

// Update entities when data changes
const updateEntities = async (data: any) => {
  if (!viewer.value || !dataSource) return;

  // Clear existing entities
  await dataSource.entities.removeAll();

  // Sanitize data to prevent DataCloneError when Cesium uses workers
  const { sanitizeCesiumData, sanitizeEntityConfig } = await import('../utils/CesiumDataSanitizer');
  const sanitizedData = sanitizeCesiumData(data);

  // Add new entities
  if (Array.isArray(sanitizedData)) {
    sanitizedData.forEach((item: any) => {
      try {
        // Sanitize item before creating entity
        const sanitizedItem = sanitizeEntityConfig(item);
        const entity = new Cesium.Entity({
          id: sanitizedItem.id || Cesium.createGuid(),
          name: sanitizedItem.name,
          position: Cesium.Cartesian3.fromDegrees(
            sanitizedItem.lng || sanitizedItem.longitude || 0,
            sanitizedItem.lat || sanitizedItem.latitude || 0,
            sanitizedItem.height || sanitizedItem.altitude || 0
          ),
          point: {
            pixelSize: 10,
            color: Cesium.Color.RED,
            outlineColor: Cesium.Color.WHITE,
            outlineWidth: 2,
          },
          label: {
            text: sanitizedItem.name || '',
            font: '14px sans-serif',
            fillColor: Cesium.Color.WHITE,
            outlineColor: Cesium.Color.BLACK,
            outlineWidth: 2,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
            pixelOffset: new Cesium.Cartesian2(0, -9),
          },
          // Only include properties if they exist and are serializable
          ...(sanitizedItem.properties ? sanitizedItem.properties : {}),
        });

        dataSource?.entities.add(entity);
      } catch (error) {
        console.error('[CesiumMap] Failed to create entity from data:', error, item);
      }
    });
  }
};

// Debounce function for camera updates
let cameraUpdateTimeout: ReturnType<typeof setTimeout> | null = null;
const debounceCameraUpdate = (callback: () => void, delay: number = 300) => {
  if (cameraUpdateTimeout) {
    clearTimeout(cameraUpdateTimeout);
  }
  cameraUpdateTimeout = setTimeout(callback, delay);
};

// Watch for config changes with debouncing
watch(
  () => props.config,
  (newConfig) => {
    if (!viewer.value || !newConfig?.options?.camera?.position) return;
    
    const { position, heading = 0, pitch = -30, roll = 0, range } = newConfig.options.camera;
    
    // Validate position
    if (typeof position.lng !== 'number' || typeof position.lat !== 'number' || typeof position.height !== 'number') {
      return;
    }
    
    // Debounce camera updates to prevent rapid successive calls
    debounceCameraUpdate(() => {
      if (!viewer.value) return;
      
      try {
        // Get the target point (where we want the camera to look at)
        const targetPoint = {
          lng: position.lng,
          lat: position.lat,
          height: position.height
        };
        
        // Get the height from initialView to preserve it for the camera
        const initialView = newConfig?.options?.initialView;
        const preserveHeight = initialView?.height !== undefined ? initialView.height : position.height;
        
        // Use setCameraToLookAtTarget if range is provided (for target-based positioning)
        // This ensures the look-at point matches the target point
        if (typeof range === 'number' && range > 0) {
          CesiumCameraUtils.setCameraToLookAtTarget(
            viewer.value,
            targetPoint,
            {
              heading: heading,
              pitch: pitch,
              range: range,
              roll: roll
            },
            preserveHeight
          );
        } else {
          // Use simple positioning when no range is specified
          CesiumCameraUtils.setCameraPositionSimple(
            viewer.value,
            {
              lng: position.lng,
              lat: position.lat,
              height: position.height
            },
            {
              heading: heading,
              pitch: pitch,
              roll: roll
            }
          );
        }
      } catch (error) {
        console.error('[CesiumMap] Error updating camera position:', error);
      }
    }, 300);
  },
  { deep: true, immediate: false }
);

const destroyViewer = () => {
  // Clear any pending camera updates
  if (cameraUpdateTimeout) {
    clearTimeout(cameraUpdateTimeout);
    cameraUpdateTimeout = null;
  }
  
  // Remove camera look-at mark listener
  if (cameraChangedListener) {
    cameraChangedListener();
    cameraChangedListener = null;
  }
  
  // Remove camera look-at mark entity
  if (cameraLookAtMark && dataSource) {
    dataSource.entities.remove(cameraLookAtMark);
    cameraLookAtMark = null;
  }
  
  // Remove initial view marker
  if (initialViewMarker && viewer.value) {
    viewer.value.entities.remove(initialViewMarker);
    initialViewMarker = null;
  }
  
  // Clean up event handler
  if (eventHandler) {
    eventHandler.destroy();
    eventHandler = null;
  }
  
  // Reset hovered entity
  hoveredEntity = null;
  
  if (viewer.value) {
    // Remove masking (pass cesium and viewer for background masking cleanup)
    removeMasking(Cesium, viewer.value, viewer.value.scene);
    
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

    // Cleanup manual animations
    // Remove all manual animation controllers for all entities
    if (dataSource) {
      dataSource.entities.values.forEach((entity) => {
        if (entity.id) {
          CesiumManualAnimationUtils.removeModelAnimations(entity.id);
        }
      });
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
  if (modelLoader) {
    modelLoader.dispose();
    modelLoader = null;
  }
  if (threeJSIntegrator) {
    threeJSIntegrator.dispose();
    threeJSIntegrator = null;
  }
};

// Watch for masking configuration changes
watch(() => props.config?.options?.masking, (newMasking, oldMasking) => {
  if (!viewer.value) return;
  
  // Get global coordinateSystem
  const globalCoordSystem = typeof (props.config?.options as any)?.coordinateSystem === 'string' 
    ? (props.config.options as any).coordinateSystem
    : ((props.config?.options as any)?.coordinateSystem?.input || 'WGS84');
  
  if (newMasking?.enabled) {
    // CoordinateTransformer is a static utility, pass the class itself
    // Pass viewer and globalCoordinateSystem for background masking support
    updateMasking(Cesium, viewer.value, viewer.value.scene, newMasking, CoordinateTransformer, globalCoordSystem);
  } else if (oldMasking?.enabled) {
    // Pass cesium and viewer for background masking cleanup
    removeMasking(Cesium, viewer.value, viewer.value.scene);
  }
}, { deep: true });

// Watch for initial view marker visibility changes
watch(() => props.config?.options?.showInitialViewMarker, (show) => {
  if (!viewer.value) return;
  
  if (initialViewMarker) {
    initialViewMarker.show = show === true;
  } else if (show === true && props.config?.options?.camera?.position) {
    // Create marker if it doesn't exist and should be shown
    const position = props.config.options.camera.position;
    const testMarkerPosition = Cesium.Cartesian3.fromDegrees(
      position.lng,
      position.lat,
      position.height
    );
    
    initialViewMarker = viewer.value.entities.add({
      id: 'test-marker-initial-view',
      name: 'Initial View Point',
      position: testMarkerPosition,
      point: {
        pixelSize: 20,
        color: Cesium.Color.YELLOW,
        outlineColor: Cesium.Color.RED,
        outlineWidth: 3,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND
      },
      label: {
        text: 'Initial View',
        show: false
      }
    });
  }
});

// Watch for look-at marker visibility changes
watch(() => props.config?.options?.showLookAtMarker, async (show) => {
  if (!viewer.value || !dataSource) return;
  
  if (cameraLookAtMark) {
    // Update visibility of existing marker
    cameraLookAtMark.show = show === true;
  } else if (show === true) {
    // Create marker if it doesn't exist and should be shown
    await setupCameraLookAtMark();
  }
});

watch(() => (props.config?.options as any)?.trackedEntityId, () => {
  setTrackedEntity();
});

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
    // Pass viewer for CZML clock configuration
    const ds = await CesiumDataSourcesUtils.loadDataSource(config, viewer.value);
    viewer.value.dataSources.add(ds);
    if (config.id) {
      dataSources.set(config.id, ds);
    }
    setTrackedEntity();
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

  return {
    viewer,
    initViewer,
    destroyViewer,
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
  };
}
