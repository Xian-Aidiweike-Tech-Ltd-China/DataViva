import type { ComputedRef, Ref } from 'vue';
import type { DashboardConfig, NavigationConfig, BackgroundConfig } from '@/types/dashboard';
import { useDashboardStyles } from './useDashboardStyles';
import { toPx } from './useDashboardHeader/helpers';
import { navigationDefaults, navigationDefaultPaddingByPosition } from '@/config/defaults/navigation-defaults';
import { eventBus } from '@/core/event-bus';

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
 * Get merged navigation configuration with priority:
 * 1. Dashboard JSON schema (highest priority)
 * 2. Built-in theme
 * 3. Default values (lowest priority)
 * 
 * @param navigationConfig - Navigation configuration from JSON schema
 * @param themeNavigationStyles - Navigation styles from built-in theme
 * @returns Merged navigation configuration
 */
function getMergedNavigationConfig(
  navigationConfig: NavigationConfig | undefined,
  themeNavigationStyles: any
): Partial<NavigationConfig> {
  // Start with defaults
  let merged: Partial<NavigationConfig> = { ...navigationDefaults };
  
  // Apply theme styles (overrides defaults)
  if (themeNavigationStyles) {
    merged = deepMerge(merged, themeNavigationStyles as Partial<NavigationConfig>);
  }
  
  // Apply navigation config (overrides theme and defaults)
  if (navigationConfig) {
    merged = deepMerge(merged, navigationConfig);
  }
  
  return merged;
}

/**
 * Composable for dashboard navigation management
 * 
 * Handles navigation styling and configuration
 * Priority: Dashboard JSON schema > Built-in theme > Default values
 * 
 * @param dashboard - Computed reference to the dashboard configuration
 * @param currentPageId - Ref to current page ID
 * @param switchPage - Function to switch pages
 * @returns Navigation-related style functions
 */
