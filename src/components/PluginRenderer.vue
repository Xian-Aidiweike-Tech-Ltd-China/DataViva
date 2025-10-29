<template>
  <div ref="containerRef" class="plugin-renderer" :class="{ 'allow-pointer-events': allowPointerEvents }">
    <div v-if="isLoading" class="plugin-loading">
      <div class="spinner"></div>
      <p>Loading plugin...</p>
    </div>
    <div v-if="hasError" class="plugin-error">
      <p>⚠️ {{ hasError }}</p>
    </div>
    <!-- Plugin content is rendered directly into this container -->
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
import { renderEngine } from '@/core/render-engine';

// Debug: Check if render engine is available
console.log('[PluginRenderer] Render engine imported:', !!renderEngine);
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
const dataSourceConfig = ref<DataSourceConfig | null>(null);

// Resolve data source configuration for this plugin
const resolveDataSourceConfig = async (): Promise<void> => {
  if (!props.config) return;
  
  // For Panel plugins, check children for data sources
  if (props.pluginId === 'panel' && props.config.children) {
    // Find the first child with a data source
    const childWithDataSource = props.config.children.find((child: any) => child.dataSource);
    if (childWithDataSource) {
      console.log(`[PluginRenderer] Panel plugin has child with data source:`, childWithDataSource.dataSource);
      // Resolve the data source reference
      const resolvedConfig = await resolveDataSourceReference(childWithDataSource.dataSource);
      dataSourceConfig.value = resolvedConfig;
      return;
    }
  }
  
  // Regular data source handling
  const config = props.config.dataSource || null;
  if (config && typeof config === 'object') {
    dataSourceConfig.value = config as DataSourceConfig;
  }
};

// Resolve data source reference to full configuration
const resolveDataSourceReference = async (dataSourceRef: string | any): Promise<DataSourceConfig | null> => {
  if (!dataSourceRef || typeof dataSourceRef !== 'string') {
    return dataSourceRef; // Return as-is if not a string reference
  }
  
  // Try to get dashboard data sources from the global store
  try {
    const { useDashboardStore } = await import('@/stores/dashboard');
    const dashboardStore = useDashboardStore();
    const dashboard = dashboardStore.currentDashboard;
    
    if (dashboard && (dashboard as any).dataSources) {
      const dataSources = (dashboard as any).dataSources;
      console.log(`[PluginRenderer] Available data sources:`, Object.keys(dataSources));
      
      if (dataSources[dataSourceRef]) {
        console.log(`[PluginRenderer] Resolved data source:`, dataSourceRef, 'to:', dataSources[dataSourceRef]);
        return dataSources[dataSourceRef];
      }
    }
  } catch (error) {
    console.warn(`[PluginRenderer] Could not access dashboard store:`, error);
  }
  
  // Fallback: return null if not found
  console.warn(`[PluginRenderer] Data source ${dataSourceRef} not found in dataSources section`);
  return null;
};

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

/**
 * Direct plugin data update function
 * 
 * Bypasses Vue reactivity for performance - directly updates the plugin
 * when data changes come from events or props.
 * 
 * @param data - Data to update the plugin with
 * @private
 */
const updatePluginData = async (data: any): Promise<void> => {
  if (!pluginInstance && !containerRef.value) {
    console.warn(`[PluginRenderer] Cannot update plugin ${props.pluginId}: instance or container not ready`);
    return;
  }
  
  try {
    console.log(`[PluginRenderer] Direct update for plugin ${props.pluginId} with data:`, data);
    await renderEngine.update(props.pluginId, data, props.config);
    console.log(`[PluginRenderer] Plugin ${props.pluginId} updated successfully via direct update`);
  } catch (err) {
    console.error(`[PluginRenderer] Error updating plugin ${props.pluginId} with new data:`, err);
  }
};

