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
import { eventBus } from '@/core/event-bus';
import { usePluginCache } from '@/composables/usePluginCache';
import { dataSourceManager } from '@/core/data-sources/DataSourceManager';
import { renderEngine } from '@/core/render-engine';
import { transformDataForPlugin } from '@/plugins/presentation/helpers/PluginDataTransformer';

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
const { set: setCachedPlugin } = usePluginCache();

// Generate a unique RenderEngine context id to allow multiple instances of same plugin type
const enginePluginId = computed(() => {
  // Prefer an explicit instance identifier if present
  const instanceId = (props.config && (props as any).config?.modalId) 
    || (props.config && (props as any).config?.id);
  if (instanceId) {
    return `${props.pluginId}-instance-${instanceId}`;
  }
  return props.pluginId;
});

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
      
      if (dataSources[dataSourceRef]) {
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

// Queue for data updates that arrive before plugin is ready
const pendingDataUpdates: Array<{ data: any; timestamp: number }> = [];

// Combined data for the plugin with better fallback handling
// @ts-ignore - Computed value kept for potential future use
const pluginData = computed(() => {
  if (dataSourceConfig.value) {
    // If we have a data source config but no data yet, return null explicitly
    // This will be handled during initialization
    return dataSourceData.value;
  }
  // Fallback to props.dataBinding, but ensure it's not undefined
  return props.dataBinding ?? null;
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
  
  // Check if context exists before updating
  const context = renderEngine.getContext(enginePluginId.value);
  if (!context) {
    // Context doesn't exist yet, skip update (will be handled during initial render)
    return;
  }
  
  // Ensure we always pass valid data - never pass undefined/null to prevent clearing
  // If data is invalid, use current data from reactive state to preserve existing data
  const dataToUpdate = (data !== undefined && data !== null) 
    ? data 
    : (dataSourceConfig.value ? dataSourceData.value : props.dataBinding);
  
  // Only update if we have valid data to prevent clearing
  if (dataToUpdate === undefined || dataToUpdate === null) {
    console.warn(`[PluginRenderer] Skipping update for ${props.pluginId}: no valid data available`);
    return;
  }
  
  try {
    // Transform data according to plugin's dataFormat/dataMapping configuration
    const transformedData = dataToUpdate && props.config
      ? transformDataForPlugin(dataToUpdate, {
          dataFormat: props.config.dataFormat,
          dataMapping: props.config.dataMapping
        })
      : dataToUpdate;
    
    await renderEngine.update(enginePluginId.value, transformedData, props.config);
  } catch (err) {
    console.error(`[PluginRenderer] Error updating plugin ${props.pluginId} with new data:`, err);
  }
};

const initializePlugin = async (initialData?: any) => {
  if (!containerRef.value) {
    console.warn(`[PluginRenderer] Container not ready for plugin: ${props.pluginId}`);
    return;
  }

  

  // Wait for container to have dimensions (skip for modal plugins which are teleported and hidden in grid)
  if (props.pluginId !== 'modal') {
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
  }

  try {
    loading.value = true;
    error.value = null;

    // Get the actual data to pass to render
    // IMPORTANT: Use initialData parameter first (most reliable), then fall back to reactive ref
    // This ensures we use the data that was actually fetched, avoiding Vue reactivity timing issues
    const dataToRender = (() => {
      // Priority 1: Use initialData parameter if provided (from closure - most reliable)
      if (initialData !== undefined && initialData !== null) {
        return initialData;
      }
      // Priority 2: Use reactive dataSourceData.value (for event-based updates)
      if (dataSourceConfig.value && dataSourceData.value) {
        return dataSourceData.value;
      }
      // Priority 3: Fall back to props.dataBinding
      if (props.dataBinding) {
        return props.dataBinding;
      }
      return undefined;
    })();
    
    
    
    // Validate data is available if data source is configured
    if (dataSourceConfig.value && !dataToRender) {
      console.error(`[PluginRenderer] ERROR: Data source configured but no data available for ${props.pluginId} - aborting render`);
      console.error(`[PluginRenderer] Debug info:`, {
        dataSourceConfig: dataSourceConfig.value,
        initialData: initialData,
        dataSourceDataValue: dataSourceData.value,
        propsDataBinding: props.dataBinding
      });
      throw new Error(`Data source ${dataSourceConfig.value.id} configured but failed to fetch initial data`);
    }
    
    // Transform data according to plugin's dataFormat/dataMapping configuration
    // This allows plugins to receive data already in the format they need
    console.log('[PluginRenderer] 📊 Before transformation', {
      pluginId: props.pluginId,
      hasDataToRender: !!dataToRender,
      dataToRenderType: typeof dataToRender,
      dataToRenderKeys: dataToRender && typeof dataToRender === 'object' ? Object.keys(dataToRender) : [],
      hasDataFormat: !!props.config?.dataFormat,
      dataFormat: props.config?.dataFormat,
      hasConfig: !!props.config,
      willTransform: !!(dataToRender && props.config)
    });
    
    const transformedData = dataToRender && props.config
      ? (console.log('[PluginRenderer] 🔄 Calling transformDataForPlugin...'), transformDataForPlugin(dataToRender, {
          dataFormat: props.config.dataFormat,
          dataMapping: props.config.dataMapping
        }))
      : (console.log('[PluginRenderer] ⏭️ Skipping transformation (no dataToRender or no config)'), dataToRender);
    
    console.log('[PluginRenderer] ✅ After transformation', {
      pluginId: props.pluginId,
      hasTransformedData: !!transformedData,
      transformedDataType: typeof transformedData,
      transformedDataKeys: transformedData && typeof transformedData === 'object' ? Object.keys(transformedData) : []
    });
    
    // Use Render Engine to render the plugin
    const result = await renderEngine.render(
      enginePluginId.value,
      containerRef.value,
      transformedData, // Pass transformed data instead of raw data
      {
        config: props.config,
        theme: props.theme,
        allowPointerEvents: props.allowPointerEvents
      }
    );

    if (result.success) {
      pluginInstance = result.instance;
      
      // Cache the plugin instance for backward compatibility
      setCachedPlugin(enginePluginId.value, props.config, pluginInstance, containerRef.value);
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
  
  
};

// Watch for config changes
watch(() => props.config, async (newConfig) => {
  try {
    // Check if context exists before updating
    const context = renderEngine.getContext(enginePluginId.value);
    if (!context) {
      // Context doesn't exist yet, skip update (will be handled during initial render)
      return;
    }
    
    // Use current pluginData value for config updates
    const currentData = dataSourceConfig.value ? dataSourceData.value : props.dataBinding;
    
    // Transform data according to plugin's dataFormat/dataMapping configuration
    const transformedData = currentData && newConfig
      ? transformDataForPlugin(currentData, {
          dataFormat: newConfig.dataFormat,
          dataMapping: newConfig.dataMapping
        })
      : currentData;
    
    await renderEngine.update(enginePluginId.value, transformedData, newConfig);
  } catch (err) {
    console.error(`Error updating plugin ${enginePluginId.value}:`, err);
  }
}, { deep: true });

// Watch ONLY for prop-based data changes (when no data source is configured)
// Event-based updates are handled directly in handleDataUpdate for better performance
watch(() => props.dataBinding, async (newData) => {
  // Only handle prop updates if no data source is configured
  // Data source updates are handled directly in the event handler
  if (!dataSourceConfig.value && newData !== undefined && newData !== null) {
    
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
  
  renderEngine.resize(enginePluginId.value, {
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
  
  renderEngine.resize(enginePluginId.value, {
    width: containerRef.value.offsetWidth,
    height: containerRef.value.offsetHeight,
    container: containerRef.value
  });
};

// Debounce timer for data updates to prevent jerky updates from rapid refreshes
let dataUpdateDebounceTimer: ReturnType<typeof setTimeout> | null = null;
let pendingUpdateData: any = null; // Store the latest data during debounce
const DATA_UPDATE_DEBOUNCE_MS = 200; // 200ms debounce for smoother updates (reduced from 300ms)

/**
 * Handle data update events from data sources
 * 
 * Uses direct update approach - bypasses Vue reactivity for better performance.
 * Updates reactive state for UI (loading/error) but directly updates plugin.
 * Queues updates that arrive before plugin is initialized.
 * Uses debouncing to prevent jerky updates from rapid data source refreshes.
 * 
 * @param event - Data update event from event bus
 */
const handleDataUpdate = (event: any) => {
  
  if (event.pluginId === dataSourceConfig.value?.id) {
    
    // Store the latest data immediately (don't wait for debounce)
    const clonedData = event.data ? JSON.parse(JSON.stringify(event.data)) : event.data;
    pendingUpdateData = clonedData;
    
    // Update reactive state immediately to prevent "No data available" flicker
    dataSourceData.value = clonedData;
    dataSourceLoading.value = false;
    dataSourceError.value = null;
    
    // Clear any pending debounced plugin update
    if (dataUpdateDebounceTimer) {
      clearTimeout(dataUpdateDebounceTimer);
    }
    
    // Debounce only the plugin update (not the reactive state) to prevent jerky behavior
    // This ensures data is always available in reactive state, but plugin updates are smoothed
    dataUpdateDebounceTimer = setTimeout(() => {
      // If plugin instance is ready, update with the latest pending data
      if (pluginInstance && pendingUpdateData !== null) {
        // DIRECT UPDATE - bypass Vue watch for better performance
        updatePluginData(pendingUpdateData).catch(err => {
          console.error(`[PluginRenderer] Error in direct data update:`, err);
        });
        pendingUpdateData = null; // Clear after update
      } else if (!pluginInstance) {
        // Queue the update for when plugin is initialized
        pendingDataUpdates.push({
          data: clonedData,
          timestamp: Date.now()
        });
        pendingUpdateData = null; // Clear after queuing
      }
    }, DATA_UPDATE_DEBOUNCE_MS);
  } else {
    
  }
};

/**
 * Process pending data updates that arrived before plugin initialization
 */
const processPendingDataUpdates = async (): Promise<void> => {
  if (pendingDataUpdates.length === 0) {
    return;
  }
  
  // Get the most recent update (in case multiple were queued)
  const latestUpdate = pendingDataUpdates[pendingDataUpdates.length - 1];
  
  // Clear the queue
  pendingDataUpdates.length = 0;
  
  // Apply the latest update
  if (latestUpdate.data) {
    await updatePluginData(latestUpdate.data);
  }
};

onMounted(async () => {
  // Resolve data source configuration
  await resolveDataSourceConfig();
  
  // Track if initial data was successfully fetched and store it
  let initialDataFetched = false;
  let fetchedInitialData: UnifiedDataSet | null = null;
  
  // Initialize data source if configured
  if (dataSourceConfig.value) {
    try {
      // Fetch initial data BEFORE plugin initialization
      dataSourceLoading.value = true;
      if (!dataSourceConfig.value || !dataSourceConfig.value.id) {
        throw new Error(`Invalid data source configuration for ${props.pluginId}`);
      }
      
      const unifiedData = await dataSourceManager.fetchData(dataSourceConfig.value);
      
      
      // Validate data was fetched successfully
      if (!unifiedData) {
        throw new Error(`Failed to fetch data from ${dataSourceConfig.value.id}: returned null or undefined`);
      }
      
      // Store the fetched data directly (for use in initializePlugin)
      fetchedInitialData = unifiedData;
      
      // Also update reactive state
      dataSourceData.value = unifiedData;
      dataSourceLoading.value = false;
      initialDataFetched = true;
      
      // Register event listener BEFORE plugin initialization
      // This ensures we catch any events emitted during plugin initialization (e.g., when polling starts)
      // The handler queues updates if pluginInstance isn't ready yet
      eventBus.onTyped('data:updated', handleDataUpdate);
      
      // Store the handler for cleanup
      (window as any).__pluginDataHandlers = (window as any).__pluginDataHandlers || new Map();
      (window as any).__pluginDataHandlers.set(props.pluginId, handleDataUpdate);
      
    } catch (err) {
      console.error(`[PluginRenderer] ❌ Failed to initialize data source for ${props.pluginId}:`, err);
      console.error(`[PluginRenderer] Error details:`, {
        message: err instanceof Error ? err.message : 'Unknown error',
        stack: err instanceof Error ? err.stack : undefined,
        error: err
      });
      dataSourceError.value = err instanceof Error ? err.message : 'Unknown error';
      dataSourceLoading.value = false;
      // Don't prevent plugin initialization - plugin can render with empty state
    }
  } else {
    
  }

  // Listen for grid resize events
  eventBus.on(`plugin:${props.pluginId}:resize`, handleGridResize);
  
  // Listen for global resize events
  eventBus.on('global:resize', handleResize);

  // Small delay to ensure DOM is fully ready
  
  await new Promise(resolve => setTimeout(resolve, 50));
  
  
  
  // Add timeout to ensure loading state doesn't stick forever
  const loadingTimeout = setTimeout(() => {
    console.error(`[PluginRenderer] Plugin ${props.pluginId} initialization timeout!`);
    loading.value = false;
    error.value = 'Initialization timeout';
  }, 30000); // 30 second timeout
  
  try {
    // Initialize plugin with current data (should include initial fetch if data source is configured)
    // Pass fetchedInitialData directly to avoid Vue reactivity timing issues
    if (fetchedInitialData && dataSourceConfig.value) {
      // Ensure reactive state is synced for future updates
      dataSourceData.value = fetchedInitialData;
    }
    // Pass fetchedInitialData directly to initializePlugin to ensure it's used
    await initializePlugin(fetchedInitialData || undefined);
    
    // Process any data updates that arrived during initialization
    // (e.g., events emitted when polling starts during plugin initialization)
    if (dataSourceConfig.value && initialDataFetched) {
      await processPendingDataUpdates();
    }
    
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
  
  // Clear data update debounce timer
  if (dataUpdateDebounceTimer) {
    clearTimeout(dataUpdateDebounceTimer);
    dataUpdateDebounceTimer = null;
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
  background: transparent; /* Ensure no background shows through under panel UI */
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
.plugin-renderer .echarts-container,
.plugin-renderer > div.echarts-container {
  width: 100% !important;
  height: 100% !important;
  min-height: 0 !important;
  display: block !important;
  position: relative !important;
  box-sizing: border-box !important;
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
