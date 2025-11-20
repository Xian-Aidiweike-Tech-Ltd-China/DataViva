<template>
  <div class="dashboard-viewer">
    <div v-if="!dashboard" class="empty-state">
      <p>No dashboard loaded. Please load a dashboard configuration.</p>
      <button @click="loadExampleDashboard" class="btn btn-primary">
        Load Example Dashboard
      </button>
    </div>
    
    <div v-else class="dashboard-container" :style="getDashboardContainerStyle()">
      <!-- Global background layer - persists across page switches -->
      <div 
        v-if="dashboard?.globalBackground"
        class="dashboard-global-background"
        :style="getGlobalBackgroundStyle()"
      >
        <div class="global-background-plugin-container">
          <plugin-renderer
            :plugin-id="dashboard.globalBackground.pluginId || ''"
            :config="dashboard.globalBackground.config"
            :theme="dashboard?.theme"
            :allow-pointer-events="true"
            :key="`global-background`"
            @plugin-event="handleGlobalBackgroundEvent"
          />
        </div>
        <!-- Global decorative panels -->
        <div
          v-for="panel in dashboard.globalBackground.decorativePanels"
          :key="`global-panel-${panel.id}`"
          class="decorative-panel"
          :style="getDecorativePanelStyle(panel, true)"
        >
          <div v-if="panel.content" class="decorative-panel-content" v-html="getDecorativePanelContent(panel)"></div>
        </div>
      </div>
      
      <!-- Page-specific background layer - changes with page -->
      <div 
        v-if="currentPage?.background"
        class="dashboard-page-background"
        :style="getPageBackgroundStyle(currentPage)"
      >
        <div class="page-background-plugin-container">
          <plugin-renderer
            :plugin-id="currentPage.background.pluginId || ''"
            :config="currentPage.background.config"
            :theme="dashboard?.theme"
            :allow-pointer-events="true"
            :key="`${currentPage.id}-background`"
            @plugin-event="handlePageBackgroundEvent"
          />
        </div>
        <!-- Page decorative panels -->
        <div
          v-for="panel in currentPage.background.decorativePanels"
          :key="`page-panel-${panel.id}`"
          class="decorative-panel"
          :style="getDecorativePanelStyle(panel, false)"
        >
          <div v-if="panel.content" class="decorative-panel-content" v-html="getDecorativePanelContent(panel)"></div>
        </div>
      </div>
      
      <div class="dashboard-grid-layout" :style="getDashboardGridStyle()">
        <!-- Global header - visible on all pages -->
        <div 
          v-if="dashboard?.header"
          class="dashboard-header-layout"
          :style="getHeaderStyle(dashboard.header)"
        >
          <!-- Header content (title/description) - only shown if no children or explicitly enabled -->
          <div 
            v-if="(!dashboard.header.children || dashboard.header.children.length === 0) || dashboard.header.showTitle !== false"
            class="header-content" 
            :style="getHeaderContentStyle(dashboard.header)"
          >
            <h2 
              v-if="dashboard.header.showTitle !== false" 
              :style="getTitleStyle(dashboard.header)"
            >
              {{ dashboard.metadata.title }}
            </h2>
            <p 
              v-if="dashboard.header.showDescription !== false && dashboard.metadata.description"
              :style="getDescriptionStyle(dashboard.header)"
            >
              {{ dashboard.metadata.description }}
            </p>
          </div>
          
          <!-- Header children (plugins/elements) -->
          <template v-if="dashboard.header.children && dashboard.header.children.length > 0">
            <div
              v-for="child in dashboard.header.children"
              :key="child.id"
              class="header-child"
              :style="getHeaderChildStyle(child)"
            >
              <plugin-renderer
                v-if="child.pluginId"
                :plugin-id="child.pluginId"
                :config="child.config"
                :data-binding="child.dataBinding"
                :theme="dashboard.theme"
                :allow-pointer-events="true"
                :key="`header-${child.id}`"
                @plugin-event="handlePluginEvent"
              />
            </div>
          </template>
        </div>
        
        <!-- Global navigation - visible on all pages -->
        <div 
          v-if="dashboard?.navigation?.position && typeof dashboard.navigation.position === 'object'"
          class="dashboard-navigation-layout"
          :style="getNavigationStyle(dashboard.navigation)"
        >
          <!-- Use Naive UI tabs when navigation type is 'tabs' -->
          <div v-if="dashboard.navigation.type === 'tabs'" style="width: 100%;">
            <n-tabs 
              v-model:value="currentPageId"
              :type="dashboard.navigation.tabStyle?.type || 'line'"
              :size="dashboard.navigation.tabStyle?.size || 'medium'"
              class="nav-tabs"
              :style="getTabStyle()"
            >
              <n-tab-pane 
                v-for="page in dashboard.pages" 
                :key="page.id"
                :name="page.id"
                :tab="page.title"
              />
            </n-tabs>
          </div>
          
          <!-- Use Naive UI buttons when navigation type is 'buttons' -->
          <template v-else>
            <!-- Render page navigation buttons -->
            <n-button 
              v-for="page in dashboard.pages" 
              :key="page.id"
              @click="switchPage(page.id)"
              :type="getButtonType(page.id)"
              :size="dashboard.navigation.buttonStyle?.size || 'small'"
              :round="dashboard.navigation.buttonStyle?.shape === 'round'"
              :circle="dashboard.navigation.buttonStyle?.shape === 'circle'"
              :dashed="dashboard.navigation.buttonStyle?.variant === 'dashed'"
              :text="dashboard.navigation.buttonStyle?.variant === 'text'"
              :style="getButtonStyle(page.id)"
              class="nav-button"
            >
              <template v-if="page.icon">
                <span class="nav-button-icon">{{ page.icon }}</span>
              </template>
              {{ page.title }}
            </n-button>
            
            <!-- Render custom navigation buttons -->
            <n-button 
              v-for="btn in dashboard.navigation.customButtons" 
              :key="btn.id"
              @click="handleCustomButton(btn)"
              :disabled="btn.disabled"
              :size="dashboard.navigation.buttonStyle?.size || 'small'"
              :round="dashboard.navigation.buttonStyle?.shape === 'round'"
              :circle="dashboard.navigation.buttonStyle?.shape === 'circle'"
              :dashed="dashboard.navigation.buttonStyle?.variant === 'dashed'"
              :text="dashboard.navigation.buttonStyle?.variant === 'text'"
              :style="getCustomButtonStyle(btn)"
              class="nav-button"
            >
              <template v-if="btn.icon">
                <span class="nav-button-icon">{{ btn.icon }}</span>
              </template>
              {{ btn.label }}
            </n-button>
          </template>
        </div>
        
        <!-- Render all pages with their own grid layouts -->
        <div
          v-for="page in dashboard.pages"
          :key="`page-${page.id}`"
          class="page-container"
          :class="{ 'page-visible': page.id === currentPageId, 'page-hidden': page.id !== currentPageId }"
          :style="getPageContainerStyle(page)"
        >
          <!-- Page plugins in their own grid -->
          <div 
            class="page-grid" 
            :style="getPageGridStyle(page)"
            :key="`page-grid-${page.id}-${dashboardUpdateKey}`"
          >
            <div
              v-for="plugin in page.plugins"
              :key="`${page.id}-${plugin.id}-${dashboardUpdateKey}`"
              class="grid-item"
              :style="getPluginStyle(plugin)"
            >
              <plugin-renderer
                :plugin-id="plugin.pluginId"
                :config="{ ...plugin.config, id: plugin.id, dataSource: resolveDataSource(plugin.dataSource) }"
                :theme="dashboard?.theme"
                :allow-pointer-events="page.id === currentPageId"
                :key="`${plugin.pluginId}-${plugin.id}`"
                @plugin-event="handlePluginEvent"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useDashboardStore } from '@/stores/dashboard';
