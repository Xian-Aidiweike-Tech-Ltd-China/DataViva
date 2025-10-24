<template>
  <div ref="containerRef" class="plugin-renderer" :class="{ 'allow-pointer-events': allowPointerEvents }">
    <div v-if="isLoading" class="plugin-loading">
      <div class="spinner"></div>
      <p>Loading plugin...</p>
    </div>
    <div v-if="hasError" class="plugin-error">
      <p>⚠️ {{ hasError }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, computed } from 'vue';
import { pluginRegistry } from '@/core/plugin-system/registry';
import { eventBus } from '@/core/event-bus';
import { pluginRegistry as dynamicPluginRegistry } from '@/config/plugin-registry';
import { pluginLoader } from '@/core/plugin-system/plugin-loader';
import { usePluginCache } from '@/composables/usePluginCache';
import { dataSourceManager } from '@/core/data-sources/DataSourceManager';
import type { DataSourceConfig } from '@/types/dashboard';
import type { UnifiedDataSet } from '@/types/data-protocol';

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
const { get: getCachedPlugin, set: setCachedPlugin } = usePluginCache();

// Data source handling
const dataSourceConfig = computed((): DataSourceConfig | null => {
  const config = props.config?.dataSource || null;
  return config as DataSourceConfig | null;
});

// Data source state
let dataSourceData = ref<UnifiedDataSet | null>(null);
let dataSourceLoading = ref(false);
let dataSourceError = ref<string | null>(null);

// Combined data for the plugin
const pluginData = computed(() => {
  if (dataSourceConfig.value) {
    return dataSourceData.value;
  }
  return props.dataBinding;
});

// Combined loading state
const isLoading = computed(() => {
  return loading.value || (dataSourceConfig.value ? dataSourceLoading.value : false);
});

// Combined error state
const hasError = computed(() => {
  return error.value || (dataSourceConfig.value ? dataSourceError.value : null);
});

const initializePlugin = async () => {
  if (!containerRef.value) {
    console.warn(`[PluginRenderer] Container not ready for plugin: ${props.pluginId}`);
    return;
  }

  // Wait for container to have dimensions
  if (containerRef.value.clientWidth === 0 || containerRef.value.clientHeight === 0) {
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

    // Check if we have a cached instance
    const cachedPlugin = getCachedPlugin(props.pluginId, props.config);
    if (cachedPlugin && cachedPlugin.instance) {
      pluginInstance = cachedPlugin.instance;
      
      // Update the container reference
      if (cachedPlugin.container && cachedPlugin.container !== containerRef.value) {
        // Move the plugin content to the new container
        if (cachedPlugin.container.children.length > 0) {
          while (cachedPlugin.container.children.length > 0) {
            containerRef.value.appendChild(cachedPlugin.container.children[0]);
          }
        }
      }
      
      // Update the cached container reference
      cachedPlugin.container = containerRef.value;
      
      // Update plugin with new config if it has changed
      if (pluginInstance.update && props.config) {
        await pluginInstance.update(pluginData.value, props.config);
      }
      
      loading.value = false;
      return;
    }

    // Get plugin configuration from dynamic registry
    const pluginConfig = dynamicPluginRegistry.getPlugin(props.pluginId);
    
    if (!pluginConfig) {
      console.error(`❌ [PluginRenderer] Plugin not found in registry: ${props.pluginId}`);
      throw new Error(`Plugin not found in registry: ${props.pluginId}`);
    }

    // Load plugin class using the plugin loader
    const PluginClass = await pluginLoader.loadPlugin(props.pluginId);
    
    if (!PluginClass) {
      console.error(`❌ [PluginRenderer] Failed to load plugin class: ${props.pluginId}`);
      throw new Error(`Failed to load plugin class: ${props.pluginId}`);
    }

    // Create plugin instance
    pluginInstance = new PluginClass();
    await pluginInstance.initialize(props.config);

    // Cache the plugin instance
    setCachedPlugin(props.pluginId, props.config, pluginInstance, containerRef.value);

    // Render the plugin
    if (pluginInstance.render && containerRef.value) {
      
      // Validate container is a proper DOM element
      if (!(containerRef.value instanceof HTMLElement)) {
        throw new Error(`Container is not a valid HTMLElement: ${typeof containerRef.value}`);
      }
      
      await pluginInstance.render(containerRef.value, pluginData.value, props.config);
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
      await pluginInstance.update(pluginData.value, newConfig);
    } catch (err) {
      console.error(`Error updating plugin ${props.pluginId}:`, err);
    }
  }
}, { deep: true });

