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
    if ((props.config?.options as any)?.accessToken) {
      Cesium.Ion.defaultAccessToken = (props.config.options as any).accessToken;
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

    // Add terrain provider if specified
    if (props.config?.options?.terrainProvider) {
      options.terrainProvider = props.config.options.terrainProvider;
      console.log('[CesiumMap] Using provided terrain provider');
    } else {
      // Use simple ellipsoid terrain for now to avoid async issues
      console.log('[CesiumMap] Using ellipsoid terrain provider');
      options.terrainProvider = new Cesium.EllipsoidTerrainProvider();
    }

    console.log('[CesiumMap] Final options:', options);
    console.log('[CesiumMap] Creating Cesium Viewer...');
    
    // Create the Cesium Viewer
    viewer.value = new Cesium.Viewer(cesiumContainer.value, options);
    console.log('[CesiumMap] Cesium viewer created successfully');
    console.log('[CesiumMap] Viewer object:', viewer.value);
    
    // Clear the loading state by setting viewer to a truthy value
    // This will hide the "Loading Cesium Map..." message

    // Disable default event handlers if needed
    (viewer.value.cesiumWidget.creditContainer as HTMLElement).style.display = 'none';
    viewer.value.scene.screenSpaceCameraController.enableCollisionDetection = false;
    
    // Configure scene for better texture loading
    viewer.value.scene.globe.enableLighting = true;
    viewer.value.scene.globe.dynamicAtmosphereLighting = true;
    viewer.value.scene.globe.atmosphereLightIntensity = 10.0;

    // Set up camera
    if (props.config?.options?.camera) {
      const { position, heading = 0, pitch = -Cesium.Math.PI_OVER_TWO, roll = 0 } = props.config.options.camera;
      if (position) {
        console.log('[CesiumMap] Setting camera position:', position);
        viewer.value.camera.flyTo({
          destination: Cesium.Cartesian3.fromDegrees(position.lng, position.lat, position.height),
          orientation: {
            heading: Cesium.Math.toRadians(heading),
            pitch: Cesium.Math.toRadians(pitch),
            roll: Cesium.Math.toRadians(roll),
          },
        });
      }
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
        url: url as any,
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
              // Use the model's readyPromise instead of ModelGraphics
              const modelPromise = entity.model.uri ? Cesium.Model.fromGltfAsync({
                url: entity.model.uri.getValue(),
                scale: entity.model.scale?.getValue() || 1.0
              }) : Promise.resolve(null);
              
              modelPromise.then((model: any) => {
                console.log('[CesiumMap] Model loaded successfully:', entityConfig.id);
                console.log('[CesiumMap] Model bounding sphere:', model?.boundingSphere);
                console.log('[CesiumMap] Model position:', entity.position);
                
                // Log texture information for GLTF models
                if (entityConfig.modelUrl.endsWith('.gltf') && model) {
                  console.log('[CesiumMap] GLTF model loaded:', model);
                  console.log('[CesiumMap] Model materials:', model.materials);
                  console.log('[CesiumMap] Model textures:', model.textures);
                  
                  // Check if textures are loaded
                  if (model.textures && model.textures.length > 0) {
                    console.log('[CesiumMap] Textures found:', model.textures.length);
                    model.textures.forEach((texture: any, index: number) => {
                      console.log(`[CesiumMap] Texture ${index}:`, texture);
                    });
                  } else {
                    console.warn('[CesiumMap] No textures found in model');
                  }
                }
                
                // Also check for GLB models
                if (entityConfig.modelUrl.endsWith('.glb') && model) {
                  console.log('[CesiumMap] GLB model loaded:', model);
                  console.log('[CesiumMap] GLB model materials:', model.materials);
                  console.log('[CesiumMap] GLB model textures:', model.textures);
                }
              }).catch((error: any) => {
                console.error('[CesiumMap] Model failed to load:', entityConfig.id, error);
                console.error('[CesiumMap] Error details:', error);
              });
              
              // Add a timeout to check model state after 5 seconds
              setTimeout(() => {
                if (entity.model) {
                  console.log('[CesiumMap] Model state after 5s:', entity.model);
                  console.log('[CesiumMap] Model show:', entity.model.show);
                }
              }, 5000);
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
  if (!Cesium) return null;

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
        pixelSize: 20,
        color: Cesium.Color.RED,
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 3
      };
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
        
        // Handle GLTF models with proper base URL for textures
        const modelOptions: any = {
          uri: entityConfig.modelUrl,
          scale: entityConfig.scale || 1.0,
          minimumPixelSize: 64,
          maximumScale: 20000
        };
        
        // For GLTF files, we need to set the base path for texture loading
        if (entityConfig.modelUrl.endsWith('.gltf')) {
          const baseUrl = entityConfig.modelUrl.substring(0, entityConfig.modelUrl.lastIndexOf('/'));
          modelOptions.basePath = baseUrl;
          // Also set allowPicking to false to avoid issues with texture loading
          modelOptions.allowPicking = false;
          console.log('[CesiumMap] GLTF model base path:', baseUrl);
        }
        
        entityOptions.model = modelOptions;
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
      const { position, heading, pitch, roll } = newConfig.options.camera;
      if (position) {
        viewer.value.camera.flyTo({
          destination: Cesium.Cartesian3.fromDegrees(
            position.lng,
            position.lat,
            position.height
          ),
          orientation: {
            heading: heading ? Cesium.Math.toRadians(heading) : undefined,
            pitch: pitch ? Cesium.Math.toRadians(pitch) : undefined,
            roll: roll ? Cesium.Math.toRadians(roll) : undefined,
          },
        });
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
