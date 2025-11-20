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
          <!-- Logo - independently positioned -->
          <div 
            v-if="dashboard.header.showLogo !== false && dashboard.header.logo?.src"
            class="header-logo-item"
            :style="getHeaderLogoGridStyle(dashboard.header)"
          >
            <img 
              :src="dashboard.header.logo.src"
              :alt="dashboard.header.logo.alt || 'Logo'"
              :style="getLogoStyle(dashboard.header)"
            />
          </div>
          
          <!-- Title - independently positioned -->
          <div
              v-if="dashboard.header.showTitle !== false" 
            class="header-title-item"
            :style="getHeaderTitleGridStyle(dashboard.header)"
          >
            <h2 
              :style="getTitleStyle(dashboard.header)"
            >
              {{ dashboard.metadata.title }}
            </h2>
          </div>
          
          <!-- Description/Subtitle - independently positioned -->
          <div
              v-if="dashboard.header.showDescription !== false && dashboard.metadata.description"
            class="header-description-item"
            :style="getHeaderDescriptionGridStyle(dashboard.header)"
          >
            <p 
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
              <!-- Special handling for navigation in header -->
              <div
                v-if="child.pluginId === 'navigation' || child.type === 'navigation'"
                class="dashboard-navigation-layout"
                :style="getNavigationStyle(child.config || dashboard.navigation)"
              >
                <!-- Use Naive UI tabs when navigation type is 'tabs' or 'tab' -->
                <div v-if="(child.config?.type || dashboard.navigation?.type) === 'tabs' || (child.config?.type || dashboard.navigation?.type) === 'tab'" style="width: 100%;">
                  <n-tabs 
                    v-model:value="currentPageId"
                    :type="(child.config?.tabStyle || dashboard.navigation?.tabStyle)?.type || 'line'"
                    :size="(child.config?.tabStyle || dashboard.navigation?.tabStyle)?.size || 'medium'"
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
                
                <!-- Render custom HTML content when navigation type is 'custom' -->
                <div 
                  v-else-if="(child.config?.type || dashboard.navigation?.type) === 'custom'"
                  class="nav-custom"
                  :key="`custom-nav-${currentPageId}`"
                  v-html="getCustomNavigationContent(child.config || dashboard.navigation)"
                  @click="handleCustomNavClick"
                ></div>
                
                <!-- Use Naive UI buttons when navigation type is 'buttons' or 'button' -->
                <template v-else>
                  <!-- Render page navigation buttons -->
                  <n-button 
                    v-for="page in dashboard.pages" 
                    :key="page.id"
                    @click="switchPage(page.id)"
                    :type="getButtonType(page.id)"
                    :size="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.size || 'small'"
                    :round="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.shape === 'round'"
                    :circle="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.shape === 'circle'"
                    :dashed="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.variant === 'dashed'"
                    :text="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.variant === 'text'"
                    :style="getButtonStyle(page.id, child.config)"
                    class="nav-button"
                  >
                    <template v-if="page.icon">
                      <span class="nav-button-icon">{{ page.icon }}</span>
                    </template>
                    {{ page.title }}
                  </n-button>
                  
                  <!-- Render custom navigation buttons -->
                  <n-button 
                    v-for="btn in (child.config?.customButtons || dashboard.navigation?.customButtons)" 
                    :key="btn.id"
                    @click="handleCustomButton(btn)"
                    :type="btn.type || 'default'"
                    :size="(child.config?.buttonStyle || dashboard.navigation?.buttonStyle)?.size || 'small'"
                    :style="btn.style"
                    class="nav-button"
                  >
                    <template v-if="btn.icon">
                      <span class="nav-button-icon">{{ btn.icon }}</span>
                    </template>
                    {{ btn.label }}
                  </n-button>
                </template>
              </div>
              <!-- Regular plugin renderer for other plugins -->
              <plugin-renderer
                v-else-if="child.pluginId"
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
          <!-- Use Naive UI tabs when navigation type is 'tabs' or 'tab' -->
          <div v-if="dashboard.navigation.type === 'tabs' || dashboard.navigation.type === 'tab'" style="width: 100%;">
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
          
          <!-- Render custom HTML content when navigation type is 'custom' -->
          <div 
            v-else-if="dashboard.navigation.type === 'custom'"
            class="nav-custom"
            :key="`custom-nav-${currentPageId}`"
            v-html="getCustomNavigationContent(dashboard.navigation)"
            @click="handleCustomNavClick"
          ></div>
          
          <!-- Use Naive UI buttons when navigation type is 'buttons' or 'button' -->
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
  
  // If header has children, titlePosition, descriptionPosition, or logo, make it a grid container
  // Otherwise, keep it as flex for title/description layout
  if (headerConfig.children && headerConfig.children.length > 0 || 
      headerConfig.titlePosition || 
      headerConfig.descriptionPosition ||
      (headerConfig.logo && headerConfig.logo.position)) {
    // Use CSS Grid for layout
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
  
  // Get theme header styles if available
  const themeHeaderStyles = dashboard.value?.theme?.commonStyles?.header;
  
  if (themeHeaderStyles) {
    // Apply background from theme (can be overridden by config)
    if (themeHeaderStyles.background) {
      const themeBackground = themeHeaderStyles.background;
      if (typeof themeBackground === 'string') {
        baseStyle.background = themeBackground;
    } else {
        const bgStyles = generateMultiLayerBackground(themeBackground);
      Object.assign(baseStyle, bgStyles);
        if (themeBackground.blur) {
          baseStyle.backdropFilter = `blur(${themeBackground.blur}px)`;
      }
    }
  }
  
    // Apply other theme styles (can be overridden by config)
    if (themeHeaderStyles.backdropFilter) {
      baseStyle.backdropFilter = themeHeaderStyles.backdropFilter;
    }
    if (themeHeaderStyles.borderBottom) {
      baseStyle.borderBottom = themeHeaderStyles.borderBottom;
    }
    if (themeHeaderStyles.borderImage) {
      baseStyle.borderImage = themeHeaderStyles.borderImage;
    }
    if (themeHeaderStyles.boxShadow !== undefined) {
      baseStyle.boxShadow = themeHeaderStyles.boxShadow;
    }
    if (themeHeaderStyles.borderRadius !== undefined) {
      baseStyle.borderRadius = themeHeaderStyles.borderRadius;
    }
    if (themeHeaderStyles.padding) {
      baseStyle.padding = typeof themeHeaderStyles.padding === 'number' 
        ? `${themeHeaderStyles.padding}px` 
        : themeHeaderStyles.padding;
    }
  }
  
  // Apply config styles (takes priority over theme)
  if (headerConfig.background) {
    const configBackground = headerConfig.background;
    if (typeof configBackground === 'string') {
      baseStyle.background = configBackground;
    } else {
      const bgStyles = generateMultiLayerBackground(configBackground);
      Object.assign(baseStyle, bgStyles);
      if (configBackground.blur) {
        baseStyle.backdropFilter = `blur(${configBackground.blur}px)`;
      }
    }
  }
  
  if (headerConfig.backdropFilter) {
    baseStyle.backdropFilter = headerConfig.backdropFilter;
  }
  
  if (headerConfig.borderBottom) {
    baseStyle.borderBottom = headerConfig.borderBottom;
  }
  
  if (headerConfig.borderImage) {
    baseStyle.borderImage = headerConfig.borderImage;
  }
  
  if (headerConfig.boxShadow !== undefined) {
    baseStyle.boxShadow = headerConfig.boxShadow;
  }
  
  if (headerConfig.borderRadius !== undefined) {
    baseStyle.borderRadius = headerConfig.borderRadius;
  }
  
  if (headerConfig.border) {
    baseStyle.border = `${headerConfig.border.width || '1px'} solid ${headerConfig.border.color || '#e2e8f0'}`;
    if (headerConfig.border.radius) {
      baseStyle.borderRadius = `${headerConfig.border.radius}px`;
    }
  }
  
  if (headerConfig.padding) {
    baseStyle.padding = typeof headerConfig.padding === 'number' 
      ? `${headerConfig.padding}px` 
      : headerConfig.padding;
  }
  
  return baseStyle;
};

