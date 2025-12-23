<template>
  <div ref="containerRef" class="plugin-renderer" :class="{ 'allow-pointer-events': allowPointerEvents }">
    <div ref="mountRef" class="plugin-mount"></div>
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
import { ref, onMounted, onUnmounted, watch, computed, nextTick } from 'vue';
import { eventBus } from '@/core/event-bus';
import { usePluginCache } from '@/composables/usePluginCache';
import { dataSourceManager } from '@/core/data-sources/DataSourceManager';
import { renderEngine } from '@/core/render-engine';
import { PluginLifecycleState } from '@/core/render-engine/types';
import { applyDatasetDataMapping } from '@/plugins/presentation/helpers/applyDatasetDataMapping';
import { pluginInteractionHandler } from '@/core/interaction';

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
const mountRef = ref<HTMLElement | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);
let pluginInstance: any = null;
const { set: setCachedPlugin } = usePluginCache();

let isDisposed = false;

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

onUnmounted(() => {
  isDisposed = true;
});

// Data source handling
const dataSourceConfig = ref<DataSourceConfig | null>(null);

const getDashboardSnapshot = async (): Promise<any | null> => {
  try {
    const { useDashboardStore } = await import('@/stores/dashboard');
    const dashboardStore = useDashboardStore();
    const maybeRef = (dashboardStore as any).currentDashboard;
    const dashboard = (maybeRef && typeof maybeRef === 'object' && 'value' in maybeRef)
      ? (maybeRef as any).value
      : maybeRef;
    return dashboard || null;
  } catch {
    return null;
  }
};

// Resolve data source configuration for this plugin
const resolveDataSourceConfig = async (): Promise<void> => {
  if (!props.config) return;
  if (props.pluginId === 'panel') {
    dataSourceConfig.value = null;
    return;
  }
  
  // Regular data source handling
  const config = props.config.dataSource || null;
  if (config) {
    if (typeof config === 'string') {
      const resolvedConfig = await resolveDataSourceReference(config);
      dataSourceConfig.value = resolvedConfig;
    } else if (typeof config === 'object') {
      dataSourceConfig.value = config as DataSourceConfig;
    }
  }
};

