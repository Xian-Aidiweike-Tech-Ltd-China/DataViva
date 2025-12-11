import type { HeaderConfig } from '@/types/dashboard';
import { headerDefaults, headerInternalDefaults } from '@/config/defaults/header-defaults';
import { useDashboardStyles } from '../useDashboardStyles';
import type { ComputedRef } from 'vue';
import type { DashboardConfig } from '@/types/dashboard';

/**
 * Create positioning functions for header elements
 * 
 * @param dashboard - Computed reference to the dashboard configuration
 * @param getMergedConfig - Function to get merged header configuration
 * @returns Positioning functions for title, logo, description, and child elements
 */
export function createPositioningFunctions(
  dashboard: ComputedRef<DashboardConfig | null>,
  getMergedConfig: (headerConfig: HeaderConfig | undefined) => HeaderConfig,
  usesSections?: (headerConfig: HeaderConfig | undefined) => boolean,
  getCenterSection?: (headerConfig: HeaderConfig | undefined) => any
) {
  const { getStringPositionStyle } = useDashboardStyles(dashboard);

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
    
    // Check if gridRows was explicitly set in the original config (not from defaults)
    const gridRowsExplicitlySet = headerConfig?.gridRows !== undefined;
    const gridRows = gridRowsExplicitlySet ? headerConfig!.gridRows : undefined;
    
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
          // If both start and span are provided, use shorthand: start / span N (most common case)
          if (pos.gridColumn.start !== undefined && pos.gridColumn.span !== undefined) {
            style['grid-column'] = `${pos.gridColumn.start} / span ${pos.gridColumn.span}`;
          } else {
            // Otherwise, set properties separately (for backward compatibility with tests)
            if (pos.gridColumn.start !== undefined) style['grid-column-start'] = pos.gridColumn.start;
            if (pos.gridColumn.end !== undefined) style['grid-column-end'] = pos.gridColumn.end;
            if (pos.gridColumn.span !== undefined) style['grid-column'] = `span ${pos.gridColumn.span}`;
          }
        }
        if (pos.gridRow) {
          // If both start and span are provided, use shorthand: start / span N (most common case)
          if (pos.gridRow.start !== undefined && pos.gridRow.span !== undefined) {
            style['grid-row'] = `${pos.gridRow.start} / span ${pos.gridRow.span}`;
          } else {
            // Otherwise, set properties separately (for backward compatibility with tests)
            if (pos.gridRow.start !== undefined) style['grid-row-start'] = pos.gridRow.start;
            if (pos.gridRow.end !== undefined) style['grid-row-end'] = pos.gridRow.end;
            if (pos.gridRow.span !== undefined) style['grid-row'] = `span ${pos.gridRow.span}`;
          }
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
      // Only use single-row layout if gridRows was explicitly set to 1
      if (gridRowsExplicitlySet && gridRows === 1) {
        // Single row layout: place title in row 1, and provide default column positioning
        style['grid-row'] = '1';
        // Default: title takes columns 3-9 (after logo, before navigation)
        // Logo typically takes 1-2, navigation takes 10-12
        style['grid-column'] = '3 / 10';
      } else {
        // Multi-row layout (default when gridRows is undefined or > 1): title in row 1
        style['grid-row-start'] = 1;
        style['grid-row-end'] = 2;
      }
    }
    
    // Check if using sections structure with grid layout in center section
    const isSectionsStructure = usesSections ? usesSections(headerConfig) : false;
    const centerSection = getCenterSection ? getCenterSection(headerConfig) : null;
    const centerUsesGrid = centerSection?.layout === 'grid';
    
    // Ensure container height matches content height
    // Set display to flex and align-items to center to ensure h2 height matches container
    if (style.display === undefined) {
      style.display = 'flex';
      style.alignItems = 'center'; // Vertically center h2 within container
    }
    
    // Title alignment - from merged config (already has priority applied)
    // Note: In flex row layout (default), justifyContent controls horizontal alignment, alignItems controls vertical alignment
    const titleAlignment = merged.titleAlignment;
    
    // Determine height based on context:
    // - In sections structure with grid layout: use 100% to fill grid cell (allows vertical alignment)
    // - Otherwise: use fit-content (content-based height)
    if (style.height === undefined && !merged.titlePosition) {
      if (isSectionsStructure && centerUsesGrid && titleAlignment?.vertical) {
        // In grid layout, set height to 100% to fill the grid cell, allowing vertical alignment to work
        style.height = '100%';
      } else {
        // Default: fit-content to match h2 height
        style.height = 'fit-content';
      }
    }
    
    if (titleAlignment) {
      // Ensure display is flex if alignment is specified (unless already set in titlePosition)
      if (style.display === undefined) {
        style.display = 'flex';
      }
      const titleAlignmentAny = titleAlignment as any;
      
      // Horizontal alignment → justifyContent (in flex row layout)
      if (titleAlignmentAny.justifyContent !== undefined) {
        style.justifyContent = titleAlignmentAny.justifyContent;
      } else if (titleAlignment.horizontal !== undefined) {
        const horizontalMap: Record<string, string> = {
          'left': 'flex-start',
          'center': 'center',
          'right': 'flex-end'
        };
        if (horizontalMap[titleAlignment.horizontal]) {
          style.justifyContent = horizontalMap[titleAlignment.horizontal];
        }
      }
      
      // Vertical alignment → alignItems (in flex row layout)
      // This only works when container height > content height (e.g., height: 100% in grid cell)
      if (titleAlignmentAny.alignItems !== undefined) {
        style.alignItems = titleAlignmentAny.alignItems;
      } else if (titleAlignment.vertical !== undefined) {
        const verticalMap: Record<string, string> = {
          'top': 'flex-start',
          'center': 'center',
          'bottom': 'flex-end'
        };
        if (verticalMap[titleAlignment.vertical]) {
          style.alignItems = verticalMap[titleAlignment.vertical];
        }
      }
    } else {
      // Default to flex-start when no titleAlignment is specified
      if (style.justifyContent === undefined && style.display === 'flex') {
        style.justifyContent = 'flex-start';
      }
    }
    
    // Ensure title container does not wrap (title must not wrap)
    style.whiteSpace = 'nowrap';
    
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
    
    // Check if logo.position is a UnifiedPosition object (legacy structure)
    // If it's an object (not a string), it's a UnifiedPosition object and should use legacy logic
    const isUnifiedPositionObject = logoPosition && typeof logoPosition === 'object';
    
    // Check if logo.position is a non-default string (legacy structure)
    // Only 'left' (default) or undefined should use sections structure
    const isNonDefaultStringPosition = logoPosition && typeof logoPosition === 'string' && 
      logoPosition !== 'left' && logoPosition !== headerDefaults.logo?.position;
    
    // Check if using sections structure (only if logo.position is default 'left' or undefined, not UnifiedPosition object or non-default string)
    const isSectionsStructure = usesSections && !isUnifiedPositionObject && !isNonDefaultStringPosition 
      ? usesSections(headerConfig) : false;
    
    // For sections structure with default logo.position ('left' or undefined), apply new logo container styles:
    // - Height: header height
    // - Width: logo width
    // - Position: not absolute (relative)
    // - Display: flex
    // - Justify-content and align-items: center
    if (isSectionsStructure && !isUnifiedPositionObject && !isNonDefaultStringPosition) {
      // 1. Display: flex
      style.display = 'flex';
      
      // 2. Justify-content and align-items: center (as requested by user)
      style.justifyContent = 'center';
      style.alignItems = 'center';
      
      // 3. Position: not absolute (ensure relative or static)
      style.position = 'relative';
      
      // 4. Height: header height
      const headerHeight = merged.position?.height ?? merged.height;
      if (headerHeight !== undefined && headerHeight !== null) {
        style.height = typeof headerHeight === 'number' ? `${headerHeight}px` : headerHeight;
      } else {
        // Use 100% if header height is auto
        style.height = '100%';
      }
      
      // 5. Width: logo width (from logo.style.width or logo.width, or use default)
      const logoWidth = merged.logo?.style?.width ?? merged.logo?.width ?? headerDefaults.logo?.style?.width ?? headerDefaults.logo?.width;
      if (logoWidth !== undefined && logoWidth !== null) {
        style.width = typeof logoWidth === 'number' ? `${logoWidth}px` : logoWidth;
      } else {
        // If no explicit width, use default from headerDefaults
        const defaultWidth = headerDefaults.logo?.style?.width ?? headerDefaults.logo?.width;
        if (defaultWidth !== undefined) {
          style.width = typeof defaultWidth === 'number' ? `${defaultWidth}px` : defaultWidth;
        } else {
        style.width = 'auto';
        }
      }
      
      // 6. Margin and padding from logo.style (for container)
      // Support margin, marginLeft, marginRight, marginTop, marginBottom
      // Support padding, paddingLeft, paddingRight, paddingTop, paddingBottom
      // Values can be number (converted to px) or string
      const normalize = (val: any) => typeof val === 'number' ? `${val}px` : val;
      const logoStyle = merged.logo?.style;
      if (logoStyle) {
        if (logoStyle.margin !== undefined) style.margin = normalize(logoStyle.margin);
        if (logoStyle.marginLeft !== undefined) style.marginLeft = normalize(logoStyle.marginLeft);
        if (logoStyle.marginRight !== undefined) style.marginRight = normalize(logoStyle.marginRight);
        if (logoStyle.marginTop !== undefined) style.marginTop = normalize(logoStyle.marginTop);
        if (logoStyle.marginBottom !== undefined) style.marginBottom = normalize(logoStyle.marginBottom);
        if (logoStyle.padding !== undefined) style.padding = normalize(logoStyle.padding);
        if (logoStyle.paddingLeft !== undefined) style.paddingLeft = normalize(logoStyle.paddingLeft);
        if (logoStyle.paddingRight !== undefined) style.paddingRight = normalize(logoStyle.paddingRight);
        if (logoStyle.paddingTop !== undefined) style.paddingTop = normalize(logoStyle.paddingTop);
        if (logoStyle.paddingBottom !== undefined) style.paddingBottom = normalize(logoStyle.paddingBottom);
      }
      
      // Fallback: if no padding-right from logo.style, use default
      if (!style.paddingRight && !logoStyle?.padding) {
        style.paddingRight = headerInternalDefaults.logoPaddingRight;
      }
      
      return style;
    }
    
    // Legacy structure: keep existing logic
    
    // If no logo position specified in legacy structure, provide default grid positioning
    // Check if header is using grid layout
    const isGridLayout = merged.children && merged.children.length > 0 || 
                        merged.titlePosition || 
                        merged.descriptionPosition ||
                        (merged.logo && merged.logo.position);
    
    if (!logoPosition && isGridLayout) {
      // Default: logo in column 1-2, row 1
      const gridRows = merged.gridRows;
      style['grid-column'] = '1 / 3';
      style['grid-row'] = '1';
      style.display = 'flex';
      style.alignItems = 'center';
      style.justifyContent = 'center';
      return style;
    }
    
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
    
    // Check if gridRows was explicitly set in the original config (not from defaults)
    const gridRowsExplicitlySet = headerConfig?.gridRows !== undefined;
    const gridRows = gridRowsExplicitlySet ? headerConfig!.gridRows : undefined;
    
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
          // If both start and span are provided, use shorthand: start / span N (most common case)
          if (pos.gridColumn.start !== undefined && pos.gridColumn.span !== undefined) {
            style['grid-column'] = `${pos.gridColumn.start} / span ${pos.gridColumn.span}`;
          } else {
            // Otherwise, set properties separately (for backward compatibility with tests)
            if (pos.gridColumn.start !== undefined) style['grid-column-start'] = pos.gridColumn.start;
            if (pos.gridColumn.end !== undefined) style['grid-column-end'] = pos.gridColumn.end;
            if (pos.gridColumn.span !== undefined) style['grid-column'] = `span ${pos.gridColumn.span}`;
          }
        }
        if (pos.gridRow) {
          // If both start and span are provided, use shorthand: start / span N (most common case)
          if (pos.gridRow.start !== undefined && pos.gridRow.span !== undefined) {
            style['grid-row'] = `${pos.gridRow.start} / span ${pos.gridRow.span}`;
          } else {
            // Otherwise, set properties separately (for backward compatibility with tests)
            if (pos.gridRow.start !== undefined) style['grid-row-start'] = pos.gridRow.start;
            if (pos.gridRow.end !== undefined) style['grid-row-end'] = pos.gridRow.end;
            if (pos.gridRow.span !== undefined) style['grid-row'] = `span ${pos.gridRow.span}`;
          }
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
      // Default: if using grid layout and no descriptionPosition specified
      // Only use single-row layout if gridRows was explicitly set to 1
      if (gridRowsExplicitlySet && gridRows === 1) {
        // Single row layout: description should not be displayed (only one row available)
        // Or could be placed in the same row, but that would cause overlap
        // For now, we'll hide it by not setting grid positioning
        // User should explicitly set descriptionPosition if they want it in single row
        // Or increase gridRows to 2
        // Don't set grid positioning, return style as-is
      } else {
        // Multi-row layout (default when gridRows is undefined or > 1): description in row 2
        style['grid-row-start'] = 2;
        style['grid-row-end'] = 3;
      }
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
        // If both start and span are provided, use shorthand: start / span N (most common case)
        if (position.gridColumn.start !== undefined && position.gridColumn.span !== undefined) {
          baseStyle['grid-column'] = `${position.gridColumn.start} / span ${position.gridColumn.span}`;
        } else {
          // Otherwise, set properties separately (for backward compatibility with tests)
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
      }
      
      if (position.gridRow) {
        // If both start and span are provided, use shorthand: start / span N (most common case)
        if (position.gridRow.start !== undefined && position.gridRow.span !== undefined) {
          baseStyle['grid-row'] = `${position.gridRow.start} / span ${position.gridRow.span}`;
        } else {
          // Otherwise, set properties separately (for backward compatibility with tests)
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
    getHeaderTitleGridStyle,
    getHeaderLogoGridStyle,
    getHeaderDescriptionGridStyle,
    getHeaderChildStyle,
  };
}