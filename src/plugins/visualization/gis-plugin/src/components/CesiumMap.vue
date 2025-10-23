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

// Debug Cesium import
console.log('[CesiumMap] Cesium imported:', !!Cesium);
console.log('[CesiumMap] Cesium.Viewer:', !!Cesium?.Viewer);
console.log('[CesiumMap] Cesium.createWorldTerrainAsync:', !!Cesium?.createWorldTerrainAsync);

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

// Initialize Cesium viewer
const initViewer = () => {
  console.log('[CesiumMap] initViewer called');
  console.log('[CesiumMap] Container element:', cesiumContainer.value);
  console.log('[CesiumMap] Container dimensions:', cesiumContainer.value?.clientWidth, 'x', cesiumContainer.value?.clientHeight);
  
  if (!cesiumContainer.value) {
    console.warn('[CesiumMap] Container not ready');
    return;
  }

  try {
    console.log('[CesiumMap] Initializing Cesium viewer...');
    console.log('[CesiumMap] Cesium object available:', !!Cesium);
    console.log('[CesiumMap] Cesium.Viewer available:', !!Cesium.Viewer);
    
    // Set Cesium Ion access token if provided
    if (props.config?.options?.accessToken) {
      Cesium.Ion.defaultAccessToken = props.config.options.accessToken;
      console.log('[CesiumMap] Cesium Ion access token set');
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
      console.log('[CesiumMap] Using provided terrain provider');
    } else {
      // Use simple ellipsoid terrain for now to avoid async issues
      console.log('[CesiumMap] Using ellipsoid terrain provider');
      options.terrainProvider = new Cesium.EllipsoidTerrainProvider();
    }

    // Add imagery provider if specified, otherwise use Cesium default
    if (props.config?.options?.imageryProvider) {
      options.imageryProvider = props.config.options.imageryProvider;
      console.log('[CesiumMap] Using provided imagery provider');
    } else {
      console.log('[CesiumMap] Using Cesium default imagery provider');
    }

    console.log('[CesiumMap] Final options:', options);
    console.log('[CesiumMap] Creating Cesium Viewer...');
    
    // Create the Cesium Viewer
    try {
      viewer.value = new Cesium.Viewer(cesiumContainer.value, options);
      console.log('[CesiumMap] Cesium viewer created successfully');
      console.log('[CesiumMap] Viewer object:', viewer.value);
      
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
          // Use lookAt for precise camera positioning with heading, pitch, and range
          const bellTowerPosition = Cesium.Cartesian3.fromDegrees(position.lng, position.lat, position.height);
          const heading = props.config?.options?.camera?.heading || 0;
          const pitch = props.config?.options?.camera?.pitch || -45;
          const range = props.config?.options?.camera?.range || 1500;
          
          viewer.value.camera.lookAt(
            bellTowerPosition, // Target position
            new Cesium.HeadingPitchRange(
              Cesium.Math.toRadians(heading),    // Heading from config
              Cesium.Math.toRadians(pitch),      // Pitch from config
              range                              // Range from config
            )
          );
          
          console.log('[CesiumMap] Camera positioned using lookAt');
          console.log('[CesiumMap] Target position:', bellTowerPosition);
          console.log('[CesiumMap] Current camera position:', viewer.value.camera.position);
          
          // Add a simple test marker to verify coordinates
          viewer.value.entities.add({
            id: 'test-bell-tower',
            position: Cesium.Cartesian3.fromDegrees(108.942633, 34.261083, 0),
            point: {
              pixelSize: 20,
              color: Cesium.Color.YELLOW,
              outlineColor: Cesium.Color.BLACK,
              outlineWidth: 2,
              heightReference: Cesium.HeightReference.CLAMP_TO_GROUND
            },
            label: {
              text: 'Xi\'an Bell Tower',
              font: '14pt sans-serif',
              pixelOffset: new Cesium.Cartesian2(0, -40),
              fillColor: Cesium.Color.WHITE,
              outlineColor: Cesium.Color.BLACK,
              outlineWidth: 2,
              style: Cesium.LabelStyle.FILL_AND_OUTLINE
            }
          });
          
          console.log('[CesiumMap] Added test marker at Bell Tower coordinates');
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


    // Emit map-ready event
    console.log('[CesiumMap] Emitting map-ready event');
    emit('map-ready', viewer.value);
    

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

    // Add entities from config
    if (props.config?.options?.entities && Array.isArray(props.config.options.entities)) {
      console.log('[CesiumMap] Adding entities from config:', props.config.options.entities);
      props.config.options.entities.forEach((entityConfig: any) => {
        try {
          const entity = createEntityFromConfig(entityConfig);
          if (entity) {
            dataSource?.entities.add(entity);
            console.log('[CesiumMap] Added entity:', entityConfig.id, 'Position:', entity.position);
            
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

    // Final camera positioning after everything is loaded
    if (props.config?.options?.camera?.position && viewer.value) {
      const { position } = props.config.options.camera;
      console.log('[CesiumMap] Final camera positioning to Bell Tower:', position);
      console.log('[CesiumMap] Final position details - lng:', position.lng, 'lat:', position.lat, 'height:', position.height);
      
      // Validate coordinates
      if (typeof position.lng !== 'number' || typeof position.lat !== 'number' || typeof position.height !== 'number') {
        console.error('[CesiumMap] Final positioning - Invalid coordinate types:', {
          lng: typeof position.lng, 
          lat: typeof position.lat, 
          height: typeof position.height
        });
        return;
      }
      
      if (isNaN(position.lng) || isNaN(position.lat) || isNaN(position.height)) {
        console.error('[CesiumMap] Final positioning - NaN coordinates detected:', {
          lng: position.lng, 
          lat: position.lat, 
          height: position.height
        });
        return;
      }
      
      // Validate coordinate ranges
      if (position.lng < -180 || position.lng > 180 || position.lat < -90 || position.lat > 90) {
        console.error('[CesiumMap] Final positioning - Coordinates out of valid range:', {
          lng: position.lng, 
          lat: position.lat
        });
        return;
      }
      
      const destination = Cesium.Cartesian3.fromDegrees(position.lng, position.lat, position.height);
      console.log('[CesiumMap] Final camera destination:', destination);
      console.log('[CesiumMap] Final destination x:', destination.x, 'y:', destination.y, 'z:', destination.z);
      
      // Validate destination
      if (isNaN(destination.x) || isNaN(destination.y) || isNaN(destination.z)) {
        console.error('[CesiumMap] Final positioning - Invalid destination coordinates:', destination);
        return;
      }
      
      try {
        // Use lookAt for precise final camera positioning
        const bellTowerPosition = Cesium.Cartesian3.fromDegrees(position.lng, position.lat, position.height);
        const heading = props.config?.options?.camera?.heading || 0;
        const pitch = props.config?.options?.camera?.pitch || -45;
        const range = props.config?.options?.camera?.range || 1500;
        
        viewer.value.camera.lookAt(
          bellTowerPosition, // Target position
          new Cesium.HeadingPitchRange(
            Cesium.Math.toRadians(heading),    // Heading from config
            Cesium.Math.toRadians(pitch),      // Pitch from config
            range                              // Range from config
          )
        );
        
        console.log('[CesiumMap] Final camera position set using lookAt');
        console.log('[CesiumMap] Final target position:', bellTowerPosition);
        console.log('[CesiumMap] Final current camera position:', viewer.value.camera.position);
      } catch (error) {
        console.error('[CesiumMap] Final positioning - Error setting camera position:', error);
      }
    }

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
  if (!Cesium) return null;

  // Use coordinates directly (WGS84 for Xi'an Bell Tower)
  let { longitude, latitude, height } = entityConfig.position;
  const coordinateSystem = entityConfig.position.coordinateSystem || 'WGS84';
  
  console.log(`[CesiumMap] Creating entity ${entityConfig.id} at coordinates:`, { longitude, latitude, height, coordinateSystem });
  
  // For Bell Tower marker, use exact WGS84 coordinates
  if (entityConfig.id === 'bell-tower-marker') {
    longitude = 108.942633;
    latitude = 34.261083;
    console.log(`[CesiumMap] BELL TOWER MARKER: Using exact WGS84 coordinates: ${longitude}, ${latitude}`);
  } else {
    // Apply coordinate transformation for other entities if needed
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
  }
  
  console.log(`[CesiumMap] FINAL entity coordinates for ${entityConfig.id}:`, { longitude, latitude, height });

  const position = Cesium.Cartesian3.fromDegrees(
    longitude,
    latitude,
    height || 0
  );

  const entityOptions: any = {
    id: entityConfig.id,
    position: position,
    properties: entityConfig.properties || {}
  };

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
          material: entityConfig.material?.color ? 
            Cesium.Color.fromCssColorString(entityConfig.material.color) : 
            Cesium.Color.BLUE.withAlpha(0.5),
          outline: true,
          outlineColor: Cesium.Color.BLACK
        };
      }
      break;

    case 'model':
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

  return new Cesium.Entity(entityOptions);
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
        viewer.value.camera.flyTo({
          destination: destination,
          orientation: {
            heading: Cesium.Math.toRadians(heading),
            pitch: Cesium.Math.toRadians(pitch),
            roll: Cesium.Math.toRadians(roll),
          },
          duration: 0 // Instant
        });
        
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
    viewer.value.destroy();
    viewer.value = null;
  }
  dataSource = null;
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

defineExpose({
  viewer: () => viewer.value,
  flyTo,
  addEntity,
  removeEntity,
  updateEntities,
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

