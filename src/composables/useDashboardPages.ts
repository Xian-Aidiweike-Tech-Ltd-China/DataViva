import { ref, computed, watch } from 'vue';
import type { ComputedRef } from 'vue';
import type { DashboardConfig, PageConfig, DashboardContainerConfig, PluginInstanceConfig } from '@/types/dashboard';
import { layoutManager, calculateGridNetStyles } from '@/core/layout';
import { calculateFlexLayoutStyles } from '@/core/layout/utils/layout-calculator';
import { useDashboardStyles } from './useDashboardStyles';
import { toPx } from './useDashboardHeader/helpers';
import { dashboardContainerDefaults } from '@/config/defaults/dashboard-container-defaults';
import { pageDefaults, pageContainerDefaults, pageGridDefaults, pageFlexDefaults } from '@/config/defaults/page-defaults';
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

  const normalizeCustomStyles = (styles: Record<string, any> | undefined) => {
    if (!styles) return styles;
    const normalized: Record<string, any> = { ...styles };
    const lengthKeys = [
      'borderRadius',
      'borderWidth',
      'fontSize',
      'lineHeight',
      'letterSpacing',
      'gap',
      'rowGap',
      'columnGap',
      'padding',
      'paddingTop',
      'paddingRight',
      'paddingBottom',
      'paddingLeft',
      'margin',
      'marginTop',
      'marginRight',
      'marginBottom',
      'marginLeft',
      'top',
      'right',
      'bottom',
      'left',
      'width',
      'height',
      'minWidth',
      'minHeight',
      'maxWidth',
      'maxHeight',
    ];
    for (const key of lengthKeys) {
      if (normalized[key] !== undefined) {
        normalized[key] = toPx(normalized[key]) ?? normalized[key];
      }
    }
    return normalized;
  };
  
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
    
    // Apply border (supports SVG via border.image)
    if (merged.border) {
      // Support SVG border via border.image
      if (merged.border.image) {
        style.borderImage = merged.border.image;
        if (merged.border.width) {
          style.borderWidth = toPx(merged.border.width);
        }
      } else {
        // Standard border
        const borderWidth = merged.border.width || '1px';
        const borderColor = merged.border.color || '#e2e8f0';
        const borderStyle = merged.border.style || 'solid';
        style.border = `${borderWidth} ${borderStyle} ${borderColor}`;
      }
      if (merged.border.radius !== undefined) {
        style.borderRadius = toPx(merged.border.radius);
      }
    }
    
    // Apply border radius (if not set by border)
    if (merged.borderRadius !== undefined && !style.borderRadius) {
      style.borderRadius = toPx(merged.borderRadius);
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
    
    // Apply dimensions (supports calc() and other CSS functions)
    if (merged.width !== undefined) {
      style.width = toPx(merged.width);
    }
    if (merged.height !== undefined) {
      style.height = toPx(merged.height);
    }
    if (merged.minWidth !== undefined) {
      style.minWidth = toPx(merged.minWidth);
    }
    if (merged.minHeight !== undefined) {
      style.minHeight = toPx(merged.minHeight);
    }
    if (merged.maxWidth !== undefined) {
      style.maxWidth = toPx(merged.maxWidth);
    }
    if (merged.maxHeight !== undefined) {
      style.maxHeight = toPx(merged.maxHeight);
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
      Object.assign(style, normalizeCustomStyles(merged.styles));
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
    const numRows = typeof gridConfig.rows === 'number' ? gridConfig.rows : 20;
    // gap can be number or string, preserve original type but ensure default
    const gap = gridConfig.gap !== undefined ? gridConfig.gap : '8px';
    // Default padding is 0, but can be configured
    const padding = gridConfig.padding !== undefined 
      ? (toPx(gridConfig.padding) ?? gridConfig.padding)
      : '0';
    
    const style: any = {
      display: 'grid',
      position: 'relative', // Required for grid net div absolute positioning
      gridTemplateColumns: `repeat(${numColumns}, 1fr)`,
      gridTemplateRows: `repeat(${numRows}, 1fr)`,
      gap: gap,
      padding: padding
    };
    
    // Grid net is now rendered as a separate div, not as background styles
    
    return style;
  };

  /**
   * Get global grid net div styles
   * 
   * Returns styles for a div that displays grid lines when showGrid is enabled for global layout.
   * The div is positioned inside the dashboard grid container with lowest z-index.
   * 
   * @returns CSS style object for global grid net div, or null if showGrid is disabled
   */
  const getGlobalGridNetStyle = (): Record<string, any> | null => {
    const gridConfig = (dashboard.value as any)?.layout?.grid || {};
    const showGrid = gridConfig.showGrid !== undefined ? gridConfig.showGrid : false;
    
    if (!showGrid) {
      return null;
    }
    
    const numColumns = typeof gridConfig.columns === 'number' ? gridConfig.columns : 12;
    const numRows = typeof gridConfig.rows === 'number' ? gridConfig.rows : 20;
    // gap can be number or string, preserve original type but ensure default
    const gap = gridConfig.gap !== undefined ? gridConfig.gap : '8px';
    // Default padding is 0, but can be configured
    const padding = gridConfig.padding !== undefined 
      ? (typeof gridConfig.padding === 'number' ? `${gridConfig.padding}px` : gridConfig.padding)
      : '0';
    const gridColor = gridConfig.gridColor || 'rgba(100, 140, 255, 0.15)';
    
    // Calculate grid net styles with padding support
    return calculateGridNetStyles(
      numColumns,
      numRows,
      gap,
      padding,
      gridColor
    );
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
    // Page layout is optional - if not provided, all settings inherit from global layout
    const pageLayout = merged.layout;
    const pageLayoutAny = pageLayout as any; // Type assertion for extended properties
    
    // Get grid configuration with priority: page layout > global layout > defaults
    // If page layout is not configured (undefined), use global layout; if global layout is not configured, use defaults
    const gridColumns = pageLayoutAny?.gridColumns ?? (typeof gridConfig.columns === 'number' ? gridConfig.columns : pageGridDefaults.gridColumns);
    const gridRows = pageLayoutAny?.gridRows ?? (typeof gridConfig.rows === 'number' ? gridConfig.rows : pageGridDefaults.gridRows);
    
    // Gap: page layout > global layout > defaults
    // Handle both number and string types, ensure proper formatting
    // If page layout is not provided, inherit from global layout
    const gap = pageLayoutAny?.gap !== undefined
      ? (typeof pageLayoutAny.gap === 'number' ? `${pageLayoutAny.gap}px` : pageLayoutAny.gap)
      : (gridConfig.gap !== undefined
          ? (typeof gridConfig.gap === 'number' ? `${gridConfig.gap}px` : gridConfig.gap)
          : pageGridDefaults.gap);
    
    const padding = pageLayoutAny?.padding !== undefined 
      ? (typeof pageLayoutAny.padding === 'number' ? `${pageLayoutAny.padding}px` : pageLayoutAny.padding) 
      : (gridConfig.padding !== undefined
          ? (typeof gridConfig.padding === 'number' ? `${gridConfig.padding}px` : gridConfig.padding) 
          : pageGridDefaults.padding);
    // showGrid and gridColor are used in getGridNetStyle, not here
    // const showGrid = pageLayoutAny?.showGrid !== undefined 
    //   ? pageLayoutAny.showGrid 
    //   : (gridConfig.showGrid !== undefined ? gridConfig.showGrid : pageGridDefaults.showGrid);
    // const gridColor = pageLayoutAny?.gridColor ?? gridConfig.gridColor ?? pageGridDefaults.gridColor;
    
    // Page title is now inside page-grid, so grid automatically handles layout
    // No need to manually subtract title height
    
    const style: any = {
      display: 'grid',
      position: 'relative', // Required for grid net div absolute positioning and absolute positioned title
      gridTemplateColumns: `repeat(${gridColumns}, 1fr)`,
      gridTemplateRows: `repeat(${gridRows}, 1fr)`,
      gridAutoRows: '1fr', // Ensure implicit rows also have equal height
      gap: gap || '0px', // CSS gap property for grid spacing - ensure it's always set
      padding: padding,
      width: pageGridDefaults.width,
      height: pageGridDefaults.height,
      minHeight: pageGridDefaults.minHeight, // Ensure minimum height for grid rows to calculate correctly
      boxSizing: pageGridDefaults.boxSizing ?? 'border-box',
      // Ensure all rows have equal height
      alignItems: 'stretch',
      alignContent: 'stretch',
    };
    
    // Debug: Log grid style values only if VITE_DEBUG_STYLES is enabled
    // This reduces console noise in development while still allowing detailed debugging when needed
    if (import.meta.env.DEV && import.meta.env.VITE_DEBUG_STYLES === 'true') {
      console.log('[getPageGridStyle] Grid style configured:', {
        pageId: page.id,
        height: style.height,
        minHeight: style.minHeight,
        gridRows,
        gridColumns,
        gapValue: gap,
        padding
      });
    }
    
    // Grid net is now rendered as a separate div, not as background styles
    // Remove background styles from grid container
    
    return style;
  };

  /**
   * Get page flex style - uses global flex configuration with page-specific overrides
   * 
   * Priority: Page config > Global layout > Default values
   * 
   * @param page - Page configuration object
   * @returns CSS style object for page flex layout
   */
  const getPageFlexStyle = (page: PageConfig) => {
    // Get merged page configuration with priority applied
    const merged = getMergedPageConfigInternal(page);
    
    // Use global flex configuration from dashboard as fallback
    const flexConfig = (dashboard.value as any)?.layout?.flex || {};
    
    // Get page layout from merged config (already has priority applied)
    // Page layout is optional - if not provided, all settings inherit from global layout
    const pageLayout = merged.layout;
    const pageLayoutAny = pageLayout as any; // Type assertion for extended properties
    
    // Get flex configuration with priority: page layout > global layout > defaults
    const direction = pageLayoutAny?.direction ?? flexConfig.direction ?? 'row';
    // Default gap is undefined (not configured) - padding will be 0
    // Only use gap if explicitly configured in page or global layout
    // Note: Use isNaN check instead of || to preserve explicit gap: 0 values
    const parseGapValue = (gapValue: number | string): number | undefined => {
      if (typeof gapValue === 'number') return gapValue;
      const parsed = parseFloat(String(gapValue).replace('px', ''));
      return isNaN(parsed) ? undefined : parsed;
    };
    const gap = pageLayoutAny?.gap !== undefined
      ? parseGapValue(pageLayoutAny.gap)
      : (flexConfig.gap !== undefined ? parseGapValue(flexConfig.gap) : undefined);
    const justifyContent = pageLayoutAny?.justifyContent ?? flexConfig.justifyContent ?? 'flex-start';
    const alignItems = pageLayoutAny?.alignItems ?? flexConfig.alignItems ?? 'stretch';
    const wrap = pageLayoutAny?.wrap ?? flexConfig.wrap ?? 'nowrap';
    
    // Use calculateFlexLayoutStyles to automatically calculate padding from gap
    // If gap is undefined, padding will default to 0
    const flexStyles = calculateFlexLayoutStyles({
      type: 'flex',
      direction,
      gap, // Can be undefined - padding will be 0
      justifyContent,
      alignItems,
      wrap
    });
    
    const style: any = {
      ...flexStyles,
      width: '100%',
      minHeight: '100%', // Use minHeight to allow growth, but ensure minimum fill
      height: 'auto', // Allow flex container to grow with content
      boxSizing: 'border-box'
    };
    
    // If page has title and flex direction is row, set row-gap to 0
    // This ensures title and elements below it have no vertical spacing
    // Column gap is preserved for horizontal spacing between elements
    if (page.title && (direction === 'row' || direction === 'row-reverse')) {
      // If gap is set, preserve column-gap but set row-gap to 0
      if (gap !== undefined && gap > 0) {
        const gapString = typeof gap === 'number' ? `${gap}px` : String(gap);
        // Delete the generic 'gap' property and set row-gap and column-gap separately
        delete style.gap;
        style.columnGap = gapString; // Preserve horizontal spacing
        style.rowGap = '0'; // Remove vertical spacing between title and elements below
      } else {
        // If no gap, ensure row-gap is 0
        style.rowGap = '0';
      }
    }
    
    return style;
  };

  /**
   * Get page layout style - automatically selects grid or flex based on layout type
   * 
   * @param page - Page configuration object
   * @returns CSS style object for page layout
   */
  const getPageLayoutStyle = (page: PageConfig) => {
    // Get merged page configuration with priority applied
    const merged = getMergedPageConfigInternal(page);
    
    // Determine layout type: page layout > global layout > default (grid)
    const pageLayout = merged.layout;
    const pageLayoutType = pageLayout?.type;
    const globalLayoutType = (dashboard.value as any)?.layout?.type;
    const layoutType = pageLayoutType ?? globalLayoutType ?? 'grid';
    
    // Return appropriate style based on layout type
    switch (layoutType) {
      case 'flex':
        return getPageFlexStyle(page);
      case 'freeform':
      case 'absolute':
        // Freeform/absolute layout doesn't need container styles
        return {
          position: 'relative',
          width: '100%',
          height: '100%'
        };
      case 'grid':
      default:
        return getPageGridStyle(page);
    }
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
      minHeight: pageContainerDefaults.height, // Ensure minimum height matches height for absolutely positioned containers
      zIndex: pageContainerDefaults.zIndex,
      pointerEvents: pageContainerDefaults.pointerEvents,
      opacity: pageContainerDefaults.opacity,
    };
    
    // Debug: Log container style values only if VITE_DEBUG_STYLES is enabled
    // This reduces console noise in development while still allowing detailed debugging when needed
    if (import.meta.env.DEV && import.meta.env.VITE_DEBUG_STYLES === 'true') {
      console.log('[getPageContainerStyle] Container style configured:', {
        pageId: page.id,
        height: style.height,
        minHeight: style.minHeight,
        position: style.position
      });
    }
    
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
    const hiddenByConfig = merged.hidden === true;
    const hiddenByCurrentPage = currentPageId.value && page.id !== currentPageId.value;
    const shouldHide = hiddenByConfig || hiddenByCurrentPage;

    // Apply visibility and opacity
    style.visibility = shouldHide ? 'hidden' : 'visible';
    style.opacity = shouldHide ? 0 : 1;
    
    // Apply transition and transform based on transition effect
    if (transition && transition.effect !== 'none') {
      const duration = transition.duration ?? 300;
      switch (transition.effect) {
        case 'fade':
          style.transition = `opacity ${duration}ms ease-in-out, visibility ${duration}ms ease-in-out`;
          break;
        case 'slide-left':
          style.transition = `transform ${duration}ms ease-in-out, opacity ${duration}ms ease-in-out, visibility ${duration}ms ease-in-out`;
          // Slide from right to left: when hidden, translateX(100%), when visible, translateX(0)
          style.transform = shouldHide ? 'translateX(100%)' : 'translateX(0)';
          break;
        case 'slide-right':
          style.transition = `transform ${duration}ms ease-in-out, opacity ${duration}ms ease-in-out, visibility ${duration}ms ease-in-out`;
          // Slide from left to right: when hidden, translateX(-100%), when visible, translateX(0)
          style.transform = shouldHide ? 'translateX(-100%)' : 'translateX(0)';
          break;
        case 'zoom':
          style.transition = `transform ${duration}ms ease-in-out, opacity ${duration}ms ease-in-out, visibility ${duration}ms ease-in-out`;
          // Zoom effect: when hidden, scale(0.8) and fade, when visible, scale(1)
          style.transform = shouldHide ? 'scale(0.8)' : 'scale(1)';
          break;
        default:
          style.transition = `opacity ${duration}ms ease-in-out, visibility ${duration}ms ease-in-out`;
      }
    } else {
      // Default transition
      style.transition = 'opacity 0.3s ease-in-out, visibility 0.3s ease-in-out';
    }
    
    // Apply custom styles from merged config (highest priority)
    if (merged.styles) {
      Object.assign(style, normalizeCustomStyles(merged.styles));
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
    
    // Remove deprecated 'type' field if it's undefined (to ensure compatibility when type is not specified in JSON)
    // pluginId is the authoritative field for plugin identification
    if (merged.type === undefined) {
      delete merged.type;
    }
    
    return merged;
  };

  /**
   * Get plugin style for grid positioning or flex layout
   * 
   * Priority: Plugin config > Built-in theme > Default values
   * 
   * @param plugin - Plugin configuration object
   * @returns CSS style object for plugin positioning
   */
  const getPluginStyle = (plugin: PluginInstanceConfig | any) => {
    // Get theme plugin styles if available
    // Use pluginId for theme styling (type is deprecated)
    const pluginType = plugin?.pluginId || 'visualization';
    const themePluginStyles = dashboard.value?.theme?.commonStyles?.[pluginType];
    
    // Get merged plugin configuration with priority applied
    const merged = getMergedPluginConfig(plugin, themePluginStyles);
    
    // Get position from merged config (already has priority applied)
    // NOTE: For flex layout, position object should be ignored completely
    const position = merged.position || plugin?.position;
    
    // Debug: Check if position object exists and what it contains
    if (import.meta.env.DEV && position) {
      const posAny = position as any;
      if (posAny.top !== undefined || posAny.left !== undefined || 
          posAny.right !== undefined || posAny.bottom !== undefined) {
        console.log('[getPluginStyle] Position object with top/left/right/bottom detected:', {
          pluginId: plugin?.pluginId,
          position,
          willBeProcessed: false // Will be false for flex layout
        });
      }
    }
    
    // Get current page to determine layout type
    const page = dashboard.value?.pages?.find(p => p.id === currentPageId.value);
    const pageLayout = page?.layout;
    const pageLayoutType = pageLayout?.type;
    const globalLayoutType = (dashboard.value as any)?.layout?.type;
    const layoutType = pageLayoutType ?? globalLayoutType ?? 'grid';
    
    // Debug: Log layout type for troubleshooting
    if (import.meta.env.DEV && layoutType === 'flex') {
      console.log('[getPluginStyle] Flex layout detected:', {
        pluginId: plugin?.pluginId,
        pluginId2: merged.pluginId,
        pageLayoutType,
        globalLayoutType,
        layoutType,
        hasPosition: !!position,
        positionKeys: position ? Object.keys(position) : []
      });
    }
    
    // Modals are teleported to #modal-root, so they should never take grid space
    const isModal = merged.pluginId === 'modal' || plugin?.pluginId === 'modal';
    
    // Get width, height, zIndex with priority: root level > styles > position > defaults
    const getWidth = () => {
      return merged.width ?? merged.styles?.width ?? (position as any)?.width ?? undefined;
    };
    const getHeight = () => {
      return merged.height ?? merged.styles?.height ?? (position as any)?.height ?? undefined;
    };
    const getZIndex = () => {
      return merged.zIndex ?? merged.styles?.zIndex ?? (position as any)?.zIndex ?? pluginPositionDefaults.zIndex ?? pluginContainerDefaults.zIndex;
    };
    
    const baseStyle: any = {
      minWidth: pluginContainerDefaults.minWidth,
      minHeight: isModal ? 0 : pluginContainerDefaults.minHeight,
      position: pluginContainerDefaults.position,
      'z-index': getZIndex(),
      'pointer-events': pluginContainerDefaults.pointerEvents,
    };
    
    // Get width and height values (priority: root > styles > position)
    const width = getWidth();
    const height = getHeight();
    
    // For grid layout, ensure grid items don't affect row height
    // Grid items should fill their grid cell but not expand beyond it
    if (layoutType === 'grid') {
      // Only set height: 100% if not explicitly configured (priority: root > styles > position)
      if (height === undefined) {
        baseStyle.height = '100%'; // Fill grid cell height
      } else {
        // Use explicit height if configured
        baseStyle.height = typeof height === 'number' ? `${height}px` : height;
      }
      baseStyle.maxHeight = '100%'; // Don't exceed grid cell height
      baseStyle.overflow = 'hidden'; // Prevent content from expanding grid cell
      // Set a minimum height to ensure grid items are visible even if grid rows don't calculate correctly
      // This is a fallback - ideally grid rows should calculate correctly with height: 100vh
      baseStyle.minHeight = '200px'; // Fallback minimum height for grid items
      baseStyle.alignSelf = 'stretch'; // Ensure grid item stretches to fill grid cell
      // Don't set flex properties for grid items - they should use height: 100%
    } else {
      // For non-grid layouts, apply width and height if specified (priority: root > styles > position)
      if (width !== undefined) {
        baseStyle.width = typeof width === 'number' ? `${width}px` : width;
      }
      if (height !== undefined) {
        baseStyle.height = typeof height === 'number' ? `${height}px` : height;
      }
    }
    
    // Hide modal plugins from grid layout (they're teleported to modal-root)
    if (isModal) {
      baseStyle.display = 'none'; // Remove from grid layout entirely
      baseStyle.height = '0';
      baseStyle.width = '0';
      baseStyle.minHeight = '0';
      baseStyle.minWidth = '0';
    }

    // Handle flex layout: apply margin for gap spacing
    if (layoutType === 'flex') {
      // Get flex configuration: page layout > global layout > defaults
      const pageLayoutAny = pageLayout as any;
      const flexConfig = (dashboard.value as any)?.layout?.flex || {};
      
      const direction = pageLayoutAny?.direction ?? flexConfig.direction ?? 'row';
      // Default gap is undefined (not configured) - margin will be 0
      // Only use gap if explicitly configured in page or global layout
      // Note: Use isNaN check instead of || to preserve explicit gap: 0 values
      const parseGapValue = (gapValue: number | string): number | undefined => {
        if (typeof gapValue === 'number') return gapValue;
        const parsed = parseFloat(String(gapValue).replace('px', ''));
        return isNaN(parsed) ? undefined : parsed;
      };
      const gap = pageLayoutAny?.gap !== undefined
        ? parseGapValue(pageLayoutAny.gap)
        : (flexConfig.gap !== undefined ? parseGapValue(flexConfig.gap) : undefined);
      // If gap is undefined or 0, margin will be 0
      const gapHalf = gap !== undefined && gap > 0 ? gap / 2 : 0;
      
      // Apply margin based on flex direction (only if gap is configured and > 0)
      if (gapHalf > 0) {
        if (direction === 'column') {
          baseStyle.marginTop = `${gapHalf}px`;
          baseStyle.marginBottom = `${gapHalf}px`;
        } else {
          baseStyle.marginLeft = `${gapHalf}px`;
          baseStyle.marginRight = `${gapHalf}px`;
        }
      }
      
      // For flex layout, plugins should use flex properties
      // Ensure position is relative (not absolute) for flex layout
      
      // Get minimum size from config: page layout > global layout > defaults
      const minSize = pageLayoutAny?.minSize ?? flexConfig.minSize ?? pageFlexDefaults.minSize;
      const flexBasis = pageLayoutAny?.flexBasis ?? flexConfig.flexBasis ?? pageFlexDefaults.flexBasis;
      
      // Only use flex properties if width/height are not explicitly configured
      // If width/height are configured, use them instead of flex
      if (width === undefined && height === undefined) {
        // Use configurable flex-basis (default: 'auto' for content-based sizing)
        baseStyle.flex = `1 1 ${flexBasis}`;
        
        // Set minimum sizes to ensure plugins are visible
        if (direction === 'row' || direction === 'row-reverse') {
          // For horizontal flex, set minimum width
          baseStyle.minWidth = `${minSize}px`;
        } else {
          // For vertical flex, set minimum height
          baseStyle.minHeight = `${minSize}px`;
        }
      } else {
        // If width or height is configured, don't use flex (it would override the size)
        // The width/height will be applied in the else block above
        baseStyle.flexShrink = 0; // Prevent shrinking when size is explicitly set
        baseStyle.flexGrow = 0; // Prevent growing when size is explicitly set
        
        // Still ensure minimum size for visibility even with explicit size
        if (direction === 'row' || direction === 'row-reverse') {
          if (!baseStyle.minWidth || baseStyle.minWidth === '0') {
            baseStyle.minWidth = `${minSize}px`;
          }
        } else {
          if (!baseStyle.minHeight || baseStyle.minHeight === '0') {
            baseStyle.minHeight = `${minSize}px`;
          }
        }
      }
      
      // Ensure minimum size is set for the cross-axis direction
      if (direction === 'row' || direction === 'row-reverse') {
        // For horizontal flex, ensure minimum height is not too restrictive
        if (!baseStyle.minHeight || baseStyle.minHeight === '0') {
          baseStyle.minHeight = '0'; // Allow vertical shrinking
        }
      } else {
        // For vertical flex, ensure minimum width is not too restrictive
        if (!baseStyle.minWidth || baseStyle.minWidth === '0') {
          baseStyle.minWidth = '0'; // Allow horizontal shrinking
        }
      }
      
      baseStyle.position = 'relative'; // Override any absolute positioning for flex layout
      
      // CRITICAL: For flex layout, completely ignore position object (top/left/etc.) as it's not applicable
      // Flex items should not use absolute positioning
      // Even if position object exists, do NOT convert it to styles
      // This prevents convertPosition from being called later and setting position: absolute
    } else {
      // Use core layout service to convert position to styles (for grid/absolute layouts)
      if (position) {
        const gridColumns = pageLayout?.gridColumns || (dashboard.value as any)?.layout?.grid?.columns || 12;
        
        // Handle unified positioning (grid or pixel-based)
        const posAny = position as any;
        if (position.gridColumn || position.gridRow || 
            posAny.top !== undefined || posAny.left !== undefined) {
          const positionStyles = layoutManager.convertPosition(position, {
            gridColumns
          });
          
          // Don't override width/height/zIndex if they're already set from root level or styles
          // Priority: root level > styles > position
          if (width !== undefined) {
            delete positionStyles.width;
          }
          if (height !== undefined) {
            delete positionStyles.height;
          }
          if (merged.zIndex !== undefined || merged.styles?.zIndex !== undefined) {
            delete positionStyles.zIndex;
          }
          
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
            gridColumns
          );
          
          // Don't override width/height if they're already set from root level or styles
          if (width !== undefined) {
            delete itemStyles.width;
          }
          if (height !== undefined) {
            delete itemStyles.height;
          }
          
          Object.assign(baseStyle, itemStyles);
        }
      }
    }
    
    // CRITICAL CHECK: If layoutType is flex, ensure we never have position: absolute
    // This is a safety check in case position object was processed before layoutType was determined
    if (layoutType === 'flex' && baseStyle.position === 'absolute') {
      if (import.meta.env.DEV) {
        console.warn('[getPluginStyle] WARNING: position:absolute detected in flex layout, forcing to relative', {
          pluginId: plugin?.pluginId,
          layoutType,
          baseStyleBefore: { ...baseStyle }
        });
      }
      baseStyle.position = 'relative';
      delete baseStyle.top;
      delete baseStyle.left;
      delete baseStyle.right;
      delete baseStyle.bottom;
    }
    
    // Apply custom styles from merged config (highest priority)
    // BUT: For flex layout, exclude position-related styles that might set position to absolute
    // AND: Don't override width/height/zIndex if they're already set from root level (priority: root > styles)
    if (merged.styles) {
      const stylesToApply = { ...(normalizeCustomStyles(merged.styles) || {}) };
      if (layoutType === 'flex') {
        // Remove position-related properties that might conflict with flex layout
        delete stylesToApply.position;
        delete stylesToApply.top;
        delete stylesToApply.left;
        delete stylesToApply.right;
        delete stylesToApply.bottom;
      }
      // Don't override width/height/zIndex if they're already set from root level
      // Priority: root level > styles > position
      if (merged.width !== undefined) {
        delete stylesToApply.width;
      }
      if (merged.height !== undefined) {
        delete stylesToApply.height;
      }
      if (merged.zIndex !== undefined) {
        delete stylesToApply.zIndex;
      }
      Object.assign(baseStyle, stylesToApply);
    }
    
    // Also apply styles from original plugin config if not already merged
    // BUT: For flex layout, exclude position-related styles
    // AND: Don't override width/height/zIndex if they're already set from root level (priority: root > styles)
    if (plugin?.styles && !merged.styles) {
      const stylesToApply = { ...(normalizeCustomStyles(plugin.styles) || {}) };
      if (layoutType === 'flex') {
        // Remove position-related properties that might conflict with flex layout
        delete stylesToApply.position;
        delete stylesToApply.top;
        delete stylesToApply.left;
        delete stylesToApply.right;
        delete stylesToApply.bottom;
      }
      // Don't override width/height/zIndex if they're already set from root level
      // Priority: root level > styles > position
      if (merged.width !== undefined) {
        delete stylesToApply.width;
      }
      if (merged.height !== undefined) {
        delete stylesToApply.height;
      }
      if (merged.zIndex !== undefined) {
        delete stylesToApply.zIndex;
      }
      Object.assign(baseStyle, stylesToApply);
    }
    
    // For flex layout, ensure position is always relative (override any styles that might set it to absolute)
    // This is the final override to ensure position is never absolute in flex layout
    if (layoutType === 'flex') {
      baseStyle.position = 'relative';
      // Also remove any absolute positioning properties
      delete baseStyle.top;
      delete baseStyle.left;
      delete baseStyle.right;
      delete baseStyle.bottom;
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
        });
      }
    }, { immediate: true, deep: true, flush: 'post' });
  };

  /**
   * Check if showGrid is enabled for a page
   * 
   * Only checks page's own showGrid configuration, does not inherit from global layout.
   * Page grid net is only shown when page explicitly sets showGrid: true.
   * 
   * @param page - Page configuration
   * @returns Whether to show grid lines (default: false)
   */
  const getPageShowGrid = (page: PageConfig): boolean => {
    const pageLayout = page?.layout;
    // Only use page's own showGrid setting, do not inherit from global layout
    return pageLayout?.showGrid === true;
  };

  /**
   * Generate all grid cell positions for a page
   * 
   * @param page - Page configuration
   * @returns Array of grid cell positions
   */
  const getAllGridCells = (page: PageConfig) => {
    const pageLayout = page?.layout;
    const gridConfig = (dashboard.value as any)?.layout?.grid || {};
    
    const gridColumns = pageLayout?.gridColumns ?? (typeof gridConfig.columns === 'number' ? gridConfig.columns : 12);
    const gridRows = pageLayout?.gridRows ?? (typeof gridConfig.rows === 'number' ? gridConfig.rows : 20);
    
    const cells: Array<{ row: number; col: number }> = [];
    for (let row = 1; row <= gridRows; row++) {
      for (let col = 1; col <= gridColumns; col++) {
        cells.push({ row, col });
      }
    }
    return cells;
  };

  /**
   * Get grid net div styles for a page
   * 
   * Returns styles for a div that displays grid lines when showGrid is enabled.
   * The div is positioned inside the grid container with lowest z-index.
   * 
   * @param page - Page configuration
   * @returns CSS style object for grid net div, or null if showGrid is disabled
   */
  const getGridNetStyle = (page: PageConfig): Record<string, any> | null => {
    const showGrid = getPageShowGrid(page);
    if (!showGrid) {
      return null;
    }
    
    // Get merged page configuration
    const merged = getMergedPageConfigInternal(page);
    const pageLayout = merged.layout;
    const pageLayoutAny = pageLayout as any;
    const gridConfig = (dashboard.value as any)?.layout?.grid || {};
    
    // Get grid configuration
    const gridColumns = pageLayoutAny?.gridColumns ?? (typeof gridConfig.columns === 'number' ? gridConfig.columns : 12);
    const gridRows = pageLayoutAny?.gridRows ?? (typeof gridConfig.rows === 'number' ? gridConfig.rows : 20);
    const gap = pageLayoutAny?.gap !== undefined
      ? (typeof pageLayoutAny.gap === 'number' ? `${pageLayoutAny.gap}px` : pageLayoutAny.gap)
      : (gridConfig.gap !== undefined
          ? (typeof gridConfig.gap === 'number' ? `${gridConfig.gap}px` : gridConfig.gap)
          : pageGridDefaults.gap);
    const padding = pageLayoutAny?.padding !== undefined 
      ? (typeof pageLayoutAny.padding === 'number' ? `${pageLayoutAny.padding}px` : pageLayoutAny.padding) 
      : (gridConfig.padding !== undefined
          ? (typeof gridConfig.padding === 'number' ? `${gridConfig.padding}px` : gridConfig.padding) 
          : pageGridDefaults.padding);
    const gridColor = pageLayoutAny?.gridColor ?? gridConfig.gridColor ?? pageGridDefaults.gridColor;
    
    // Calculate grid net styles
    return calculateGridNetStyles(
      gridColumns,
      gridRows,
      gap,
      padding,
      gridColor
    );
  };

  /**
   * Get style for grid cell placeholder
   * 
   * @param cell - Grid cell position
   * @returns CSS style object for the cell
   */
  const getCellPlaceholderStyle = (cell: { row: number; col: number }) => {
    return {
      gridColumnStart: cell.col,
      gridColumnEnd: cell.col + 1,
      gridRowStart: cell.row,
      gridRowEnd: cell.row + 1,
      position: 'relative' as const,
      pointerEvents: 'none' as const,
      zIndex: 1
    };
  };

  return {
    getGlobalGridNetStyle,
    currentPageId,
    currentPage,
    dashboardUpdateKey,
    resolveDataSource,
    getDashboardContainerStyle,
    getDashboardGridStyle,
    getPageGridStyle,
    getPageFlexStyle,
    getPageLayoutStyle,
    getPageContainerStyle,
    getPluginStyle,
    switchPage,
    initializePage,
    getPageShowGrid,
    getAllGridCells,
    getCellPlaceholderStyle,
    getGridNetStyle,
  };
}

