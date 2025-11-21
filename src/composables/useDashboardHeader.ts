import type { ComputedRef } from 'vue';
import type { DashboardConfig } from '@/types/dashboard';
import { useDashboardStyles } from './useDashboardStyles';

/**
 * Composable for dashboard header management
 * 
 * Handles header styling, positioning, and child element layout
 * 
 * @param dashboard - Computed reference to the dashboard configuration
 * @returns Header-related style functions
 */
export function useDashboardHeader(dashboard: ComputedRef<DashboardConfig | null>) {
  const { generateMultiLayerBackground, getUnifiedPositionStyle, getStringPositionStyle } = useDashboardStyles(dashboard);

  /**
   * Get header container style
   * 
   * @param headerConfig - Header configuration object
   * @returns CSS style object for header container
   */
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

  /**
   * Get title style
   * 
   * @param headerConfig - Header configuration object
   * @returns CSS style object for title
   */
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

  /**
   * Get description style
   * 
   * @param headerConfig - Header configuration object
   * @returns CSS style object for description
   */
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

  /**
   * Get header title grid positioning style
   * 
   * @param headerConfig - Header configuration object
   * @returns CSS style object for title positioning
   */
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

  /**
   * Get logo style
   * 
   * @param headerConfig - Header configuration object
   * @returns CSS style object for logo
   */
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

  /**
   * Get header logo grid positioning style
   * 
   * @param headerConfig - Header configuration object
   * @returns CSS style object for logo positioning
   */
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

  /**
   * Get header description grid positioning style
   * 
   * @param headerConfig - Header configuration object
   * @returns CSS style object for description positioning
   */
  const getHeaderDescriptionGridStyle = (headerConfig: any) => {
    const style: any = {};
    
    // Position description in grid - use descriptionPosition if specified
    if (headerConfig.descriptionPosition) {
      const pos = headerConfig.descriptionPosition;
      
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

  return {
    getHeaderStyle,
    getTitleStyle,
    getDescriptionStyle,
    getHeaderTitleGridStyle,
    getLogoStyle,
    getHeaderLogoGridStyle,
    getHeaderDescriptionGridStyle,
    getHeaderChildStyle,
  };
}

