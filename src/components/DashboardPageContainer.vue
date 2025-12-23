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
        v-for="(plugin, index) in (page.plugins || [])"
        :key="`${page.id}-${plugin.id}-${dashboardUpdateKey}`"
        class="grid-item"
        :style="[getPluginStyle(plugin), getFirstPluginStyle(index)]"
      >
        <plugin-renderer
          :plugin-id="plugin.pluginId"
          :config="normalizePluginNodeConfig(plugin, { dataSource: resolveDataSource(plugin.dataSource) })"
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
import { normalizePluginNodeConfig } from '@/plugins/presentation/helpers/normalizePluginNodeConfig';
import { computed } from 'vue';
import PluginRenderer from '@/components/PluginRenderer.vue';
import type { PageConfig } from '@/types/dashboard';
import { toPx } from '@/composables/useDashboardHeader/helpers';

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

  // Detect layout type: page layout > global layout > default (grid)
  const pageLayoutType = props.page.layout?.type;
  // We need to check the computed layout style to determine if it's flex
  // For now, check page layout type directly
  const layoutStyle = props.getPageLayoutStyle(props.page);
  const isFlexLayout = layoutStyle?.display === 'flex' || pageLayoutType === 'flex';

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
      if (positionConfig.top !== undefined) style.top = toPx(positionConfig.top);
      if (positionConfig.left !== undefined) style.left = toPx(positionConfig.left);
      if (positionConfig.right !== undefined) style.right = toPx(positionConfig.right);
      if (positionConfig.bottom !== undefined) style.bottom = toPx(positionConfig.bottom);
      if (positionConfig.width !== undefined) style.width = toPx(positionConfig.width);
      if (positionConfig.height !== undefined) style.height = toPx(positionConfig.height);
    }
    if (positionConfig.zIndex !== undefined) style.zIndex = positionConfig.zIndex;
    if (positionConfig.transform !== undefined) style.transform = positionConfig.transform;
  } else {
    // Default: if no titlePosition specified
    if (isFlexLayout) {
      // For flex layout, ensure title appears at the top
      // Use order: -1 to place it before all plugins
      const flexDirection = layoutStyle?.flexDirection || props.page.layout?.direction || 'row';
      if (flexDirection === 'row' || flexDirection === 'row-reverse') {
        // For horizontal flex, make title span full width to appear on top
        // Setting flex-basis: 100% forces it to take full width, causing it to wrap to its own line
        style.order = -1;
        style.width = '100%';
        style.flexBasis = '100%';
        style.minWidth = '100%'; // Ensure it takes full width even with nowrap
        style.height = '80px'; // Default height for flex layout title
        style.minHeight = '80px';
        // Ensure no margin-bottom so elements below are directly adjacent
        style.marginBottom = '0';
        style.marginRight = '0';
        style.marginLeft = '0';
      } else {
        // For vertical flex (column), order: -1 is sufficient (appears first)
        style.order = -1;
        style.height = '80px'; // Default height for flex layout title
        style.minHeight = '80px';
        // Ensure no margin-bottom so elements below are directly adjacent
        style.marginBottom = '0';
      }
      style.position = 'relative';
    } else {
      // Default for grid layout: place title in first row spanning all columns
      // This ensures title appears at the top and doesn't interfere with plugins
      style['grid-row'] = '1';
      style['grid-column'] = '1 / -1'; // Span all columns
      style.position = 'relative';
    }
  }
  return style;
});

// Computed style for first plugin after title in flex layout
// Ensures no gap between title and first plugin
const getFirstPluginStyle = (pluginIndex: number) => {
  // Only apply to first plugin (index 0)
  if (pluginIndex !== 0) {
    return {};
  }
  
  // Check if page has title and layout is flex
  const hasTitle = !!props.page.title;
  if (!hasTitle) {
    return {};
  }
  
  const pageLayoutType = props.page.layout?.type;
  const layoutStyle = props.getPageLayoutStyle(props.page);
  const isFlexLayout = layoutStyle?.display === 'flex' || pageLayoutType === 'flex';
  
  if (!isFlexLayout) {
    return {};
  }
  
  // For flex layout, remove margin-top (column) or margin-left (row) from first plugin
  const flexDirection = layoutStyle?.flexDirection || props.page.layout?.direction || 'row';
  const style: any = {};
  
  if (flexDirection === 'column' || flexDirection === 'column-reverse') {
    // For vertical flex, remove margin-top so it's directly below title
    style.marginTop = '0';
  } else {
    // For horizontal flex, title spans full width, so first plugin will wrap to next line
    // Remove margin-top to ensure no gap between title row and plugin row
    style.marginTop = '0';
  }
  
  return style;
};
</script>

<style scoped>
.page-container {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  /* height is set via :style binding from getPageContainerStyle (defaults to 100vh) */
  box-sizing: border-box; /* Ensure padding/border don't cause overflow */
  overflow-x: hidden; /* Prevent horizontal scrolling */
  /* Transition is set dynamically via :style binding from getPageContainerStyle */
  /* Do not set transition here to allow per-page transition configuration */
  pointer-events: none;
}

/* Opacity, visibility, transform, and transition are set dynamically via :style binding */
/* from getPageContainerStyle() to support per-page transition configurations */

.page-grid {
  width: 100%;
  /* height and minHeight are set via :style binding from getPageGridStyle (defaults to 100vh) */
  overflow-y: visible; /* Changed from auto to visible - let parent container handle scrolling */
  overflow-x: hidden; /* Prevent horizontal scrolling - content should fit within container width */
  box-sizing: border-box; /* Ensure padding doesn't cause overflow */
  pointer-events: none;
  /* Note: display, gap, and other grid properties are set via :style binding */
  /* Do not override these properties here to ensure inline styles take precedence */
}

 .page-grid .grid-item {
   height: 100%;
   width: 100%;
   min-height: 0;
   min-width: 0;
   display: flex;
   flex-direction: column;
   overflow: hidden;
   box-sizing: border-box;
 }

 .page-grid .grid-item .plugin-renderer {
   flex: 1 1 0%;
   min-height: 0;
   min-width: 0;
   height: 100%;
   width: 100%;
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
