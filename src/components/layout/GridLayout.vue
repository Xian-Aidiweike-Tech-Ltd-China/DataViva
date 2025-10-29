<template>
  <div
    ref="gridRef"
    class="grid-layout"
    :style="gridStyle"
  >
    <!-- Grid items -->
    <div 
      v-for="plugin in page.plugins" 
      :key="plugin.id"
      class="grid-item"
      :style="getItemStyle(plugin)"
    >
      <plugin-renderer
        :plugin-id="plugin.pluginId"
        :config="plugin.config"
        :data-binding="plugin.dataBinding"
        :theme="theme"
        :allow-pointer-events="true"
        :key="`${page.id}-${plugin.id}`"
        @plugin-event="handlePluginEvent(plugin.id, $event)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted, watch } from 'vue';
import { eventBus } from '@/core/event-bus';
import PluginRenderer from '@/components/PluginRenderer.vue';
import type { PageConfig, PluginInstanceConfig } from '@/types/dashboard';

const props = defineProps<{
  page: PageConfig;
  theme?: any;
}>();

const gridRef = ref<HTMLElement | null>(null);

// Track modal visibility states reactively
const modalVisibilityStates = ref<Record<string, boolean>>({});

// Initialize modal visibility from config
watch(() => props.page.plugins, (plugins) => {
  if (plugins) {
    plugins.forEach(plugin => {
      if (plugin.pluginId === 'modal') {
        const isHidden = plugin.config?.overlayStyle?.display === 'none';
        modalVisibilityStates.value[plugin.id] = !isHidden; // true if visible, false if hidden
      }
    });
  }
}, { immediate: true });

// Listen for modal visibility changes
const handleVisibilityChanged = (event: any) => {
  if (event.pluginId && event.data) {
    // Use the pluginId from event.data (which contains the instance ID) or from event.pluginId
    const pluginInstanceId = event.data?.pluginId || event.pluginId;
    
    // Find the plugin by its instance ID and update visibility state
    const plugin = props.page.plugins.find(p => p.id === pluginInstanceId);
    if (plugin && plugin.pluginId === 'modal') {
      modalVisibilityStates.value[plugin.id] = event.data.visible;
    }
  }
};

onMounted(() => {
  eventBus.on('plugin:visibility-changed', handleVisibilityChanged);
});

onUnmounted(() => {
  eventBus.off('plugin:visibility-changed', handleVisibilityChanged);
});

// Watch for grid container size changes and trigger resize for all plugins
watch(() => gridRef.value?.offsetWidth, (newWidth, oldWidth) => {
  if (newWidth !== oldWidth && newWidth && newWidth > 0) {
    // Trigger resize for all plugins in this grid
    props.page.plugins.forEach(plugin => {
      eventBus.emit(`plugin:${plugin.id}:resize`, { width: newWidth });
    });
  }
});

watch(() => gridRef.value?.offsetHeight, (newHeight, oldHeight) => {
  if (newHeight !== oldHeight && newHeight && newHeight > 0) {
    // Trigger resize for all plugins in this grid
    props.page.plugins.forEach(plugin => {
      eventBus.emit(`plugin:${plugin.id}:resize`, { height: newHeight });
    });
  }
});

// Handle window resize
const handleWindowResize = () => {
  // Trigger resize for all plugins when window resizes
  props.page.plugins.forEach(plugin => {
    eventBus.emit(`plugin:${plugin.id}:resize`, {});
  });
};

onMounted(() => {
  window.addEventListener('resize', handleWindowResize);
});

onUnmounted(() => {
  window.removeEventListener('resize', handleWindowResize);
});

// Compute grid styles based on layout configuration
const gridStyle = computed(() => {
  const { layout } = props.page;
  return {
    display: 'grid',
    gridTemplateColumns: `repeat(${layout.gridColumns || 12}, 1fr)`,
    gridTemplateRows: layout.gridRows ? `repeat(${layout.gridRows}, 1fr)` : `repeat(${12}, 1fr)`,
    gap: `${layout.gap || 8}px`,
    height: '100%',
    width: '100%',
    position: 'relative' as const, // Enable absolute positioning for background
  };
});


