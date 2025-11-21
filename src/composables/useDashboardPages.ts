import { ref, computed, watch } from 'vue';
import type { ComputedRef } from 'vue';
import type { DashboardConfig, PageConfig, DashboardContainerConfig, PluginInstanceConfig } from '@/types/dashboard';
import { useDashboardStyles } from './useDashboardStyles';
import { dashboardContainerDefaults } from '@/config/defaults/dashboard-container-defaults';
import { pageDefaults, pageContainerDefaults, pageGridDefaults } from '@/config/defaults/page-defaults';
import { pluginDefaults, pluginPositionDefaults, pluginContainerDefaults } from '@/config/defaults/plugin-defaults';

/**
 * Composable for dashboard page management
 * 
 * Handles page switching, current page tracking, and page-related style calculations
 * 
 * @param dashboard - Computed reference to the dashboard configuration
 * @returns Page management functions and reactive state
 */
/**
 * Deep merge utility function
 * Merges objects with priority: target > source
 */
function deepMerge<T extends Record<string, any>>(target: T, source: Partial<T>): T {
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
}

/**
 * Get merged page configuration with priority:
 * 1. Page config from dashboard JSON schema (highest priority)
 * 2. Built-in theme (theme.commonStyles.page)
 * 3. Default values (lowest priority)
 * 
 * @param pageConfig - Page configuration from JSON schema
 * @param themePageStyles - Page styles from built-in theme
 * @returns Merged page configuration
 */