import PluginRenderer from '@/components/PluginRenderer.vue';
import { eventBus } from '@/core/event-bus';
import type { DashboardConfig, PageConfig } from '@/types/dashboard';
import { NButton, NTabs, NTabPane } from 'naive-ui';

const dashboardStore = useDashboardStore();
const currentPageId = ref<string>('');

// Add a reactive key that changes when dashboard updates to force re-render
const dashboardUpdateKey = ref(0);

const dashboard = computed<DashboardConfig | null>(() => dashboardStore.currentDashboard);

// Watch for dashboard changes and increment key to force re-render
// Use flush: 'post' to ensure smooth updates
watch(() => dashboardStore.currentDashboard, (newDashboard, oldDashboard) => {
  if (newDashboard && newDashboard !== oldDashboard) {
    // Use requestAnimationFrame to batch the key update for smoother rendering
    requestAnimationFrame(() => {
      dashboardUpdateKey.value++;
      console.log('[DashboardViewer] Dashboard updated (key:', dashboardUpdateKey.value + '), pages:', newDashboard.pages?.length);
    });
  }
}, { deep: true, flush: 'post' });
const currentPage = computed<PageConfig | undefined>(() => {
  if (!dashboard.value) return undefined;
  return dashboard.value.pages.find(page => page.id === currentPageId.value) || 
         dashboard.value.pages[0];
});

// Resolve data source reference to full configuration
const resolveDataSource = (dataSourceRef: string | any): any => {
  
  if (!dataSourceRef || typeof dataSourceRef !== 'string') {
    return dataSourceRef; // Return as-is if not a string reference
  }
  
  // Check if dashboard has dataSources section (new format)
  if (dashboard.value && (dashboard.value as any).dataSources) {
    const dataSources = (dashboard.value as any).dataSources;
    
    if (dataSources[dataSourceRef]) {
      return dataSources[dataSourceRef];
    }
  }
  
  // Fallback: return the reference as-is (for backward compatibility)
  console.warn(`[DashboardViewer] Data source ${dataSourceRef} not found in dataSources section`);
  return dataSourceRef;
};

// Global background style - persists across page switches
const getGlobalBackgroundStyle = () => {
  if (!dashboard.value?.globalBackground) return {};
  
  return {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    zIndex: 1, // Lowest z-index for global background
    pointerEvents: 'auto' as const,
  };
};

// Page-specific background style - changes with page
const getPageBackgroundStyle = (page: any) => {
  if (!page?.background) return {};
  
  return {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    zIndex: 2, // Higher than global background
    pointerEvents: 'auto' as const,
    ...page.background
  };
};

// Get decorative panel style based on positioning type
const getDecorativePanelStyle = (panel: any, isGlobal: boolean) => {
  const style: Record<string, any> = {
    position: 'absolute' as const,
    pointerEvents: 'none' as const,
    zIndex: panel.styles?.zIndex || (isGlobal ? 1.5 : 2.5),
  };

  // Apply custom styles
  if (panel.styles) {
    if (panel.styles.backgroundColor) {
      style.backgroundColor = panel.styles.backgroundColor;
    }
    if (panel.styles.backgroundImage) {
      style.backgroundImage = panel.styles.backgroundImage;
    }
    if (panel.styles.backgroundGradient) {
      const grad = panel.styles.backgroundGradient;
      const colors = grad.colors.join(', ');
      if (grad.type === 'linear') {
        const angle = grad.angle || 0;
        style.backgroundImage = `linear-gradient(${angle}deg, ${colors})`;
      } else {
        const position = grad.position || 'center';
        style.backgroundImage = `radial-gradient(${position}, ${colors})`;
      }
    }
    if (panel.styles.border) {
      style.border = panel.styles.border;
    }
    if (panel.styles.borderRight) {
      style.borderRight = panel.styles.borderRight;
    }
    if (panel.styles.borderLeft) {
      style.borderLeft = panel.styles.borderLeft;
    }
    if (panel.styles.borderRadius) {
      style.borderRadius = panel.styles.borderRadius;
    }
    if (panel.styles.opacity !== undefined) {
      style.opacity = panel.styles.opacity;
    }
    if (panel.styles.backdropFilter) {
      style.backdropFilter = panel.styles.backdropFilter;
    }
    if (panel.styles.boxShadow) {
      style.boxShadow = panel.styles.boxShadow;
    }
    if (panel.styles.transform) {
      style.transform = panel.styles.transform;
    }
  }

  // Apply positioning
  if (panel.position.type === 'grid') {
    // Convert grid coordinates to absolute positioning
    const gridConfig = (dashboard.value as any)?.layout?.grid || {};
    const numColumns = typeof gridConfig.columns === 'number' ? gridConfig.columns : 12;
    const numRows = typeof gridConfig.rows === 'number' ? gridConfig.rows : 24;
    const gap = gridConfig.gap || '12px';
    const gapValue = parseFloat(gap) || 12;
    const gapUnit = gap.replace(/[\d.]/g, '') || 'px';
    
    // Calculate column position and width
    if (panel.position.gridColumn) {
      const colStart = panel.position.gridColumn.start || 1;
      const colEnd = panel.position.gridColumn.end || (panel.position.gridColumn.start + (panel.position.gridColumn.span || 1));
      const colSpan = colEnd - colStart;
      
      // Calculate left position: (colStart - 1) / numColumns * 100%
      const leftPercent = ((colStart - 1) / numColumns) * 100;
      // Calculate width: colSpan / numColumns * 100%
      const widthPercent = (colSpan / numColumns) * 100;
      
      style.left = `${leftPercent}%`;
      style.width = `${widthPercent}%`;
    }
    
    // Calculate row position and height
    if (panel.position.gridRow) {
      const rowStart = panel.position.gridRow.start || 1;
      const rowEnd = panel.position.gridRow.end || numRows + 1; // Default to end of grid
      const rowSpan = rowEnd - rowStart;
      
      // Calculate top position: (rowStart - 1) / numRows * 100%
      const topPercent = ((rowStart - 1) / numRows) * 100;
      
      // If rowEnd extends to or beyond the last row, use bottom: 0 instead of height
      if (rowEnd >= numRows) {
        style.top = `${topPercent}%`;
        style.bottom = '0%';
      } else {
        // Calculate height: rowSpan / numRows * 100%
        const heightPercent = (rowSpan / numRows) * 100;
        style.top = `${topPercent}%`;
        style.height = `${heightPercent}%`;
      }
    }
  } else {
    // Absolute positioning
    if (panel.position.top !== undefined) style.top = panel.position.top;
    if (panel.position.left !== undefined) style.left = panel.position.left;
    if (panel.position.right !== undefined) style.right = panel.position.right;
    if (panel.position.bottom !== undefined) style.bottom = panel.position.bottom;
    if (panel.position.width !== undefined) style.width = panel.position.width;
    if (panel.position.height !== undefined) style.height = panel.position.height;
  }

  return style;
};

// Get decorative panel content
const getDecorativePanelContent = (panel: any): string => {
  if (!panel.content) return '';
  
  switch (panel.content.type) {
    case 'text':
      return panel.content.value || '';
    case 'icon':
      return panel.content.value || '';
    case 'image':
      return `<img src="${panel.content.value || ''}" alt="Decorative" style="width: 100%; height: 100%; object-fit: cover;" />`;
    case 'html':
      return panel.content.html || '';
    default:
      return '';
  }
};

