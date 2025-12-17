import type { ComputedRef } from 'vue';
import type { DashboardConfig, PageConfig, BackgroundConfig } from '@/types/dashboard';
import { useDashboardStyles } from './useDashboardStyles';
import { globalBackgroundDefaults } from '@/config/defaults/global-background-defaults';
import { pageBackgroundDefaults } from '@/config/defaults/page-background-defaults';
import { toPx } from './useDashboardHeader/helpers';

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
 * Get merged global background configuration with priority:
 * 1. Dashboard JSON schema (highest priority)
 * 2. Built-in theme
 * 3. Default values (lowest priority)
 * 
 * @param dashboardConfig - Global background configuration from JSON schema
 * @param themeGlobalBackground - Global background styles from built-in theme
 * @returns Merged global background configuration
 */
function getMergedGlobalBackgroundConfig(
  dashboardConfig: BackgroundConfig | undefined,
  themeGlobalBackground: any
): Partial<BackgroundConfig> {
  // Start with defaults
  let merged: Partial<BackgroundConfig> = { ...globalBackgroundDefaults };
  
  // Apply theme styles (overrides defaults)
  if (themeGlobalBackground) {
    merged = deepMerge(merged, themeGlobalBackground as Partial<BackgroundConfig>);
  }
  
  // Apply dashboard config (overrides theme and defaults)
  if (dashboardConfig) {
    merged = deepMerge(merged, dashboardConfig);
  }
  
  return merged;
}

/**
 * Composable for dashboard background management
 * 
 * Handles global and page-specific backgrounds, including decorative panels
 * Priority: Dashboard JSON schema > Built-in theme > Default values
 * 
 * @param dashboard - Computed reference to the dashboard configuration
 * @returns Background-related functions and event handlers
 */