// Title style computation
const getTitleStyle = (headerConfig: any) => {
  const style: any = {};
  
  // Get theme title style if available
  const themeTitleStyle = dashboard.value?.theme?.commonStyles?.header?.titleStyle;
  
  // Apply theme title style first (as base)
  if (themeTitleStyle) {
    if (themeTitleStyle.fontSize) style.fontSize = themeTitleStyle.fontSize;
    if (themeTitleStyle.fontWeight) style.fontWeight = themeTitleStyle.fontWeight;
    if (themeTitleStyle.color) style.color = themeTitleStyle.color;
    if (themeTitleStyle.textAlign) style.textAlign = themeTitleStyle.textAlign;
    if (themeTitleStyle.margin) style.margin = themeTitleStyle.margin;
    if (themeTitleStyle.lineHeight) style.lineHeight = themeTitleStyle.lineHeight;
    if (themeTitleStyle.fontFamily) style.fontFamily = themeTitleStyle.fontFamily;
    if (themeTitleStyle.textShadow) style.textShadow = themeTitleStyle.textShadow;
    if (themeTitleStyle.letterSpacing) style.letterSpacing = themeTitleStyle.letterSpacing;
    if (themeTitleStyle.position) style.position = themeTitleStyle.position;
    if (themeTitleStyle.overflow) style.overflow = themeTitleStyle.overflow;
  }
  
  // Apply config title style (takes priority over theme)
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
    if (titleStyle.position) style.position = titleStyle.position;
    if (titleStyle.overflow) style.overflow = titleStyle.overflow;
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
  }
  
  return style;
};

// Helper function to convert string position keywords to absolute positioning styles
const getStringPositionStyle = (positionStr: string): any => {
  const style: any = {
    position: 'absolute'
  };
  
  // Parse position string
  const parts = positionStr.split('-');
  const first = parts[0];
  const second = parts[1];
  
  let vertical: 'top' | 'bottom' | 'center' = 'center';
  let horizontal: 'left' | 'right' | 'center' = 'center';
  
  // Determine vertical position
  if (first === 'top') {
    vertical = 'top';
  } else if (first === 'bottom') {
    vertical = 'bottom';
  } else if (first === 'center' && !second) {
    vertical = 'center';
  } else if (first === 'left' || first === 'right') {
    // For 'left' or 'right' alone, center vertically
    vertical = 'center';
  }
  
  // Determine horizontal position
  if (second === 'left') {
    horizontal = 'left';
  } else if (second === 'center') {
    horizontal = 'center';
  } else if (second === 'right') {
    horizontal = 'right';
  } else if (first === 'left') {
    horizontal = 'left';
  } else if (first === 'right') {
    horizontal = 'right';
  } else if (first === 'center' && !second) {
    horizontal = 'center';
  } else if (first === 'top' || first === 'bottom') {
    // For 'top' or 'bottom' alone, center horizontally
    horizontal = 'center';
  }
  
  // Apply vertical positioning
  if (vertical === 'top') {
    style.top = '0';
  } else if (vertical === 'bottom') {
    style.bottom = '0';
  } else {
    style.top = '50%';
  }
  
  // Apply horizontal positioning
  if (horizontal === 'left') {
    style.left = '0';
  } else if (horizontal === 'right') {
    style.right = '0';
  } else {
    style.left = '50%';
  }
  
  // Apply transform for centering
  const transforms: string[] = [];
  if (vertical === 'center') {
    transforms.push('translateY(-50%)');
  }
  if (horizontal === 'center') {
    transforms.push('translateX(-50%)');
  }
  
  if (transforms.length > 0) {
    if (transforms.length === 2) {
      style.transform = 'translate(-50%, -50%)';
    } else {
      style.transform = transforms[0];
    }
  }
  
  return style;
};