function getMergedPageConfig(
  pageConfig: PageConfig | undefined,
  themePageStyles: any
): Partial<PageConfig> {
  // Start with defaults
  let merged: Partial<PageConfig> = { ...pageDefaults };
  
  // Apply theme styles (overrides defaults)
  if (themePageStyles) {
    merged = deepMerge(merged, themePageStyles as Partial<PageConfig>);
  }
  
  // Apply page config (overrides theme and defaults)
  if (pageConfig) {
    merged = deepMerge(merged, pageConfig);
  }
  
  return merged;
}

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
   * Get merged page configuration (internal helper)
   * 
   * @param page - Page configuration from dashboard JSON schema
   * @returns Merged page configuration with all priorities applied
   */
  const getMergedPageConfigInternal = (page: PageConfig | undefined): Partial<PageConfig> => {
    const themePageStyles = dashboard.value?.theme?.commonStyles?.page;
    return getMergedPageConfig(page, themePageStyles);
  };

  /**
   * Get page grid style - uses global grid configuration with page-specific overrides
   * 
   * Priority: Page config > Built-in theme > Default values
   * 
   * @param page - Page configuration object
   * @returns CSS style object for page grid layout
   */
  const getPageGridStyle = (page: PageConfig) => {
    // Get merged page configuration with priority applied
    const merged = getMergedPageConfigInternal(page);
    
    // Use global grid configuration from dashboard as fallback
    const gridConfig = (dashboard.value as any)?.layout?.grid || {};
    
    // Get page layout from merged config (already has priority applied)
    const pageLayout = merged.layout || {};
    const pageLayoutAny = pageLayout as any; // Type assertion for extended properties
    
    // Get grid configuration with priority: page layout > theme > defaults
    const gridColumns = pageLayoutAny.gridColumns ?? pageGridDefaults.gridColumns ?? (typeof gridConfig.columns === 'number' ? gridConfig.columns : 12);
    const gridRows = pageLayoutAny.gridRows ?? pageGridDefaults.gridRows ?? (typeof gridConfig.rows === 'number' ? gridConfig.rows : 6);
    const gap = pageLayoutAny.gap ? `${pageLayoutAny.gap}px` : (pageGridDefaults.gap ?? gridConfig.gap ?? '8px');
    const padding = pageLayoutAny.padding !== undefined ? (typeof pageLayoutAny.padding === 'number' ? `${pageLayoutAny.padding}px` : pageLayoutAny.padding) : (pageGridDefaults.padding ?? (gridConfig.padding ? (typeof gridConfig.padding === 'number' ? `${gridConfig.padding}px` : gridConfig.padding) : '16px'));
    const showGrid = pageLayoutAny.showGrid !== undefined ? pageLayoutAny.showGrid : (pageGridDefaults.showGrid ?? (gridConfig.showGrid ?? false));
    const gridColor = pageLayoutAny.gridColor ?? pageGridDefaults.gridColor ?? (gridConfig.gridColor ?? 'rgba(255, 0, 0, 0.15)');
    
    const style: any = {
      display: 'grid',
      gridTemplateColumns: `repeat(${gridColumns}, 1fr)`,
      gridTemplateRows: `repeat(${gridRows}, 1fr)`,
      gap: gap,
      padding: padding,
      width: pageGridDefaults.width ?? '100%',
      height: pageGridDefaults.height ?? '100%',
      minHeight: pageGridDefaults.minHeight ?? '100vh',
      boxSizing: pageGridDefaults.boxSizing ?? 'border-box',
    };
    
    // Show grid lines for debugging if enabled
    if (showGrid) {
      style.backgroundImage = `linear-gradient(to right, ${gridColor} 1px, transparent 1px),
                               linear-gradient(to bottom, ${gridColor} 1px, transparent 1px)`;
      style.backgroundSize = `calc((100% + ${gap}) / ${gridColumns} - ${gap}) 100%, 100% calc((100% + ${gap}) / ${gridRows} - ${gap})`;
    }
    
    return style;
  };

  /**
   * Get page container style (for inner shadows, transitions, visibility, etc.)
   * 
   * Priority: Page config > Built-in theme > Default values
   * 
   * @param page - Page configuration object
   * @returns CSS style object for page container
   */
  const getPageContainerStyle = (page: PageConfig) => {
    // Get merged page configuration with priority applied
    const merged = getMergedPageConfigInternal(page);
    
    const style: any = {
      position: pageContainerDefaults.position,
      top: pageContainerDefaults.top,
      left: pageContainerDefaults.left,
      width: pageContainerDefaults.width,
      height: pageContainerDefaults.height,
      zIndex: pageContainerDefaults.zIndex,
      pointerEvents: pageContainerDefaults.pointerEvents,
      opacity: pageContainerDefaults.opacity,
    };
    
    // Apply inner shadow from merged config (already has priority applied)
    const innerShadow = merged.innerShadow;
    if (innerShadow) {
      const boxShadow = generateInnerShadow(innerShadow);
      if (boxShadow) {
        style.boxShadow = boxShadow;
      }
    } else {
      style.boxShadow = 'none';
    }
    
    // Apply transition from merged config (already has priority applied)
    const transition = merged.transition;
    if (transition && transition.effect !== 'none') {
      const duration = transition.duration ?? 300;
      switch (transition.effect) {
        case 'fade':
          style.transition = `opacity ${duration}ms ease-in-out, visibility ${duration}ms ease-in-out`;
          break;
        case 'slide-left':
        case 'slide-right':
          style.transition = `transform ${duration}ms ease-in-out, opacity ${duration}ms ease-in-out`;
          break;
        case 'zoom':
          style.transition = `transform ${duration}ms ease-in-out, opacity ${duration}ms ease-in-out`;
          break;
        default:
          style.transition = `opacity ${duration}ms ease-in-out, visibility ${duration}ms ease-in-out`;
      }
    } else {
      // Default transition
      style.transition = 'opacity 0.3s ease-in-out, visibility 0.3s ease-in-out';
    }
    
    // Apply visibility from merged config
    if (merged.hidden !== undefined) {
      style.visibility = merged.hidden ? 'hidden' : 'visible';
      style.opacity = merged.hidden ? 0 : 1;
    }
    
    // Apply custom styles from merged config (highest priority)
    if (merged.styles) {
      Object.assign(style, merged.styles);
    }
    
    return style;
  };

  /**
   * Get merged plugin configuration with priority:
   * 1. Plugin config from dashboard JSON schema (highest priority)
   * 2. Built-in theme (theme.commonStyles[pluginType])
   * 3. Default values (lowest priority)
   * 
   * @param pluginConfig - Plugin configuration from JSON schema
   * @param themePluginStyles - Plugin styles from built-in theme
   * @returns Merged plugin configuration
   */
  const getMergedPluginConfig = (
    pluginConfig: PluginInstanceConfig | any,
    themePluginStyles: any
  ): Partial<PluginInstanceConfig> => {
    // Start with defaults
    let merged: Partial<PluginInstanceConfig> = { ...pluginDefaults };
    
    // Apply theme styles (overrides defaults)
    if (themePluginStyles) {
      merged = deepMerge(merged, themePluginStyles as Partial<PluginInstanceConfig>);
    }
    
    // Apply plugin config (overrides theme and defaults)
    if (pluginConfig) {
      merged = deepMerge(merged, pluginConfig);
    }
    
    return merged;
  };

  /**
   * Get plugin style for grid positioning
   * 
   * Priority: Plugin config > Built-in theme > Default values
   * 
   * @param plugin - Plugin configuration object
   * @returns CSS style object for plugin positioning
   */
  const getPluginStyle = (plugin: PluginInstanceConfig | any) => {
    // Get theme plugin styles if available
    const pluginType = plugin?.type || plugin?.pluginId || 'visualization';
    const themePluginStyles = dashboard.value?.theme?.commonStyles?.[pluginType];
    
    // Get merged plugin configuration with priority applied
    const merged = getMergedPluginConfig(plugin, themePluginStyles);
    
    // Get position from merged config (already has priority applied)
    const position = merged.position || plugin?.position;
    
    // Modals are teleported to #modal-root, so they should never take grid space
    const isModal = merged.pluginId === 'modal' || plugin?.pluginId === 'modal';
    
    const baseStyle: any = {
      minWidth: pluginContainerDefaults.minWidth,
      minHeight: isModal ? 0 : pluginContainerDefaults.minHeight,
      position: pluginContainerDefaults.position,
      'z-index': (position as any)?.zIndex ?? pluginPositionDefaults.zIndex ?? pluginContainerDefaults.zIndex,
      'pointer-events': pluginContainerDefaults.pointerEvents,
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
    } else if (position && ((position as any).top !== undefined || (position as any).left !== undefined || (position as any).right !== undefined || (position as any).bottom !== undefined)) {
      // Fallback to pixel-based positioning
      const posAny = position as any;
      baseStyle.position = 'absolute' as const;
      if (posAny.top !== undefined) {
        baseStyle.top = typeof posAny.top === 'number' 
          ? `${posAny.top}px` 
          : posAny.top;
      }
      if (posAny.left !== undefined) {
        baseStyle.left = typeof posAny.left === 'number' 
          ? `${posAny.left}px` 
          : posAny.left;
      }
      if (posAny.right !== undefined) {
        baseStyle.right = typeof posAny.right === 'number' 
          ? `${posAny.right}px` 
          : posAny.right;
      }
      if (posAny.bottom !== undefined) {
        baseStyle.bottom = typeof posAny.bottom === 'number' 
          ? `${posAny.bottom}px` 
          : posAny.bottom;
      }
      if (posAny.width !== undefined) {
        baseStyle.width = typeof posAny.width === 'number' 
          ? `${posAny.width}px` 
          : posAny.width;
      }
      if (posAny.height !== undefined) {
        baseStyle.height = typeof posAny.height === 'number' 
          ? `${posAny.height}px` 
          : posAny.height;
      }
    }
    
    // Apply custom styles from merged config (highest priority)
    if (merged.styles) {
      Object.assign(baseStyle, merged.styles);
    }
    
    // Also apply styles from original plugin config if not already merged
    if (plugin?.styles && !merged.styles) {
      Object.assign(baseStyle, plugin.styles);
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

