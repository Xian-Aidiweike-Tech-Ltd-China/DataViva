<template>
  <div ref="containerRef" class="plugin-renderer" :class="{ 'allow-pointer-events': allowPointerEvents }">
    <div v-if="loading" class="plugin-loading">
      <div class="spinner"></div>
      <p>Loading plugin...</p>
    </div>
    <div v-if="error" class="plugin-error">
      <p>⚠️ {{ error }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue';
import { pluginRegistry } from '@/core/plugin-system/registry';
import { eventBus } from '@/core/event-bus';

const props = defineProps<{
  pluginId: string;
  config?: any;
  dataBinding?: any;
  theme?: any;
  allowPointerEvents?: boolean; // New prop to control pointer events
}>();

const emit = defineEmits<{
  (e: 'plugin-event', event: any): void;
}>();

const containerRef = ref<HTMLElement | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);
let pluginInstance: any = null;

const initializePlugin = async () => {
  if (!containerRef.value) {
    console.warn(`[PluginRenderer] Container not ready for plugin: ${props.pluginId}`);
    return;
  }

  // Wait for container to have dimensions
  if (containerRef.value.clientWidth === 0 || containerRef.value.clientHeight === 0) {
    console.log(`[PluginRenderer] Container has no dimensions, waiting...`);
    await new Promise<void>((resolve) => {
      const checkDimensions = () => {
        if (containerRef.value && containerRef.value.clientWidth > 0 && containerRef.value.clientHeight > 0) {
          resolve();
        } else {
          setTimeout(checkDimensions, 10);
        }
      };
      checkDimensions();
    });
  }

  try {
    loading.value = true;
    error.value = null;

    console.log(`[PluginRenderer] Creating fresh plugin instance: ${props.pluginId}`);

    // Create a fresh plugin instance instead of using cached one
    let PluginClass;
    try {
      if (props.pluginId === 'echarts') {
        PluginClass = (await import('@/plugins/visualization/echarts-plugin/src/index')).default;
      } else if (props.pluginId === 'table') {
        PluginClass = (await import('@/plugins/visualization/table-plugin/src/index')).default;
      } else if (props.pluginId === 'panel') {
        PluginClass = (await import('@/plugins/visualization/panel-plugin/src/index')).default;
      } else if (props.pluginId === 'gis-plugin') {
        PluginClass = (await import('@/plugins/visualization/gis-plugin/src/index')).default;
      } else {
        throw new Error(`Unknown plugin type: ${props.pluginId}`);
      }

      pluginInstance = new PluginClass();
      console.log(`[PluginRenderer] Created fresh instance of ${props.pluginId}`);
    } catch (err) {
      console.error(`[PluginRenderer] Failed to import plugin class for ${props.pluginId}:`, err);
      throw new Error(`Failed to load plugin class: ${props.pluginId}`);
    }

    // Initialize plugin with fresh context
    const context = {
      eventBus,
      logger: {
        info: (...args: any[]) => console.log(`[${props.pluginId}]`, ...args),
        warn: (...args: any[]) => console.warn(`[${props.pluginId}]`, ...args),
        error: (...args: any[]) => console.error(`[${props.pluginId}]`, ...args),
        debug: (...args: any[]) => console.debug(`[${props.pluginId}]`, ...args)
      },
      config: props.config || {},
      theme: props.theme
    };

    console.log(`[PluginRenderer] Initializing plugin context for: ${props.pluginId}`);
    await pluginInstance.initialize(context, props.config);

    // Render the plugin
    if (pluginInstance.render && containerRef.value) {
      console.log(`[PluginRenderer] Rendering plugin: ${props.pluginId}`);
      await pluginInstance.render(props.config || {}, containerRef.value);
      console.log(`[PluginRenderer] Plugin rendered successfully: ${props.pluginId}`);
    } else {
      console.warn(`[PluginRenderer] Plugin ${props.pluginId} has no render method`);
    }

    loading.value = false;
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to load plugin';
    console.error(`[PluginRenderer] Error initializing plugin ${props.pluginId}:`, err);
    loading.value = false;
  }
};

// Watch for config changes
watch(() => props.config, async (newConfig) => {
  if (pluginInstance && pluginInstance.update) {
    try {
      await pluginInstance.update(newConfig);
    } catch (err) {
      console.error(`Error updating plugin ${props.pluginId}:`, err);
    }
  }
}, { deep: true });

// Handle window resize
const handleResize = () => {
  if (pluginInstance && pluginInstance.resize) {
    pluginInstance.resize();
  }
};

onMounted(async () => {
  console.log(`[PluginRenderer] Mounting plugin: ${props.pluginId} with key: ${props.pluginId}-${Date.now()}`);
  // Small delay to ensure DOM is fully ready
  await new Promise(resolve => setTimeout(resolve, 50));
  await initializePlugin();
  window.addEventListener('resize', handleResize);
});

onUnmounted(() => {
  console.log(`[PluginRenderer] Unmounting plugin: ${props.pluginId}`);
  window.removeEventListener('resize', handleResize);
  
  // Cleanup plugin if needed
  if (pluginInstance && pluginInstance.destroy) {
    console.log(`[PluginRenderer] Destroying plugin instance: ${props.pluginId}`);
    pluginInstance.destroy();
    pluginInstance = null; // Clear the reference
  }
});
</script>

<style scoped>
.plugin-renderer {
  width: 100%;
  height: 100%;
  position: relative;
  display: flex;
  flex-direction: column;
}

.plugin-renderer.allow-pointer-events {
  pointer-events: none; /* Allow events to pass through */
}

.plugin-renderer.allow-pointer-events * {
  pointer-events: none; /* Ensure all child elements also allow events to pass through */
}

/* When allowPointerEvents is false, allow plugin to receive events normally */
.plugin-renderer:not(.allow-pointer-events) {
  pointer-events: auto;
}

.plugin-renderer:not(.allow-pointer-events) * {
  pointer-events: auto;
}

.plugin-loading,
.plugin-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 2rem;
  text-align: center;
}

.plugin-loading {
  color: var(--color-text-secondary);
}

.plugin-error {
  color: var(--color-error);
  background-color: rgba(245, 101, 101, 0.1);
  border-radius: 4px;
}

.spinner {
  width: 32px;
  height: 32px;
  border: 3px solid var(--color-border);
  border-top: 3px solid var(--color-primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 1rem;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
</style>