// Header child style computation (supports both grid and absolute positioning)
const getHeaderTitleGridStyle = (headerConfig: any) => {
  const style: any = {};
  
  // Position title in grid - use titlePosition if specified
  if (headerConfig.titlePosition) {
    const pos = headerConfig.titlePosition;
    
    // Handle string position keywords
    if (typeof pos === 'string') {
      const stringStyle = getStringPositionStyle(pos);
      Object.assign(style, stringStyle);
      // Ensure display is flex for proper alignment
      if (style.display === undefined) {
        style.display = 'flex';
      }
      // Set alignment based on position
      if (pos.includes('left')) {
        style.justifyContent = 'flex-start';
      } else if (pos.includes('right')) {
        style.justifyContent = 'flex-end';
      } else {
        style.justifyContent = 'center';
      }
      if (pos.includes('top')) {
        style.alignItems = 'flex-start';
      } else if (pos.includes('bottom')) {
        style.alignItems = 'flex-end';
      } else {
        style.alignItems = 'center';
      }
    } else {
      // Handle UnifiedPosition object
      // Grid positioning
      if (pos.gridColumn) {
        if (pos.gridColumn.start !== undefined) style['grid-column-start'] = pos.gridColumn.start;
        if (pos.gridColumn.end !== undefined) style['grid-column-end'] = pos.gridColumn.end;
        if (pos.gridColumn.span !== undefined) style['grid-column'] = `span ${pos.gridColumn.span}`;
      }
      if (pos.gridRow) {
        if (pos.gridRow.start !== undefined) style['grid-row-start'] = pos.gridRow.start;
        if (pos.gridRow.end !== undefined) style['grid-row-end'] = pos.gridRow.end;
        if (pos.gridRow.span !== undefined) style['grid-row'] = `span ${pos.gridRow.span}`;
      }
      
      // Absolute positioning
      if (pos.position !== undefined) {
        style.position = pos.position;
      }
      if (pos.top !== undefined) style.top = typeof pos.top === 'number' ? `${pos.top}px` : pos.top;
      if (pos.left !== undefined) style.left = typeof pos.left === 'number' ? `${pos.left}px` : pos.left;
      if (pos.right !== undefined) style.right = typeof pos.right === 'number' ? `${pos.right}px` : pos.right;
      if (pos.bottom !== undefined) style.bottom = typeof pos.bottom === 'number' ? `${pos.bottom}px` : pos.bottom;
      if (pos.width !== undefined) style.width = typeof pos.width === 'number' ? `${pos.width}px` : pos.width;
      if (pos.height !== undefined) style.height = typeof pos.height === 'number' ? `${pos.height}px` : pos.height;
      if (pos.zIndex !== undefined) style.zIndex = pos.zIndex;
      
      // Layout styles (only if specified)
      if (pos.display !== undefined) style.display = pos.display;
      if (pos.flexDirection !== undefined) style.flexDirection = pos.flexDirection;
      if (pos.justifyContent !== undefined) style.justifyContent = pos.justifyContent;
      if (pos.alignItems !== undefined) style.alignItems = pos.alignItems;
      if (pos.alignSelf !== undefined) style.alignSelf = pos.alignSelf;
      if (pos.justifySelf !== undefined) style.justifySelf = pos.justifySelf;
    }
  }
  
  // Title alignment - get from theme first, then override with config
  const themeTitleAlignment = dashboard.value?.theme?.commonStyles?.header?.titleAlignment;
  const titleAlignment = headerConfig.titleAlignment || themeTitleAlignment;
  
  if (titleAlignment) {
    // Ensure display is flex if alignment is specified (unless already set in titlePosition)
    if (style.display === undefined) {
      style.display = 'flex';
    }
    if (titleAlignment.justifyContent !== undefined) {
      style.justifyContent = titleAlignment.justifyContent;
    } else if (titleAlignment.vertical !== undefined) {
      const verticalMap: Record<string, string> = {
        'top': 'flex-start',
        'center': 'center',
        'bottom': 'flex-end'
      };
      if (verticalMap[titleAlignment.vertical]) {
        style.justifyContent = verticalMap[titleAlignment.vertical];
      }
    }
    if (titleAlignment.alignItems !== undefined) {
      style.alignItems = titleAlignment.alignItems;
    } else if (titleAlignment.horizontal !== undefined) {
      const horizontalMap: Record<string, string> = {
        'left': 'flex-start',
        'center': 'center',
        'right': 'flex-end'
      };
      if (horizontalMap[titleAlignment.horizontal]) {
        style.alignItems = horizontalMap[titleAlignment.horizontal];
      }
    }
  }
  
  return style;
};

