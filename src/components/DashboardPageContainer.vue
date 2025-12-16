<template>
  <div
    class="page-container"
    :class="{ 'page-visible': isActive, 'page-hidden': !isActive }"
    :style="getPageContainerStyle(page)"
  >
    <!-- Page plugins in their own layout (grid, flex, or freeform) -->
    <div
      class="page-grid"
      :style="getPageLayoutStyle(page)"
      :key="`page-grid-${page.id}-${dashboardUpdateKey}`"
    >
      <!-- Page title inside grid (supports grid and absolute positioning) -->
      <div v-if="page.title" class="page-title" :style="[pageTitleStyle, pageTitlePositionStyle]">
        {{ page.title }}
      </div>

      <!-- Grid net div for debugging (showGrid) - only shown when showGrid is true -->
      <div
        v-if="getGridNetStyle(page)"
        class="grid-net"
        :style="getGridNetStyle(page)"
      />
      
      <!-- Plugin items -->
      <div
        v-for="plugin in (page.plugins || [])"
        :key="`${page.id}-${plugin.id}-${dashboardUpdateKey}`"
        class="grid-item"
        :style="getPluginStyle(plugin)"
      >
        <plugin-renderer
          :plugin-id="plugin.pluginId"
          :config="{ ...plugin.config, id: plugin.id, dataSource: resolveDataSource(plugin.dataSource) }"
          :theme="theme"
          :allow-pointer-events="isActive"
          :key="`${plugin.pluginId}-${plugin.id}`"
          @plugin-event="onPluginEvent"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import PluginRenderer from '@/components/PluginRenderer.vue';
import type { PageConfig } from '@/types/dashboard';

const props = defineProps<{
  page: PageConfig;
  isActive: boolean;
  dashboardUpdateKey: string | number;
  theme: any;
  getPageContainerStyle: (page: PageConfig) => any;
  getPageLayoutStyle: (page: PageConfig) => any;
  getPluginStyle: (plugin: any) => any;
  getGridNetStyle: (page: PageConfig) => any;
  resolveDataSource: (dataSource: any) => any;
}>();

const emit = defineEmits<{
  (e: 'plugin-event', payload: any): void;
}>();

const onPluginEvent = (payload: any) => emit('plugin-event', payload);

// Computed style for page title text alignment
const pageTitleStyle = computed(() => {
  const align = props.page.styles?.titleAlign || props.page.styles?.textAlign || 'center';
  return {
    textAlign: align,
  };
});

// Computed style for page title position (grid or absolute)
const pageTitlePositionStyle = computed(() => {
  const positionConfig = props.page.titlePosition;
  const style: any = {};

  if (positionConfig) {
    if (positionConfig.gridColumn || positionConfig.gridRow) {
      // Grid positioning - title is now inside page-grid, so grid positioning works correctly
      if (positionConfig.gridColumn) {
        if (positionConfig.gridColumn.start !== undefined) style['grid-column-start'] = positionConfig.gridColumn.start;
        if (positionConfig.gridColumn.end !== undefined) style['grid-column-end'] = positionConfig.gridColumn.end;
        if (positionConfig.gridColumn.span !== undefined) style['grid-column'] = `span ${positionConfig.gridColumn.span}`;
      }
      if (positionConfig.gridRow) {
        if (positionConfig.gridRow.start !== undefined) style['grid-row-start'] = positionConfig.gridRow.start;
        if (positionConfig.gridRow.end !== undefined) style['grid-row-end'] = positionConfig.gridRow.end;
        if (positionConfig.gridRow.span !== undefined) style['grid-row'] = `span ${positionConfig.gridRow.span}`;
      }
      style.position = 'relative'; // Grid items are relative within grid container
    } else if (positionConfig.top !== undefined || positionConfig.left !== undefined || positionConfig.right !== undefined || positionConfig.bottom !== undefined || positionConfig.width !== undefined || positionConfig.height !== undefined) {
      // Absolute positioning - title is inside page-grid (position: relative)
      // So absolute positioning is relative to page-grid, not page-container
      // If you need positioning relative to page-container, use fixed positioning or adjust values accordingly
      style.position = 'absolute';
      if (positionConfig.top !== undefined) style.top = typeof positionConfig.top === 'number' ? `${positionConfig.top}px` : positionConfig.top;
      if (positionConfig.left !== undefined) style.left = typeof positionConfig.left === 'number' ? `${positionConfig.left}px` : positionConfig.left;
      if (positionConfig.right !== undefined) style.right = typeof positionConfig.right === 'number' ? `${positionConfig.right}px` : positionConfig.right;
      if (positionConfig.bottom !== undefined) style.bottom = typeof positionConfig.bottom === 'number' ? `${positionConfig.bottom}px` : positionConfig.bottom;
      if (positionConfig.width !== undefined) style.width = typeof positionConfig.width === 'number' ? `${positionConfig.width}px` : positionConfig.width;
      if (positionConfig.height !== undefined) style.height = typeof positionConfig.height === 'number' ? `${positionConfig.height}px` : positionConfig.height;
    }
    if (positionConfig.zIndex !== undefined) style.zIndex = positionConfig.zIndex;
    if (positionConfig.transform !== undefined) style.transform = positionConfig.transform;
  } else {
    // Default: if no titlePosition specified, place title in first row spanning all columns
    // This ensures title appears at the top and doesn't interfere with plugins
    style['grid-row'] = '1';
    style['grid-column'] = '1 / -1'; // Span all columns
    style.position = 'relative';
  }
  return style;
});
</script>

<style scoped>
.page-container {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  transition: opacity 0.3s ease-in-out, visibility 0.3s ease-in-out;
  pointer-events: none;
}

.page-visible {
  opacity: 1;
  visibility: visible;
}

.page-hidden {
  opacity: 0;
  visibility: hidden;
}

.page-grid {
  width: 100%;
  min-height: 100%;
  height: auto;
  overflow-y: visible; /* Changed from auto to visible - let parent container handle scrolling */
  overflow-x: hidden;
  pointer-events: none;
  /* Note: display, gap, and other grid properties are set via :style binding */
  /* Do not override these properties here to ensure inline styles take precedence */
}

.page-grid .grid-item:not(:empty) {
  pointer-events: auto;
}

.page-title {
  margin: 0;
  padding: 0;
  font-size: 18px;
  font-weight: 700;
  color: #1f1f1f;
  text-align: center;
  background: transparent;
}

</style>