export function useDashboardBackground(dashboard: ComputedRef<DashboardConfig | null>) {
  // Note: generateMultiLayerBackground is available but not used in background composable
  // It's used in header composable instead
  useDashboardStyles(dashboard);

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

  /**
   * Get merged global background configuration
   * 
   * @param backgroundConfig - Global background configuration from dashboard JSON schema
   * @returns Merged global background configuration with all priorities applied
   */
  const getMergedConfig = (backgroundConfig: BackgroundConfig | undefined): Partial<BackgroundConfig> => {
    const themeGlobalBackground = dashboard.value?.theme?.commonStyles?.globalBackground;
    return getMergedGlobalBackgroundConfig(backgroundConfig, themeGlobalBackground);
  };

  /**
   * Generate background style from merged configuration
   * 
   * This is a shared helper function used by both global and page background styles
   * to ensure consistent processing of background configurations.
   * 
   * Handles:
   * - containerStyle properties
   * - Root-level color property (converts to backgroundColor)
   * - config.color property (when type is 'solid', converts to backgroundColor)
   * - backgroundImage formatting
   * - SVG background defaults
   * 
   * @param merged - Merged background configuration
   * @param defaultContainerStyle - Default container style to use as fallback
   * @returns CSS style object for background
   */
  function generateBackgroundStyle(
    merged: Partial<BackgroundConfig>,
    defaultContainerStyle: any
  ): Record<string, any> {
    const containerStyle = merged.containerStyle || defaultContainerStyle;
    
    const style: any = {
      position: containerStyle.position ?? defaultContainerStyle.position,
      top: containerStyle.top ?? defaultContainerStyle.top,
      left: containerStyle.left ?? defaultContainerStyle.left,
      width: containerStyle.width ?? defaultContainerStyle.width,
      height: containerStyle.height ?? defaultContainerStyle.height,
      zIndex: containerStyle.zIndex ?? defaultContainerStyle.zIndex,
      pointerEvents: containerStyle.pointerEvents ?? defaultContainerStyle.pointerEvents,
    };
    
    // Apply other container style properties
    if (containerStyle.right !== undefined) {
      style.right = typeof containerStyle.right === 'number' 
        ? `${containerStyle.right}px` 
        : containerStyle.right;
    }
    if (containerStyle.bottom !== undefined) {
      style.bottom = typeof containerStyle.bottom === 'number' 
        ? `${containerStyle.bottom}px` 
        : containerStyle.bottom;
    }
    if (containerStyle.opacity !== undefined) {
      style.opacity = containerStyle.opacity;
    }
    
    // Handle backgroundColor: priority is containerStyle.backgroundColor > root color > config.color
    // Only use containerStyle.backgroundColor if it's explicitly set (not the default 'transparent')
    // or if it's a non-transparent value
    if (containerStyle.backgroundColor && containerStyle.backgroundColor !== 'transparent') {
      style.backgroundColor = containerStyle.backgroundColor;
    } else {
      // If no explicit containerStyle.backgroundColor, check root-level color property
      if (merged.color && (!merged.type || merged.type === 'solid')) {
        style.backgroundColor = merged.color;
      }
      // If still no color, check config.color (for solid type backgrounds)
      else if (merged.config?.color && (!merged.type || merged.type === 'solid')) {
        style.backgroundColor = merged.config.color;
      }
      // If still no color found, use containerStyle.backgroundColor (which may be 'transparent' from defaults)
      else if (containerStyle.backgroundColor !== undefined) {
        style.backgroundColor = containerStyle.backgroundColor;
      }
    }
    
    if (containerStyle.backgroundImage) {
      // Ensure backgroundImage is properly formatted for CSS
      // If it's a data URI or URL that doesn't already have url() wrapper, add it
      let bgImage = containerStyle.backgroundImage;
      const isSvg = bgImage.includes('svg') || bgImage.includes('.svg');
      // Check if it's already wrapped in url() or is a CSS function (like linear-gradient)
      if (!bgImage.startsWith('url(') && !bgImage.includes('(')) {
        // For data URIs and URLs, wrap in url() with proper escaping
        if (bgImage.startsWith('data:') || bgImage.startsWith('http://') || bgImage.startsWith('https://') || bgImage.startsWith('/')) {
          // Use double quotes to avoid issues with single quotes in data URIs
          bgImage = `url("${bgImage}")`;
        }
      }
      style.backgroundImage = bgImage;
      
      // For SVG backgrounds, default to 100% 100% if no size is specified
      // This ensures SVG scales to fill the container properly
      if (isSvg && !containerStyle.backgroundSize) {
        style.backgroundSize = '100% 100%';
      }
    }
    if (containerStyle.backgroundSize) {
      style.backgroundSize = containerStyle.backgroundSize;
    }
    if (containerStyle.backgroundPosition) {
      style.backgroundPosition = containerStyle.backgroundPosition;
    }
    if (containerStyle.backgroundRepeat) {
      style.backgroundRepeat = containerStyle.backgroundRepeat;
    }
    if (containerStyle.backgroundAttachment) {
      style.backgroundAttachment = containerStyle.backgroundAttachment;
    }
    if (containerStyle.overflow) {
      style.overflow = containerStyle.overflow;
    }
    
    // Apply custom styles from containerStyle (highest priority)
    const customStyles = containerStyle as any;
    if (customStyles.styles) {
      Object.assign(style, normalizeCustomStyles(customStyles.styles));
    }
    
    // Apply styles from merged config (if any)
    if (merged.styles) {
      Object.assign(style, normalizeCustomStyles(merged.styles));
    }
    
    return style;
  }

  /**
   * Get global background style - persists across page switches
   * 
   * Priority: Dashboard JSON schema > Built-in theme > Default values
   * 
   * SVG Support:
   * - containerStyle.backgroundImage supports SVG URLs and data URIs (data:image/svg+xml;base64,...)
   * - String backgrounds support SVG data URIs directly
   * 
   * @returns CSS style object for global background
   */
  const getGlobalBackgroundStyle = () => {
    // Get merged configuration with priority applied
    const merged = getMergedConfig(dashboard.value?.globalBackground);
    
    // If no background config at all, return empty style
    if (!dashboard.value?.globalBackground && !merged) {
      return {};
    }
    
    // Use shared helper function to generate style
    const defaultContainerStyle = globalBackgroundDefaults.containerStyle || {};
    return generateBackgroundStyle(merged, defaultContainerStyle);
  };

  /**
   * Get merged page-specific background configuration with priority:
   * 1. Page background from dashboard JSON schema (highest priority)
   * 2. Built-in theme (theme.commonStyles.pageBackground)
   * 3. Default values (lowest priority)
   * 
   * @param pageBackgroundConfig - Page background configuration from JSON schema
   * @param themePageBackground - Page background styles from built-in theme
   * @returns Merged page background configuration
   */
  function getMergedPageBackgroundConfig(
    pageBackgroundConfig: BackgroundConfig | string | undefined,
    themePageBackground: any
  ): Partial<BackgroundConfig> {
    // Start with defaults
    let merged: Partial<BackgroundConfig> = { ...pageBackgroundDefaults };
    
    // Apply theme styles (overrides defaults)
    if (themePageBackground) {
      merged = deepMerge(merged, themePageBackground as Partial<BackgroundConfig>);
    }
    
    // Apply page config (overrides theme and defaults)
    // If it's a string, convert to BackgroundConfig with backgroundColor
    if (pageBackgroundConfig) {
      if (typeof pageBackgroundConfig === 'string') {
        // Convert string to BackgroundConfig
        const stringConfig: Partial<BackgroundConfig> = {
          containerStyle: {
            ...pageBackgroundDefaults.containerStyle,
            backgroundColor: pageBackgroundConfig,
          }
        };
        merged = deepMerge(merged, stringConfig);
      } else {
        merged = deepMerge(merged, pageBackgroundConfig);
      }
    }
    
    return merged;
  }

  /**
   * Get page-specific background style - changes with page
   * 
   * Priority: Page background (dashboard JSON schema) > Built-in theme > Default values
   * 
   * SVG Support:
   * - String backgrounds support SVG data URIs directly (data:image/svg+xml;base64,...)
   * - BackgroundConfig.containerStyle.backgroundImage supports SVG URLs and data URIs
   * - BackgroundConfig with image.url supports SVG URLs and data URIs
   * 
   * @param page - Page configuration object
   * @returns CSS style object for page background
   */
  const getPageBackgroundStyle = (page: PageConfig | undefined) => {
    // Get merged configuration with priority applied (even for string backgrounds)
    const themePageBackground = dashboard.value?.theme?.commonStyles?.pageBackground;
    const merged = getMergedPageBackgroundConfig(page?.background, themePageBackground);
    
    // Support string background (simple color or SVG data URI) - but still use merged config for other properties
    if (page?.background && typeof page.background === 'string') {
      // Use merged containerStyle but override backgroundColor/backgroundImage with page config (highest priority)
      const defaultContainerStyle = pageBackgroundDefaults.containerStyle || {};
      const containerStyle = merged.containerStyle || defaultContainerStyle;
      
      const style: any = {
        position: containerStyle.position ?? defaultContainerStyle.position,
        top: containerStyle.top ?? defaultContainerStyle.top,
        left: containerStyle.left ?? defaultContainerStyle.left,
        width: containerStyle.width ?? defaultContainerStyle.width,
        height: containerStyle.height ?? defaultContainerStyle.height,
        zIndex: containerStyle.zIndex ?? defaultContainerStyle.zIndex,
        pointerEvents: containerStyle.pointerEvents ?? defaultContainerStyle.pointerEvents,
      };
      
      // Check if string is SVG data URI (same logic as global background)
      const isSvgDataUri = page.background.includes('svg') || page.background.includes('.svg');
      const isDataUri = page.background.startsWith('data:');
      const isUrl = page.background.startsWith('http://') || page.background.startsWith('https://') || page.background.startsWith('/');
      
      if (isSvgDataUri || isDataUri || isUrl) {
        // It's an image/SVG, set as backgroundImage (same as global background)
        let bgImage = page.background;
        // Check if it's already wrapped in url() or is a CSS function (like linear-gradient)
        if (!bgImage.startsWith('url(') && !bgImage.includes('(')) {
          // For data URIs and URLs, wrap in url() with proper escaping
          if (isDataUri || isUrl) {
            // Use double quotes to avoid issues with single quotes in data URIs
            bgImage = `url("${bgImage}")`;
          }
        }
        style.backgroundImage = bgImage;
        
        // For SVG backgrounds, default to 100% 100% if no size is specified (same as global background)
        if (isSvgDataUri && !containerStyle.backgroundSize) {
          style.backgroundSize = '100% 100%';
        } else if (containerStyle.backgroundSize) {
          style.backgroundSize = containerStyle.backgroundSize;
        }
        
        // Apply other background properties from containerStyle if present
        if (containerStyle.backgroundPosition) {
          style.backgroundPosition = containerStyle.backgroundPosition;
        }
        if (containerStyle.backgroundRepeat) {
          style.backgroundRepeat = containerStyle.backgroundRepeat;
        }
        if (containerStyle.backgroundAttachment) {
          style.backgroundAttachment = containerStyle.backgroundAttachment;
        }
      } else {
        // It's a color string, set as backgroundColor
        style.backgroundColor = page.background;
      }
      
      return style;
    }
    
    // If no background config at all, return empty style
    if (!page?.background && !merged) {
      return {};
    }
    
    // Use shared helper function to generate style (same as global background)
    const defaultContainerStyle = pageBackgroundDefaults.containerStyle || {};
    return generateBackgroundStyle(merged, defaultContainerStyle);
  };

  /**
   * Get decorative panel style based on positioning type
   * 
   * Supports both grid-based and absolute positioning
   * 
   * @param panel - Decorative panel configuration
   * @param isGlobal - Whether this is a global panel (affects z-index)
   * @returns CSS style object for decorative panel
   */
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
        style.borderRadius = toPx(panel.styles.borderRadius) ?? panel.styles.borderRadius;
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
      const numRows = typeof gridConfig.rows === 'number' ? gridConfig.rows : 20;
      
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

  /**
   * Get decorative panel content HTML
   * 
   * Supports SVG images via content.value when type is 'image'
   * SVG formats: data URIs (data:image/svg+xml;base64,...), URLs, or file paths
   * 
   * @param panel - Decorative panel configuration
   * @returns HTML string for panel content
   */
  const getDecorativePanelContent = (panel: any): string => {
    if (!panel.content) return '';
    
    switch (panel.content.type) {
      case 'text':
        return panel.content.value || '';
      case 'icon':
        return panel.content.value || '';
      case 'image':
        // Supports SVG via src attribute (browsers natively support SVG in img tags)
        return `<img src="${panel.content.value || ''}" alt="Decorative" style="width: 100%; height: 100%; object-fit: cover;" />`;
      case 'html':
        return panel.content.html || '';
      default:
        return '';
    }
  };

  /**
   * Handle global background plugin events
   * 
   * @param _event - Plugin event object
   */
  const handleGlobalBackgroundEvent = (_event: any) => {
    // Event handling can be extended here
    // Currently events are forwarded via eventBus in the component
  };

  /**
   * Handle page-specific background plugin events
   * 
   * @param _event - Plugin event object
   */
  const handlePageBackgroundEvent = (_event: any) => {
    // Event handling can be extended here
    // Currently events are forwarded via eventBus in the component
  };

  return {
    getGlobalBackgroundStyle,
    getPageBackgroundStyle,
    getDecorativePanelStyle,
    getDecorativePanelContent,
    handleGlobalBackgroundEvent,
    handlePageBackgroundEvent,
  };
}

