<template>
  <div ref="cesiumContainer" class="cesium-container"></div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue';
import * as Cesium from 'cesium';
import 'cesium/Build/Cesium/Widgets/widgets.css';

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

const emit = defineEmits(['map-ready', 'entity-selected', 'map-click']);

const cesiumContainer = ref<HTMLElement | null>(null);
let viewer: Cesium.Viewer | null = null;
let dataSource: Cesium.CustomDataSource | null = null;

// Initialize Cesium viewer
const initViewer = () => {
  if (!cesiumContainer.value) return;

  // Configure default options
  const options = {
    terrainProvider: Cesium.createWorldTerrain(),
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

  // Create the Cesium Viewer
  viewer = new Cesium.Viewer(cesiumContainer.value, options);

  // Disable default event handlers if needed
  viewer.cesiumWidget.creditContainer.style.display = 'none';
  viewer.scene.screenSpaceCameraController.enableCollisionDetection = false;

  // Set up camera
  if (props.config?.options?.camera) {
    const { position, heading = 0, pitch = -Cesium.Math.PI_OVER_TWO, roll = 0 } = props.config.options.camera;
    if (position) {
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(position.lng, position.lat, position.height),
        orientation: {
          heading: Cesium.Math.toRadians(heading),
          pitch: Cesium.Math.toRadians(pitch),
          roll: Cesium.Math.toRadians(roll),
        },
      });
    }
  }

  // Add terrain
  if (props.config?.options?.terrain) {
    const { url, requestVertexNormals = true, requestWaterMask = true } = props.config.options.terrain;
    viewer.terrainProvider = new Cesium.CesiumTerrainProvider({
      url,
      requestVertexNormals,
      requestWaterMask,
    });
  }

  // Add data source for dynamic entities
  dataSource = new Cesium.CustomDataSource('custom-data');
  viewer.dataSources.add(dataSource);

  // Add event handlers
  setupEventHandlers();

  // Emit ready event
  emit('map-ready', viewer);
};

// Set up event handlers
const setupEventHandlers = () => {
  if (!viewer) return;

  // Handle entity selection
  const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
  handler.setInputAction((movement: any) => {
    const pickedObject = viewer?.scene.pick(movement.position);
    if (Cesium.defined(pickedObject) && pickedObject.id) {
      emit('entity-selected', pickedObject.id);
    } else {
      const cartesian = viewer?.camera.pickEllipsoid(
        movement.position,
        viewer.scene.globe.ellipsoid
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
  if (!viewer || !dataSource) return;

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
    if (viewer && newConfig?.options?.camera) {
      const { position, heading, pitch, roll } = newConfig.options.camera;
      if (position) {
        viewer.camera.flyTo({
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
  initViewer();
});

// Cleanup on unmount
onUnmounted(() => {
  if (viewer) {
    viewer.destroy();
    viewer = null;
  }
  dataSource = null;
});

// Expose methods to parent component
const flyTo = (options: any) => {
  if (viewer) {
    viewer.camera.flyTo(options);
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
  viewer: () => viewer,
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
}

:deep(.cesium-viewer) {
  width: 100%;
  height: 100%;
}

:deep(.cesium-viewer-bottom) {
  display: none;
}
</style>