// Page container style (for inner shadows, etc.)
const getPageContainerStyle = (page: any) => {
  const style: any = {
    boxShadow: 'none' // Explicitly disable shadow
  };
  
  // Get inner shadow from page config or theme
  const pageInnerShadow = page?.innerShadow;
  const themeInnerShadow = dashboard.value?.theme?.commonStyles?.page?.innerShadow;
  const innerShadow = pageInnerShadow || themeInnerShadow;
  
  if (innerShadow) {
    const boxShadow = generateInnerShadow(innerShadow);
    if (boxShadow) {
      style.boxShadow = boxShadow;
    }
  }
  
  return style;
};

// Helper function to generate multi-layer background styles
const generateMultiLayerBackground = (background: any): Record<string, any> => {
  const styles: Record<string, any> = {};
  
  if (!background) return styles;
  
  // Ensure background extends into border area
  styles.backgroundOrigin = 'border-box';
  
  // Array to store multiple background layers (in order: color, pattern, gradient, image)
  const backgroundLayers: string[] = [];
  const backgroundSizes: string[] = [];
  const backgroundPositions: string[] = [];
  const backgroundRepeats: string[] = [];
  
  // 1. Solid color (bottom layer)
  if (background.color && (!background.type || background.type === 'solid')) {
    styles.backgroundColor = background.color;
  }
  
  // 2. Pattern (second layer)
  if (background.pattern) {
    const pattern = background.pattern;
    if (pattern.type === 'grid') {
      backgroundLayers.push(`linear-gradient(${pattern.color || 'rgba(255,255,255,0.1)'} 1px, transparent 1px), linear-gradient(90deg, ${pattern.color || 'rgba(255,255,255,0.1)'} 1px, transparent 1px)`);
      backgroundSizes.push(`${pattern.size || 30}px ${pattern.size || 30}px`);
      backgroundPositions.push('center');
      backgroundRepeats.push('repeat');
    } else if (pattern.type === 'dots') {
      backgroundLayers.push(`radial-gradient(circle, ${pattern.color || 'rgba(255,255,255,0.1)'} 1px, transparent 1px)`);
      backgroundSizes.push(`${pattern.size || 30}px ${pattern.size || 30}px`);
      backgroundPositions.push('center');
      backgroundRepeats.push('repeat');
    }
  }
  
  // 3. Gradient (third layer)
  if (background.gradient) {
    const gradient = background.gradient;
    const colors = gradient.colors.join(', ');
    if (gradient.type === 'linear') {
      const angle = gradient.angle || 0;
      backgroundLayers.push(`linear-gradient(${angle}deg, ${colors})`);
    } else {
      const position = gradient.position || 'center';
      backgroundLayers.push(`radial-gradient(${position}, ${colors})`);
    }
    backgroundSizes.push('100% 100%');
    backgroundPositions.push('center');
    backgroundRepeats.push('no-repeat');
  }
  
  // 4. Image (top layer)
  if (background.image && background.image.url) {
    backgroundLayers.push(`url(${background.image.url})`);
    backgroundSizes.push(background.image.size || '100% 100%');
    backgroundPositions.push(background.image.position || 'center');
    backgroundRepeats.push(background.image.repeat || 'no-repeat');
  }
  
  // Apply combined backgrounds
  if (backgroundLayers.length > 0) {
    styles.backgroundImage = backgroundLayers.join(', ');
    styles.backgroundSize = backgroundSizes.join(', ');
    styles.backgroundPosition = backgroundPositions.join(', ');
    styles.backgroundRepeat = backgroundRepeats.join(', ');
  }
  
  // Apply opacity if specified at top level
  if (background.opacity !== undefined) {
    styles.opacity = background.opacity;
  }
  
  return styles;
};

// Helper function to generate inner shadow styles
const generateInnerShadow = (innerShadow: any): string => {
  if (!innerShadow) return '';
  
  const shadows: string[] = [];
  
  // Generate inset shadows for each specified side
  if (innerShadow.top) {
    shadows.push(`inset 0 ${innerShadow.top.size || 10}px ${innerShadow.top.blur || 10}px -${innerShadow.top.spread || 0}px ${innerShadow.top.color || 'rgba(0, 0, 0, 0.3)'}`);
  }
  if (innerShadow.bottom) {
    shadows.push(`inset 0 -${innerShadow.bottom.size || 10}px ${innerShadow.bottom.blur || 10}px -${innerShadow.bottom.spread || 0}px ${innerShadow.bottom.color || 'rgba(0, 0, 0, 0.3)'}`);
  }
  if (innerShadow.left) {
    shadows.push(`inset ${innerShadow.left.size || 10}px 0 ${innerShadow.left.blur || 10}px -${innerShadow.left.spread || 0}px ${innerShadow.left.color || 'rgba(0, 0, 0, 0.3)'}`);
  }
  if (innerShadow.right) {
    shadows.push(`inset -${innerShadow.right.size || 10}px 0 ${innerShadow.right.blur || 10}px -${innerShadow.right.spread || 0}px ${innerShadow.right.color || 'rgba(0, 0, 0, 0.3)'}`);
  }
  
  return shadows.join(', ');
};

// Dashboard container style
const getDashboardContainerStyle = () => {
  const style: any = {
    boxShadow: 'none' // Explicitly disable shadow
  };
  
  // Get inner shadow from dashboard config or theme
  const dashboardInnerShadow = dashboard.value?.innerShadow;
  const themeInnerShadow = dashboard.value?.theme?.commonStyles?.dashboard?.innerShadow;
  const innerShadow = dashboardInnerShadow || themeInnerShadow;
  
  if (innerShadow) {
    const boxShadow = generateInnerShadow(innerShadow);
    if (boxShadow) {
      style.boxShadow = boxShadow;
    }
  }
  
  return style;
};

// Dashboard outer grid style computation
const getDashboardGridStyle = () => {
  const gridConfig = (dashboard.value as any)?.layout?.grid || {};
  
  const numColumns = typeof gridConfig.columns === 'number' ? gridConfig.columns : 12;
  const numRows = typeof gridConfig.rows === 'number' ? gridConfig.rows : 6;
  const showGrid = gridConfig.showGrid !== undefined ? gridConfig.showGrid : false;
  const gridColor = gridConfig.gridColor || 'rgba(255, 0, 0, 0.15)';
  const gap = gridConfig.gap || '8px';
  
  const style: any = {
    display: 'grid',
    gridTemplateColumns: `repeat(${numColumns}, 1fr)`,
    gridTemplateRows: `repeat(${numRows}, 1fr)`,
    gap: gap
  };
  
  // Show grid lines for debugging if enabled
  if (showGrid) {
    style.backgroundImage = `linear-gradient(to right, ${gridColor} 1px, transparent 1px),
                             linear-gradient(to bottom, ${gridColor} 1px, transparent 1px)`;
    style.backgroundSize = `calc((100% + ${gap}) / ${numColumns} - ${gap}) 100%, 100% calc((100% + ${gap}) / ${numRows} - ${gap})`;
  }
  
  return style;
};