export function useDashboardNavigation(
  dashboard: ComputedRef<DashboardConfig | null>,
  currentPageId?: Ref<string>,
  switchPage?: (pageId: string) => void
) {
  const { generateMultiLayerBackground, getUnifiedPositionStyle, getStringPositionStyle } = useDashboardStyles(dashboard);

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
   * Get merged navigation background configuration with priority:
   * 1. Navigation background from dashboard JSON schema (highest priority)
   * 2. Built-in theme (theme.commonStyles.navigation.background)
   * 3. Default values (lowest priority)
   * 
   * @param navigationBackgroundConfig - Navigation background configuration from JSON schema
   * @param themeNavigationBackground - Navigation background styles from built-in theme
   * @returns Merged navigation background configuration
   */
  function getMergedNavigationBackgroundConfig(
    navigationBackgroundConfig: BackgroundConfig | string | undefined,
    themeNavigationBackground: any
  ): Partial<BackgroundConfig> {
    // Start with empty config (navigation doesn't have background defaults like page/global)
    let merged: Partial<BackgroundConfig> = {};
    
    // Apply theme styles (overrides defaults)
    if (themeNavigationBackground) {
      merged = deepMerge(merged, themeNavigationBackground as Partial<BackgroundConfig>);
    }
    
    // Apply navigation config (overrides theme and defaults)
    // If it's a string, convert to BackgroundConfig with containerStyle.backgroundColor
    if (navigationBackgroundConfig) {
      if (typeof navigationBackgroundConfig === 'string') {
        // Convert string to BackgroundConfig
        const stringConfig: Partial<BackgroundConfig> = {
          containerStyle: {
            backgroundColor: navigationBackgroundConfig,
          }
        };
        merged = deepMerge(merged, stringConfig);
      } else {
        merged = deepMerge(merged, navigationBackgroundConfig);
      }
    }
    
    return merged;
  }
  
  /**
   * Generate navigation background style from configuration
   * Similar to generateBackgroundStyle but excludes positioning properties
   * (navigation has its own positioning logic)
   * 
   * @param merged - Merged background configuration
   * @returns CSS style object for navigation background (without positioning)
   */
  function generateNavigationBackgroundStyle(
    merged: Partial<BackgroundConfig>
  ): Record<string, any> {
    const containerStyle = merged.containerStyle || {};
    
    const style: any = {};
    
    // Apply opacity if specified
    if (containerStyle.opacity !== undefined) {
      style.opacity = containerStyle.opacity;
    }
    
    // Handle backgroundColor: priority is containerStyle.backgroundColor > root color > config.color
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
    
    // Handle gradient, pattern, image from BackgroundConfig (for backward compatibility with old format)
    // These are handled by generateMultiLayerBackground for the old navigation background format
    // But we also support the new BackgroundConfig format with containerStyle
    
    // Apply styles from merged config (if any)
    if (merged.styles) {
      Object.assign(style, normalizeCustomStyles(merged.styles));
    }
    
    return style;
  }

  /**
   * Get merged navigation configuration
   * 
   * @param navigationConfig - Navigation configuration from dashboard JSON schema
   * @returns Merged navigation configuration with all priorities applied
   */
  const getMergedConfig = (navigationConfig: NavigationConfig | undefined): Partial<NavigationConfig> => {
    const themeNavigationStyles = dashboard.value?.theme?.commonStyles?.navigation;
    return getMergedNavigationConfig(navigationConfig, themeNavigationStyles);
  };

  /**
   * Get navigation container style
   * 
   * Priority: Dashboard JSON schema > Built-in theme > Default values
   * 
   * @param navigationConfig - Navigation configuration object from dashboard JSON schema
   * @returns CSS style object for navigation container
   */
  const getNavigationStyle = (navigationConfig: NavigationConfig | undefined) => {
    // Get merged configuration with priority applied
    const merged = getMergedConfig(navigationConfig);
    
    const baseStyle: any = {};
    const position = merged.position;

    // Embedded navigation (e.g., navigation rendered inside header sections)
    // In this mode we intentionally do NOT apply any absolute/grid positioning.
    if (position === 'none') {
      // no-op
    }

    // Unified positioning (same approach as other elements like page title)
    else if (position && typeof position === 'object') {
      const gridColumns = (dashboard.value as any)?.layout?.grid?.columns;
      const resolvedGridColumns = typeof gridColumns === 'number' ? gridColumns : 12;
      Object.assign(baseStyle, getUnifiedPositionStyle(position, 10, resolvedGridColumns));
    } else if (position && typeof position === 'string') {
      // Keyword positioning (top/left/top-right/...) -> absolute positioning
      // IMPORTANT: For sidebar positions (left/right) we pin to full height instead of centering,
      // otherwise translateY(-50%) combined with height: 100% pushes the nav off-screen.
      Object.assign(baseStyle, {
        'z-index': 10,
        'pointer-events': 'auto' as const,
        position: 'absolute' as const,
      });

      if (position === 'left') {
        Object.assign(baseStyle, {
          top: '0',
          height: '100%',
          left: '0',
          transform: 'none',
        });
      } else if (position === 'right') {
        Object.assign(baseStyle, {
          top: '0',
          height: '100%',
          right: '0',
          transform: 'none',
        });
      } else {
        Object.assign(baseStyle, getStringPositionStyle(position));
      }
    }

    // Explicit width/height on navigation root (preferred over position width/height)
    if (merged.width !== undefined) {
      baseStyle.width = toPx(merged.width);
    }
    if (merged.height !== undefined) {
      baseStyle.height = toPx(merged.height);
    }

    // Pointer events (only if specified)
    if ((merged as any).pointerEvents !== undefined) {
      baseStyle['pointer-events'] = (merged as any).pointerEvents;
    }

    // Determine flex direction based on position (before applying alignment)
    // This is needed to correctly map horizontal/vertical alignment to CSS properties
    let flexDirection: string | undefined;
    if (position && typeof position === 'string') {
      if (position === 'left' || position === 'right' || position === 'left-center' || position === 'right-center') {
        flexDirection = 'column'; // Vertical layout for sidebars
      } else if (position === 'top' || position === 'bottom' || 
                 position === 'top-left' || position === 'top-right' ||
                 position === 'bottom-left' || position === 'bottom-right') {
        flexDirection = 'row'; // Horizontal layout for top/bottom/corners
      }
    }
    
    // Apply alignment from merged config (already has priority applied)
    const alignment = merged.alignment;
    
    if (alignment) {
      if ((alignment as any).display !== undefined) {
        baseStyle.display = (alignment as any).display;
      }
      if ((alignment as any).flexDirection !== undefined) {
        baseStyle.flexDirection = (alignment as any).flexDirection;
        flexDirection = (alignment as any).flexDirection; // Update flexDirection for mapping
      } else if ((alignment as any).direction !== undefined) {
        baseStyle.flexDirection = (alignment as any).direction;
        flexDirection = (alignment as any).direction; // Update flexDirection for mapping
      } else if (flexDirection) {
        baseStyle.flexDirection = flexDirection;
      }
      if (alignment.gap !== undefined) {
        // Support both number (auto-add px) and string (with unit)
        baseStyle.gap = toPx(alignment.gap);
      }
      
      // Map alignment based on flex direction
      // When flex-direction is 'column' (vertical layout):
      //   - horizontal alignment maps to align-items (cross-axis)
      //   - vertical alignment maps to justify-content (main-axis)
      // When flex-direction is 'row' (horizontal layout):
      //   - horizontal alignment maps to justify-content (main-axis)
      //   - vertical alignment maps to align-items (cross-axis)
      
      const isVerticalLayout = flexDirection === 'column';
      
      if ((alignment as any).alignItems !== undefined) {
        baseStyle.alignItems = (alignment as any).alignItems;
      } else if (isVerticalLayout && alignment.horizontal !== undefined) {
        // For vertical layout (left/right), horizontal alignment maps to align-items
        const horizontalMap: Record<string, string> = {
          'left': 'flex-start',
          'center': 'center',
          'right': 'flex-end',
          'space-between': 'space-between',
          'space-around': 'space-around',
          'space-evenly': 'space-evenly',
          'stretch': 'stretch'
        };
        if (horizontalMap[alignment.horizontal]) {
          baseStyle.alignItems = horizontalMap[alignment.horizontal];
        }
      } else if (!isVerticalLayout && alignment.vertical !== undefined) {
        // For horizontal layout (top/bottom), vertical alignment maps to align-items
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
      
      if ((alignment as any).justifyContent !== undefined) {
        baseStyle.justifyContent = (alignment as any).justifyContent;
      } else if (isVerticalLayout && alignment.vertical !== undefined) {
        // For vertical layout (left/right), vertical alignment maps to justify-content
        const verticalMap: Record<string, string> = {
          'top': 'flex-start',
          'center': 'center',
          'bottom': 'flex-end',
          'stretch': 'stretch'
        };
        if (verticalMap[alignment.vertical]) {
          baseStyle.justifyContent = verticalMap[alignment.vertical];
        }
      } else if (!isVerticalLayout && alignment.horizontal !== undefined) {
        // For horizontal layout (top/bottom), horizontal alignment maps to justify-content
        // Note: justify-content doesn't support 'stretch', so we handle it specially
        if (alignment.horizontal === 'stretch') {
          // For horizontal layout, stretch means items should fill available width
          // This is achieved via align-items: stretch (cross-axis) or width: 100% on items
          // For now, we'll use align-items: stretch as a workaround
          baseStyle.alignItems = 'stretch';
        } else {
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
      }
      if (alignment.wrap !== undefined) {
        baseStyle.flexWrap = alignment.wrap ? 'wrap' : 'nowrap';
      }
    }
    
    // Apply custom styles if provided (highest priority)
    if (merged.styles) {
      Object.assign(baseStyle, normalizeCustomStyles(merged.styles));
    }
    
    // Handle string position values (top, bottom, left, right, top-left, top-right, bottom-left, bottom-right)
    // Use absolute positioning for simple string positions - more intuitive and easier to control
    // Note: position === 'none' means embedded/inline navigation, so we must NOT apply absolute positioning.
    if (position && typeof position === 'string' && position !== 'none') {
      // Set position to absolute for all string positions
      baseStyle.position = 'absolute';
      
      // Set z-index to ensure navigation appears above content
      if (!baseStyle['z-index'] && baseStyle['z-index'] !== 0) {
        baseStyle['z-index'] = 10;
      }
      
      if (position === 'top') {
        // Top: Position at the top, center horizontally
        baseStyle.top = '0';
        baseStyle.left = '50%';
        baseStyle.transform = 'translateX(-50%)';
        baseStyle.width = (merged.width !== undefined ? (toPx(merged.width) ?? merged.width) : 'auto');
        baseStyle.height = (merged.height !== undefined ? (toPx(merged.height) ?? merged.height) : 'auto');
      } else if (position === 'bottom') {
        // Bottom: Position at the bottom, center horizontally
        baseStyle.bottom = '0';
        baseStyle.left = '50%';
        baseStyle.transform = 'translateX(-50%)';
        baseStyle.width = (merged.width !== undefined ? (toPx(merged.width) ?? merged.width) : 'auto');
        baseStyle.height = (merged.height !== undefined ? (toPx(merged.height) ?? merged.height) : 'auto');
      } else if (position === 'left') {
        // Left sidebar: Position on the left side
        baseStyle.left = '0';
        baseStyle.width = (merged.width !== undefined ? (toPx(merged.width) ?? merged.width) : '200px'); // Default width
        
        // Height: use configured height if provided, otherwise default to auto
        if (merged.height !== undefined) {
          // If height is explicitly set, use it and set top (not bottom) to position from top
          baseStyle.height = toPx(merged.height);
          baseStyle.top = '0';
          // Don't set bottom when height is explicit
        } else {
          // If no height specified, use auto (content-based height)
          // If user wants full height, they can set top: 0 and bottom: 0 in styles, or set height: 100%
          baseStyle.top = '0';
          baseStyle.height = 'auto';
        }
        
        // Set display to flex column for vertical navigation items
        if (!baseStyle.display) {
          baseStyle.display = 'flex';
          baseStyle.flexDirection = 'column';
        }
      } else if (position === 'right') {
        // Right sidebar: Position on the right side, aligned to right edge
        baseStyle.right = '0';
        baseStyle.width = (merged.width !== undefined ? (toPx(merged.width) ?? merged.width) : '200px'); // Default width
        
        // Height: use configured height if provided, otherwise default to auto
        if (merged.height !== undefined) {
          // If height is explicitly set, use it and set top (not bottom) to position from top
          baseStyle.height = toPx(merged.height);
          baseStyle.top = '0';
          // Don't set bottom when height is explicit
        } else {
          // If no height specified, use auto (content-based height)
          // If user wants full height, they can set top: 0 and bottom: 0 in styles, or set height: 100%
          baseStyle.top = '0';
          baseStyle.height = 'auto';
        }
        
        // Set display to flex column for vertical navigation items
        if (!baseStyle.display) {
          baseStyle.display = 'flex';
          baseStyle.flexDirection = 'column';
        }
      } else if (position === 'top-left') {
        // Top-left corner: Position at top-left corner
        baseStyle.top = '0';
        baseStyle.left = '0';
        baseStyle.width = merged.width || 'auto';
        baseStyle.height = merged.height || 'auto';
        
        // Ensure navigation container uses flex for internal button layout
        if (!baseStyle.display) {
          baseStyle.display = 'flex';
        }
        if (!baseStyle.flexDirection) {
          baseStyle.flexDirection = 'row'; // Horizontal layout for buttons
        }
      } else if (position === 'top-right') {
        // Top-right corner: Position at top-right corner, aligned to right edge
        baseStyle.top = '0';
        baseStyle.right = '0';
        baseStyle.width = merged.width || 'auto';
        baseStyle.height = merged.height || 'auto';
        
        // Ensure navigation container uses flex for internal button layout
        if (!baseStyle.display) {
          baseStyle.display = 'flex';
        }
        if (!baseStyle.flexDirection) {
          baseStyle.flexDirection = 'row'; // Horizontal layout for buttons
        }
      } else if (position === 'bottom-left') {
        // Bottom-left corner: Position at bottom-left corner
        baseStyle.bottom = '0';
        baseStyle.left = '0';
        baseStyle.width = merged.width || 'auto';
        baseStyle.height = merged.height || 'auto';
        
        // Ensure navigation container uses flex for internal button layout
        if (!baseStyle.display) {
          baseStyle.display = 'flex';
        }
        if (!baseStyle.flexDirection) {
          baseStyle.flexDirection = 'row'; // Horizontal layout for buttons
        }
      } else if (position === 'bottom-right') {
        // Bottom-right corner: Position at bottom-right corner, aligned to right edge
        baseStyle.bottom = '0';
        baseStyle.right = '0';
        baseStyle.width = merged.width || 'auto';
        baseStyle.height = merged.height || 'auto';
        
        // Ensure navigation container uses flex for internal button layout
        if (!baseStyle.display) {
          baseStyle.display = 'flex';
        }
        if (!baseStyle.flexDirection) {
          baseStyle.flexDirection = 'row'; // Horizontal layout for buttons
        }
      }
    }
    
    // If navigation is in header and no explicit height is set, default to auto
    // But skip this for left/right sidebars and corner positions as they already have height set above
    if (!baseStyle.height &&
        (!position || typeof position === 'string' || !('height' in position)) &&
        position !== 'left' && position !== 'right' &&
        position !== 'top-left' && position !== 'top-right' &&
        position !== 'bottom-left' && position !== 'bottom-right') {
      baseStyle.height = 'auto';
    }
    
    // Apply background from merged config (already has priority applied)
    // Use same logic as global/page background for consistency
    if (merged.background) {
      const configBackground = merged.background;
      const themeNavigationBackground = dashboard.value?.theme?.commonStyles?.navigation?.background;
      const mergedBg = getMergedNavigationBackgroundConfig(configBackground, themeNavigationBackground);
      
      if (typeof configBackground === 'string') {
        // Check if string is SVG data URI or image URL (same logic as page background)
        const isSvgDataUri = configBackground.includes('svg') || configBackground.includes('.svg');
        const isDataUri = configBackground.startsWith('data:');
        const isUrl = configBackground.startsWith('http://') || configBackground.startsWith('https://') || configBackground.startsWith('/');
        
        if (isSvgDataUri || isDataUri || isUrl) {
          // It's an image/SVG, set as backgroundImage (same as page background)
          let bgImage = configBackground;
          // Check if it's already wrapped in url() or is a CSS function (like linear-gradient)
          if (!bgImage.startsWith('url(') && !bgImage.includes('(')) {
            // For data URIs and URLs, wrap in url() with proper escaping
            if (isDataUri || isUrl) {
              // Use double quotes to avoid issues with single quotes in data URIs
              bgImage = `url("${bgImage}")`;
            }
          }
          baseStyle.backgroundImage = bgImage;
          
          // For SVG backgrounds, default to 100% 100% if no size is specified (same as page background)
          if (isSvgDataUri && !mergedBg.containerStyle?.backgroundSize) {
            baseStyle.backgroundSize = '100% 100%';
          } else if (mergedBg.containerStyle?.backgroundSize) {
            baseStyle.backgroundSize = mergedBg.containerStyle.backgroundSize;
          }
          
          // Apply other background properties from containerStyle if present
          if (mergedBg.containerStyle?.backgroundPosition) {
            baseStyle.backgroundPosition = mergedBg.containerStyle.backgroundPosition;
          }
          if (mergedBg.containerStyle?.backgroundRepeat) {
            baseStyle.backgroundRepeat = mergedBg.containerStyle.backgroundRepeat;
          }
          if (mergedBg.containerStyle?.backgroundAttachment) {
            baseStyle.backgroundAttachment = mergedBg.containerStyle.backgroundAttachment;
          }
        } else {
          // It's a color string, set as backgroundColor (same as page background)
          baseStyle.backgroundColor = configBackground;
        }
        
        // Apply opacity from merged config if present
        if (mergedBg.containerStyle?.opacity !== undefined) {
          baseStyle.opacity = mergedBg.containerStyle.opacity;
        }
      } else {
        // BackgroundConfig object type - use unified processing
        const bgStyles = generateNavigationBackgroundStyle(mergedBg);
        Object.assign(baseStyle, bgStyles);
        
        // Handle blur (from BackgroundConfig or old format)
        if (mergedBg.containerStyle?.backdropFilter) {
          baseStyle.backdropFilter = mergedBg.containerStyle.backdropFilter;
        } else if ((configBackground as any).blur) {
          baseStyle.backdropFilter = `blur(${(configBackground as any).blur}px)`;
        }
        
        // For backward compatibility: if BackgroundConfig has gradient/image/pattern but no containerStyle.backgroundImage,
        // use generateMultiLayerBackground to handle the old format
        if (!mergedBg.containerStyle?.backgroundImage && 
            ((configBackground as any).gradient || (configBackground as any).image || (configBackground as any).pattern)) {
          const multiLayerStyles = generateMultiLayerBackground(configBackground);
          // Merge multi-layer styles (for gradient/image/pattern) with containerStyle styles
          Object.assign(baseStyle, multiLayerStyles);
        }
      }
    }
    
    // Apply border from merged config (supports SVG via border.image)
    if (merged.border) {
      if (typeof merged.border === 'string') {
        baseStyle.border = merged.border;
      } else {
        // Support SVG border via border.image
        if (merged.border.image) {
          baseStyle.borderImage = merged.border.image;
          if (merged.border.width !== undefined) {
            baseStyle.borderWidth = toPx(merged.border.width);
          }
        } else {
          // Standard border
          if (merged.border.width !== undefined && merged.border.color !== undefined) {
            const borderWidth = toPx(merged.border.width) ?? merged.border.width;
            baseStyle.border = `${borderWidth} solid ${merged.border.color}`;
          } else if (merged.border.width !== undefined) {
            baseStyle.borderWidth = toPx(merged.border.width);
          } else if (merged.border.color !== undefined) {
            baseStyle.borderColor = merged.border.color;
          }
        }
        if (merged.border.radius !== undefined) {
          baseStyle.borderRadius = toPx(merged.border.radius);
        }
      }
    }
    
    // Apply padding from merged config (already has priority applied)
    if (merged.padding !== undefined) {
      baseStyle.padding = toPx(merged.padding);
    } else if (typeof position === 'string') {
      baseStyle.padding = navigationDefaultPaddingByPosition[position] ?? '8px';
    } else if (position && typeof position === 'object') {
      // UnifiedPosition: infer sidebar vs top/bottom based on position hints
      const gridColumns = (dashboard.value as any)?.layout?.grid?.columns;
      const resolvedGridColumns = typeof gridColumns === 'number' ? gridColumns : 12;

      const posAny = position as any;
      const col = posAny.gridColumn;
      const row = posAny.gridRow;

      const rowSpan =
        typeof row?.span === 'number'
          ? row.span
          : typeof row?.start === 'number' && typeof row?.end === 'number'
            ? Math.max(0, row.end - row.start)
            : undefined;

      const isMultiRow = typeof rowSpan === 'number' ? rowSpan > 1 : false;

      const colStart = col?.start;
      const colEnd = col?.end;
      const colSpan = col?.span;
      const colLast =
        typeof colStart === 'number' && typeof colSpan === 'number' ? colStart + colSpan - 1 : undefined;

      const pinnedLeft = posAny.left !== undefined || (isMultiRow && colStart === 1);
      const pinnedRight =
        posAny.right !== undefined ||
        (isMultiRow && (colEnd === resolvedGridColumns || colLast === resolvedGridColumns));

      if (pinnedLeft || pinnedRight) {
        baseStyle.padding = '12px';
      } else {
        baseStyle.padding = '8px';
      }
    } else {
      baseStyle.padding = '8px';
    }
    
    return baseStyle;
  };

  /**
   * Get button type for a page
   * 
   * @param pageId - ID of the page
   * @returns Button type ('primary' for active, 'default' for inactive)
   */
  const getButtonType = (pageId: string) => {
    if (!currentPageId) return 'default';
    const isActive = currentPageId.value === pageId;
    const merged = getMergedConfig(dashboard.value?.navigation);
    const buttonStyle = merged.buttonStyle;
    
    if (isActive) {
      return buttonStyle?.type || 'primary';
    }
    return 'default';
  };

  /**
   * Get button style for a page
   * 
   * @param pageId - ID of the page
   * @param childConfig - Optional child configuration (for navigation in header)
   * @returns CSS style object for the button
   */
  const getButtonStyle = (pageId: string, childConfig?: any) => {
    if (!currentPageId) return {};
    const isActive = currentPageId.value === pageId;
    const merged = getMergedConfig((childConfig as any) ?? dashboard.value?.navigation);
    const buttonStyle = merged.buttonStyle;
    const buttonStyleAny = buttonStyle as any;
    
    if (!buttonStyle) return {};
    
    const style: any = {};
    
    // Apply transparent background if specified
    if (buttonStyleAny.backgroundColor === 'transparent' || buttonStyleAny.backgroundColor === '') {
      style.backgroundColor = 'transparent';
    }

    // Background colors (schema-first)
    // Schema uses: backgroundColor/activeBackgroundColor/hover.backgroundColor.
    // Older configs may use: color/activeColor/hover.color.
    const inactiveBg = (buttonStyleAny.backgroundColor ?? buttonStyleAny.color) as any;
    const activeBg = (buttonStyleAny.activeBackgroundColor ?? buttonStyleAny.activeColor) as any;
    const hoverBg = (buttonStyleAny.hover?.backgroundColor ?? buttonStyleAny.hover?.color) as any;
    if (inactiveBg !== undefined) style['--btn-bg-color'] = inactiveBg;
    if (activeBg !== undefined) style['--btn-active-bg-color'] = activeBg;
    if (hoverBg !== undefined) style['--btn-hover-bg-color'] = hoverBg;

    // Border colors (for overriding Naive UI default borders)
    if (buttonStyleAny.borderColor !== undefined) style['--btn-border-color'] = buttonStyleAny.borderColor;
    if (buttonStyleAny.activeBorderColor !== undefined) style['--btn-active-border-color'] = buttonStyleAny.activeBorderColor;
    if (buttonStyleAny.hover?.borderColor !== undefined) style['--btn-hover-border-color'] = buttonStyleAny.hover.borderColor;

    // When border is customized (theme or navigation.json), Naive UI's internal border layer
    // should be transparent to avoid white/default border overlay.
    const hasCustomBorder =
      buttonStyleAny.border !== undefined ||
      buttonStyleAny.borderBottom !== undefined ||
      buttonStyleAny.borderImage !== undefined ||
      buttonStyleAny.borderColor !== undefined ||
      buttonStyleAny.activeBorderColor !== undefined ||
      buttonStyleAny.hover?.borderColor !== undefined;
    if (hasCustomBorder) {
      style['--btn-inner-border-color'] = 'transparent';
      style['--btn-inner-border-hover-color'] = 'transparent';
      style['--btn-inner-border-active-color'] = 'transparent';
    }
    
    // Apply border styles if specified
    if (buttonStyleAny.border) style.border = buttonStyleAny.border;
    if (buttonStyleAny.borderBottom) style.borderBottom = buttonStyleAny.borderBottom;
    if (buttonStyleAny.borderImage) style.borderImage = buttonStyleAny.borderImage;

    // Apply background image styles (per-button)
    const bgImage = isActive ? (buttonStyle.activeBackgroundImage ?? buttonStyle.backgroundImage) : buttonStyle.backgroundImage;
    const bgSize = isActive ? (buttonStyle.activeBackgroundSize ?? buttonStyle.backgroundSize) : buttonStyle.backgroundSize;
    const bgPosition = isActive ? (buttonStyle.activeBackgroundPosition ?? buttonStyle.backgroundPosition) : buttonStyle.backgroundPosition;
    const bgRepeat = isActive ? (buttonStyle.activeBackgroundRepeat ?? buttonStyle.backgroundRepeat) : buttonStyle.backgroundRepeat;
    // NOTE: Naive UI buttons may render internal background layers that override inline background-image.
    // Expose background images via CSS variables so the component can apply them with :deep() + !important.
    if (buttonStyle.backgroundImage) style['--btn-bg-image'] = buttonStyle.backgroundImage;
    if (buttonStyle.backgroundSize) style['--btn-bg-size'] = buttonStyle.backgroundSize;
    if (buttonStyle.backgroundPosition) style['--btn-bg-position'] = buttonStyle.backgroundPosition;
    if (buttonStyle.backgroundRepeat) style['--btn-bg-repeat'] = buttonStyle.backgroundRepeat;
    if (buttonStyle.activeBackgroundImage) style['--btn-active-bg-image'] = buttonStyle.activeBackgroundImage;
    if (buttonStyle.activeBackgroundSize) style['--btn-active-bg-size'] = buttonStyle.activeBackgroundSize;
    if (buttonStyle.activeBackgroundPosition) style['--btn-active-bg-position'] = buttonStyle.activeBackgroundPosition;
    if (buttonStyle.activeBackgroundRepeat) style['--btn-active-bg-repeat'] = buttonStyle.activeBackgroundRepeat;

    // Keep inline background props for backward compatibility
    if (bgImage) style.backgroundImage = bgImage;
    if (bgSize) style.backgroundSize = bgSize;
    if (bgPosition) style.backgroundPosition = bgPosition;
    if (bgRepeat) style.backgroundRepeat = bgRepeat;

    // Hover background image styles (via CSS variables + :hover selector)
    if (buttonStyle.hover) {
      if (buttonStyle.hover.backgroundImage) style['--btn-hover-bg-image'] = buttonStyle.hover.backgroundImage;
      if (buttonStyle.hover.backgroundSize) style['--btn-hover-bg-size'] = buttonStyle.hover.backgroundSize;
      if (buttonStyle.hover.backgroundPosition) style['--btn-hover-bg-position'] = buttonStyle.hover.backgroundPosition;
      if (buttonStyle.hover.backgroundRepeat) style['--btn-hover-bg-repeat'] = buttonStyle.hover.backgroundRepeat;
    }
    
    if (isActive) {
      const activeColor = (buttonStyleAny.activeBackgroundColor ?? buttonStyleAny.activeColor) as any;
      if (activeColor && buttonStyleAny.backgroundColor !== 'transparent') style.backgroundColor = activeColor;
      if (buttonStyleAny.activeTextColor) style.color = buttonStyleAny.activeTextColor;
      if (buttonStyleAny.activeBorderColor) style.borderColor = buttonStyleAny.activeBorderColor;
      if (buttonStyleAny.activeBoxShadow) style.boxShadow = buttonStyleAny.activeBoxShadow;
    } else {
      const color = (buttonStyleAny.backgroundColor ?? buttonStyleAny.color) as any;
      if (color && buttonStyleAny.backgroundColor !== 'transparent') style.backgroundColor = color;
      if (buttonStyleAny.textColor) style.color = buttonStyleAny.textColor;
      if (buttonStyleAny.borderColor) style.borderColor = buttonStyleAny.borderColor;
      if (buttonStyleAny.boxShadow) style.boxShadow = buttonStyleAny.boxShadow;
    }
    
    if (buttonStyle.padding !== undefined) {
      style.padding = toPx(buttonStyle.padding);
    }
    if (buttonStyle.fontSize !== undefined) {
      style.fontSize = toPx(buttonStyle.fontSize);
    }
    if (buttonStyle.fontWeight !== undefined) style.fontWeight = buttonStyle.fontWeight;
    if (buttonStyle.borderRadius !== undefined) {
      style.borderRadius = toPx(buttonStyle.borderRadius);
    }
    
    return style;
  };

  /**
   * Get custom button style
   * 
   * @param button - Custom button configuration
   * @returns CSS style object for the custom button
   */
  const getCustomButtonStyle = (button: any) => {
    const buttonStyle = dashboard.value?.navigation?.buttonStyle;
    
    if (!buttonStyle && !button.style) return {};
    
    const style: any = {};
    
    // Apply custom button style first
    if (button.style) {
      if (button.style.color) style.backgroundColor = button.style.color;
      if (button.style.textColor) style.color = button.style.textColor;
      if (button.style.border) style.border = button.style.border;
      if (button.style.borderColor) style.borderColor = button.style.borderColor;
      if (button.style.borderRadius !== undefined) {
        style.borderRadius = toPx(button.style.borderRadius);
      }
      if (button.style.padding !== undefined) {
        style.padding = toPx(button.style.padding);
      }
      if (button.style.fontSize !== undefined) {
        style.fontSize = toPx(button.style.fontSize);
      }
      if (button.style.fontWeight !== undefined) style.fontWeight = button.style.fontWeight;
    }
    
    // Apply global button style as fallback
    if (buttonStyle) {
      if (!style.backgroundColor && buttonStyle.color) style.backgroundColor = buttonStyle.color;
      if (!style.color && buttonStyle.textColor) style.color = buttonStyle.textColor;
      // Note: buttonStyle.border is not a standard property, skip it
      if (!style.borderColor && buttonStyle.borderColor) style.borderColor = buttonStyle.borderColor;
      if (!style.borderRadius && buttonStyle.borderRadius !== undefined) {
        style.borderRadius = toPx(buttonStyle.borderRadius);
      }
      if (!style.padding && buttonStyle.padding !== undefined) {
        style.padding = toPx(buttonStyle.padding);
      }
      if (!style.fontSize && buttonStyle.fontSize !== undefined) {
        style.fontSize = toPx(buttonStyle.fontSize);
      }
      if (!style.fontWeight && buttonStyle.fontWeight !== undefined) style.fontWeight = buttonStyle.fontWeight;
    }
    
    return style;
  };

  /**
   * Handle custom button click
   * 
   * @param button - Custom button configuration
   */
  const handleCustomButton = (button: any) => {
    if (button.action === 'navigate' && button.target && switchPage) {
      switchPage(button.target);
    } else if (button.action === 'custom' && button.customHandler) {
      eventBus.emit(button.customHandler, { buttonId: button.id, label: button.label });
    }
  };

  /**
   * Get tab style
   * 
   * @returns CSS style object for tabs with CSS variables for Naive UI tabs
   */
  const getTabStyle = () => {
    // Get merged navigation config (includes defaults, theme, and dashboard config)
    const merged = getMergedConfig(dashboard.value?.navigation);
    const tabStyle = merged.tabStyle;
    const tabContainerStyle = (merged as any)?.styles?.tabsContainer ?? (merged as any).tabContainerStyle;
    
    if (!tabStyle) return { width: '100%' };
    
    const style: any = { width: '100%' };

    // Apply container custom styles (e.g., container background). Default remains transparent.
    if (tabContainerStyle && typeof tabContainerStyle === 'object') {
      Object.assign(style, tabContainerStyle);
    }
    
    // Apply container styles
    // NOTE: Do not set container background from tabStyle.color.
    // Container background should be controlled via navigation.tabContainerStyle.
    // tabStyle.color is applied to the tab elements themselves (see CSS variables below).
    if (tabStyle.backgroundImage) {
      style['--tab-bg-image'] = tabStyle.backgroundImage;
    }
    if (tabStyle.backgroundSize) {
      style['--tab-bg-size'] = tabStyle.backgroundSize;
    }
    if (tabStyle.backgroundPosition) {
      style['--tab-bg-position'] = tabStyle.backgroundPosition;
    }
    if (tabStyle.backgroundRepeat) {
      style['--tab-bg-repeat'] = tabStyle.backgroundRepeat;
    }
    if (tabStyle.activeBackgroundImage) {
      style['--tab-active-bg-image'] = tabStyle.activeBackgroundImage;
    }
    if (tabStyle.activeBackgroundSize) {
      style['--tab-active-bg-size'] = tabStyle.activeBackgroundSize;
    }
    if (tabStyle.activeBackgroundPosition) {
      style['--tab-active-bg-position'] = tabStyle.activeBackgroundPosition;
    }
    if (tabStyle.activeBackgroundRepeat) {
      style['--tab-active-bg-repeat'] = tabStyle.activeBackgroundRepeat;
    }
    if (tabStyle.hover?.backgroundImage) {
      style['--tab-hover-bg-image'] = tabStyle.hover.backgroundImage;
    }
    if (tabStyle.hover?.backgroundSize) {
      style['--tab-hover-bg-size'] = tabStyle.hover.backgroundSize;
    }
    if (tabStyle.hover?.backgroundPosition) {
      style['--tab-hover-bg-position'] = tabStyle.hover.backgroundPosition;
    }
    if (tabStyle.hover?.backgroundRepeat) {
      style['--tab-hover-bg-repeat'] = tabStyle.hover.backgroundRepeat;
    }
    if (tabStyle.color) {
      style['--tab-bg-color'] = tabStyle.color;
    }
    if (tabStyle.borderRadius !== undefined) {
      style.borderRadius = toPx(tabStyle.borderRadius);
      style['--tab-border-radius'] = toPx(tabStyle.borderRadius);
    }
    if (tabStyle.padding !== undefined) {
      style.padding = toPx(tabStyle.padding);
      style['--tab-padding'] = toPx(tabStyle.padding);
    }
    
    // Apply CSS variables for Naive UI tabs
    // These will be used by the deep selector styles in DashboardNavigation.vue
    if (tabStyle.textColor) {
      style['--tab-text-color'] = tabStyle.textColor;
    }
    if (tabStyle.activeTextColor) {
      style['--tab-active-text-color'] = tabStyle.activeTextColor;
      // Set Naive UI's native CSS variable for active text color
      // This controls the text color, but for line type, we'll override the indicator bar separately
      style['--n-tab-text-color-active'] = tabStyle.activeTextColor;
    }
    if (tabStyle.activeColor) {
      style['--tab-active-color'] = tabStyle.activeColor;
    }
    if (tabStyle.borderColor) {
      style['--tab-border-color'] = tabStyle.borderColor;
    }
    if (tabStyle.activeBorderColor) {
      style['--tab-active-border-color'] = tabStyle.activeBorderColor;
      // For line type tabs, if activeBorderColor is set, use it for the indicator bar
      // We'll override this in CSS with higher specificity
      // If activeTextColor is not set, also use activeBorderColor for text color
      if (!tabStyle.activeTextColor) {
        style['--n-tab-text-color-active'] = tabStyle.activeBorderColor;
      }
    }
    if (tabStyle.fontSize !== undefined) {
      style['--tab-font-size'] = toPx(tabStyle.fontSize);
    }
    if (tabStyle.fontWeight !== undefined) {
      style['--tab-font-weight'] = tabStyle.fontWeight;
    }
    
    return style;
  };

  /**
   * Generate button style string from config
   * 
   * @param buttonStyle - Button style configuration
   * @param isActive - Whether the button is active
   * @returns CSS style string
   */
  const getCustomButtonStyleString = (buttonStyle: any, isActive: boolean): string => {
    if (!buttonStyle) return '';
    
    const styles: string[] = [];
    
    // Background
    // Support both {backgroundColor, activeBackgroundColor} and {color, activeColor} naming.
    // For custom navigation, we treat them as background colors.
    const activeBg = buttonStyle.activeBackgroundColor ?? buttonStyle.activeColor;
    const inactiveBg = buttonStyle.backgroundColor ?? buttonStyle.color;
    if (isActive && activeBg !== undefined) {
      styles.push(`background: ${activeBg}`);
    } else if (!isActive && inactiveBg !== undefined) {
      styles.push(`background: ${inactiveBg}`);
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
      const paddingValue = toPx(buttonStyle.padding);
      if (paddingValue) styles.push(`padding: ${paddingValue}`);
    }
    
    // Font size
    if (buttonStyle.fontSize !== undefined) {
      const fontSizeValue = toPx(buttonStyle.fontSize);
      if (fontSizeValue) styles.push(`font-size: ${fontSizeValue}`);
    }
    
    // Font weight
    if (buttonStyle.fontWeight !== undefined) {
      styles.push(`font-weight: ${buttonStyle.fontWeight}`);
    }
    
    // Border radius
    if (buttonStyle.borderRadius !== undefined) {
      const borderRadiusValue = toPx(buttonStyle.borderRadius);
      if (borderRadiusValue) styles.push(`border-radius: ${borderRadiusValue}`);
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

  /**
   * Generate hover style CSS from buttonStyle config
   * 
   * @param buttonStyle - Button style configuration
   * @returns CSS hover style string
   */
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

  /**
   * Generate container style string from alignment config
   * 
   * @param alignment - Alignment configuration
   * @returns CSS style string
   */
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
      // Support both number (auto-add px) and string (with unit)
      const gapValue = toPx(alignment.gap);
      if (gapValue) styles.push(`gap: ${gapValue}`);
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
      // Note: 'stretch' is not supported by justify-content, so we handle it via align-items
      if (alignment.horizontal === 'stretch') {
        // For horizontal stretch, use align-items: stretch (cross-axis stretch)
        styles.push(`align-items: stretch`);
      } else {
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
    }
    
    // Flex wrap
    if (alignment.wrap !== undefined) {
      styles.push(`flex-wrap: ${alignment.wrap ? 'wrap' : 'nowrap'}`);
    }
    
    return styles.join('; ');
  };

  /**
   * Generate custom navigation content HTML
   * 
   * @param navConfig - Navigation configuration
   * @returns HTML string for custom navigation
   */
  const getCustomNavigationContent = (navConfig: any): string => {
    if (!currentPageId) return '';
    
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

    // Whether to render active state (class + active styles) for the current page button
    const activeEnabled = navConfig?.customButtonActiveEnabled !== false;
    
    if (navConfig?.customContent) {
      // If customContent is provided, use it directly but inject page data
      let content = navConfig.customContent;

      // Special case: customContent already contains a button template like:
      //   <button class='nav-custom-btn' data-page-id='{{page}}'>{{page}}</button>
      // In this case, we should NOT replace {{page}} with full button HTML (which would nest buttons).
      // Instead, replicate the template button for each page.
      if (
        typeof content === 'string' &&
        content.includes('data-page-id') &&
        content.includes('{{page}}') &&
        /<button\b[\s\S]*?<\/button>/i.test(content) &&
        /data-page-id\s*=\s*['"]\{\{page\}\}['"]/i.test(content)
      ) {
        const buttonMatch = content.match(/<button\b[\s\S]*?<\/button>/i);
        if (buttonMatch && dashboard.value?.pages) {
          const templateButton = buttonMatch[0];
          const buttons = dashboard.value.pages.map((page) => {
            const isActive = activeEnabled && currentPageId.value === page.id;
            const pageLabel = page.title || page.id;

            // 1) Replace data-page-id placeholder with page.id
            let btn = templateButton.replace(
              /data-page-id\s*=\s*(['"])\{\{page\}\}\1/gi,
              (_m, quote) => `data-page-id=${quote}${page.id}${quote}`
            );

            // 2) Replace remaining {{page}} placeholders with page.title
            btn = btn.replace(/\{\{page\}\}/g, pageLabel);

            // 3) Append active class only when enabled and active
            if (isActive) {
              btn = btn.replace(
                /class\s*=\s*(['"])([^'"]*)(\1)/i,
                (_m, quote, classValue) => {
                  const next = classValue.includes('active') ? classValue : `${classValue} active`.trim();
                  return `class=${quote}${next}${quote}`;
                }
              );
            }

            const styleString = getCustomButtonStyleString(buttonStyle, isActive);
            if (styleString) {
              const parseStyle = (raw: string): Record<string, string> => {
                const out: Record<string, string> = {};
                raw
                  .split(';')
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .forEach((decl) => {
                    const idx = decl.indexOf(':');
                    if (idx <= 0) return;
                    const key = decl.slice(0, idx).trim().toLowerCase();
                    const val = decl.slice(idx + 1).trim();
                    if (!key) return;
                    out[key] = val;
                  });
                return out;
              };

              const toStyleString = (obj: Record<string, string>): string => {
                return Object.entries(obj)
                  .map(([k, v]) => `${k}: ${v}`)
                  .join('; ');
              };

              if (/\sstyle\s*=\s*['"][^'"]*['"]/i.test(btn)) {
                btn = btn.replace(
                  /style\s*=\s*(['"])([^'"]*)(\1)/i,
                  (_m, quote, styleValue) => {
                    const templateMap = parseStyle(styleValue);
                    const computedMap = parseStyle(styleString);

                    // inactive: template wins; active: computed wins
                    const merged = isActive
                      ? { ...templateMap, ...computedMap }
                      : { ...computedMap, ...templateMap };

                    const mergedString = toStyleString(merged);
                    return `style=${quote}${mergedString}${quote}`;
                  }
                );
              } else {
                btn = btn.replace(/<button\b/i, `<button style="${styleString}"`);
              }
            }

            return btn;
          }).join('');

          content = content.replace(templateButton, buttons);
          return hoverStyleTag + content;
        }
      }
      
      // Replace placeholders with actual page data
      if (dashboard.value?.pages) {
        dashboard.value.pages.forEach((page) => {
          const isActive = activeEnabled && currentPageId.value === page.id;
          const activeClass = isActive ? 'active' : '';
          const styleString = getCustomButtonStyleString(buttonStyle, isActive);
          const pageLabel = page.title || page.id;
          const buttonHtml = `
            <button 
              class="nav-custom-btn ${activeClass}" 
              data-page-id="${page.id}"
              ${styleString ? `style="${styleString}"` : ''}
            >
              ${pageLabel}
            </button>
          `;
          // Replace {{page}} or similar placeholders if they exist
          content = content.replace(/\{\{page\}\}/g, buttonHtml);
        });
        
        // If no placeholder was found, generate default buttons
        if (!content.includes('data-page-id')) {
          const buttons = dashboard.value.pages.map((page) => {
            const isActive = activeEnabled && currentPageId.value === page.id;
            const styleString = getCustomButtonStyleString(buttonStyle, isActive);
            const pageLabel = page.title || page.id;
            return `
              <button 
                class="nav-custom-btn ${isActive ? 'active' : ''}" 
                data-page-id="${page.id}"
                ${styleString ? `style="${styleString}"` : ''}
              >
                ${pageLabel}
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
        const isActive = activeEnabled && currentPageId.value === page.id;
        const styleString = getCustomButtonStyleString(buttonStyle, isActive);
        const pageLabel = page.title || page.id;
        return `
          <button 
            class="nav-custom-btn ${isActive ? 'active' : ''}" 
            data-page-id="${page.id}"
            ${styleString ? `style="${styleString}"` : ''}
          >
            ${pageLabel}
          </button>
        `;
      }).join('');
      
      const containerStyle = getCustomContainerStyleString(alignment);
      return hoverStyleTag + `<div class="nav-custom-buttons" ${containerStyle ? `style="${containerStyle}"` : ''}>${buttons}</div>`;
    }
    
    return '';
  };

  /**
   * Handle clicks on custom navigation buttons
   * 
   * @param event - Mouse click event
   */
  const handleCustomNavClick = (event: MouseEvent) => {
    if (!switchPage) return;
    const target = event.target as HTMLElement;
    const button = target.closest('.nav-custom-btn') as HTMLElement;
    if (button) {
      const pageId = button.getAttribute('data-page-id');
      if (pageId) {
        switchPage(pageId);
      }
    }
  };

  return {
    getMergedConfig,
    getNavigationStyle,
    getButtonType,
    getButtonStyle,
    getCustomButtonStyle,
    handleCustomButton,
    getTabStyle,
    getCustomButtonStyleString,
    getCustomButtonHoverStyleString,
    getCustomContainerStyleString,
    getCustomNavigationContent,
    handleCustomNavClick,
  };
}