// Logo style computation
const getLogoStyle = (headerConfig: any) => {
  const style: any = {};
  
  if (headerConfig.logo?.style) {
    const logoStyle = headerConfig.logo.style;
    if (logoStyle.width !== undefined) style.width = typeof logoStyle.width === 'number' ? `${logoStyle.width}px` : logoStyle.width;
    if (logoStyle.height !== undefined) style.height = typeof logoStyle.height === 'number' ? `${logoStyle.height}px` : logoStyle.height;
    if (logoStyle.maxWidth !== undefined) style.maxWidth = typeof logoStyle.maxWidth === 'number' ? `${logoStyle.maxWidth}px` : logoStyle.maxWidth;
    if (logoStyle.maxHeight !== undefined) style.maxHeight = typeof logoStyle.maxHeight === 'number' ? `${logoStyle.maxHeight}px` : logoStyle.maxHeight;
    if (logoStyle.objectFit) style.objectFit = logoStyle.objectFit;
    if (logoStyle.margin) style.margin = logoStyle.margin;
    if (logoStyle.padding) style.padding = logoStyle.padding;
    if (logoStyle.opacity !== undefined) style.opacity = logoStyle.opacity;
    if (logoStyle.filter) style.filter = logoStyle.filter;
    if (logoStyle.transform) style.transform = logoStyle.transform;
  }
  
  // Apply default width/height from logo config if not in style
  if (!style.width && headerConfig.logo?.width) {
    style.width = typeof headerConfig.logo.width === 'number' ? `${headerConfig.logo.width}px` : headerConfig.logo.width;
  }
  if (!style.height && headerConfig.logo?.height) {
    style.height = typeof headerConfig.logo.height === 'number' ? `${headerConfig.logo.height}px` : headerConfig.logo.height;
  }
  
  // Default styles if nothing specified
  if (!style.height) style.height = 'auto';
  if (!style.maxHeight) style.maxHeight = '100%';
  if (!style.objectFit) style.objectFit = 'contain';
  
  return style;
};

const getHeaderLogoGridStyle = (headerConfig: any) => {
  const style: any = {};
  
  // Position logo in grid - use logo.position if specified, otherwise use logoPosition
  const logoPosition = headerConfig.logo?.position;
  
  if (logoPosition) {
    const pos = logoPosition;
    
    // Handle string position keywords
    if (typeof pos === 'string') {
      const stringStyle = getStringPositionStyle(pos);
      Object.assign(style, stringStyle);
      // Ensure display is flex for proper alignment
      if (style.display === undefined) {
        style.display = 'flex';
      }
      // Set alignment based on position
      if (pos.includes('left')) {
        style.justifyContent = 'flex-start';
      } else if (pos.includes('right')) {
        style.justifyContent = 'flex-end';
      } else {
        style.justifyContent = 'center';
      }
      if (pos.includes('top')) {
        style.alignItems = 'flex-start';
      } else if (pos.includes('bottom')) {
        style.alignItems = 'flex-end';
      } else {
        style.alignItems = 'center';
      }
    } else {
      // Handle UnifiedPosition object
      // Grid positioning
      if (pos.gridColumn) {
        if (pos.gridColumn.start !== undefined) style['grid-column-start'] = pos.gridColumn.start;
        if (pos.gridColumn.end !== undefined) style['grid-column-end'] = pos.gridColumn.end;
        if (pos.gridColumn.span !== undefined) style['grid-column'] = `span ${pos.gridColumn.span}`;
      }
      if (pos.gridRow) {
        if (pos.gridRow.start !== undefined) style['grid-row-start'] = pos.gridRow.start;
        if (pos.gridRow.end !== undefined) style['grid-row-end'] = pos.gridRow.end;
        if (pos.gridRow.span !== undefined) style['grid-row'] = `span ${pos.gridRow.span}`;
      }
      
      // Absolute positioning
      if (pos.position !== undefined) {
        style.position = pos.position;
      }
      if (pos.top !== undefined) style.top = typeof pos.top === 'number' ? `${pos.top}px` : pos.top;
      if (pos.left !== undefined) style.left = typeof pos.left === 'number' ? `${pos.left}px` : pos.left;
      if (pos.right !== undefined) style.right = typeof pos.right === 'number' ? `${pos.right}px` : pos.right;
      if (pos.bottom !== undefined) style.bottom = typeof pos.bottom === 'number' ? `${pos.bottom}px` : pos.bottom;
      if (pos.width !== undefined) style.width = typeof pos.width === 'number' ? `${pos.width}px` : pos.width;
      if (pos.height !== undefined) style.height = typeof pos.height === 'number' ? `${pos.height}px` : pos.height;
      if (pos.zIndex !== undefined) style.zIndex = pos.zIndex;
      
      // Layout styles (only if specified)
      if (pos.display !== undefined) style.display = pos.display;
      if (pos.flexDirection !== undefined) style.flexDirection = pos.flexDirection;
      if (pos.justifyContent !== undefined) style.justifyContent = pos.justifyContent;
      if (pos.alignItems !== undefined) style.alignItems = pos.alignItems;
      if (pos.alignSelf !== undefined) style.alignSelf = pos.alignSelf;
      if (pos.justifySelf !== undefined) style.justifySelf = pos.justifySelf;
    }
  } else {
    // Default: left side, vertically centered
    style.display = 'flex';
    style.alignItems = 'center';
    style.justifyContent = 'flex-start';
  }
  
  return style;
};