// Page grid style computation - uses global grid configuration
const getPageGridStyle = (page: any) => {
  // Use global grid configuration from dashboard
  const gridConfig = (dashboard.value as any)?.layout?.grid || {};
  
  // Page-specific grid overrides
  const pageLayout = page?.layout || {};
  const pageGridConfig = pageLayout.gridColumns ? {
    columns: pageLayout.gridColumns,
    rows: pageLayout.gridRows,
    gap: `${pageLayout.gap}px`,
    gridColor: pageLayout.gridColor,
    showGrid: pageLayout.showGrid,
    padding: pageLayout.padding
  } : {};
  
  // Convert simple numbers to CSS grid template values
  const columns = typeof gridConfig.columns === 'number' 
    ? `repeat(${gridConfig.columns}, 1fr)` 
    : gridConfig.columns || 'repeat(12, 1fr)';
  
  const rows = typeof gridConfig.rows === 'number' 
    ? `repeat(${gridConfig.rows}, 1fr)` 
    : gridConfig.rows || 'repeat(6, 1fr)';
  
  const numColumns = typeof pageGridConfig.columns !== 'undefined' ? pageGridConfig.columns : (typeof gridConfig.columns === 'number' ? gridConfig.columns : 12);
  const numRows = typeof pageGridConfig.rows !== 'undefined' ? pageGridConfig.rows : (typeof gridConfig.rows === 'number' ? gridConfig.rows : 6);
  const showGrid = typeof pageGridConfig.showGrid !== 'undefined' ? pageGridConfig.showGrid : (gridConfig.showGrid !== undefined ? gridConfig.showGrid : false);
  const gridColor = pageGridConfig.gridColor || gridConfig.gridColor || 'rgba(255, 0, 0, 0.15)';
  
  const gap = pageGridConfig.gap || gridConfig.gap || '8px';
  // Use default padding of 16px if not specified (schema default)
  const padding = pageGridConfig.padding !== undefined 
    ? pageGridConfig.padding 
    : (gridConfig.padding !== undefined ? gridConfig.padding : '16px');
  
  const style: any = {
    display: 'grid',
    gridTemplateColumns: columns,
    gridTemplateRows: rows,
    gap: gap,
    padding: padding,
    width: '100%',
    height: '100%',
    minHeight: '100vh',
    boxSizing: 'border-box' as const
  };
  
  // Show grid lines for debugging if enabled
  if (showGrid) {
    style.backgroundImage = `linear-gradient(to right, ${gridColor} 1px, transparent 1px),
                             linear-gradient(to bottom, ${gridColor} 1px, transparent 1px)`;
    style.backgroundSize = `calc((100% + ${gap}) / ${numColumns} - ${gap}) 100%, 100% calc((100% + ${gap}) / ${numRows} - ${gap})`;
  }
  
  return style;
};

// Unified positioning utility function
const getUnifiedPositionStyle = (position: any, defaultZIndex: number = 10) => {
  const baseStyle: any = {
    'z-index': position?.zIndex || defaultZIndex,
    'pointer-events': 'auto' as const,
  };

  // Handle grid-based positioning (preferred)
  if (position?.gridColumn || position?.gridRow) {
    // Use CSS Grid positioning
    if (position.gridColumn) {
      if (position.gridColumn.start) {
        baseStyle['grid-column-start'] = position.gridColumn.start;
      }
      if (position.gridColumn.end) {
        baseStyle['grid-column-end'] = position.gridColumn.end;
      }
      if (position.gridColumn.span) {
        baseStyle['grid-column'] = `span ${position.gridColumn.span}`;
      }
    }
    
    if (position.gridRow) {
      if (position.gridRow.start) {
        baseStyle['grid-row-start'] = position.gridRow.start;
      }
      if (position.gridRow.end) {
        baseStyle['grid-row-end'] = position.gridRow.end;
      }
      if (position.gridRow.span) {
        baseStyle['grid-row'] = `span ${position.gridRow.span}`;
      }
    }
  } else if (position?.x !== undefined || position?.y !== undefined) {
    // Handle x,y,w,h positioning (like panels) - use grid positioning
    if (position.w !== undefined) {
      baseStyle['grid-column'] = `span ${position.w} / span ${position.w}`;
    }
    if (position.h !== undefined) {
      baseStyle['grid-row'] = `span ${position.h} / span ${position.h}`;
    }
    if (position.x !== undefined) {
      baseStyle['grid-column-start'] = position.x + 1; // CSS grid is 1-indexed
    }
    if (position.y !== undefined) {
      baseStyle['grid-row-start'] = position.y + 1; // CSS grid is 1-indexed
    }
  } else {
    // Fallback to pixel-based positioning
    baseStyle.position = 'absolute' as const;
    if (position?.top !== undefined) {
      baseStyle.top = typeof position.top === 'number' 
        ? `${position.top}px` 
        : position.top;
    }
    if (position?.left !== undefined) {
      baseStyle.left = typeof position.left === 'number' 
        ? `${position.left}px` 
        : position.left;
    }
    if (position?.right !== undefined) {
      baseStyle.right = typeof position.right === 'number' 
        ? `${position.right}px` 
        : position.right;
    }
    if (position?.width !== undefined) {
      baseStyle.width = typeof position.width === 'number' 
        ? `${position.width}px` 
        : position.width;
    }
    if (position?.height !== undefined) {
      baseStyle.height = typeof position.height === 'number' 
        ? `${position.height}px` 
        : position.height;
    }
  }

  return baseStyle;
};

// Header style computation
const getHeaderStyle = (headerConfig: any) => {
  // Use grid positioning instead of absolute
  const baseStyle: any = {
    'z-index': headerConfig.position?.zIndex || 20,
    'pointer-events': 'auto' as const,
    position: 'relative' as const, // Enable absolute positioning for children
  };
  
  // If header has children, make it a grid container
  // Otherwise, keep it as flex for title/description layout
  if (headerConfig.children && headerConfig.children.length > 0) {
    // Use CSS Grid for children layout
    const gridColumns = headerConfig.gridColumns || 12;
    const gridRows = headerConfig.gridRows || 1;
    const gap = headerConfig.gap || '8px';
    
    baseStyle.display = 'grid';
    baseStyle.gridTemplateColumns = `repeat(${gridColumns}, 1fr)`;
    baseStyle.gridTemplateRows = `repeat(${gridRows}, 1fr)`;
    baseStyle.gap = gap;
  } else {
    // Default to flex for title/description layout
    baseStyle.display = 'flex';
    baseStyle.flexDirection = 'column';
    baseStyle.justifyContent = 'center';
  }
  
  // Apply grid positioning for header itself
  const position = headerConfig.position;
  if (position?.gridColumn || position?.gridRow) {
    // Use CSS Grid positioning
    if (position.gridColumn) {
      if (position.gridColumn.start) {
        baseStyle['grid-column-start'] = position.gridColumn.start;
      }
      if (position.gridColumn.end) {
        baseStyle['grid-column-end'] = position.gridColumn.end;
      }
      if (position.gridColumn.span) {
        baseStyle['grid-column'] = `span ${position.gridColumn.span}`;
      }
    }
    
    if (position.gridRow) {
      if (position.gridRow.start) {
        baseStyle['grid-row-start'] = position.gridRow.start;
      }
      if (position.gridRow.end) {
        baseStyle['grid-row-end'] = position.gridRow.end;
      }
      if (position.gridRow.span) {
        baseStyle['grid-row'] = `span ${position.gridRow.span}`;
      }
    }
  } else {
    // Fallback: use getUnifiedPositionStyle for legacy positioning
    Object.assign(baseStyle, getUnifiedPositionStyle(headerConfig.position, 20));
  }
  
  // Get theme background if available
  const themeBackground = dashboard.value?.theme?.commonStyles?.header?.background;
  
  // Merge theme background with config background (config takes priority)
  const mergedBackground = headerConfig.background || themeBackground;
  
  // Apply background from config or theme using multi-layer support
  if (mergedBackground) {
    // If background is a string (CSS gradient/color), apply directly
    if (typeof mergedBackground === 'string') {
      baseStyle.background = mergedBackground;
    } else {
      // If it's an object, use multi-layer background generation
      const bgStyles = generateMultiLayerBackground(mergedBackground);
      Object.assign(baseStyle, bgStyles);
      
      // Apply blur if specified
      if (mergedBackground.blur) {
        baseStyle.backdropFilter = `blur(${mergedBackground.blur}px)`;
      }
    }
  }
  
  // Apply backdropFilter directly from config (takes priority over background.blur)
  if (headerConfig.backdropFilter) {
    baseStyle.backdropFilter = headerConfig.backdropFilter;
  }
  
  // Apply borderBottom from config
  if (headerConfig.borderBottom) {
    baseStyle.borderBottom = headerConfig.borderBottom;
  }
  
  // Apply borderImage from config
  if (headerConfig.borderImage) {
    baseStyle.borderImage = headerConfig.borderImage;
  }
  
  // Apply boxShadow from config
  if (headerConfig.boxShadow !== undefined) {
    baseStyle.boxShadow = headerConfig.boxShadow;
  }
  
  // Apply borderRadius from config
  if (headerConfig.borderRadius !== undefined) {
    baseStyle.borderRadius = headerConfig.borderRadius;
  }
  
  // Apply border from config (legacy support)
  if (headerConfig.border) {
    baseStyle.border = `${headerConfig.border.width || '1px'} solid ${headerConfig.border.color || '#e2e8f0'}`;
    if (headerConfig.border.radius) {
      baseStyle.borderRadius = `${headerConfig.border.radius}px`;
    }
  }
  
  // Apply padding from config
  if (headerConfig.padding) {
    baseStyle.padding = typeof headerConfig.padding === 'number' 
      ? `${headerConfig.padding}px` 
      : headerConfig.padding;
  }
  
  return baseStyle;
};

