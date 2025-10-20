<template>
  <div 
    class="grid-layout"
    :style="gridStyle"
  >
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
        :key="`${page.id}-${plugin.id}`"
        @plugin-event="handlePluginEvent(plugin.id, $event)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { eventBus } from '@/core/event-bus';
import PluginRenderer from '@/components/PluginRenderer.vue';
import type { PageConfig, PluginInstanceConfig } from '@/types/dashboard';

const props = defineProps<{
  page: PageConfig;
  theme?: any;
}>();

// Compute grid styles based on layout configuration
const gridStyle = computed(() => {
  const { layout } = props.page;
  return {
    display: 'grid',
    gridTemplateColumns: `repeat(${layout.gridColumns || 12}, 1fr)`,
    gap: `${layout.gap || 8}px`,
    height: '100%',
    width: '100%',
  };
});

// Compute styles for each grid item
const getItemStyle = (plugin: PluginInstanceConfig) => {
  const { position } = plugin;
  return {
    gridColumn: `span ${position?.w || 1}`,
    gridRow: `span ${position?.h || 1}`,
    minWidth: 0, // Prevents content from overflowing
    minHeight: '100px', // Minimum height for empty items
  };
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
  min-height: 100%;
  box-sizing: border-box;
}

.grid-item {
  position: relative;
  background-color: var(--theme-cardBackgroundColor, white);
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  transition: box-shadow 0.2s ease;
}

.grid-item:hover {
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 
              0 2px 4px -1px rgba(0, 0, 0, 0.06);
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
