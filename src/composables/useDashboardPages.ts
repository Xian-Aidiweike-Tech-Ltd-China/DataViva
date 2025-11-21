import { ref, computed, watch } from 'vue';
import type { ComputedRef } from 'vue';
import type { DashboardConfig, PageConfig, DashboardContainerConfig } from '@/types/dashboard';
import { useDashboardStyles } from './useDashboardStyles';
import { dashboardContainerDefaults } from '@/config/defaults/dashboard-container-defaults';

/**
 * Composable for dashboard page management
 * 
 * Handles page switching, current page tracking, and page-related style calculations
 * 
 * @param dashboard - Computed reference to the dashboard configuration
 * @returns Page management functions and reactive state
 */
export function useDashboardPages(dashboard: ComputedRef<DashboardConfig | null>) {
  const { generateInnerShadow, generateMultiLayerBackground } = useDashboardStyles(dashboard);
  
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
   * Deep merge utility function
   * Merges objects with priority: target > source
   */
  const deepMerge = <T extends Record<string, any>>(target: T, source: Partial<T>): T => {
    const result = { ...target };
    
    for (const key in source) {
      if (source[key] !== undefined && source[key] !== null) {
        if (
          typeof source[key] === 'object' &&
          !Array.isArray(source[key]) &&
          typeof target[key] === 'object' &&
          !Array.isArray(target[key])
        ) {
          result[key] = deepMerge(target[key] || {}, source[key] || {}) as T[Extract<keyof T, string>];
        } else {
          result[key] = source[key] as T[Extract<keyof T, string>];
        }
      }
    }
    
    return result;
  };

  /**
   * Get merged dashboard container configuration with priority:
   * 1. Dashboard JSON schema (highest priority)
   * 2. Built-in theme
   * 3. Default values (lowest priority)
   * 
   * @param dashboardConfig - Dashboard container configuration from JSON schema
   * @param themeContainerStyles - Container styles from built-in theme
   * @returns Merged dashboard container configuration
   */
  const getMergedContainerConfig = (
    dashboardConfig: DashboardContainerConfig | undefined,
    themeContainerStyles: any
  ): DashboardContainerConfig => {
    // Start with defaults
    let merged: DashboardContainerConfig = { ...dashboardContainerDefaults };
    
    // Apply theme styles (overrides defaults)
    if (themeContainerStyles) {
      merged = deepMerge(merged, themeContainerStyles as Partial<DashboardContainerConfig>);
    }
    
    // Apply dashboard config (overrides theme and defaults)
    if (dashboardConfig) {
      merged = deepMerge(merged, dashboardConfig);
    }
    
    // Handle legacy innerShadow at root level (for backward compatibility)
    if (dashboard.value?.innerShadow && !merged.innerShadow) {
      merged.innerShadow = dashboard.value.innerShadow;
    }
    
    return merged;
  };

  /**
   * Get dashboard container style
   * 
   * Priority: Dashboard JSON schema > Built-in theme > Default values
   * 
   * @returns CSS style object for dashboard container
   */
  const getDashboardContainerStyle = () => {
    // Get container config from dashboard (new format) or construct from legacy innerShadow
    const dashboardContainerConfig = dashboard.value?.container;
    
    // Get theme container styles
    const themeContainerStyles = dashboard.value?.theme?.commonStyles?.dashboard;
    
    // Get merged configuration with priority applied
    const merged = getMergedContainerConfig(dashboardContainerConfig, themeContainerStyles);
    
    const style: any = {};
    
    // Apply inner shadow (highest priority from merged config)
    if (merged.innerShadow) {
      const boxShadow = generateInnerShadow(merged.innerShadow);
      if (boxShadow) {
        style.boxShadow = boxShadow;
      }
    } else {
      // Default: no shadow
      style.boxShadow = merged.boxShadow ?? 'none';
    }
    
    // Apply background
    if (merged.background) {
      if (typeof merged.background === 'string') {
        style.background = merged.background;
      } else {
        const bgStyles = generateMultiLayerBackground(merged.background);
        Object.assign(style, bgStyles);
        if (merged.background.blur) {
          style.backdropFilter = `blur(${merged.background.blur}px)`;
        }
      }
    }
    
    // Apply padding
    if (merged.padding !== undefined) {
      style.padding = typeof merged.padding === 'number' 
        ? `${merged.padding}px` 
        : merged.padding;
    }
    
    // Apply margin
    if (merged.margin !== undefined) {
      style.margin = typeof merged.margin === 'number' 
        ? `${merged.margin}px` 
        : merged.margin;
    }
    
    // Apply border
    if (merged.border) {
      const borderWidth = merged.border.width || '1px';
      const borderColor = merged.border.color || '#e2e8f0';
      const borderStyle = merged.border.style || 'solid';
      style.border = `${borderWidth} ${borderStyle} ${borderColor}`;
      if (merged.border.radius !== undefined) {
        style.borderRadius = typeof merged.border.radius === 'number' 
          ? `${merged.border.radius}px` 
          : merged.border.radius;
      }
    }
    
    // Apply border radius (if not set by border)
    if (merged.borderRadius !== undefined && !style.borderRadius) {
      style.borderRadius = typeof merged.borderRadius === 'number' 
        ? `${merged.borderRadius}px` 
        : merged.borderRadius;
    }
    
    // Apply box shadow (if not set by inner shadow)
    if (merged.boxShadow !== undefined && !style.boxShadow) {
      style.boxShadow = merged.boxShadow;
    }
    
    // Apply overflow
    if (merged.overflow !== undefined) {
      style.overflow = merged.overflow;
    }
    if (merged.overflowX !== undefined) {
      style.overflowX = merged.overflowX;
    }
    if (merged.overflowY !== undefined) {
      style.overflowY = merged.overflowY;
    }
    
    // Apply dimensions
    if (merged.width !== undefined) {
      style.width = typeof merged.width === 'number' 
        ? `${merged.width}px` 
        : merged.width;
    }
    if (merged.height !== undefined) {
      style.height = typeof merged.height === 'number' 
        ? `${merged.height}px` 
        : merged.height;
    }
    if (merged.minWidth !== undefined) {
      style.minWidth = typeof merged.minWidth === 'number' 
        ? `${merged.minWidth}px` 
        : merged.minWidth;
    }
    if (merged.minHeight !== undefined) {
      style.minHeight = typeof merged.minHeight === 'number' 
        ? `${merged.minHeight}px` 
        : merged.minHeight;
    }
    if (merged.maxWidth !== undefined) {
      style.maxWidth = typeof merged.maxWidth === 'number' 
        ? `${merged.maxWidth}px` 
        : merged.maxWidth;
    }
    if (merged.maxHeight !== undefined) {
      style.maxHeight = typeof merged.maxHeight === 'number' 
        ? `${merged.maxHeight}px` 
        : merged.maxHeight;
    }
    
    // Apply position
    if (merged.position !== undefined) {
      style.position = merged.position;
    }
    
    // Apply z-index
    if (merged.zIndex !== undefined) {
      style.zIndex = merged.zIndex;
    }
    
    // Apply custom styles (highest priority)
    if (merged.styles) {
      Object.assign(style, merged.styles);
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