// Header content alignment style
const getHeaderContentStyle = (headerConfig: any) => {
  const style: any = {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    width: '100%'
  };
  
  if (headerConfig.titleAlignment) {
    style.justifyContent = headerConfig.titleAlignment.vertical === 'top' ? 'flex-start' :
                          headerConfig.titleAlignment.vertical === 'bottom' ? 'flex-end' : 'center';
    style.alignItems = headerConfig.titleAlignment.horizontal === 'left' ? 'flex-start' :
                      headerConfig.titleAlignment.horizontal === 'right' ? 'flex-end' : 'center';
  } else {
    style.justifyContent = 'center';
    style.alignItems = 'center';
  }
  
  return style;
};

// Title style computation
const getTitleStyle = (headerConfig: any) => {
  const style: any = {};
  
  if (headerConfig.titleStyle) {
    const titleStyle = headerConfig.titleStyle;
    if (titleStyle.fontSize) style.fontSize = titleStyle.fontSize;
    if (titleStyle.fontWeight) style.fontWeight = titleStyle.fontWeight;
    if (titleStyle.color) style.color = titleStyle.color;
    if (titleStyle.textAlign) style.textAlign = titleStyle.textAlign;
    if (titleStyle.margin) style.margin = titleStyle.margin;
    if (titleStyle.lineHeight) style.lineHeight = titleStyle.lineHeight;
    if (titleStyle.fontFamily) style.fontFamily = titleStyle.fontFamily;
    if (titleStyle.textShadow) style.textShadow = titleStyle.textShadow;
    if (titleStyle.letterSpacing) style.letterSpacing = titleStyle.letterSpacing;
  } else {
    // Default styles
    style.fontSize = '24px';
    style.fontWeight = 'bold';
    style.color = '#ffffff';
    style.textAlign = 'center';
    style.margin = '0';
    style.lineHeight = '1.2';
  }
  
  return style;
};

// Description style computation
const getDescriptionStyle = (headerConfig: any) => {
  const style: any = {};
  
  if (headerConfig.descriptionStyle) {
    const descStyle = headerConfig.descriptionStyle;
    if (descStyle.fontSize) style.fontSize = descStyle.fontSize;
    if (descStyle.fontWeight) style.fontWeight = descStyle.fontWeight;
    if (descStyle.color) style.color = descStyle.color;
    if (descStyle.textAlign) style.textAlign = descStyle.textAlign;
    if (descStyle.margin) style.margin = descStyle.margin;
    if (descStyle.lineHeight) style.lineHeight = descStyle.lineHeight;
    if (descStyle.fontFamily) style.fontFamily = descStyle.fontFamily;
    if (descStyle.opacity !== undefined) style.opacity = descStyle.opacity;
  } else {
    // Default styles
    style.fontSize = '14px';
    style.color = '#e2e8f0';
    style.textAlign = 'center';
    style.margin = '4px 0 0 0';
    style.opacity = 0.8;
  }
  
  return style;
};

// Header child style computation (supports both grid and absolute positioning)
const getHeaderChildStyle = (child: any) => {
  const baseStyle: any = {
    'z-index': child.position?.zIndex || 10,
    'pointer-events': 'auto' as const,
  };
  
  const position = child.position;
  
  // Handle grid-based positioning (preferred)
  if (position?.gridColumn || position?.gridRow) {
    // Use CSS Grid positioning
    if (position.gridColumn) {
      if (position.gridColumn.start) {
        baseStyle['grid-column-start'] = position.gridColumn.start;
      }
      if (position.gridColumn.end) {
        baseStyle['grid-column-end'] = position.gridColumn.end;
      }
      if (position.gridColumn.span) {
        baseStyle['grid-column'] = `span ${position.gridColumn.span}`;
      }
    }
    
    if (position.gridRow) {
      if (position.gridRow.start) {
        baseStyle['grid-row-start'] = position.gridRow.start;
      }
      if (position.gridRow.end) {
        baseStyle['grid-row-end'] = position.gridRow.end;
      }
      if (position.gridRow.span) {
        baseStyle['grid-row'] = `span ${position.gridRow.span}`;
      }
    }
  } else if (position?.x !== undefined || position?.y !== undefined) {
    // Handle x,y,w,h positioning - use grid positioning
    if (position.w !== undefined) {
      baseStyle['grid-column'] = `span ${position.w} / span ${position.w}`;
    }
    if (position.h !== undefined) {
      baseStyle['grid-row'] = `span ${position.h} / span ${position.h}`;
    }
    if (position.x !== undefined) {
      baseStyle['grid-column-start'] = position.x + 1; // CSS grid is 1-indexed
    }
    if (position.y !== undefined) {
      baseStyle['grid-row-start'] = position.y + 1; // CSS grid is 1-indexed
    }
  } else {
    // Fallback to pixel-based absolute positioning
    baseStyle.position = 'absolute' as const;
    if (position?.top !== undefined) {
      baseStyle.top = typeof position.top === 'number' 
        ? `${position.top}px` 
        : position.top;
    }
    if (position?.left !== undefined) {
      baseStyle.left = typeof position.left === 'number' 
        ? `${position.left}px` 
        : position.left;
    }
    if (position?.right !== undefined) {
      baseStyle.right = typeof position.right === 'number' 
        ? `${position.right}px` 
        : position.right;
    }
    if (position?.bottom !== undefined) {
      baseStyle.bottom = typeof position.bottom === 'number' 
        ? `${position.bottom}px` 
        : position.bottom;
    }
    if (position?.width !== undefined) {
      baseStyle.width = typeof position.width === 'number' 
        ? `${position.width}px` 
        : position.width;
    }
    if (position?.height !== undefined) {
      baseStyle.height = typeof position.height === 'number' 
        ? `${position.height}px` 
        : position.height;
    }
  }
  
  // Apply custom styles if provided
  if (child.styles) {
    Object.assign(baseStyle, child.styles);
  }
  
  return baseStyle;
};