// Watch for data changes
watch(() => pluginData.value, async (newData) => {
  console.log(`[PluginRenderer] Data changed for ${props.pluginId}:`, newData);
  if (pluginInstance && pluginInstance.update) {
    try {
      console.log(`[PluginRenderer] Calling update on ${props.pluginId} with data:`, newData);
      await pluginInstance.update(newData, props.config);
    } catch (err) {
      console.error(`Error updating plugin ${props.pluginId} with new data:`, err);
    }
  }
}, { deep: true });

// Watch for container size changes with immediate execution
watch(() => containerRef.value?.offsetWidth, (newWidth, oldWidth) => {
  if (newWidth !== oldWidth && pluginInstance && pluginInstance.resize) {
    // Force immediate resize
    setTimeout(() => pluginInstance.resize(), 0);
  }
}, { immediate: true });

watch(() => containerRef.value?.offsetHeight, (newHeight, oldHeight) => {
  if (newHeight !== oldHeight && pluginInstance && pluginInstance.resize) {
    // Force immediate resize
    setTimeout(() => pluginInstance.resize(), 0);
  }
}, { immediate: true });

// Handle window resize with immediate execution
const handleResize = () => {
  if (pluginInstance && pluginInstance.resize) {
    // Force immediate resize without debouncing for window resize
    pluginInstance.resize();
    
    // Also force a second resize after a short delay to ensure it takes effect
    setTimeout(() => {
      if (pluginInstance && pluginInstance.resize) {
        pluginInstance.resize();
      }
    }, 50);
  }
};

// ResizeObserver for container size changes
let resizeObserver: ResizeObserver | null = null;
let mutationObserver: MutationObserver | null = null;

// Listen for resize events from GridLayout
const handleGridResize = (data: any) => {
  if (pluginInstance && pluginInstance.resize) {
    pluginInstance.resize();
  }
};

onMounted(async () => {
  // Initialize data source if configured
  if (dataSourceConfig.value) {
    console.log(`[PluginRenderer] Initializing data source for ${props.pluginId}:`, dataSourceConfig.value);
    
    try {
      // Set up event listener for data updates
      const handleDataUpdate = (event: any) => {
        console.log(`[PluginRenderer] Received data update event for ${event.pluginId}, looking for ${dataSourceConfig.value?.id}`);
        if (event.pluginId === dataSourceConfig.value?.id) {
          console.log(`[PluginRenderer] Data update matched! Updating data for ${props.pluginId}`);
          dataSourceData.value = event.data;
          dataSourceLoading.value = false;
          dataSourceError.value = null;
        }
      };
      
      // Listen for data updates via event system
      eventBus.onTyped('data:updated', handleDataUpdate);
      
      // Global event listener for debugging (temporary)
      const globalHandler = (event: any) => {
        console.log(`[Global] Data update event received:`, {
          pluginId: event.pluginId,
          source: event.source,
          correlationId: event.correlationId,
          dataKeys: event.data ? Object.keys(event.data) : 'no data'
        });
      };
      eventBus.onTyped('data:updated', globalHandler);
      
      // Store global handler for cleanup
      (window as any).__globalDataHandlers = (window as any).__globalDataHandlers || new Set();
      (window as any).__globalDataHandlers.add(globalHandler);
      
      // Store the handler for cleanup
      (window as any).__pluginDataHandlers = (window as any).__pluginDataHandlers || new Map();
      (window as any).__pluginDataHandlers.set(props.pluginId, handleDataUpdate);
      
      // Fetch initial data
      console.log(`[PluginRenderer] Fetching data for ${props.pluginId} with config:`, dataSourceConfig.value);
      dataSourceLoading.value = true;
      const unifiedData = await dataSourceManager.fetchData(dataSourceConfig.value);
      console.log(`[PluginRenderer] Fetched unified data for ${props.pluginId}:`, unifiedData);
      
      dataSourceData.value = unifiedData;
      dataSourceLoading.value = false;
      
    } catch (err) {
      console.error(`[PluginRenderer] Failed to initialize data source:`, err);
      dataSourceError.value = err instanceof Error ? err.message : 'Unknown error';
      dataSourceLoading.value = false;
    }
  } else {
  }

  // Listen for grid resize events
  eventBus.on(`plugin:${props.pluginId}:resize`, handleGridResize);
  
  // Listen for global resize events
  eventBus.on('global:resize', handleResize);

  // Small delay to ensure DOM is fully ready
  await new Promise(resolve => setTimeout(resolve, 50));
  await initializePlugin();
  
  // Add window resize listener
  window.addEventListener('resize', handleResize);
  
  // Add custom force-resize event listener
  if (containerRef.value) {
    containerRef.value.addEventListener('force-resize', handleResize);
  }
  
  // Add ResizeObserver for container size changes
  if (containerRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        
        // Debounce resize calls to improve performance
        if (resizeTimeout) {
          clearTimeout(resizeTimeout);
        }
        resizeTimeout = window.setTimeout(() => {
          if (pluginInstance && pluginInstance.resize) {
            pluginInstance.resize();
          }
        }, 100);
      }
    });
    resizeObserver.observe(containerRef.value);
  }
  
  // Add MutationObserver to detect style changes
  if (containerRef.value && typeof MutationObserver !== 'undefined') {
    mutationObserver = new MutationObserver((mutations) => {
      // Check if any mutation affects the size
      const hasSizeChange = mutations.some(mutation => 
        mutation.type === 'attributes' && 
        (mutation.attributeName === 'style' || mutation.attributeName === 'class')
      );
      
      if (hasSizeChange) {
        // Debounce the resize call
        if (resizeTimeout) {
          clearTimeout(resizeTimeout);
        }
        resizeTimeout = window.setTimeout(() => {
          if (pluginInstance && pluginInstance.resize) {
            pluginInstance.resize();
          }
        }, 100);
      }
    });
    
    mutationObserver.observe(containerRef.value, {
      attributes: true,
      attributeFilter: ['style', 'class']
    });
  }
});