const getHeaderDescriptionGridStyle = (headerConfig: any) => {
  const style: any = {};
  
  // Position description in grid - use descriptionPosition if specified
  if (headerConfig.descriptionPosition) {
    const pos = headerConfig.descriptionPosition;
    
    // Handle string position keywords
    if (typeof pos === 'string') {
      const stringStyle = getStringPositionStyle(pos);
      Object.assign(style, stringStyle);
      // Ensure display is flex for proper alignment
      if (style.display === undefined) {
        style.display = 'flex';
      }
      // Set alignment based on position
      if (pos.includes('left')) {
        style.justifyContent = 'flex-start';
      } else if (pos.includes('right')) {
        style.justifyContent = 'flex-end';
      } else {
        style.justifyContent = 'center';
      }
      if (pos.includes('top')) {
        style.alignItems = 'flex-start';
      } else if (pos.includes('bottom')) {
        style.alignItems = 'flex-end';
      } else {
        style.alignItems = 'center';
      }
    } else {
      // Handle UnifiedPosition object
      // Grid positioning
      if (pos.gridColumn) {
        if (pos.gridColumn.start !== undefined) style['grid-column-start'] = pos.gridColumn.start;
        if (pos.gridColumn.end !== undefined) style['grid-column-end'] = pos.gridColumn.end;
        if (pos.gridColumn.span !== undefined) style['grid-column'] = `span ${pos.gridColumn.span}`;
      }
      if (pos.gridRow) {
        if (pos.gridRow.start !== undefined) style['grid-row-start'] = pos.gridRow.start;
        if (pos.gridRow.end !== undefined) style['grid-row-end'] = pos.gridRow.end;
        if (pos.gridRow.span !== undefined) style['grid-row'] = `span ${pos.gridRow.span}`;
      }
      
      // Absolute positioning
      if (pos.position !== undefined) {
        style.position = pos.position;
      }
      if (pos.top !== undefined) style.top = typeof pos.top === 'number' ? `${pos.top}px` : pos.top;
      if (pos.left !== undefined) style.left = typeof pos.left === 'number' ? `${pos.left}px` : pos.left;
      if (pos.right !== undefined) style.right = typeof pos.right === 'number' ? `${pos.right}px` : pos.right;
      if (pos.bottom !== undefined) style.bottom = typeof pos.bottom === 'number' ? `${pos.bottom}px` : pos.bottom;
      if (pos.width !== undefined) style.width = typeof pos.width === 'number' ? `${pos.width}px` : pos.width;
      if (pos.height !== undefined) style.height = typeof pos.height === 'number' ? `${pos.height}px` : pos.height;
      if (pos.zIndex !== undefined) style.zIndex = pos.zIndex;
      
      // Layout styles (only if specified)
      if (pos.display !== undefined) style.display = pos.display;
      if (pos.flexDirection !== undefined) style.flexDirection = pos.flexDirection;
      if (pos.justifyContent !== undefined) style.justifyContent = pos.justifyContent;
      if (pos.alignItems !== undefined) style.alignItems = pos.alignItems;
      if (pos.alignSelf !== undefined) style.alignSelf = pos.alignSelf;
      if (pos.justifySelf !== undefined) style.justifySelf = pos.justifySelf;
    }
  }
  
  // Description alignment (only if specified)
  if (headerConfig.descriptionAlignment) {
    // Ensure display is flex if alignment is specified (unless already set in descriptionPosition)
    if (style.display === undefined) {
      style.display = 'flex';
    }
    if (headerConfig.descriptionAlignment.justifyContent !== undefined) {
      style.justifyContent = headerConfig.descriptionAlignment.justifyContent;
    } else if (headerConfig.descriptionAlignment.vertical !== undefined) {
      const verticalMap: Record<string, string> = {
        'top': 'flex-start',
        'center': 'center',
        'bottom': 'flex-end'
      };
      if (verticalMap[headerConfig.descriptionAlignment.vertical]) {
        style.justifyContent = verticalMap[headerConfig.descriptionAlignment.vertical];
      }
    }
    if (headerConfig.descriptionAlignment.alignItems !== undefined) {
      style.alignItems = headerConfig.descriptionAlignment.alignItems;
    } else if (headerConfig.descriptionAlignment.horizontal !== undefined) {
      const horizontalMap: Record<string, string> = {
        'left': 'flex-start',
        'center': 'center',
        'right': 'flex-end'
      };
      if (horizontalMap[headerConfig.descriptionAlignment.horizontal]) {
        style.alignItems = horizontalMap[headerConfig.descriptionAlignment.horizontal];
      }
    }
  }
  
  return style;
};

