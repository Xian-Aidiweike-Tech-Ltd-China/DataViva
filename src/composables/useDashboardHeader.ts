import type { ComputedRef } from 'vue';
import type { DashboardConfig, HeaderConfig } from '@/types/dashboard';
import { useDashboardStyles } from './useDashboardStyles';
import { headerDefaults } from '@/config/defaults/header-defaults';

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
 * Get merged header configuration with priority:
 * 1. Dashboard JSON schema (highest priority)
 * 2. Built-in theme
 * 3. Default values (lowest priority)
 * 
 * @param dashboardConfig - Dashboard configuration from JSON schema
 * @param themeHeaderStyles - Header styles from built-in theme
 * @returns Merged header configuration
 */
function getMergedHeaderConfig(
  dashboardConfig: HeaderConfig | undefined,
  themeHeaderStyles: any
): HeaderConfig {
  // Start with defaults
  let merged: HeaderConfig = { ...headerDefaults };
  
  // Apply theme styles (overrides defaults)
  // deepMerge already handles undefined values correctly (only merges defined values)
  if (themeHeaderStyles) {
    merged = deepMerge(merged, themeHeaderStyles as Partial<HeaderConfig>);
  }
  
  // Apply dashboard config (overrides theme and defaults)
  if (dashboardConfig) {
    merged = deepMerge(merged, dashboardConfig);
    // Explicitly handle width, height, zIndex to ensure they're merged correctly
    // (deepMerge might skip them if they're undefined in defaults)
    if (dashboardConfig.width !== undefined) merged.width = dashboardConfig.width;
    if (dashboardConfig.height !== undefined) merged.height = dashboardConfig.height;
    if (dashboardConfig.zIndex !== undefined) merged.zIndex = dashboardConfig.zIndex;
  }
  
  return merged;
}

/**
 * Composable for dashboard header management
 * 
 * Handles header styling, positioning, and child element layout
 * Priority: Dashboard JSON schema > Built-in theme > Default values
 * 
 * @param dashboard - Computed reference to the dashboard configuration
 * @returns Header-related style functions
 */
