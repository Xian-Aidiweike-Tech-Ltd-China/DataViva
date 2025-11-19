7<template>
  <div ref="cesiumContainer" class="cesium-container">
    <div v-if="!viewer" class="cesium-loading">
      Loading Cesium Map...
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import 'cesium/Build/Cesium/Widgets/widgets.css';
import { useCesiumMapController } from '../composables/useCesiumMapController';
import type { CesiumMapProps, CesiumMapEmits } from '../types/CesiumMapComponent';

const props = defineProps<CesiumMapProps>();
const emit = defineEmits<CesiumMapEmits>();

const cesiumContainer = ref<HTMLElement | null>(null);
const controller = useCesiumMapController(props, emit);
const viewer = controller.viewer;

onMounted(() => {
  setTimeout(() => {
    controller.initViewer(cesiumContainer.value);
  }, 100);
});

onUnmounted(() => {
  controller.destroyViewer();
});

defineExpose({
  viewer: () => viewer.value,
  flyTo: controller.flyTo,
  addEntity: controller.addEntity,
  removeEntity: controller.removeEntity,
  updateEntities: controller.updateEntities,
  addTileset: controller.addTileset,
  removeTileset: controller.removeTileset,
  addDataSource: controller.addDataSource,
  removeDataSource: controller.removeDataSource,
  addPostProcessingEffect: controller.addPostProcessingEffect,
  removePostProcessingEffect: controller.removePostProcessingEffect,
  setPostProcessingEnabled: controller.setPostProcessingEnabled,
  addI3SProvider: controller.addI3SProvider,
  removeI3SProvider: controller.removeI3SProvider,
  addParticleSystem: controller.addParticleSystem,
  removeParticleSystem: controller.removeParticleSystem,
  addHTMLOverlay: controller.addHTMLOverlay,
  removeHTMLOverlay: controller.removeHTMLOverlay,
  enableInspector: controller.enableInspector,
  disableInspector: controller.disableInspector,
  flyToPath: controller.flyToPath,
  transitionScene: controller.transitionScene,
  addViewport: controller.addViewport,
  removeViewport: controller.removeViewport,
  addPrimitive: controller.addPrimitive,
  removePrimitive: controller.removePrimitive,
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

