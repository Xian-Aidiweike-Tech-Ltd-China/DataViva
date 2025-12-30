<template>
  <div
    ref="gridRef"
    class="grid-layout"
    :style="gridStyle"
  >
    <!-- Grid items -->
    <div 
      v-for="plugin in pagePluginItems" 
      :key="plugin.id"
      class="grid-item"
      :style="getItemStyle(plugin)"
    >
      <plugin-renderer
        :plugin-id="plugin.pluginId"
        :config="normalizePluginNodeConfig(plugin)"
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
import { normalizePluginNodeConfig } from '@/plugins/presentation/helpers/normalizePluginNodeConfig';
import { computed, ref, onMounted, onUnmounted, watch } from 'vue';
import { eventBus } from '@/core/event-bus';
import { layoutManager } from '@/core/layout';
import PluginRenderer from '@/components/PluginRenderer.vue';
import type { PageConfig, PluginInstanceConfig } from '@/types/dashboard';

const props = defineProps<{
  page: PageConfig;
  theme?: any;
}>();

const gridRef = ref<HTMLElement | null>(null);

const pagePluginItems = computed(() => {
  const rawItems: any[] = (props.page as any)?.children || [];
  return rawItems
    .filter(Boolean)
    .map((item: any) => {
      const legacyType = item?.type;
      if (legacyType && legacyType !== 'plugin' && legacyType !== 'component' && item?.pluginId) {
        return {
          ...item,
          pluginType: item?.pluginType ?? legacyType,
          type: 'plugin'
        };
      }
      return {
        ...item,
        type: item?.type ?? 'plugin'
      };
    })
    .filter((item: any) => item.type === 'plugin');
});

// Watch for grid container size changes and trigger resize for all plugins
watch(() => gridRef.value?.offsetWidth, (newWidth, oldWidth) => {
  if (newWidth !== oldWidth && newWidth && newWidth > 0) {
    // Trigger resize for all plugins in this grid
    pagePluginItems.value.forEach(plugin => {
      eventBus.emit(`plugin:${plugin.id}:resize`, { width: newWidth });
    });
  }
});

watch(() => gridRef.value?.offsetHeight, (newHeight, oldHeight) => {
  if (newHeight !== oldHeight && newHeight && newHeight > 0) {
    // Trigger resize for all plugins in this grid
    pagePluginItems.value.forEach(plugin => {
      eventBus.emit(`plugin:${plugin.id}:resize`, { height: newHeight });
    });
  }
});

// Handle window resize
const handleWindowResize = () => {
  // Trigger resize for all plugins when window resizes
  pagePluginItems.value.forEach(plugin => {
    eventBus.emit(`plugin:${plugin.id}:resize`, {});
  });
};

onMounted(() => {
  window.addEventListener('resize', handleWindowResize);
});

onUnmounted(() => {
  window.removeEventListener('resize', handleWindowResize);
});

// Compute grid styles using core layout service
const gridStyle = computed(() => {
  const { layout } = props.page;
  
  if (!layout) {
    return {
      height: '100%',
      width: '100%',
      position: 'relative' as const,
    };
  }
  
  // Use core layout service to calculate grid layout
  const layoutResult = layoutManager.calculateGridLayout({
    type: 'grid',
    columns: layout.gridColumns || 12,
    rows: layout.gridRows,
    gap: layout.gap || 8
  });
  
  // Merge with additional styles needed for the component
  return {
    ...layoutResult.styles,
    height: '100%',
    width: '100%',
    position: 'relative' as const, // Enable absolute positioning for background
  };
});

// Compute styles for each grid item using core layout service
const getItemStyle = (plugin: PluginInstanceConfig) => {
  const { position } = plugin;
  
  // Modals are teleported to #modal-root, so they should never take grid space
  const isModal = plugin.pluginId === 'modal';
  
  // Get zIndex with priority: root level > styles > position > default
  const getZIndex = () => {
    return (plugin as any)?.zIndex ?? (plugin as any)?.styles?.zIndex ?? (position as any)?.zIndex ?? 10;
  };
  
  const baseStyle: any = {
    minWidth: 0, // Prevents content from overflowing
    minHeight: isModal ? 0 : '100px', // No minimum height for modals (teleported)
    position: 'relative' as const, // Enable z-index stacking
    zIndex: getZIndex(), // Ensure items appear above background
    pointerEvents: 'auto' as const, // Ensure panels are interactive
  };
  
  // Hide modal plugins from grid layout (they're teleported to modal-root)
  if (isModal) {
    baseStyle.display = 'none'; // Remove from grid layout entirely
    baseStyle.height = '0';
    baseStyle.width = '0';
    baseStyle.minHeight = '0';
    baseStyle.minWidth = '0';
  }

  // Use core layout service to convert position to styles
  if (position) {
    // Handle unified positioning (grid or pixel-based)
    const posAny = position as any;
    if (position.gridColumn || position.gridRow || 
        posAny.top !== undefined || posAny.left !== undefined) {
      const positionStyles = layoutManager.convertPosition(position, {
        gridColumns: props.page.layout?.gridColumns || 12
      });
      Object.assign(baseStyle, positionStyles);
    } else if (position.x !== undefined || position.y !== undefined) {
      // Handle legacy x,y,w,h positioning
      const itemStyles = layoutManager.calculateGridItemStyles(
        {
          x: position.x,
          y: position.y,
          w: position.w,
          h: position.h
        },
        props.page.layout?.gridColumns || 12
      );
      Object.assign(baseStyle, itemStyles);
    }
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
  min-height: 0; /* Allow shrinking to fit grid cell; prevents forcing row height */
  min-width: 0; /* Allow shrinking to fit grid cell */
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