// Resolve data source reference to full configuration
const resolveDataSourceReference = async (dataSourceRef: string | any): Promise<DataSourceConfig | null> => {
  if (!dataSourceRef || typeof dataSourceRef !== 'string') {
    return dataSourceRef; // Return as-is if not a string reference
  }
  
  console.log(`[PluginRenderer] Resolving data source reference: "${dataSourceRef}"`);
  
  // Try to get dashboard data sources from the global store
  try {
    const dashboard = await getDashboardSnapshot();

    console.log(`[PluginRenderer] Dashboard store accessed, dashboard exists:`, !!dashboard);

    if (dashboard && (dashboard as any).dataSources) {
      const dataSources = (dashboard as any).dataSources;
      console.log(`[PluginRenderer] Dashboard dataSources found, keys:`, Object.keys(dataSources || {}));
      
      if (dataSources[dataSourceRef]) {
        console.log(`[PluginRenderer] ✅ Data source "${dataSourceRef}" resolved:`, dataSources[dataSourceRef]);
        return dataSources[dataSourceRef];
      } else {
        console.warn(`[PluginRenderer] ⚠️ Data source "${dataSourceRef}" not found in dataSources. Available keys:`, Object.keys(dataSources || {}));
      }
    } else {
      console.warn(`[PluginRenderer] ⚠️ Dashboard or dataSources not available:`, {
        hasDashboard: !!dashboard,
        hasDataSources: !!(dashboard && (dashboard as any).dataSources)
      });
    }
  } catch (error) {
    console.error(`[PluginRenderer] ❌ Error accessing dashboard store:`, error);
  }
  
  // Fallback: return null if not found
  console.warn(`[PluginRenderer] ❌ Data source "${dataSourceRef}" not found in dataSources section`);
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
// For modal plugins, don't show loading state since they're teleported and hidden initially
// The modal itself handles its own loading state for child plugins
const isLoading = computed(() => {
  if (props.pluginId === 'modal') {
    return false; // Modals handle their own loading state
  }
  return loading.value || (dataSourceConfig.value ? dataSourceLoading.value : false);
});

// Combined error state
const hasError = computed(() => {
  return error.value || (dataSourceConfig.value ? dataSourceError.value : null);
});

/**
 * Direct plugin data update function (lightweight path)
 * 
 * Bypasses Vue reactivity for performance - directly updates the plugin
 * when data changes come from events or props.
 * 
 * OPTIMIZATION: Passes undefined for config to trigger data-only update path.
 * The plugin's update() method will call updateData() which is optimized
 * for frequent data updates without config merging overhead.
 * 
 * @param data - Data to update the plugin with
 * @private
 */
const updatePluginData = async (data: any): Promise<void> => {
  // Check if context exists before updating (this is the authoritative check)
  const context = renderEngine.getContext(enginePluginId.value);
  if (!context) {
    // Context doesn't exist yet, skip update (will be handled during initial render)
    // This is expected during initialization, so we don't log a warning
    return;
  }
  
  // Verify container is ready - use context.container as authoritative source
  // context.container is more reliable than containerRef.value for updates
  if (!context.container) {
    console.warn(`[PluginRenderer] Cannot update plugin ${props.pluginId}: context container not ready`);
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
    const configHasTransform = !!(
      props.config && (
        props.config.transforms ||
        Array.isArray(props.config.transforms) ||
        Array.isArray(props.config.config?.transforms) ||
        props.config.dataMapping ||
        Array.isArray(props.config.dataMapping) ||
        Array.isArray(props.config.config?.dataMapping)
      )
    );
    const currentSeq = ++transformationSeq;
    let transformedData: any = dataToUpdate;

    if (configHasTransform && dataToUpdate) {
      await Promise.resolve();
      if (currentSeq !== transformationSeq) {
        return;
      }

      transformedData = await applyDatasetDataMapping(dataToUpdate, props.config);

      if (!isValidTransformedData(transformedData)) {
        transformedData = lastGoodTransformedData;
      }
    }

    if (!isValidTransformedData(transformedData)) {
      return;
    }

    lastGoodTransformedData = transformedData;

    if (import.meta.env.DEV && props.pluginId === 'card' && (props.config as any)?.id === 'anim-ds-online') {
      const dsId = (dataSourceConfig.value as any)?.id;
      const keys = transformedData && typeof transformedData === 'object' ? Object.keys(transformedData) : undefined;
      const isUds = !!(
        transformedData &&
        typeof transformedData === 'object' &&
        Array.isArray((transformedData as any).data) &&
        (transformedData as any).schema &&
        (transformedData as any).metadata
      );
      const udsNoise = isUds ? (transformedData as any)?.data?.[0]?.value?.noise?.value : undefined;
      const udsTemp = isUds ? (transformedData as any)?.data?.[0]?.value?.temperature?.value : undefined;
      const nextVal = (transformedData as any)?.value;

      console.log('[PluginRenderer][card][anim-ds-online] data update -> renderEngine.update', {
        dsId,
        enginePluginId: enginePluginId.value,
        value: nextVal,
        udsNoise,
        udsTemp,
        keys
      });
    }
    
    // CRITICAL: Pass undefined for config during data-only updates to prevent full re-render
    // This ensures the plugin knows it's a data-only update and preserves existing styling
    await renderEngine.update(enginePluginId.value, transformedData, undefined);
  } catch (err) {
    console.error(`[PluginRenderer] Error updating plugin ${props.pluginId} with new data:`, err);
  }
};

const initializePlugin = async (initialData?: any) => {
  // Wait for container ref to be available
  if (!containerRef.value || !mountRef.value) {
    // Retry a few times before giving up
    let retries = 0;
    const maxRetries = 50; // 500ms total wait time
    while ((!containerRef.value || !mountRef.value) && retries < maxRetries) {
      await new Promise(resolve => setTimeout(resolve, 10));
      retries++;
    }
    
    if (!containerRef.value || !mountRef.value) {
      console.warn(`[PluginRenderer] Container not ready for plugin: ${props.pluginId} after ${maxRetries * 10}ms`);
    return;
    }
  }

  // Wait for container to have dimensions (skip for modal plugins which are teleported and hidden in grid)
  if (props.pluginId !== 'modal') {
    if (containerRef.value.clientWidth === 0 || containerRef.value.clientHeight === 0) {
      let dimensionRetries = 0;
      const maxDimensionRetries = 100; // 1 second total wait time
      await new Promise<void>((resolve) => {
        const checkDimensions = () => {
          if (containerRef.value && containerRef.value.clientWidth > 0 && containerRef.value.clientHeight > 0) {
            resolve();
          } else if (dimensionRetries < maxDimensionRetries) {
            dimensionRetries++;
            setTimeout(checkDimensions, 10);
          } else {
            // Still proceed even if dimensions are 0 - some plugins can handle it
            console.warn(`[PluginRenderer] Container dimensions still 0 for plugin: ${props.pluginId}, proceeding anyway`);
            resolve();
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
      const configSnapshot = dataSourceConfig.value;
      throw new Error(`Data source ${configSnapshot?.id || 'unknown'} configured but failed to fetch initial data`);
    }
    
    // Scheme B: apply only dataset-level transforms on the platform while preserving UnifiedDataSet
    // Presentation mapping (fieldMapping) is handled inside each plugin.
    const configHasTransform = !!(
      props.config && (
        props.config.transforms ||
        Array.isArray(props.config.transforms) ||
        Array.isArray(props.config.config?.transforms) ||
        props.config.dataMapping ||
        Array.isArray(props.config.dataMapping) ||
        Array.isArray(props.config.config?.dataMapping)
      )
    );
    let transformedData: any = dataToRender;
    if (configHasTransform && dataToRender) {
      transformedData = await applyDatasetDataMapping(dataToRender, props.config);

      if (!isValidTransformedData(transformedData)) {
        transformedData = dataToRender;
      }
    }

    if (isValidTransformedData(transformedData)) {
      lastGoodTransformedData = transformedData;
    }
    
    // Use Render Engine to render the plugin
    const result = await renderEngine.render(
      enginePluginId.value,
      mountRef.value,
      transformedData, // Pass transformed data instead of raw data
      {
        config: props.config,
        theme: props.theme,
        allowPointerEvents: props.allowPointerEvents
      }
    );

    // Register plugin interactions if configured
    if (props.config?.interactions) {
      pluginInteractionHandler.registerPluginInteractions(
        enginePluginId.value,
        props.config.interactions
      );
    }

    if (result.success) {
      pluginInstance = result.instance;
      
      // Cache the plugin instance for backward compatibility
      setCachedPlugin(enginePluginId.value, props.config, pluginInstance, mountRef.value);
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
watch(() => props.config, async (newConfig, oldConfig) => {
  // Skip if config hasn't actually changed (deep watch can trigger on object reference changes)
  if (newConfig === oldConfig) {
    return;
  }
  
  try {
    // Check if context exists before updating
    const context = renderEngine.getContext(enginePluginId.value);
    if (!context) {
      // Context doesn't exist yet, skip update (will be handled during initial render)
      return;
    }
    
    // Check if plugin is in a valid state for updates
    if (context.state === PluginLifecycleState.DESTROYED || context.state === PluginLifecycleState.ERROR) {
      console.warn(`[PluginRenderer] Skipping config update for ${enginePluginId.value} - plugin is in ${context.state} state`);
      return;
    }
    
    // Use current pluginData value for config updates
    const currentData = dataSourceConfig.value ? dataSourceData.value : props.dataBinding;
    
    // Scheme B: only apply dataset-level dataMapping on the platform.
    let transformedData: any = currentData;
    if (currentData && newConfig && (
      newConfig.transforms ||
      Array.isArray(newConfig.transforms) ||
      Array.isArray(newConfig.config?.transforms) ||
      newConfig.dataMapping ||
      Array.isArray(newConfig.dataMapping) ||
      Array.isArray(newConfig.config?.dataMapping)
    )) {
      transformedData = await applyDatasetDataMapping(currentData, newConfig);
    }

    if (!isValidTransformedData(transformedData)) {
      transformedData = lastGoodTransformedData;
    }

    if (!isValidTransformedData(transformedData)) {
      return;
    }

    lastGoodTransformedData = transformedData;
    
    // OPTIMIZATION: Plugin's update() method will call updateConfig() which checks
    // if config actually changed before merging and updating, avoiding unnecessary operations.
    await renderEngine.update(enginePluginId.value, transformedData, newConfig);
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error updating plugin';
    console.error(`[PluginRenderer] Error updating plugin ${enginePluginId.value}:`, err);
    console.error(`[PluginRenderer] Error details:`, {
      message: errorMessage,
      stack: err instanceof Error ? err.stack : undefined,
      error: err,
      config: newConfig
    });
    // Set error state to prevent further update attempts
    error.value = errorMessage;
    // Don't rethrow - Vue will handle it, but we've logged it properly
  }
}, { deep: true, flush: 'post' });

// Watch ONLY for prop-based data changes (when no data source is configured)
// Event-based updates are handled directly in handleDataUpdate for better performance
watch(() => props.dataBinding, async (newData, oldData) => {
  // Skip if data hasn't actually changed
  if (newData === oldData) {
    return;
  }
  
  // Only handle prop updates if no data source is configured
  // Data source updates are handled directly in the event handler
  if (!dataSourceConfig.value && newData !== undefined && newData !== null) {
    try {
      await updatePluginData(newData);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error updating plugin data';
      console.error(`[PluginRenderer] Error updating plugin data for ${enginePluginId.value}:`, err);
      console.error(`[PluginRenderer] Error details:`, {
        message: errorMessage,
        stack: err instanceof Error ? err.stack : undefined,
        error: err
      });
      error.value = errorMessage;
      // Don't rethrow - Vue will handle it, but we've logged it properly
    }
  }
}, { deep: true, flush: 'post' });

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

let lastGoodTransformedData: any = null;
let transformationSeq = 0;

const emitInitialDataEvent = async (cfg: DataSourceConfig, data: UnifiedDataSet, source: string): Promise<void> => {
  if (!cfg?.id) return;
  try {
    await eventBus.emitTyped({
      type: 'data:updated',
      timestamp: Date.now(),
      source,
      pluginId: cfg.id,
      data
    } as any);
  } catch (err) {
    console.warn('[PluginRenderer] Failed to emit initial data event', { id: cfg?.id, err });
  }
};

const prefetchPanelChildDataSources = async (): Promise<void> => {
  if (props.pluginId !== 'panel') return;
  const children = (props.config as any)?.children;
  if (!Array.isArray(children) || children.length === 0) return;

  console.log('[PluginRenderer] panel child prefetch: start', {
    panelInstance: enginePluginId.value,
    childCount: children.length
  });

  const refs = children
    .map((c: any) => c?.dataSource)
    .filter((v: any) => typeof v === 'string' || (v && typeof v === 'object'));

  if (refs.length === 0) return;

  const resolved = await Promise.all(refs.map((r: any) => resolveDataSourceReference(r)));
  const configs = resolved.filter(Boolean) as DataSourceConfig[];

  console.log('[PluginRenderer] panel child prefetch: resolved', {
    refCount: refs.length,
    resolvedCount: configs.length,
    ids: configs.map(c => c?.id).filter(Boolean)
  });

  const uniqueById = new Map<string, DataSourceConfig>();
  configs.forEach(cfg => {
    if (cfg?.id) uniqueById.set(cfg.id, cfg);
  });

  await Promise.all(
    Array.from(uniqueById.values()).map(async (cfg) => {
      try {
        const unifiedData = await dataSourceManager.fetchData(cfg);
        await emitInitialDataEvent(cfg, unifiedData, 'plugin-renderer:panel-prefetch');
        console.log('[PluginRenderer] panel child prefetch: emitted', {
          id: cfg?.id,
          dataCount: (unifiedData as any)?.data?.length
        });
      } catch (err) {
        console.warn('[PluginRenderer] Panel child prefetch failed', { id: cfg?.id, err });
      }
    })
  );

  console.log('[PluginRenderer] panel child prefetch: done', {
    panelInstance: enginePluginId.value,
    ids: Array.from(uniqueById.keys())
  });
};

const isUnifiedDataSet = (value: any): value is UnifiedDataSet => {
  return !!(
    value &&
    typeof value === 'object' &&
    typeof value.id === 'string' &&
    Array.isArray(value.data) &&
    value.schema &&
    value.metadata
  );
};

const isValidTransformedData = (data: any): boolean => {
  if (data === undefined || data === null) return false;
  if (isUnifiedDataSet(data)) return Array.isArray(data.data) && data.data.length > 0;
  if (Array.isArray(data)) return data.length > 0;
  if (typeof data === 'object') return Object.keys(data).length > 0;
  return true;
};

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
      // Check if plugin context is ready (more reliable than pluginInstance variable)
      const context = renderEngine.getContext(enginePluginId.value);
      if (context && pendingUpdateData !== null) {
        // DIRECT UPDATE - bypass Vue watch for better performance
        updatePluginData(pendingUpdateData).catch(err => {
          console.error(`[PluginRenderer] Error in direct data update:`, err);
        });
        pendingUpdateData = null; // Clear after update
      } else if (!context) {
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
  console.log(`[PluginRenderer] [${props.pluginId}] onMounted, resolving data source config...`);
  await resolveDataSourceConfig();
  const resolvedDataSourceConfig = dataSourceConfig.value;
  console.log(`[PluginRenderer] [${props.pluginId}] Data source config resolved:`, {
    hasConfig: !!resolvedDataSourceConfig,
    configId: resolvedDataSourceConfig?.id,
    configType: resolvedDataSourceConfig?.type,
    configEndpoint: resolvedDataSourceConfig?.endpoint
  });
  
  // Track if initial data was successfully fetched and store it
  let initialDataFetched = false;
  let fetchedInitialData: UnifiedDataSet | null = null;

  const shouldPrefetchPanelChildrenAfterRender = props.pluginId === 'panel';

  // Initialize data source if configured (non-panel plugins)
  if (resolvedDataSourceConfig) {
    try {
      // Fetch initial data BEFORE plugin initialization
      dataSourceLoading.value = true;
      if (!resolvedDataSourceConfig.id || !resolvedDataSourceConfig.type) {
        throw new Error(`Invalid data source configuration for ${props.pluginId}`);
      }
      
      console.log(`[PluginRenderer] [${props.pluginId}] Fetching data from source:`, {
        id: resolvedDataSourceConfig.id,
        type: resolvedDataSourceConfig.type,
        endpoint: resolvedDataSourceConfig.endpoint
      });
      
      const unifiedData = await dataSourceManager.fetchData(resolvedDataSourceConfig);
      
      console.log(`[PluginRenderer] [${props.pluginId}] Data fetched:`, {
        hasData: !!unifiedData,
        dataId: unifiedData?.id,
        dataCount: unifiedData?.data?.length
      });
      
      
      // Validate data was fetched successfully
      if (!unifiedData) {
        throw new Error(`Failed to fetch data from ${resolvedDataSourceConfig.id}: returned null or undefined`);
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
      await emitInitialDataEvent(resolvedDataSourceConfig, unifiedData, 'plugin-renderer:initial-fetch');
      
      // Store the handler for cleanup
      (window as any).__pluginDataHandlers = (window as any).__pluginDataHandlers || new Map();
      (window as any).__pluginDataHandlers.set(props.pluginId, handleDataUpdate);
      
    } catch (err) {
      console.error(`[PluginRenderer] ❌ Failed to initialize data source for ${props.pluginId}:`, err);
      console.error(`[PluginRenderer] Data source config was:`, dataSourceConfig.value);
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

  // Wait for nextTick to ensure containerRef is set
  await nextTick();

  if (isDisposed) {
    return;
  }
  
  // Additional small delay to ensure DOM is fully ready and styles are applied
  await new Promise(resolve => setTimeout(resolve, 50));

  if (isDisposed) {
    return;
  }
  
  // Verify containerRef is available before proceeding
  // NOTE: If this component unmounts during async data fetch, containerRef will be null.
  // Guard against that to avoid noisy errors.
  if (!containerRef.value || !mountRef.value) {
    let retries = 0;
    const maxRetries = 50; // 500ms
    while ((!containerRef.value || !mountRef.value) && retries < maxRetries && !isDisposed) {
      await new Promise(resolve => setTimeout(resolve, 10));
      retries++;
    }

    if (isDisposed) {
      return;
    }

    if (!containerRef.value || !mountRef.value) {
      console.error(`[PluginRenderer] Container ref not available for plugin: ${props.pluginId}`);
      loading.value = false;
      error.value = 'Container not available';
      return;
    }
  }
  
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

    if (shouldPrefetchPanelChildrenAfterRender) {
      console.log('[PluginRenderer] panel rendered, prefetching child dataSources', {
        panelInstance: enginePluginId.value
      });
      await prefetchPanelChildDataSources();
    }
    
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
  // Unregister plugin interactions
  if (props.config?.interactions) {
    pluginInteractionHandler.unregisterPluginInteractions(enginePluginId.value);
  }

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
  /* Remove height: 100% - flex handles the height in column direction */
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 200px; /* Ensure minimum height for proper plugin rendering (matches grid-item min-height) */
  min-width: 0; /* Ensure no minimum width override */
  overflow: hidden; /* Prevent content from overflowing */
  box-sizing: border-box; /* Include padding and border in sizing */
  /* flex is set by parent (.grid-item .plugin-renderer) */
  background: transparent; /* Ensure no background shows through under panel UI */
}

/* Automatically make all direct child plugins flex: 1 to fill available space */
.plugin-renderer > * {
  flex: 1 1 0%;
  min-height: 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

/* Ensure loading and error overlays are positioned above content */
.plugin-loading,
.plugin-renderer {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

/* Dedicated mount node for plugins so they don't mutate Vue-managed DOM */
.plugin-mount {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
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