// Compute styles for each grid item using unified positioning
const getItemStyle = (plugin: PluginInstanceConfig) => {
  const { position } = plugin;
  
  // Check if this is a hidden modal plugin (should not take up grid space)
  // Check both initial config and runtime visibility state
  const initialHidden = plugin.pluginId === 'modal' && 
                        plugin.config?.overlayStyle?.display === 'none';
  const runtimeHidden = plugin.pluginId === 'modal' && 
                        modalVisibilityStates.value[plugin.id] === false;
  const isHiddenModal = initialHidden || runtimeHidden;
  
  const baseStyle: any = {
    minWidth: 0, // Prevents content from overflowing
    minHeight: isHiddenModal ? 0 : '100px', // No minimum height for hidden modals
    position: 'relative' as const, // Enable z-index stacking
    zIndex: (position as any)?.zIndex || 10, // Ensure items appear above background
    pointerEvents: 'auto' as const, // Ensure panels are interactive
  };
  
  // Hide modal plugins from grid layout when they're not shown
  if (isHiddenModal) {
    baseStyle.display = 'none'; // Remove from grid layout entirely
    baseStyle.height = '0';
    baseStyle.width = '0';
    baseStyle.minHeight = '0';
    baseStyle.minWidth = '0';
  }

  // Handle unified grid positioning (preferred)
  if (position?.gridColumn || position?.gridRow) {
    if (position.gridColumn) {
      if (position.gridColumn.start) {
        baseStyle.gridColumnStart = position.gridColumn.start;
      }
      if (position.gridColumn.end) {
        baseStyle.gridColumnEnd = position.gridColumn.end;
      }
      if (position.gridColumn.span) {
        baseStyle.gridColumn = `span ${position.gridColumn.span}`;
      }
    }
    
    if (position.gridRow) {
      if (position.gridRow.start) {
        baseStyle.gridRowStart = position.gridRow.start;
      }
      if (position.gridRow.end) {
        baseStyle.gridRowEnd = position.gridRow.end;
      }
      if (position.gridRow.span) {
        baseStyle.gridRow = `span ${position.gridRow.span}`;
      }
    }
  } else {
    // Fallback to legacy x,y,w,h positioning
    baseStyle.gridColumnStart = (position?.x || 0) + 1; // CSS grid is 1-indexed
    baseStyle.gridColumnEnd = (position?.x || 0) + (position?.w || 1) + 1;
    baseStyle.gridRowStart = (position?.y || 0) + 1; // CSS grid is 1-indexed
    baseStyle.gridRowEnd = (position?.y || 0) + (position?.h || 1) + 1;
  }

  return baseStyle;
};

// Handle events emitted by plugins
const handlePluginEvent = (pluginId: string, event: any) => {
  // Forward the event to the event bus
  eventBus.emit(`plugin:${pluginId}`, event);
  
  // Handle specific events
  if (event.type === 'navigate') {
    // Handle navigation events
    if (event.pageId) {
      eventBus.emit('navigateToPage', event.pageId);
    }
  }
};
</script>

<style scoped>
.grid-layout {
  width: 100%;
  height: 100vh; /* Use viewport height to ensure proper sizing */
  min-height: 100vh; /* Fallback for older browsers */
  box-sizing: border-box;
  position: relative;
  pointer-events: none; /* Allow events to pass through to background plugin */
}

.grid-item {
  position: relative;
  background-color: var(--theme-cardBackgroundColor, white);
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  transition: box-shadow 0.2s ease;
  z-index: 10; /* Ensure items appear above background */
  pointer-events: auto; /* Allow plugins to receive events */
  height: 100%; /* Ensure full height of grid cell */
  width: 100%; /* Ensure full width of grid cell */
  min-height: 200px; /* Ensure minimum height for content */
  min-width: 200px; /* Ensure minimum width for content */
  display: flex; /* Make grid item a flex container */
  flex-direction: column; /* Arrange children vertically */
  box-sizing: border-box; /* Include padding and border in sizing */
}

.grid-item:hover {
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1),
              0 2px 4px -1px rgba(0, 0, 0, 0.06);
}

/* Ensure plugin renderer can receive events */
.grid-item .plugin-renderer {
  pointer-events: auto;
  flex: 1; /* Allow plugin renderer to take full available space */
  height: 100%; /* Ensure full height */
}

.grid-item .plugin-renderer * {
  pointer-events: auto;
}

/* Responsive adjustments */
@media (max-width: 1024px) {
  .grid-item {
    grid-column: span 6 !important;
  }
}

@media (max-width: 640px) {
  .grid-item {
    grid-column: 1 / -1 !important;
  }
}
</style>