// Navigation style computation
const getNavigationStyle = (navigationConfig: any) => {
  const baseStyle: any = {
    'z-index': navigationConfig.position?.zIndex || 10,
    'pointer-events': 'auto',
  };
  
  const position = navigationConfig.position;
  
  // Handle grid-based positioning (preferred)
  if (position?.gridColumn || position?.gridRow) {
    // Use CSS Grid positioning
    if (position.gridColumn) {
      if (position.gridColumn.start) {
        baseStyle['grid-column-start'] = position.gridColumn.start;
      }
      if (position.gridColumn.end) {
        baseStyle['grid-column-end'] = position.gridColumn.end;
      }
      if (position.gridColumn.span) {
        baseStyle['grid-column'] = `span ${position.gridColumn.span}`;
      }
    }
    
    if (position.gridRow) {
      if (position.gridRow.start) {
        baseStyle['grid-row-start'] = position.gridRow.start;
      }
      if (position.gridRow.end) {
        baseStyle['grid-row-end'] = position.gridRow.end;
      }
      if (position.gridRow.span) {
        baseStyle['grid-row'] = `span ${position.gridRow.span}`;
      }
    }
    
    // Set flex direction based on grid dimensions
    if (position.gridColumn && position.gridRow) {
      const colSpan = (position.gridColumn.end || position.gridColumn.start + (position.gridColumn.span || 1)) - position.gridColumn.start;
      const rowSpan = (position.gridRow.end || position.gridRow.start + (position.gridRow.span || 1)) - position.gridRow.start;
      
      // If column is narrow and row is tall, use vertical layout
      if (colSpan < rowSpan) {
        baseStyle.flexDirection = 'column';
        baseStyle.alignItems = navigationConfig.alignment?.horizontal || 'center';
        baseStyle.justifyContent = navigationConfig.alignment?.vertical || 'flex-start';
      } else {
        // Otherwise use horizontal layout (default)
        baseStyle.flexDirection = 'row';
        baseStyle.justifyContent = navigationConfig.alignment?.horizontal || 'center';
        baseStyle.alignItems = navigationConfig.alignment?.vertical || 'center';
      }
    } else {
      // Default to horizontal layout if only one dimension is specified
      baseStyle.flexDirection = navigationConfig.alignment?.direction || 'row';
      baseStyle.justifyContent = navigationConfig.alignment?.horizontal || 'center';
      baseStyle.alignItems = navigationConfig.alignment?.vertical || 'center';
    }
  } else if (position?.x !== undefined || position?.y !== undefined) {
    // Handle x,y,w,h positioning - use grid positioning
    if (position.w !== undefined) {
      baseStyle['grid-column'] = `span ${position.w} / span ${position.w}`;
    }
    if (position.h !== undefined) {
      baseStyle['grid-row'] = `span ${position.h} / span ${position.h}`;
    }
    if (position.x !== undefined) {
      baseStyle['grid-column-start'] = position.x + 1; // CSS grid is 1-indexed
    }
    if (position.y !== undefined) {
      baseStyle['grid-row-start'] = position.y + 1; // CSS grid is 1-indexed
    }
    
    // Default to horizontal layout
    baseStyle.flexDirection = navigationConfig.alignment?.direction || 'row';
    baseStyle.justifyContent = navigationConfig.alignment?.horizontal || 'center';
    baseStyle.alignItems = navigationConfig.alignment?.vertical || 'center';
  } else {
    // Fallback to pixel-based absolute positioning
    baseStyle.position = 'absolute' as const;
    if (position) {
      if (position.top !== undefined) {
        baseStyle.top = typeof position.top === 'number' ? `${position.top}px` : position.top;
      }
      if (position.left !== undefined) {
        baseStyle.left = typeof position.left === 'number' ? `${position.left}px` : position.left;
      }
      if (position.right !== undefined) {
        baseStyle.right = typeof position.right === 'number' ? `${position.right}px` : position.right;
      }
      if (position.bottom !== undefined) {
        baseStyle.bottom = typeof position.bottom === 'number' ? `${position.bottom}px` : position.bottom;
      }
      if (position.width !== undefined) {
        baseStyle.width = typeof position.width === 'number' ? `${position.width}px` : position.width;
      }
      if (position.height !== undefined) {
        baseStyle.height = typeof position.height === 'number' ? `${position.height}px` : position.height;
      }
    }
    
    // Default to horizontal layout if no grid positioning
    baseStyle.flexDirection = navigationConfig.alignment?.direction || 'row';
    baseStyle.justifyContent = navigationConfig.alignment?.horizontal || 'center';
    baseStyle.alignItems = navigationConfig.alignment?.vertical || 'center';
  }
  
  // Apply alignment from config
  if (navigationConfig.alignment) {
    if (navigationConfig.alignment.gap) {
      baseStyle.gap = navigationConfig.alignment.gap;
    }
    if (navigationConfig.alignment.wrap !== undefined) {
      baseStyle.flexWrap = navigationConfig.alignment.wrap ? 'wrap' : 'nowrap';
    }
  }
  
  // Get theme background if available
  const themeBackground = dashboard.value?.theme?.commonStyles?.navigation?.background;
  
  // Merge theme background with config background (config takes priority)
  const mergedBackground = navigationConfig.background || themeBackground;
  
  // Apply background from config or theme using multi-layer support
  if (mergedBackground) {
    const bgStyles = generateMultiLayerBackground(mergedBackground);
    Object.assign(baseStyle, bgStyles);
    
    // Apply blur if specified
    if (mergedBackground.blur) {
      baseStyle.backdropFilter = `blur(${mergedBackground.blur}px)`;
    }
  }

  // Apply border from config
  if (navigationConfig.border) {
    baseStyle.border = `${navigationConfig.border.width || '1px'} solid ${navigationConfig.border.color || '#e2e8f0'}`;
    if (navigationConfig.border.radius) {
      baseStyle.borderRadius = `${navigationConfig.border.radius}px`;
    }
  }

  // Apply padding from config
  if (navigationConfig.padding) {
    baseStyle.padding = typeof navigationConfig.padding === 'number' 
      ? `${navigationConfig.padding}px` 
      : navigationConfig.padding;
  }
  
  return baseStyle;
};

// Button type computation
const getButtonType = (pageId: string) => {
  const isActive = currentPageId.value === pageId;
  const buttonStyle = dashboard.value?.navigation?.buttonStyle;
  
  if (isActive) {
    return buttonStyle?.type || 'primary';
  }
  return 'default';
};

// Button style computation
const getButtonStyle = (pageId: string) => {
  const isActive = currentPageId.value === pageId;
  const buttonStyle = dashboard.value?.navigation?.buttonStyle;
  
  if (!buttonStyle) return {};
  
  const style: any = {};
  
  if (isActive) {
    if (buttonStyle.activeColor) style.backgroundColor = buttonStyle.activeColor;
    if (buttonStyle.activeTextColor) style.color = buttonStyle.activeTextColor;
    if (buttonStyle.activeBorderColor) style.borderColor = buttonStyle.activeBorderColor;
    if (buttonStyle.activeBoxShadow) style.boxShadow = buttonStyle.activeBoxShadow;
  } else {
    if (buttonStyle.color) style.backgroundColor = buttonStyle.color;
    if (buttonStyle.textColor) style.color = buttonStyle.textColor;
    if (buttonStyle.borderColor) style.borderColor = buttonStyle.borderColor;
    if (buttonStyle.boxShadow) style.boxShadow = buttonStyle.boxShadow;
  }
  
  if (buttonStyle.padding) style.padding = buttonStyle.padding;
  if (buttonStyle.fontSize) style.fontSize = buttonStyle.fontSize;
  if (buttonStyle.fontWeight) style.fontWeight = buttonStyle.fontWeight;
  if (buttonStyle.borderRadius) style.borderRadius = buttonStyle.borderRadius;
  
  return style;
};

// Tab style computation
const getTabStyle = () => {
  const tabStyle = dashboard.value?.navigation?.tabStyle;
  
  if (!tabStyle) return { width: '100%', background: 'rgba(255, 255, 255, 0.1)', borderRadius: '8px', padding: '8px' };
  
  const style: any = { width: '100%' };
  
  if (tabStyle.color) style.background = tabStyle.color;
  if (tabStyle.borderRadius) style.borderRadius = tabStyle.borderRadius;
  if (tabStyle.padding) style.padding = tabStyle.padding;
  
  return style;
};

