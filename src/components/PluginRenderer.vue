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
import { pluginRegistry as dynamicPluginRegistry } from '@/config/plugin-registry';
import { pluginLoader } from '@/core/plugin-system/plugin-loader';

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

    // Get plugin configuration from dynamic registry
    const pluginConfig = dynamicPluginRegistry.getPlugin(props.pluginId);
    if (!pluginConfig) {
      throw new Error(`Plugin not found in registry: ${props.pluginId}`);
    }

    // Load plugin class using the plugin loader
    const PluginClass = await pluginLoader.loadPlugin(props.pluginId);
    if (!PluginClass) {
      throw new Error(`Failed to load plugin class: ${props.pluginId}`);
    }

    // Create plugin instance
    pluginInstance = new PluginClass();
    console.log(`[PluginRenderer] Created fresh instance of ${props.pluginId}`);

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

// Watch for container size changes
watch(() => containerRef.value?.offsetWidth, (newWidth, oldWidth) => {
  if (newWidth !== oldWidth && pluginInstance && pluginInstance.resize) {
    console.log(`[PluginRenderer] Container width changed: ${oldWidth} -> ${newWidth}`);
    setTimeout(() => pluginInstance.resize(), 50);
  }
});

watch(() => containerRef.value?.offsetHeight, (newHeight, oldHeight) => {
  if (newHeight !== oldHeight && pluginInstance && pluginInstance.resize) {
    console.log(`[PluginRenderer] Container height changed: ${oldHeight} -> ${newHeight}`);
    setTimeout(() => pluginInstance.resize(), 50);
  }
});

// Handle window resize
const handleResize = () => {
  console.log(`[PluginRenderer] Window resize event for ${props.pluginId}`);
  if (pluginInstance && pluginInstance.resize) {
    console.log(`[PluginRenderer] Calling plugin resize for ${props.pluginId}`);
    pluginInstance.resize();
  }
};

// ResizeObserver for container size changes
let resizeObserver: ResizeObserver | null = null;
let mutationObserver: MutationObserver | null = null;

onMounted(async () => {
  console.log(`[PluginRenderer] Mounting plugin: ${props.pluginId} with key: ${props.pluginId}-${Date.now()}`);
  // Small delay to ensure DOM is fully ready
  await new Promise(resolve => setTimeout(resolve, 50));
  await initializePlugin();
  
  // Add window resize listener
  window.addEventListener('resize', handleResize);
  
  // Add ResizeObserver for container size changes
  if (containerRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver((entries) => {
      console.log(`[PluginRenderer] ResizeObserver triggered for ${props.pluginId}`, entries);
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        console.log(`[PluginRenderer] Container size changed: ${width}x${height}`);
        
        // Debounce resize calls to improve performance
        if (resizeTimeout) {
          clearTimeout(resizeTimeout);
        }
        resizeTimeout = window.setTimeout(() => {
          console.log(`[PluginRenderer] Calling resize for ${props.pluginId}`);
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
      console.log(`[PluginRenderer] MutationObserver triggered for ${props.pluginId}`, mutations);
      // Check if any mutation affects the size
      const hasSizeChange = mutations.some(mutation => 
        mutation.type === 'attributes' && 
        (mutation.attributeName === 'style' || mutation.attributeName === 'class')
      );
      
      if (hasSizeChange) {
        console.log(`[PluginRenderer] Style change detected, triggering resize for ${props.pluginId}`);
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
  console.log(`[PluginRenderer] Unmounting plugin: ${props.pluginId}`);
  window.removeEventListener('resize', handleResize);
  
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