const initializePlugin = async () => {
  console.log(`[PluginRenderer] initializePlugin called for ${props.pluginId}`);
  
  if (!containerRef.value) {
    console.warn(`[PluginRenderer] Container not ready for plugin: ${props.pluginId}`);
    return;
  }

  console.log(`[PluginRenderer] Container dimensions: ${containerRef.value.clientWidth}x${containerRef.value.clientHeight}`);

  // Wait for container to have dimensions
  if (containerRef.value.clientWidth === 0 || containerRef.value.clientHeight === 0) {
    console.log(`[PluginRenderer] Waiting for container dimensions...`);
    await new Promise<void>((resolve) => {
      const checkDimensions = () => {
        if (containerRef.value && containerRef.value.clientWidth > 0 && containerRef.value.clientHeight > 0) {
          console.log(`[PluginRenderer] Container dimensions ready: ${containerRef.value.clientWidth}x${containerRef.value.clientHeight}`);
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

    console.log(`[PluginRenderer] Starting render for plugin ${props.pluginId}`);
    console.log(`[PluginRenderer] Container:`, containerRef.value);
    console.log(`[PluginRenderer] Config:`, props.config);
    console.log(`[PluginRenderer] Data being passed to render:`, pluginData.value);
    
    // Use Render Engine to render the plugin
    const result = await renderEngine.render(
      props.pluginId,
      containerRef.value,
      pluginData.value,
      {
        config: props.config,
        theme: props.theme,
        allowPointerEvents: props.allowPointerEvents
      }
    );

    console.log(`[PluginRenderer] Render result:`, result);

    if (result.success) {
      pluginInstance = result.instance;
      
      // Cache the plugin instance for backward compatibility
      setCachedPlugin(props.pluginId, props.config, pluginInstance, containerRef.value);
      
      console.log(`✅ [PluginRenderer] Plugin ${props.pluginId} rendered successfully in ${result.duration?.toFixed(2)}ms`);
      loading.value = false;
    } else {
      throw new Error(result.error || 'Unknown render error');
    }
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Failed to load plugin';
    error.value = errorMessage;
    console.error(`[PluginRenderer] Error initializing plugin ${props.pluginId}:`, err);
    console.error(`[PluginRenderer] Error details:`, {
      message: errorMessage,
      stack: err instanceof Error ? err.stack : undefined,
      error: err
    });
    loading.value = false;
  }
  
  console.log(`[PluginRenderer] initializePlugin finished for ${props.pluginId}, loading=${loading.value}`);
};

// Watch for config changes
watch(() => props.config, async (newConfig) => {
  try {
    // Use current pluginData value for config updates
    const currentData = dataSourceConfig.value ? dataSourceData.value : props.dataBinding;
    await renderEngine.update(props.pluginId, currentData, newConfig);
  } catch (err) {
    console.error(`Error updating plugin ${props.pluginId}:`, err);
  }
}, { deep: true });

// Watch ONLY for prop-based data changes (when no data source is configured)
// Event-based updates are handled directly in handleDataUpdate for better performance
watch(() => props.dataBinding, async (newData) => {
  // Only handle prop updates if no data source is configured
  // Data source updates are handled directly in the event handler
  if (!dataSourceConfig.value && newData !== undefined && newData !== null) {
    console.log(`[PluginRenderer] Prop data binding changed for ${props.pluginId}:`, newData);
    await updatePluginData(newData);
  }
}, { deep: true });

// Watch for container size changes with immediate execution
watch(() => containerRef.value?.offsetWidth, (newWidth, oldWidth) => {
  if (newWidth !== oldWidth && containerRef.value) {
    handleResize();
  }
}, { immediate: true });

watch(() => containerRef.value?.offsetHeight, (newHeight, oldHeight) => {
  if (newHeight !== oldHeight && containerRef.value) {
    handleResize();
  }
}, { immediate: true });

// Handle window resize with immediate execution
const handleResize = () => {
  if (!containerRef.value) return;
  
  renderEngine.resize(props.pluginId, {
    width: containerRef.value.offsetWidth,
    height: containerRef.value.offsetHeight,
    container: containerRef.value
  });
};

// ResizeObserver for container size changes
let resizeObserver: ResizeObserver | null = null;
let mutationObserver: MutationObserver | null = null;

// Listen for resize events from GridLayout
const handleGridResize = (_data: any) => {
  if (!containerRef.value) return;
  
  renderEngine.resize(props.pluginId, {
    width: containerRef.value.offsetWidth,
    height: containerRef.value.offsetHeight,
    container: containerRef.value
  });
};

/**
 * Handle data update events from data sources
 * 
 * Uses direct update approach - bypasses Vue reactivity for better performance.
 * Updates reactive state for UI (loading/error) but directly updates plugin.
 * 
 * @param event - Data update event from event bus
 */
const handleDataUpdate = (event: any) => {
  console.log(`[PluginRenderer] Data update event received for ${props.pluginId}:`, event);
  console.log(`[PluginRenderer] Event pluginId: ${event.pluginId}, Data source config ID: ${dataSourceConfig.value?.id}`);
  
  if (event.pluginId === dataSourceConfig.value?.id) {
    console.log(`[PluginRenderer] Data update matched for ${props.pluginId}, updating data:`, event.data);
    
    // Update reactive state for UI (loading, error states)
    dataSourceData.value = event.data ? JSON.parse(JSON.stringify(event.data)) : event.data;
    dataSourceLoading.value = false;
    dataSourceError.value = null;
    
    // DIRECT UPDATE - bypass Vue watch for better performance
    updatePluginData(event.data).catch(err => {
      console.error(`[PluginRenderer] Error in direct data update:`, err);
    });
  } else {
    console.log(`[PluginRenderer] Data update NOT matched for ${props.pluginId}`);
  }
};

onMounted(async () => {
  console.log(`[PluginRenderer] onMounted called for plugin ${props.pluginId}`);
  
  // Resolve data source configuration
  await resolveDataSourceConfig();
  
  // Initialize data source if configured
  if (dataSourceConfig.value) {
    console.log(`[PluginRenderer] Initializing data source for ${props.pluginId}:`, dataSourceConfig.value);
    try {
      // Listen for data updates via event system
      eventBus.onTyped('data:updated', handleDataUpdate);
      
      // Store the handler for cleanup
      (window as any).__pluginDataHandlers = (window as any).__pluginDataHandlers || new Map();
      (window as any).__pluginDataHandlers.set(props.pluginId, handleDataUpdate);
      
      // Fetch initial data
      dataSourceLoading.value = true;
      if (!dataSourceConfig.value || !dataSourceConfig.value.id) {
        throw new Error(`Invalid data source configuration for ${props.pluginId}`);
      }
      console.log(`[PluginRenderer] Fetching data for ${props.pluginId} from source:`, dataSourceConfig.value.id, 'full config:', dataSourceConfig.value);
      const unifiedData = await dataSourceManager.fetchData(dataSourceConfig.value);
      console.log(`[PluginRenderer] Fetched data for ${props.pluginId}:`, unifiedData);
      
      // Update reactive state
      dataSourceData.value = unifiedData;
      dataSourceLoading.value = false;
      
      // Note: Initial data will be passed to render() in initializePlugin()
      // Subsequent updates will be handled by handleDataUpdate()
      
    } catch (err) {
      console.error(`[PluginRenderer] Failed to initialize data source for ${props.pluginId}:`, err);
      console.error(`[PluginRenderer] Error details:`, {
        message: err instanceof Error ? err.message : 'Unknown error',
        stack: err instanceof Error ? err.stack : undefined,
        error: err
      });
      dataSourceError.value = err instanceof Error ? err.message : 'Unknown error';
      dataSourceLoading.value = false;
    }
  } else {
    console.log(`[PluginRenderer] No data source configured for ${props.pluginId}`);
  }

  // Listen for grid resize events
  eventBus.on(`plugin:${props.pluginId}:resize`, handleGridResize);
  
  // Listen for global resize events
  eventBus.on('global:resize', handleResize);

  // Small delay to ensure DOM is fully ready
  console.log(`[PluginRenderer] Waiting for DOM to be ready...`);
  await new Promise(resolve => setTimeout(resolve, 50));
  
  console.log(`[PluginRenderer] Calling initializePlugin for ${props.pluginId}`);
  
  // Add timeout to ensure loading state doesn't stick forever
  const loadingTimeout = setTimeout(() => {
    console.error(`[PluginRenderer] Plugin ${props.pluginId} initialization timeout!`);
    loading.value = false;
    error.value = 'Initialization timeout';
  }, 30000); // 30 second timeout
  
  try {
    await initializePlugin();
    clearTimeout(loadingTimeout);
  } catch (err) {
    clearTimeout(loadingTimeout);
    throw err;
  }
  
  // Add window resize listener
  window.addEventListener('resize', handleResize);
  
  // Add custom force-resize event listener
  if (containerRef.value) {
    containerRef.value.addEventListener('force-resize', handleResize);
  }
  
  // Add ResizeObserver for container size changes
  if (containerRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver((_entries) => {
      // Debounce resize calls to improve performance
      if (resizeTimeout) {
        clearTimeout(resizeTimeout);
      }
      resizeTimeout = window.setTimeout(() => {
        if (pluginInstance && pluginInstance.resize) {
          pluginInstance.resize();
        }
      }, 100);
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
  
  // Note: Data source cleanup is handled via event bus unsubscription above
  // No additional cleanup needed for data source manager
  
  // Destroy plugin using Render Engine (optional - for cleanup)
  // Note: Render Engine handles cleanup automatically, but we can call it explicitly
  // renderEngine.destroy(props.pluginId).catch(err => {
  //   console.error(`[PluginRenderer] Error destroying plugin:`, err);
  // });
  
  // Only clear the local reference (don't destroy cached instances)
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

/* Ensure loading and error overlays are positioned above content */
.plugin-loading,
.plugin-error {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 10;
  background: rgba(0, 0, 0, 0.5);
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