// Custom button style computation
const getCustomButtonStyle = (button: any) => {
  const buttonStyle = dashboard.value?.navigation?.buttonStyle;
  
  if (!buttonStyle && !button.style) return {};
  
  const style: any = {};
  
  // Apply custom button style first
  if (button.style) {
    if (button.style.color) style.backgroundColor = button.style.color;
    if (button.style.textColor) style.color = button.style.textColor;
    if (button.style.borderColor) style.borderColor = button.style.borderColor;
    if (button.style.padding) style.padding = button.style.padding;
    if (button.style.fontSize) style.fontSize = button.style.fontSize;
    if (button.style.fontWeight) style.fontWeight = button.style.fontWeight;
    if (button.style.borderRadius) style.borderRadius = button.style.borderRadius;
    if (button.style.boxShadow) style.boxShadow = button.style.boxShadow;
  }
  
  // Apply global button style as fallback
  if (buttonStyle) {
    if (!button.style?.color && buttonStyle.color) style.backgroundColor = buttonStyle.color;
    if (!button.style?.textColor && buttonStyle.textColor) style.color = buttonStyle.textColor;
    if (!button.style?.borderColor && buttonStyle.borderColor) style.borderColor = buttonStyle.borderColor;
    if (!button.style?.padding && buttonStyle.padding) style.padding = buttonStyle.padding;
    if (!button.style?.fontSize && buttonStyle.fontSize) style.fontSize = buttonStyle.fontSize;
    if (!button.style?.fontWeight && buttonStyle.fontWeight) style.fontWeight = buttonStyle.fontWeight;
    if (!button.style?.borderRadius && buttonStyle.borderRadius) style.borderRadius = buttonStyle.borderRadius;
  }
  
  return style;
};

// Custom button handler
const handleCustomButton = (button: any) => {
  if (button.action === 'navigate' && button.target) {
    switchPage(button.target);
  } else if (button.action === 'custom' && button.customHandler) {
    eventBus.emit(button.customHandler, { buttonId: button.id, label: button.label });
  }
};


// Page switching method
const switchPage = (pageId: string) => {
  currentPageId.value = pageId;
};

// Plugin style computation (same as GridLayout logic)
const getPluginStyle = (plugin: any) => {
  const { position } = plugin;
  
  // Modals are teleported to #modal-root, so they should never take grid space
  const isModal = plugin.pluginId === 'modal';
  
  const baseStyle: any = {
    minWidth: 0, // Prevents content from overflowing
    minHeight: isModal ? 0 : '100px', // No minimum height for modals (teleported)
    position: 'relative' as const, // Enable z-index stacking
    'z-index': position?.zIndex || 10, // Ensure items appear above background
    'pointer-events': 'auto' as const, // Ensure panels are interactive
  };
  
  // Hide modal plugins from grid layout (they're teleported to modal-root)
  if (isModal) {
    baseStyle.display = 'none'; // Remove from grid layout entirely
    baseStyle.height = '0';
    baseStyle.width = '0';
    baseStyle.minHeight = '0';
    baseStyle.minWidth = '0';
  }

  // Handle unified grid positioning (preferred)
  if (position?.gridColumn || position?.gridRow) {
    // Use CSS Grid positioning
    if (position.gridColumn) {
      if (position.gridColumn.start) {
        baseStyle['grid-column-start'] = position.gridColumn.start;
      }
      if (position.gridColumn.end) {
        baseStyle['grid-column-end'] = position.gridColumn.end;
      }
      if (position.gridColumn.span) {
        baseStyle['grid-column'] = `span ${position.gridColumn.span}`;
      }
    }
    
    if (position.gridRow) {
      if (position.gridRow.start) {
        baseStyle['grid-row-start'] = position.gridRow.start;
      }
      if (position.gridRow.end) {
        baseStyle['grid-row-end'] = position.gridRow.end;
      }
      if (position.gridRow.span) {
        baseStyle['grid-row'] = `span ${position.gridRow.span}`;
      }
    }
  } else if (position?.x !== undefined || position?.y !== undefined) {
    // Handle x,y,w,h positioning (like panels) - use grid positioning
    if (position.w !== undefined) {
      baseStyle['grid-column'] = `span ${position.w} / span ${position.w}`;
    }
    if (position.h !== undefined) {
      baseStyle['grid-row'] = `span ${position.h} / span ${position.h}`;
    }
    if (position.x !== undefined) {
      baseStyle['grid-column-start'] = position.x + 1; // CSS grid is 1-indexed
    }
    if (position.y !== undefined) {
      baseStyle['grid-row-start'] = position.y + 1; // CSS grid is 1-indexed
    }
  } else {
    // Fallback to pixel-based positioning
    baseStyle.position = 'absolute' as const;
    if (position?.top !== undefined) {
      baseStyle.top = typeof position.top === 'number' 
        ? `${position.top}px` 
        : position.top;
    }
    if (position?.left !== undefined) {
      baseStyle.left = typeof position.left === 'number' 
        ? `${position.left}px` 
        : position.left;
    }
    if (position?.right !== undefined) {
      baseStyle.right = typeof position.right === 'number' 
        ? `${position.right}px` 
        : position.right;
    }
    if (position?.width !== undefined) {
      baseStyle.width = typeof position.width === 'number' 
        ? `${position.width}px` 
        : position.width;
    }
    if (position?.height !== undefined) {
      baseStyle.height = typeof position.height === 'number' 
        ? `${position.height}px` 
        : position.height;
    }
  }

  return baseStyle;
};

// Plugin event handler
const handlePluginEvent = (_event: any) => {
  // Handle plugin events as needed
};

// Set the first page as default when dashboard loads
watch(() => dashboard.value, (newVal) => {
  if (newVal?.pages?.length) {
    currentPageId.value = newVal.navigation?.defaultPage || newVal.pages[0].id;
    
    // Debug: Log data source configurations
    newVal.pages.forEach(page => {
      page.plugins?.forEach(plugin => {
        if (plugin.dataSource) {
        }
      });
    });
  }
}, { immediate: true });

// Handle page navigation events
const handlePageNavigation = (pageId: string) => {
  if (dashboard.value?.pages.some(p => p.id === pageId)) {
    currentPageId.value = pageId;
  }
};

// Event handlers for dual background system
const handleGlobalBackgroundEvent = (event: any) => {
  // Handle global background events
  eventBus.emit('global-background:event', event);
};

const handlePageBackgroundEvent = (event: any) => {
  // Handle page-specific background events
  eventBus.emit('page-background:event', event);
};

// Global event handler to catch events that might need to be forwarded to background
const handleGlobalEvent = (event: Event) => {
  // Check if the event target is not a panel or interactive element
  const target = event.target as HTMLElement;
  const isPanelElement = target.closest('.grid-item');
  const isInteractiveElement = target.closest('button, input, select, textarea, a, [role="button"], [tabindex]');
  
  // If the event is not on a panel or interactive element, forward it to background
  if (!isPanelElement && !isInteractiveElement) {
    const eventType = event.type;
     eventBus.emit(`background:${eventType}`, event);
  }
};

eventBus.on('navigateToPage', handlePageNavigation);


// Example dashboard loading
const loadExampleDashboard = async () => {
  try {
    const exampleDashboard: DashboardConfig = {
      version: '1.0.0',
      metadata: {
        title: 'Example Dashboard',
        description: 'A sample dashboard to demonstrate the Kinevo platform',
        createdAt: new Date().toISOString(),
        author: 'System'
      },
      navigation: {
        type: 'tabs',
        position: 'top',
        defaultPage: 'overview'
      },
      pages: [
        {
          id: 'overview',
          title: 'Overview',
          layout: {
            type: 'grid',
            gridColumns: 12,
            gap: 16
          },
          plugins: [
            // Will be populated with example plugins
          ]
        }
      ]
    };
    
    dashboardStore.setDashboard(exampleDashboard);
  } catch (error) {
    console.error('Failed to load example dashboard:', error);
    // Show error to user
  }
};