let resizeTimeout: number | null = null;

onUnmounted(() => {

  // Remove data update event listener
  const handlers = (window as any).__pluginDataHandlers;
  if (handlers && handlers.has(props.pluginId)) {
    const handleDataUpdate = handlers.get(props.pluginId);
    eventBus.offTyped('data:updated', handleDataUpdate);
    handlers.delete(props.pluginId);
  }
  
  // Remove global handlers
  const globalHandlers = (window as any).__globalDataHandlers;
  if (globalHandlers) {
    globalHandlers.forEach((handler: any) => {
      eventBus.offTyped('data:updated', handler);
    });
    globalHandlers.clear();
  }

  // Remove grid resize event listener
  eventBus.off(`plugin:${props.pluginId}:resize`, handleGridResize);
  
  // Remove global resize event listener
  eventBus.off('global:resize', handleResize);

  window.removeEventListener('resize', handleResize);
  
  // Remove custom force-resize event listener
  if (containerRef.value) {
    containerRef.value.removeEventListener('force-resize', handleResize);
  }
  
  // Cleanup ResizeObserver
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
  
  // Cleanup MutationObserver
  if (mutationObserver) {
    mutationObserver.disconnect();
    mutationObserver = null;
  }
  
  // Clear resize timeout
  if (resizeTimeout) {
    clearTimeout(resizeTimeout);
    resizeTimeout = null;
  }
  
  // Cleanup data source
  if (dataSourceConfig.value && dataUpdateCallback) {
    try {
      // Handle async cleanup without await in onUnmounted
      dataSourceManager.removeDataUpdateCallback(dataSourceConfig.value, dataUpdateCallback)
        .then(() => dataSourceManager.cleanup(dataSourceConfig.value))
        .catch(err => console.error(`[PluginRenderer] Error cleaning up data source:`, err));
    } catch (err) {
      console.error(`[PluginRenderer] Error cleaning up data source:`, err);
    }
    dataUpdateCallback = null;
  }
  
  // Don't destroy cached instances - they should persist across page switches
  // Only clear the local reference
  pluginInstance = null;
});
</script>

<style scoped>
.plugin-renderer {
  width: 100%;
  height: 100%;
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 0; /* Ensure no minimum height override */
  min-width: 0; /* Ensure no minimum width override */
  overflow: hidden; /* Prevent content from overflowing */
  box-sizing: border-box; /* Include padding and border in sizing */
  flex: 1; /* Take all available space in flex container */
}

/* Ensure chart containers have explicit height */
.plugin-renderer .echarts-container {
  width: 100% !important;
  height: 100% !important;
  min-height: 200px; /* Minimum height for charts */
}

/* When allowPointerEvents is true, allow plugin to receive events normally */
.plugin-renderer.allow-pointer-events {
  pointer-events: auto;
}

.plugin-renderer.allow-pointer-events * {
  pointer-events: auto;
}

/* When allowPointerEvents is false, allow events to pass through to background */
.plugin-renderer:not(.allow-pointer-events) {
  pointer-events: none;
}

.plugin-renderer:not(.allow-pointer-events) * {
  pointer-events: none;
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
  background-color: var(--color-error-background);
}

.spinner {
  margin-bottom: 1rem;
  width: 32px;
  height: 32px;
  border: 4px solid var(--color-border);
  border-top: 4px solid var(--color-primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
</style>