export function useDashboardHeader(dashboard: ComputedRef<DashboardConfig | null>) {
  const { generateMultiLayerBackground, getUnifiedPositionStyle, getStringPositionStyle } = useDashboardStyles(dashboard);

  /**
   * Get merged header configuration
   * 
   * @param headerConfig - Header configuration from dashboard JSON schema
   * @returns Merged header configuration with all priorities applied
   */
  const getMergedConfig = (headerConfig: HeaderConfig | undefined): HeaderConfig => {
    const themeHeaderStyles = dashboard.value?.theme?.commonStyles?.header;
    return getMergedHeaderConfig(headerConfig, themeHeaderStyles);
  };

  /**
   * Get header container style
   * 
   * @param headerConfig - Header configuration object from dashboard JSON schema
   * @returns CSS style object for header container
   */
  const getHeaderStyle = (headerConfig: HeaderConfig | undefined) => {
    // Get merged configuration with priority applied
    const merged = getMergedConfig(headerConfig);
    
    // Use grid positioning instead of absolute
    // Priority: merged.width/height/zIndex > position.width/height/zIndex > defaults
    const baseStyle: any = {
      'z-index': merged.zIndex ?? merged.position?.zIndex ?? headerDefaults.zIndex ?? 20,
      'pointer-events': 'auto' as const,
      position: 'relative' as const, // Enable absolute positioning for children
      width: 'auto', // Default header width is auto (no line break)
      whiteSpace: 'nowrap', // Prevent line breaks
    };
    
    // Check if using sections structure (new approach)
    const usingSections = merged.sections && (merged.sections.left || merged.sections.center || merged.sections.right);
    if (usingSections) {
      // Use flex layout for three-section structure
      baseStyle.display = 'flex';
      baseStyle.flexDirection = 'row';
      baseStyle.justifyContent = 'space-between';
      baseStyle.alignItems = 'center';
      // Apply width: priority merged.width > position.width > 100% (for sections)
      if (merged.width !== undefined) {
        baseStyle.width = typeof merged.width === 'number' ? `${merged.width}px` : merged.width;
      } else if (merged.position?.width !== undefined) {
        baseStyle.width = typeof merged.position.width === 'number' ? `${merged.position.width}px` : merged.position.width;
      } else {
        baseStyle.width = '100%';
      }
      // Apply height: priority merged.height > position.height > auto
      // Check merged.height first, then headerConfig.height as fallback
      let heightValue: string | number | undefined = undefined;
      if (merged.height !== undefined) {
        heightValue = merged.height;
      } else if (headerConfig?.height !== undefined) {
        heightValue = headerConfig.height;
      } else if (merged.position?.height !== undefined) {
        heightValue = merged.position.height;
      }
      
      if (heightValue !== undefined) {
        baseStyle.height = typeof heightValue === 'number' ? `${heightValue}px` : heightValue;
      } else {
        baseStyle.height = 'auto';
        baseStyle.alignSelf = 'start';
        baseStyle.minHeight = 'fit-content';
      }
      baseStyle.whiteSpace = 'normal'; // Allow wrapping in sections
    } else if (merged.children && merged.children.length > 0 || 
        merged.titlePosition || 
        merged.descriptionPosition ||
        (merged.logo && merged.logo.position)) {
      // Use CSS Grid for layout (legacy approach)
      const gridColumns = merged.gridColumns ?? headerDefaults.gridColumns ?? 12;
      const gridRows = merged.gridRows ?? headerDefaults.gridRows ?? 1;
      const gap = merged.gap ?? headerDefaults.gap ?? '8px';
      
      baseStyle.display = 'grid';
      baseStyle.gridTemplateColumns = `repeat(${gridColumns}, 1fr)`;
      baseStyle.gridTemplateRows = `repeat(${gridRows}, 1fr)`;
      baseStyle.gap = gap;
    } else {
      // Default to flex for title/description layout
      baseStyle.display = 'flex';
      baseStyle.flexDirection = 'column';
      baseStyle.justifyContent = 'flex-start';
    }
    
    // Apply grid positioning for header itself
    const position = merged.position;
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
      // Only apply unified style if not using sections (to avoid overriding sections height)
      if (!usingSections) {
        const unifiedStyle = getUnifiedPositionStyle(merged.position, merged.position?.zIndex ?? 20);
        Object.assign(baseStyle, unifiedStyle);
      }
      
      // Default: header spans all columns, height is auto (based on content), and has auto width
      // Since dashboard-grid-layout always uses grid, we can always use grid-column
      // Height is auto by default - header will size based on content, not fixed to grid rows
      // Use align-self: start to prevent grid from stretching header, allowing padding to affect height
      // Priority: merged.width/height > position.width/height > defaults
      // Only apply these if not using sections (sections already handled height/width above)
      if (!usingSections) {
        if (!position?.gridColumn && !merged.width && !position?.width) {
          baseStyle['grid-column'] = '1 / -1'; // Span from first column to last column
          // Don't set grid-row - let it use default row, but use align-self to prevent stretching
          baseStyle.width = 'auto'; // Default width is auto (no line break)
          baseStyle.whiteSpace = 'nowrap'; // Prevent line breaks
          // Only set height to auto if not already set by sections or merged config
          if (baseStyle.height === undefined) {
            baseStyle.height = 'auto'; // Height is auto, not fixed to grid rows
            baseStyle.alignSelf = 'start'; // Prevent grid from stretching header, allow content-based height
            baseStyle.minHeight = 'fit-content'; // Ensure minimum height includes padding
          }
        } else {
          // Apply width: priority merged.width > position.width > auto
          if (merged.width !== undefined) {
            baseStyle.width = typeof merged.width === 'number' ? `${merged.width}px` : merged.width;
          } else if (merged.position?.width !== undefined) {
            baseStyle.width = typeof merged.position.width === 'number' ? `${merged.position.width}px` : merged.position.width;
          } else {
            baseStyle.width = 'auto';
            baseStyle.whiteSpace = 'nowrap'; // Prevent line breaks
          }
          // Apply height: priority merged.height > position.height > auto
          // Only set if not already set (e.g., by sections)
          if (baseStyle.height === undefined) {
            if (merged.height !== undefined) {
              baseStyle.height = typeof merged.height === 'number' ? `${merged.height}px` : merged.height;
            } else if (merged.position?.height !== undefined) {
              baseStyle.height = typeof merged.position.height === 'number' ? `${merged.position.height}px` : merged.position.height;
            } else if (!position?.gridRow) {
              baseStyle.height = 'auto'; // Default height is auto, not fixed to grid rows
              baseStyle.alignSelf = 'start'; // Prevent grid from stretching header, allow content-based height
              baseStyle.minHeight = 'fit-content'; // Ensure minimum height includes padding
            }
          }
        }
      }
    }
    
    // Apply grid-column for sections if position is not set (sections should span all columns by default)
    if (usingSections && !position?.gridColumn) {
      baseStyle['grid-column'] = '1 / -1'; // Span from first column to last column
    }
    
    // Apply background from merged config (already has priority applied)
    if (merged.background) {
      const configBackground = merged.background;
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
    
    // Apply other styles from merged config
    if (merged.backdropFilter) {
      baseStyle.backdropFilter = merged.backdropFilter;
    }
    
    if (merged.borderBottom) {
      baseStyle.borderBottom = merged.borderBottom;
    }
    
    if (merged.borderImage) {
      baseStyle.borderImage = merged.borderImage;
    }
    
    if (merged.boxShadow !== undefined) {
      baseStyle.boxShadow = merged.boxShadow;
    }
    
    if (merged.borderRadius !== undefined) {
      baseStyle.borderRadius = merged.borderRadius;
    }
    
    if (merged.border) {
      baseStyle.border = `${merged.border.width || '1px'} solid ${merged.border.color || '#e2e8f0'}`;
      if (merged.border.radius) {
        baseStyle.borderRadius = `${merged.border.radius}px`;
      }
    }
    
    if (merged.padding) {
      baseStyle.padding = typeof merged.padding === 'number' 
        ? `${merged.padding}px` 
        : merged.padding;
    }
    
    return baseStyle;
  };

  /**
   * Get title style
   * 
   * @param headerConfig - Header configuration object from dashboard JSON schema
   * @returns CSS style object for title
   */
  const getTitleStyle = (headerConfig: HeaderConfig | undefined) => {
    const merged = getMergedConfig(headerConfig);
    const style: any = {
      margin: 0, // Reset default h2 margin to ensure consistent height
      padding: 0, // Reset default padding
      lineHeight: '1.2', // Set consistent line-height to match container height
    };
    
    // Apply title style from merged config (already has priority applied)
    if (merged.titleStyle) {
      const titleStyle = merged.titleStyle;
      if (titleStyle.fontSize) style.fontSize = titleStyle.fontSize;
      if (titleStyle.fontWeight) style.fontWeight = titleStyle.fontWeight;
      if (titleStyle.color) style.color = titleStyle.color;
      if (titleStyle.textAlign) style.textAlign = titleStyle.textAlign;
      if (titleStyle.margin !== undefined) style.margin = titleStyle.margin; // Allow explicit margin override
      if (titleStyle.lineHeight !== undefined) style.lineHeight = titleStyle.lineHeight; // Allow explicit lineHeight override
      if (titleStyle.fontFamily) style.fontFamily = titleStyle.fontFamily;
      if (titleStyle.textShadow) style.textShadow = titleStyle.textShadow;
      if (titleStyle.letterSpacing) style.letterSpacing = titleStyle.letterSpacing;
      // Note: position and overflow are not in HeaderConfig.titleStyle type but may be in theme
      const titleStyleAny = titleStyle as any;
      if (titleStyleAny.position) style.position = titleStyleAny.position;
      if (titleStyleAny.overflow) style.overflow = titleStyleAny.overflow;
    }
    
    return style;
  };

  /**
   * Get description style
   * 
   * @param headerConfig - Header configuration object from dashboard JSON schema
   * @returns CSS style object for description
   */
  const getDescriptionStyle = (headerConfig: HeaderConfig | undefined) => {
    const merged = getMergedConfig(headerConfig);
    const style: any = {};
    
    // Apply description style from merged config (already has priority applied)
    if (merged.descriptionStyle) {
      const descStyle = merged.descriptionStyle;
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

  /**
   * Get header title grid positioning style
   * 
   * @param headerConfig - Header configuration object from dashboard JSON schema
   * @returns CSS style object for title positioning
   */
  const getHeaderTitleGridStyle = (headerConfig: HeaderConfig | undefined) => {
    const merged = getMergedConfig(headerConfig);
    const style: any = {};
    
    // Check if header is using grid layout (has children, titlePosition, descriptionPosition, or logo.position)
    const isGridLayout = merged.children && merged.children.length > 0 || 
                        merged.titlePosition || 
                        merged.descriptionPosition ||
                        (merged.logo && merged.logo.position);
    
    // Position title in grid - use titlePosition if specified
    if (merged.titlePosition) {
      const pos = merged.titlePosition;
      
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
        const posAny = pos as any;
        if (posAny.position !== undefined) {
          style.position = posAny.position;
        }
        if (pos.top !== undefined) style.top = typeof pos.top === 'number' ? `${pos.top}px` : pos.top;
        if (pos.left !== undefined) style.left = typeof pos.left === 'number' ? `${pos.left}px` : pos.left;
        if (pos.right !== undefined) style.right = typeof pos.right === 'number' ? `${pos.right}px` : pos.right;
        if (posAny.bottom !== undefined) style.bottom = typeof posAny.bottom === 'number' ? `${posAny.bottom}px` : posAny.bottom;
        if (pos.width !== undefined) style.width = typeof pos.width === 'number' ? `${pos.width}px` : pos.width;
        if (pos.height !== undefined) style.height = typeof pos.height === 'number' ? `${pos.height}px` : pos.height;
        if (pos.zIndex !== undefined) style.zIndex = pos.zIndex;
        
        // Layout styles (only if specified) - these are extended properties
        if (posAny.display !== undefined) style.display = posAny.display;
        if (posAny.flexDirection !== undefined) style.flexDirection = posAny.flexDirection;
        if (posAny.justifyContent !== undefined) style.justifyContent = posAny.justifyContent;
        if (posAny.alignItems !== undefined) style.alignItems = posAny.alignItems;
        if (posAny.alignSelf !== undefined) style.alignSelf = posAny.alignSelf;
        if (posAny.justifySelf !== undefined) style.justifySelf = posAny.justifySelf;
      }
    } else if (isGridLayout) {
      // Default: if using grid layout and no titlePosition specified, place title in row 1
      // This ensures title appears above description by default
      style['grid-row-start'] = 1;
      style['grid-row-end'] = 2;
    }
    
    // Ensure container height matches content height
    // Set display to flex and align-items to center to ensure h2 height matches container
    if (style.display === undefined) {
      style.display = 'flex';
      style.alignItems = 'center'; // Vertically center h2 within container
    }
    // Ensure height is fit-content to match h2 height (unless explicitly set)
    if (style.height === undefined && !merged.titlePosition) {
      style.height = 'fit-content';
    }
    
    // Title alignment - from merged config (already has priority applied)
    const titleAlignment = merged.titleAlignment;
    
    if (titleAlignment) {
      // Ensure display is flex if alignment is specified (unless already set in titlePosition)
      if (style.display === undefined) {
        style.display = 'flex';
      }
      const titleAlignmentAny = titleAlignment as any;
      if (titleAlignmentAny.justifyContent !== undefined) {
        style.justifyContent = titleAlignmentAny.justifyContent;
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
      if (titleAlignmentAny.alignItems !== undefined) {
        style.alignItems = titleAlignmentAny.alignItems;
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
    } else {
      // Default to flex-start when no titleAlignment is specified
      if (style.justifyContent === undefined && style.display === 'flex') {
        style.justifyContent = 'flex-start';
      }
    }
    
    return style;
  };

  /**
   * Get logo style
   * 
   * @param headerConfig - Header configuration object from dashboard JSON schema
   * @returns CSS style object for logo
   */
  const getLogoStyle = (headerConfig: HeaderConfig | undefined) => {
    const merged = getMergedConfig(headerConfig);
    const style: any = {};
    
    // Apply logo style from merged config (already has priority applied)
    if (merged.logo?.style) {
      const logoStyle = merged.logo.style;
      // Special handling: if width is "auto" and logo.width exists, use logo.width instead
      if (logoStyle.width !== undefined) {
        if (logoStyle.width === 'auto' && merged.logo?.width) {
          // Use logo.width when style.width is "auto" and logo.width is defined
          style.width = typeof merged.logo.width === 'number' ? `${merged.logo.width}px` : merged.logo.width;
        } else {
          style.width = typeof logoStyle.width === 'number' ? `${logoStyle.width}px` : logoStyle.width;
        }
      }
      // Special handling: if height is "auto" and logo.height exists, use logo.height instead
      if (logoStyle.height !== undefined) {
        if (logoStyle.height === 'auto' && merged.logo?.height) {
          // Use logo.height when style.height is "auto" and logo.height is defined
          style.height = typeof merged.logo.height === 'number' ? `${merged.logo.height}px` : merged.logo.height;
        } else {
          style.height = typeof logoStyle.height === 'number' ? `${logoStyle.height}px` : logoStyle.height;
        }
      }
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
    if (!style.width && merged.logo?.width) {
      style.width = typeof merged.logo.width === 'number' ? `${merged.logo.width}px` : merged.logo.width;
    }
    if (!style.height && merged.logo?.height) {
      style.height = typeof merged.logo.height === 'number' ? `${merged.logo.height}px` : merged.logo.height;
    }
    
    // Apply defaults from headerDefaults if nothing specified
    const defaultLogoStyle = headerDefaults.logo?.style;
    if (!style.height && defaultLogoStyle?.height) {
      style.height = typeof defaultLogoStyle.height === 'number' ? `${defaultLogoStyle.height}px` : defaultLogoStyle.height;
    }
    if (!style.maxHeight && defaultLogoStyle?.maxHeight) {
      style.maxHeight = typeof defaultLogoStyle.maxHeight === 'number' ? `${defaultLogoStyle.maxHeight}px` : defaultLogoStyle.maxHeight;
    }
    if (!style.objectFit && defaultLogoStyle?.objectFit) {
      style.objectFit = defaultLogoStyle.objectFit;
    }
    
    return style;
  };

  /**
   * Get header logo grid positioning style
   * 
   * @param headerConfig - Header configuration object from dashboard JSON schema
   * @returns CSS style object for logo positioning
   */
  const getHeaderLogoGridStyle = (headerConfig: HeaderConfig | undefined) => {
    const merged = getMergedConfig(headerConfig);
    const style: any = {};
    
    // Position logo in grid - use logo.position if specified
    const logoPosition = merged.logo?.position ?? headerDefaults.logo?.position;
    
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
        // Handle UnifiedPosition object - similar to title positioning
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
        
        const posAny = pos as any;
        if (posAny.position !== undefined) {
          style.position = posAny.position;
        }
        if (pos.top !== undefined) style.top = typeof pos.top === 'number' ? `${pos.top}px` : pos.top;
        if (pos.left !== undefined) style.left = typeof pos.left === 'number' ? `${pos.left}px` : pos.left;
        if (pos.right !== undefined) style.right = typeof pos.right === 'number' ? `${pos.right}px` : pos.right;
        if (posAny.bottom !== undefined) style.bottom = typeof posAny.bottom === 'number' ? `${posAny.bottom}px` : posAny.bottom;
        if (pos.width !== undefined) style.width = typeof pos.width === 'number' ? `${pos.width}px` : pos.width;
        if (pos.height !== undefined) style.height = typeof pos.height === 'number' ? `${pos.height}px` : pos.height;
        if (pos.zIndex !== undefined) style.zIndex = pos.zIndex;
        
        if (posAny.display !== undefined) style.display = posAny.display;
        if (posAny.flexDirection !== undefined) style.flexDirection = posAny.flexDirection;
        if (posAny.justifyContent !== undefined) style.justifyContent = posAny.justifyContent;
        if (posAny.alignItems !== undefined) style.alignItems = posAny.alignItems;
        if (posAny.alignSelf !== undefined) style.alignSelf = posAny.alignSelf;
        if (posAny.justifySelf !== undefined) style.justifySelf = posAny.justifySelf;
      }
    } else {
      // Default: left side, vertically centered
      style.display = 'flex';
      style.alignItems = 'center';
      style.justifyContent = 'flex-start';
    }
    
    return style;
  };

  /**
   * Get header description grid positioning style
   * 
   * @param headerConfig - Header configuration object from dashboard JSON schema
   * @returns CSS style object for description positioning
   */
  const getHeaderDescriptionGridStyle = (headerConfig: HeaderConfig | undefined) => {
    const merged = getMergedConfig(headerConfig);
    const style: any = {};
    
    // Check if header is using grid layout (has children, titlePosition, descriptionPosition, or logo.position)
    const isGridLayout = merged.children && merged.children.length > 0 || 
                        merged.titlePosition || 
                        merged.descriptionPosition ||
                        (merged.logo && merged.logo.position);
    
    // Position description in grid - use descriptionPosition if specified
    if (merged.descriptionPosition) {
      const pos = merged.descriptionPosition;
      
      // Handle string position keywords
      if (typeof pos === 'string') {
        const stringStyle = getStringPositionStyle(pos);
        Object.assign(style, stringStyle);
        if (style.display === undefined) {
          style.display = 'flex';
        }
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
        // Handle UnifiedPosition object - similar to title positioning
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
        
        const posAny = pos as any;
        if (posAny.position !== undefined) {
          style.position = posAny.position;
        }
        if (pos.top !== undefined) style.top = typeof pos.top === 'number' ? `${pos.top}px` : pos.top;
        if (pos.left !== undefined) style.left = typeof pos.left === 'number' ? `${pos.left}px` : pos.left;
        if (pos.right !== undefined) style.right = typeof pos.right === 'number' ? `${pos.right}px` : pos.right;
        if (posAny.bottom !== undefined) style.bottom = typeof posAny.bottom === 'number' ? `${posAny.bottom}px` : posAny.bottom;
        if (pos.width !== undefined) style.width = typeof pos.width === 'number' ? `${pos.width}px` : pos.width;
        if (pos.height !== undefined) style.height = typeof pos.height === 'number' ? `${pos.height}px` : pos.height;
        if (pos.zIndex !== undefined) style.zIndex = pos.zIndex;
        
        if (posAny.display !== undefined) style.display = posAny.display;
        if (posAny.flexDirection !== undefined) style.flexDirection = posAny.flexDirection;
        if (posAny.justifyContent !== undefined) style.justifyContent = posAny.justifyContent;
        if (posAny.alignItems !== undefined) style.alignItems = posAny.alignItems;
        if (posAny.alignSelf !== undefined) style.alignSelf = posAny.alignSelf;
        if (posAny.justifySelf !== undefined) style.justifySelf = posAny.justifySelf;
      }
    } else if (isGridLayout) {
      // Default: if using grid layout and no descriptionPosition specified, place description in row 2
      // This ensures description appears below title by default
      style['grid-row-start'] = 2;
      style['grid-row-end'] = 3;
    }
    
    // Description alignment (only if specified) - may be extended property
    const mergedAny = merged as any;
    if (mergedAny.descriptionAlignment) {
      if (style.display === undefined) {
        style.display = 'flex';
      }
      const descAlignment = mergedAny.descriptionAlignment;
      if (descAlignment.justifyContent !== undefined) {
        style.justifyContent = descAlignment.justifyContent;
      } else if (descAlignment.vertical !== undefined) {
        const verticalMap: Record<string, string> = {
          'top': 'flex-start',
          'center': 'center',
          'bottom': 'flex-end'
        };
        if (verticalMap[descAlignment.vertical]) {
          style.justifyContent = verticalMap[descAlignment.vertical];
        }
      }
      if (descAlignment.alignItems !== undefined) {
        style.alignItems = descAlignment.alignItems;
      } else if (descAlignment.horizontal !== undefined) {
        const horizontalMap: Record<string, string> = {
          'left': 'flex-start',
          'center': 'center',
          'right': 'flex-end'
        };
        if (horizontalMap[descAlignment.horizontal]) {
          style.alignItems = horizontalMap[descAlignment.horizontal];
        }
      }
    }
    
    return style;
  };

  /**
   * Get header child element style
   * 
   * @param child - Header child configuration object
   * @returns CSS style object for header child
   */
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

  /**
   * Get header section style (for left, center, right sections)
   * 
   * @param section - Header section configuration
   * @param sectionType - Type of section: 'left', 'center', or 'right'
   * @returns CSS style object for header section
   */
  const getHeaderSectionStyle = (section: any, sectionType?: 'left' | 'center' | 'right') => {
    const style: any = {};
    
    // Get defaults for this section type from headerDefaults
    const sectionDefaults = sectionType && headerDefaults.sections?.[sectionType];
    
    // If section is not provided, use defaults only
    // If section is provided, merge with defaults
    const mergedSection = sectionDefaults 
      ? (section ? deepMerge(sectionDefaults, section) : sectionDefaults)
      : (section || {});
    
    const layout = mergedSection.layout || 'flex';
    
    // Apply layout-specific styles
    if (layout === 'grid') {
      style.display = 'grid';
      const gridColumns = mergedSection.gridColumns ?? 12;
      const gridRows = mergedSection.gridRows ?? 1;
      const gap = mergedSection.gap ?? '8px';
      style.gridTemplateColumns = `repeat(${gridColumns}, 1fr)`;
      style.gridTemplateRows = `repeat(${gridRows}, 1fr)`;
      style.gap = typeof gap === 'number' ? `${gap}px` : gap;
    } else if (layout === 'flex') {
      style.display = 'flex';
      style.flexDirection = mergedSection.flexDirection || 'row';
      style.justifyContent = mergedSection.justifyContent || 'flex-start';
      style.alignItems = mergedSection.alignItems || 'center';
      if (mergedSection.flexWrap) {
        style.flexWrap = mergedSection.flexWrap;
      }
    } else if (layout === 'absolute') {
      style.position = 'absolute';
      if (mergedSection.position) {
        const posStyle = getUnifiedPositionStyle(mergedSection.position);
        Object.assign(style, posStyle);
      }
    }
    
    // Apply section-specific styles (use mergedSection, not section)
    if (mergedSection.padding) {
      style.padding = typeof mergedSection.padding === 'number' 
        ? `${mergedSection.padding}px` 
        : mergedSection.padding;
    }
    
    if (mergedSection.background) {
      if (typeof mergedSection.background === 'string') {
        style.background = mergedSection.background;
      } else {
        const bgStyles = generateMultiLayerBackground(mergedSection.background);
        Object.assign(style, bgStyles);
      }
    }
    
    if (mergedSection.border) {
      style.border = `${mergedSection.border.width || '1px'} solid ${mergedSection.border.color || '#e2e8f0'}`;
      if (mergedSection.border.radius) {
        style.borderRadius = `${mergedSection.border.radius}px`;
      }
    }
    
    // Apply custom styles
    if (mergedSection.style) {
      Object.assign(style, mergedSection.style);
    }
    
    return style;
  };

  /**
   * Check if header uses sections structure
   * 
   * @param headerConfig - Header configuration
   * @returns true if sections are defined, or if header is empty (defaults to sections)
   */
  const usesSections = (headerConfig: HeaderConfig | undefined): boolean => {
    const merged = getMergedConfig(headerConfig);
    
    // If sections are explicitly defined, use them
    if (merged.sections && (merged.sections.left || merged.sections.center || merged.sections.right)) {
      return true;
    }
    
    // If header config is empty or minimal (no legacy structure), default to sections
    const hasLegacyStructure = merged.children && merged.children.length > 0 ||
                               merged.titlePosition ||
                               merged.descriptionPosition ||
                               (merged.logo && merged.logo.position && merged.logo.position !== 'left');
    
    // If no legacy structure and header is empty/minimal, use sections by default
    if (!hasLegacyStructure) {
      return true;
    }
    
    return false;
  };

  /**
   * Get default sections for empty header config
   * 
   * @returns Default sections structure
   */
  const getDefaultSections = () => {
    return headerDefaults.sections || {
      left: {
        layout: 'flex',
        flexDirection: 'row',
        justifyContent: 'flex-start',
        alignItems: 'center',
      },
      center: {
        layout: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-start',
        alignItems: 'flex-start',
      },
      right: {
        layout: 'flex',
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignItems: 'center',
      },
    };
  };

  return {
    getHeaderStyle,
    getTitleStyle,
    getDescriptionStyle,
    getHeaderTitleGridStyle,
    getLogoStyle,
    getHeaderLogoGridStyle,
    getHeaderDescriptionGridStyle,
    getHeaderChildStyle,
    getHeaderSectionStyle,
    usesSections,
    getDefaultSections,
    getMergedConfig, // Export for testing/debugging
  };
}