// Add global event listeners for background interaction
onMounted(() => {
  // Initialize current page ID to first page
  if (dashboard.value?.pages && dashboard.value.pages.length > 0) {
    currentPageId.value = dashboard.value.pages[0].id;
  }
  
  // Add global event listeners to catch events that should be forwarded to background
  document.addEventListener('click', handleGlobalEvent, true);
  document.addEventListener('mousemove', handleGlobalEvent, true);
  document.addEventListener('mousedown', handleGlobalEvent, true);
  document.addEventListener('mouseup', handleGlobalEvent, true);
  document.addEventListener('wheel', handleGlobalEvent, true);
  document.addEventListener('keydown', handleGlobalEvent, true);
  
  // Add global window resize listener to force chart resizing
  window.addEventListener('resize', handleGlobalWindowResize);
});

// Global window resize handler to force all charts to resize
const handleGlobalWindowResize = () => {
  // Find all chart containers and force them to resize
  const chartContainers = document.querySelectorAll('.plugin-renderer');
  chartContainers.forEach((container, _index) => {
    const pluginRenderer = container as HTMLElement;
    
    // Trigger a custom resize event on each container
    const resizeEvent = new CustomEvent('force-resize', {
      detail: { timestamp: Date.now() }
    });
    pluginRenderer.dispatchEvent(resizeEvent);
  });
  
  // Also emit a global resize event for all plugins
  eventBus.emit('global:resize', { timestamp: Date.now() });
};

// Cleanup event listeners
onUnmounted(() => {
  eventBus.off('navigateToPage', handlePageNavigation);
  
  // Remove global event listeners
  document.removeEventListener('click', handleGlobalEvent, true);
  document.removeEventListener('mousemove', handleGlobalEvent, true);
  document.removeEventListener('mousedown', handleGlobalEvent, true);
  document.removeEventListener('mouseup', handleGlobalEvent, true);
  document.removeEventListener('wheel', handleGlobalEvent, true);
  document.removeEventListener('keydown', handleGlobalEvent, true);
  
  // Remove window resize listener
  window.removeEventListener('resize', handleGlobalWindowResize);
});
</script>

<style scoped>
.dashboard-viewer {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.empty-state {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 100%;
  text-align: center;
  padding: 2rem;
  color: #666;
}

.dashboard-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  position: relative; /* Enable absolute positioning for background */
}

/* Global background - persists across page switches */
.dashboard-global-background {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 1; /* Lowest z-index */
  pointer-events: auto; /* Allow global background plugin to receive events */
}

.global-background-plugin-container {
  width: 100%;
  height: 100%;
  pointer-events: auto; /* Allow plugin to receive events */
  z-index: 1; /* Same as global background */
}

.global-background-plugin-container * {
  pointer-events: auto; /* Ensure plugin can receive events */
}

/* Page-specific background - changes with page */
.dashboard-page-background {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 2; /* Higher than global background */
  pointer-events: auto; /* Allow page background plugin to receive events */
}

.page-background-plugin-container {
  width: 100%;
  height: 100%;
  pointer-events: auto; /* Allow plugin to receive events */
  z-index: 2; /* Same as page background */
}

.page-background-plugin-container * {
  pointer-events: auto; /* Ensure plugin can receive events */
}

/* Configurable header layout */
.dashboard-header-layout {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 60px;
  box-sizing: border-box;
  position: relative; /* Needed for absolute positioning of children */
  overflow: visible; /* Allow children to overflow if needed */
}

/* Header children */
.dashboard-header-layout .header-child {
  position: relative;
  min-width: 0;
  min-height: 0;
  box-sizing: border-box;
}

.dashboard-header-layout * {
  pointer-events: auto; /* Re-enable events for interactive elements */
}

.header-content {
  width: 100%;
  height: 100%;
  min-height: inherit;
  box-sizing: border-box;
}

.header-content h2 {
  margin: 0 0 0.125rem 0;
  color: rgb(255, 255, 255);
  font-size: 1.1rem;
}

.header-content p {
  margin: 0;
  color: #718096;
  font-size: 0.75rem;
}

/* Configurable navigation layout */
.dashboard-navigation-layout {
  display: flex;
  overflow-x: auto;
}

.dashboard-navigation-layout * {
  pointer-events: auto; /* Re-enable events for interactive elements */
}

.tab-button {
  padding: 0.5rem 1rem;
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
  font-size: 0.8rem;
  color: #4a5568;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s;
}

.tab-button:hover {
  color: #2b6cb0;
  background-color: #ebf8ff;
}

.tab-button.active {
  color: #2b6cb0;
  border-bottom-color: #2b6cb0;
  font-weight: 500;
}

/* Decorative panels */
.decorative-panel {
  pointer-events: none;
  overflow: hidden;
}

.decorative-panel-content {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.dashboard-grid-layout {
  flex: 1;
  overflow: auto;
  background-color: transparent; /* Make content area transparent to show background */
  position: relative;
  z-index: 5; /* Ensure content appears above background but below header/nav */
  pointer-events: none; /* Allow events to pass through to background */
  /* Grid properties are now set dynamically via :style binding */
}

/* Grid item styles */
.grid-item {
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  pointer-events: auto; /* Allow grid items to receive events */
  outline: none;
  background: transparent; /* Ensure no background shows through under panels */
}

.grid-item .plugin-renderer {
  flex: 1 1 auto;
  height: 100%;
  min-height: 0;
  width: 100%;
}

/* Allow events for interactive elements and plugins */
.dashboard-grid-layout button,
.dashboard-grid-layout input,
.dashboard-grid-layout select,
.dashboard-grid-layout textarea,
.dashboard-grid-layout a,
.dashboard-grid-layout [role="button"],
.dashboard-grid-layout [tabindex],
.dashboard-grid-layout .plugin-renderer {
  pointer-events: auto; /* Re-enable events for interactive elements and plugins */
}

.dashboard-grid-layout .plugin-renderer * {
  pointer-events: auto; /* Ensure plugin content can receive events */
}

.btn {
  padding: 0.5rem 1rem;
  border-radius: 4px;
  font-size: 0.9rem;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-primary {
  background-color: #4299e1;
  color: white;
  border: 1px solid #3182ce;
}

.btn-primary:hover {
  background-color: #3182ce;
}

/* Page visibility system for persistence */
.page-container {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  transition: opacity 0.3s ease-in-out, visibility 0.3s ease-in-out;
  pointer-events: none; /* Allow events to pass through to background by default */
}

.page-visible {
  opacity: 1;
  visibility: visible;
  pointer-events: none; /* Still allow events to pass through to background */
}

.page-hidden {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
}

.page-grid {
  width: 100%;
  height: 100%;
  overflow: auto;
  pointer-events: none; /* Allow events to pass through to background */
}

/* Only grid items with content should receive events */
.page-grid .grid-item:not(:empty) {
  pointer-events: auto;
}

/* Global and page backgrounds */
.global-background,
.page-background {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

/* Page headers and navigation */
.page-header,
.page-navigation {
  position: absolute;
  pointer-events: auto;
}

.page-title {
  margin: 0;
  padding: 0;
}

/* Navigation button icon styles */
.nav-button-icon {
  margin-right: 0.5rem;
  font-size: 1em;
  display: inline-block;
  vertical-align: middle;
}

.nav-button-icon:only-child {
  margin-right: 0;
}
</style>
