import { ref, computed, watch } from 'vue';
import type { ComputedRef } from 'vue';
import type { DashboardConfig, PageConfig } from '@/types/dashboard';
import { useDashboardStyles } from './useDashboardStyles';

/**
 * Composable for dashboard page management
 * 
 * Handles page switching, current page tracking, and page-related style calculations
 * 
 * @param dashboard - Computed reference to the dashboard configuration
 * @returns Page management functions and reactive state
 */
export function useDashboardPages(dashboard: ComputedRef<DashboardConfig | null>) {
  const { generateInnerShadow } = useDashboardStyles(dashboard);
  
  const currentPageId = ref<string>('');
  const dashboardUpdateKey = ref(0);

  /**
   * Get the current page configuration
   */
  const currentPage = computed<PageConfig | undefined>(() => {
    if (!dashboard.value) return undefined;
    return dashboard.value.pages.find(page => page.id === currentPageId.value) || 
           dashboard.value.pages[0];
  });

  /**
   * Resolve data source reference to full configuration
   * 
   * @param dataSourceRef - Data source reference (string ID or full config object)
   * @returns Full data source configuration
   */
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

  /**
   * Get dashboard container style
   * 
   * @returns CSS style object for dashboard container
   */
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

  /**
   * Get dashboard grid layout style
   * 
   * @returns CSS style object for dashboard grid layout
   */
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

  /**
   * Get page grid style - uses global grid configuration with page-specific overrides
   * 
   * @param page - Page configuration object
   * @returns CSS style object for page grid layout
   */
  const getPageGridStyle = (page: PageConfig) => {
    // Use global grid configuration from dashboard
    const gridConfig = (dashboard.value as any)?.layout?.grid || {};
    
    // Page-specific grid overrides
    const pageLayout = page?.layout || {};
    const pageLayoutAny = pageLayout as any; // Type assertion for extended properties
    const pageGridConfig = pageLayout.gridColumns ? {
      columns: pageLayout.gridColumns,
      rows: pageLayout.gridRows,
      gap: `${pageLayout.gap}px`,
      gridColor: pageLayoutAny.gridColor,
      showGrid: pageLayoutAny.showGrid,
      padding: pageLayoutAny.padding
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

  /**
   * Get page container style (for inner shadows, etc.)
   * 
   * @param page - Page configuration object
   * @returns CSS style object for page container
   */
  const getPageContainerStyle = (page: PageConfig) => {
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

  /**
   * Get plugin style for grid positioning
   * 
   * @param plugin - Plugin configuration object
   * @returns CSS style object for plugin positioning
   */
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

  /**
   * Switch to a different page
   * 
   * @param pageId - ID of the page to switch to
   */
  const switchPage = (pageId: string) => {
    currentPageId.value = pageId;
  };

  /**
   * Initialize page when dashboard loads
   * Watch for dashboard changes and set default page
   */
  const initializePage = () => {
    watch(() => dashboard.value, (newVal) => {
      if (newVal?.pages?.length) {
        currentPageId.value = newVal.navigation?.defaultPage || newVal.pages[0].id;
        
        // Increment update key to force re-render
        requestAnimationFrame(() => {
          dashboardUpdateKey.value++;
          console.log('[DashboardViewer] Dashboard updated (key:', dashboardUpdateKey.value + '), pages:', newVal.pages?.length);
        });
      }
    }, { immediate: true, deep: true, flush: 'post' });
  };

  return {
    currentPageId,
    currentPage,
    dashboardUpdateKey,
    resolveDataSource,
    getDashboardContainerStyle,
    getDashboardGridStyle,
    getPageGridStyle,
    getPageContainerStyle,
    getPluginStyle,
    switchPage,
    initializePage,
  };
}

