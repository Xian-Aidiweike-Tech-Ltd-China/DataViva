<template>
  <div ref="containerRef" class="plugin-renderer">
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

  try {
    loading.value = true;
    error.value = null;

    console.log(`[PluginRenderer] Initializing plugin: ${props.pluginId}`);

    // Get the plugin instance from registry
    pluginInstance = pluginRegistry.getPlugin(props.pluginId);
    
    if (!pluginInstance) {
      // Log available plugins for debugging
      const allManifests = pluginRegistry.getAllManifests();
      console.error(`[PluginRenderer] Plugin "${props.pluginId}" not found in registry`);
      console.error(`[PluginRenderer] Available plugins:`, allManifests.map(m => m.id));
      throw new Error(`Plugin "${props.pluginId}" not found in registry. Available: ${allManifests.map(m => m.id).join(', ')}`);
    }

    console.log(`[PluginRenderer] Plugin found: ${pluginInstance.name}`);

    // Initialize plugin if not already initialized
    if (!pluginInstance.context) {
      const context = {
        eventBus,
        logger: {
          info: (...args: any[]) => console.log(`[${props.pluginId}]`, ...args),
          warn: (...args: any[]) => console.warn(`[${props.pluginId}]`, ...args),
          error: (...args: any[]) => console.error(`[${props.pluginId}]`, ...args),
          debug: (...args: any[]) => console.debug(`[${props.pluginId}]`, ...args)
        },
        config: props.config || {}
      };
      
      console.log(`[PluginRenderer] Initializing plugin context for: ${props.pluginId}`);
      await pluginInstance.initialize(context, props.config);
    }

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
  await initializePlugin();
  window.addEventListener('resize', handleResize);
});

onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
  
  // Cleanup plugin if needed
  if (pluginInstance && pluginInstance.destroy) {
    pluginInstance.destroy();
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