const getHeaderChildStyle = (child: any) => {
  const baseStyle: any = {};
  
  // Z-index (only if specified)
  if (child.position?.zIndex !== undefined) {
    baseStyle['z-index'] = child.position.zIndex;
  }
  
  // Pointer events (only if specified)
  if (child.pointerEvents !== undefined) {
    baseStyle['pointer-events'] = child.pointerEvents;
  }
  
  const position = child.position;
  
  // Handle grid-based positioning (preferred)
  if (position?.gridColumn || position?.gridRow) {
    // Use CSS Grid positioning
    if (position.gridColumn) {
      if (position.gridColumn.start !== undefined) {
        baseStyle['grid-column-start'] = position.gridColumn.start;
      }
      if (position.gridColumn.end !== undefined) {
        baseStyle['grid-column-end'] = position.gridColumn.end;
      }
      if (position.gridColumn.span !== undefined) {
        baseStyle['grid-column'] = `span ${position.gridColumn.span}`;
      }
    }
    
    if (position.gridRow) {
      if (position.gridRow.start !== undefined) {
        baseStyle['grid-row-start'] = position.gridRow.start;
      }
      if (position.gridRow.end !== undefined) {
        baseStyle['grid-row-end'] = position.gridRow.end;
      }
      if (position.gridRow.span !== undefined) {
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
  } else if (position) {
    // Fallback to pixel-based absolute positioning
    if (position.position !== undefined) {
      baseStyle.position = position.position;
    } else if (position.top !== undefined || position.left !== undefined || position.right !== undefined || position.bottom !== undefined) {
    baseStyle.position = 'absolute' as const;
    }
    if (position.top !== undefined) {
      baseStyle.top = typeof position.top === 'number' 
        ? `${position.top}px` 
        : position.top;
    }
    if (position.left !== undefined) {
      baseStyle.left = typeof position.left === 'number' 
        ? `${position.left}px` 
        : position.left;
    }
    if (position.right !== undefined) {
      baseStyle.right = typeof position.right === 'number' 
        ? `${position.right}px` 
        : position.right;
    }
    if (position.bottom !== undefined) {
      baseStyle.bottom = typeof position.bottom === 'number' 
        ? `${position.bottom}px` 
        : position.bottom;
    }
    if (position.width !== undefined) {
      baseStyle.width = typeof position.width === 'number' 
        ? `${position.width}px` 
        : position.width;
    }
    if (position.height !== undefined) {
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
  const baseStyle: any = {};
  
  // Z-index (only if specified)
  if (navigationConfig.position?.zIndex !== undefined) {
    baseStyle['z-index'] = navigationConfig.position.zIndex;
  }
  
  // Pointer events (only if specified)
  if (navigationConfig.pointerEvents !== undefined) {
    baseStyle['pointer-events'] = navigationConfig.pointerEvents;
  }
  
  const position = navigationConfig.position;
  
  // Handle grid-based positioning (preferred)
  if (position?.gridColumn || position?.gridRow) {
    // Use CSS Grid positioning
    if (position.gridColumn) {
      if (position.gridColumn.start !== undefined) {
        baseStyle['grid-column-start'] = position.gridColumn.start;
      }
      if (position.gridColumn.end !== undefined) {
        baseStyle['grid-column-end'] = position.gridColumn.end;
      }
      if (position.gridColumn.span !== undefined) {
        baseStyle['grid-column'] = `span ${position.gridColumn.span}`;
      }
    }
    
    if (position.gridRow) {
      if (position.gridRow.start !== undefined) {
        baseStyle['grid-row-start'] = position.gridRow.start;
      }
      if (position.gridRow.end !== undefined) {
        baseStyle['grid-row-end'] = position.gridRow.end;
      }
      if (position.gridRow.span !== undefined) {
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
  } else if (position) {
    // Fallback to pixel-based absolute positioning
    baseStyle.position = 'absolute' as const;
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
    
  // Get theme navigation styles if available
  const themeNavigationStyles = dashboard.value?.theme?.commonStyles?.navigation;
  
  // Apply alignment from theme first, then override with config
  const themeAlignment = themeNavigationStyles?.alignment;
  const alignment = navigationConfig.alignment || themeAlignment;
  
  if (alignment) {
    if (alignment.display !== undefined) {
      baseStyle.display = alignment.display;
    }
    if (alignment.flexDirection !== undefined) {
      baseStyle.flexDirection = alignment.flexDirection;
    } else if (alignment.direction !== undefined) {
      baseStyle.flexDirection = alignment.direction;
    }
    if (alignment.gap !== undefined) {
      baseStyle.gap = alignment.gap;
    }
    if (alignment.alignItems !== undefined) {
      baseStyle.alignItems = alignment.alignItems;
    } else if (alignment.vertical !== undefined) {
      const verticalMap: Record<string, string> = {
        'top': 'flex-start',
        'center': 'center',
        'bottom': 'flex-end',
        'stretch': 'stretch'
      };
      if (verticalMap[alignment.vertical]) {
        baseStyle.alignItems = verticalMap[alignment.vertical];
      }
    }
    if (alignment.justifyContent !== undefined) {
      baseStyle.justifyContent = alignment.justifyContent;
    } else if (alignment.horizontal !== undefined) {
      const horizontalMap: Record<string, string> = {
        'left': 'flex-start',
        'center': 'center',
        'right': 'flex-end',
        'space-between': 'space-between',
        'space-around': 'space-around',
        'space-evenly': 'space-evenly'
      };
      if (horizontalMap[alignment.horizontal]) {
        baseStyle.justifyContent = horizontalMap[alignment.horizontal];
      }
    }
    if (alignment.wrap !== undefined) {
      baseStyle.flexWrap = alignment.wrap ? 'wrap' : 'nowrap';
    }
  }
  
  // Apply custom styles if provided
  if (navigationConfig.styles) {
    Object.assign(baseStyle, navigationConfig.styles);
  }
  
  // If navigation is in header and no explicit height is set, set height to 100%
  if (!baseStyle.height && !position?.height) {
    baseStyle.height = '100%';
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

  // Apply border from config (only if specified)
  if (navigationConfig.border) {
    if (typeof navigationConfig.border === 'string') {
      baseStyle.border = navigationConfig.border;
    } else {
      if (navigationConfig.border.width !== undefined && navigationConfig.border.color !== undefined) {
        baseStyle.border = `${navigationConfig.border.width} solid ${navigationConfig.border.color}`;
      } else if (navigationConfig.border.width !== undefined) {
        baseStyle.borderWidth = navigationConfig.border.width;
      } else if (navigationConfig.border.color !== undefined) {
        baseStyle.borderColor = navigationConfig.border.color;
      }
      if (navigationConfig.border.radius !== undefined) {
        baseStyle.borderRadius = typeof navigationConfig.border.radius === 'number' 
          ? `${navigationConfig.border.radius}px` 
          : navigationConfig.border.radius;
      }
    }
  }

  // Apply padding from config (only if specified)
  if (navigationConfig.padding !== undefined) {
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
const getButtonStyle = (pageId: string, childConfig?: any) => {
  const isActive = currentPageId.value === pageId;
  const buttonStyle = childConfig?.buttonStyle || dashboard.value?.navigation?.buttonStyle;
  
  if (!buttonStyle) return {};
  
  const style: any = {};
  
  // Apply transparent background if specified
  if (buttonStyle.backgroundColor === 'transparent' || buttonStyle.backgroundColor === '') {
    style.backgroundColor = 'transparent';
  }
  
  // Apply border styles if specified
  if (buttonStyle.border) style.border = buttonStyle.border;
  if (buttonStyle.borderBottom) style.borderBottom = buttonStyle.borderBottom;
  if (buttonStyle.borderImage) style.borderImage = buttonStyle.borderImage;
  
  if (isActive) {
    if (buttonStyle.activeColor && buttonStyle.backgroundColor !== 'transparent') style.backgroundColor = buttonStyle.activeColor;
    if (buttonStyle.activeTextColor) style.color = buttonStyle.activeTextColor;
    if (buttonStyle.activeBorderColor) style.borderColor = buttonStyle.activeBorderColor;
    if (buttonStyle.activeBoxShadow) style.boxShadow = buttonStyle.activeBoxShadow;
  } else {
    if (buttonStyle.color && buttonStyle.backgroundColor !== 'transparent') style.backgroundColor = buttonStyle.color;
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

// Helper function to generate button style string from config
const getCustomButtonStyleString = (buttonStyle: any, isActive: boolean): string => {
  if (!buttonStyle) return '';
  
  const styles: string[] = [];
  
  // Background
  if (isActive && buttonStyle.activeBackgroundColor !== undefined) {
    styles.push(`background: ${buttonStyle.activeBackgroundColor}`);
  } else if (buttonStyle.backgroundColor !== undefined) {
    styles.push(`background: ${buttonStyle.backgroundColor}`);
  }
  
  // Border - use border if specified, otherwise don't set it
  if (buttonStyle.border !== undefined) {
    styles.push(`border: ${buttonStyle.border}`);
  }
  
  // Border image
  if (buttonStyle.borderImage !== undefined) {
    styles.push(`border-image: ${buttonStyle.borderImage}`);
  }
  
  // Border color (active state)
  if (isActive && buttonStyle.activeBorderColor !== undefined) {
    styles.push(`border-color: ${buttonStyle.activeBorderColor}`);
  } else if (!isActive && buttonStyle.borderColor !== undefined) {
    styles.push(`border-color: ${buttonStyle.borderColor}`);
  }
  
  // Text color
  if (isActive && buttonStyle.activeTextColor !== undefined) {
    styles.push(`color: ${buttonStyle.activeTextColor}`);
  } else if (!isActive && buttonStyle.textColor !== undefined) {
    styles.push(`color: ${buttonStyle.textColor}`);
  }
  
  // Padding
  if (buttonStyle.padding !== undefined) {
    styles.push(`padding: ${buttonStyle.padding}`);
  }
  
  // Font size
  if (buttonStyle.fontSize !== undefined) {
    styles.push(`font-size: ${buttonStyle.fontSize}`);
  }
  
  // Font weight
  if (buttonStyle.fontWeight !== undefined) {
    styles.push(`font-weight: ${buttonStyle.fontWeight}`);
  }
  
  // Border radius
  if (buttonStyle.borderRadius !== undefined) {
    styles.push(`border-radius: ${buttonStyle.borderRadius}`);
  }
  
  // Box shadow
  if (isActive && buttonStyle.activeBoxShadow !== undefined) {
    styles.push(`box-shadow: ${buttonStyle.activeBoxShadow}`);
  } else if (!isActive && buttonStyle.boxShadow !== undefined) {
    styles.push(`box-shadow: ${buttonStyle.boxShadow}`);
  }
  
  // Cursor (only if specified)
  if (buttonStyle.cursor !== undefined) {
    styles.push(`cursor: ${buttonStyle.cursor}`);
  }
  
  // Transition (only if specified)
  if (buttonStyle.transition !== undefined) {
    styles.push(`transition: ${buttonStyle.transition}`);
  }
  
  return styles.join('; ');
};

// Helper function to generate hover style CSS from buttonStyle config
const getCustomButtonHoverStyleString = (buttonStyle: any): string => {
  if (!buttonStyle?.hover) return '';
  
  const hover = buttonStyle.hover;
  const styles: string[] = [];
  
  if (hover.backgroundColor !== undefined) {
    styles.push(`background-color: ${hover.backgroundColor}`);
  }
  
  if (hover.textColor !== undefined) {
    styles.push(`color: ${hover.textColor}`);
  }
  
  if (hover.borderColor !== undefined) {
    styles.push(`border-color: ${hover.borderColor}`);
  }
  
  if (hover.boxShadow !== undefined) {
    styles.push(`box-shadow: ${hover.boxShadow}`);
  }
  
  if (hover.transform !== undefined) {
    styles.push(`transform: ${hover.transform}`);
  }
  
  if (hover.opacity !== undefined) {
    styles.push(`opacity: ${hover.opacity}`);
  }
  
  return styles.join('; ');
};

// Helper function to generate container style string from alignment config
const getCustomContainerStyleString = (alignment: any): string => {
  if (!alignment) return '';
  
  const styles: string[] = [];
  
  // Display
  if (alignment.display !== undefined) {
    styles.push(`display: ${alignment.display}`);
  }
  
  // Flex direction
  if (alignment.flexDirection !== undefined) {
    styles.push(`flex-direction: ${alignment.flexDirection}`);
  }
  
  // Gap
  if (alignment.gap !== undefined) {
    styles.push(`gap: ${alignment.gap}`);
  }
  
  // Align items
  if (alignment.alignItems !== undefined) {
    styles.push(`align-items: ${alignment.alignItems}`);
  } else if (alignment.vertical !== undefined) {
    // Map vertical alignment to align-items
    const verticalMap: Record<string, string> = {
      'top': 'flex-start',
      'center': 'center',
      'bottom': 'flex-end',
      'stretch': 'stretch'
    };
    if (verticalMap[alignment.vertical]) {
      styles.push(`align-items: ${verticalMap[alignment.vertical]}`);
    }
  }
  
  // Justify content
  if (alignment.justifyContent !== undefined) {
    styles.push(`justify-content: ${alignment.justifyContent}`);
  } else if (alignment.horizontal !== undefined) {
    // Map horizontal alignment to justify-content
    const horizontalMap: Record<string, string> = {
      'left': 'flex-start',
      'center': 'center',
      'right': 'flex-end',
      'space-between': 'space-between',
      'space-around': 'space-around',
      'space-evenly': 'space-evenly'
    };
    if (horizontalMap[alignment.horizontal]) {
      styles.push(`justify-content: ${horizontalMap[alignment.horizontal]}`);
    }
  }
  
  // Flex wrap
  if (alignment.wrap !== undefined) {
    styles.push(`flex-wrap: ${alignment.wrap ? 'wrap' : 'nowrap'}`);
  }
  
  return styles.join('; ');
};

// Generate custom navigation content
const getCustomNavigationContent = (navConfig: any): string => {
  // Get theme navigation styles if available
  const themeNavigationStyles = dashboard.value?.theme?.commonStyles?.navigation;
  
  // Merge theme and config: config takes priority
  const buttonStyle = navConfig?.buttonStyle || themeNavigationStyles?.buttonStyle;
  const alignment = navConfig?.alignment || themeNavigationStyles?.alignment;
  
  // Generate hover styles CSS if hover config exists
  const hoverStyleString = getCustomButtonHoverStyleString(buttonStyle);
  const hoverStyleTag = hoverStyleString 
    ? `<style>.nav-custom-btn:hover { ${hoverStyleString} }</style>`
    : '';
  
  if (navConfig?.customContent) {
    // If customContent is provided, use it directly but inject page data
    let content = navConfig.customContent;
    
    // Replace placeholders with actual page data
    if (dashboard.value?.pages) {
      dashboard.value.pages.forEach((page) => {
        const isActive = currentPageId.value === page.id;
        const activeClass = isActive ? 'active' : '';
        const styleString = getCustomButtonStyleString(buttonStyle, isActive);
        const buttonHtml = `
          <button 
            class="nav-custom-btn ${activeClass}" 
            data-page-id="${page.id}"
            ${styleString ? `style="${styleString}"` : ''}
          >
            ${page.title}
          </button>
        `;
        // Replace {{page}} or similar placeholders if they exist
        content = content.replace(/\{\{page\}\}/g, buttonHtml);
      });
      
      // If no placeholder was found, generate default buttons
      if (!content.includes('data-page-id')) {
        const buttons = dashboard.value.pages.map((page) => {
          const isActive = currentPageId.value === page.id;
          const styleString = getCustomButtonStyleString(buttonStyle, isActive);
          return `
            <button 
              class="nav-custom-btn ${isActive ? 'active' : ''}" 
              data-page-id="${page.id}"
              ${styleString ? `style="${styleString}"` : ''}
            >
              ${page.title}
            </button>
          `;
        }).join('');
        
        const containerStyle = getCustomContainerStyleString(alignment);
        content = `<div class="nav-custom-buttons" ${containerStyle ? `style="${containerStyle}"` : ''}>${buttons}</div>`;
      }
    }
    
    return hoverStyleTag + content;
  }
  
  // Default: generate buttons from pages
  if (dashboard.value?.pages) {
    const buttons = dashboard.value.pages.map((page) => {
      const isActive = currentPageId.value === page.id;
      const styleString = getCustomButtonStyleString(buttonStyle, isActive);
      return `
        <button 
          class="nav-custom-btn ${isActive ? 'active' : ''}" 
          data-page-id="${page.id}"
          ${styleString ? `style="${styleString}"` : ''}
        >
          ${page.title}
        </button>
      `;
    }).join('');
    
    const containerStyle = getCustomContainerStyleString(alignment);
    return hoverStyleTag + `<div class="nav-custom-buttons" ${containerStyle ? `style="${containerStyle}"` : ''}>${buttons}</div>`;
  }
  
  return '';
};

// Handle clicks on custom navigation buttons
const handleCustomNavClick = (event: MouseEvent) => {
  const target = event.target as HTMLElement;
  const button = target.closest('.nav-custom-btn') as HTMLElement;
  if (button) {
    const pageId = button.getAttribute('data-page-id');
    if (pageId) {
      switchPage(pageId);
    }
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
        description: 'A sample dashboard to demonstrate the DataViva platform',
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
