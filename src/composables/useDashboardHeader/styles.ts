import type { HeaderConfig } from '@/types/dashboard';
import { headerDefaults, headerInternalDefaults } from '@/config/defaults/header-defaults';
import { useDashboardStyles } from '../useDashboardStyles';
import { toPx } from './helpers';
import type { ComputedRef } from 'vue';
import type { DashboardConfig } from '@/types/dashboard';

/**
 * Create style functions for header elements
 * 
 * @param dashboard - Computed reference to the dashboard configuration
 * @param getMergedConfig - Function to get merged header configuration
 * @returns Style functions for header, title, description, and logo
 */
export function createStyleFunctions(
  dashboard: ComputedRef<DashboardConfig | null>,
  getMergedConfig: (headerConfig: HeaderConfig | undefined) => HeaderConfig,
  usesSections?: (headerConfig: HeaderConfig | undefined) => boolean
) {
  const { generateMultiLayerBackground, getUnifiedPositionStyle } = useDashboardStyles(dashboard);

  const normalizeCustomStyles = (styles: Record<string, any> | undefined) => {
    if (!styles) return styles;
    const normalized = { ...styles };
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
      if ((normalized as any)[key] !== undefined) {
        (normalized as any)[key] = toPx((normalized as any)[key]) ?? (normalized as any)[key];
      }
    }
    return normalized;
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
    const position = merged.position;
    
    // Use grid positioning instead of absolute
    const baseStyle: any = {
      'z-index': position?.zIndex ?? headerDefaults.position?.zIndex ?? headerInternalDefaults.zIndex,
      'pointer-events': 'auto' as const,
      position: 'relative' as const, // Enable absolute positioning for children
      width: 'auto', // Default header width is auto (no line break)
      whiteSpace: 'nowrap', // Prevent line breaks
      boxSizing: 'border-box', // Ensure configured height includes padding/border
    };
    
    // Check if explicitly configured with gridColumn.end or width (allows wrapping)
    const hasExplicitWidth = position?.gridColumn?.end !== undefined || position?.width !== undefined;
    
    // Determine layout type:
    // 1. If explicitly configured with gridColumns/gridRows -> Grid
    // 2. If legacy structure (titlePosition/descriptionPosition/logo.position) -> Grid
    // 3. If legacy structure with positioned children -> Grid
    // 4. If using sections structure -> Flex (more natural for left/center/right)
    // 5. Otherwise -> Flex (simpler default)
    // 
    // Check if using sections structure first (needed for legacy structure detection)
    const usesSectionsStructure = usesSections ? usesSections(headerConfig) : false;
    
    // Check if gridColumns/gridRows were explicitly set in the original config
    // BUT: If using sections structure, ignore gridColumns/gridRows (sections use Flex layout)
    const explicitlySetGridColumns = !usesSectionsStructure && headerConfig?.gridColumns !== undefined;
    const explicitlySetGridRows = !usesSectionsStructure && headerConfig?.gridRows !== undefined;
    const explicitlyUsesGrid = explicitlySetGridColumns || explicitlySetGridRows;
    
    // Legacy structure uses Grid layout (titlePosition, descriptionPosition, logo.position)
    // If logo.position is explicitly set and NOT using sections structure, it indicates legacy
    const usesLegacyStructure = 
      headerConfig?.titlePosition !== undefined ||
      headerConfig?.descriptionPosition !== undefined ||
      (headerConfig?.logo?.position !== undefined && !usesSectionsStructure);
    
    // Legacy structure with children needs Grid (children require grid positioning)
    // BUT: If using sections structure, children are handled in sections (Flex layout)
    const hasLegacyChildren = !usesSectionsStructure && merged.children && merged.children.length > 0;
    const legacyNeedsGrid = hasLegacyChildren || (!usesSectionsStructure && (merged.children?.some((child: any) => 
      child.position?.gridColumn || child.position?.gridRow
    ) ?? false));
    
    // Use Grid layout if explicitly configured (and NOT using sections), legacy structure, or legacy with positioned children
    // Otherwise, use Flex layout (default for sections structure and simple cases)
    if (explicitlyUsesGrid || usesLegacyStructure || legacyNeedsGrid) {
      // Use CSS Grid for layout
      const gridColumns = merged.gridColumns ?? headerDefaults.gridColumns ?? headerInternalDefaults.sectionGridColumns;
      const gap = merged.gap ?? headerDefaults.gap ?? headerInternalDefaults.sectionGridGap;
      
      // Use gridRows if explicitly specified, otherwise calculate based on content
      let gridRows: number;
      if (merged.gridRows !== undefined) {
        // Use explicitly specified gridRows
        gridRows = merged.gridRows;
      } else {
        // Calculate gridRows based on content
        // Since we always use sections structure now, sections are horizontal (1 row)
        // But check if any section needs multiple rows or if legacy children need multiple rows
        let calculatedRows = 1;
        
        // Check sections for gridRow requirements
        if (merged.sections) {
          // Check each section's internal gridRows if using grid layout
          const sections = [merged.sections.left, merged.sections.center, merged.sections.right].filter(Boolean);
          for (const section of sections) {
            if (section?.layout === 'grid' && section.gridRows) {
              calculatedRows = Math.max(calculatedRows, section.gridRows);
            }
          }
        }
        
        // Check legacy children for gridRow requirements
        if (merged.children && merged.children.length > 0) {
          const maxChildRow = Math.max(
            ...merged.children.map(child => {
              const childRow = (child as any).position?.gridRow;
              if (childRow?.end) return childRow.end;
              if (childRow?.start && childRow?.span) return childRow.start + childRow.span - 1;
              if (childRow?.span) return childRow.span;
              return 1;
            })
          );
          calculatedRows = Math.max(calculatedRows, maxChildRow);
        }
        
        gridRows = calculatedRows;
      }
      
      baseStyle.display = 'grid';
      baseStyle.gridTemplateColumns = `repeat(${gridColumns}, 1fr)`;
      baseStyle.gridTemplateRows = `repeat(${gridRows}, 1fr)`;
      baseStyle.gap = gap;
      
      // Only allow wrapping if explicitly configured with gridColumn.end or width
      if (hasExplicitWidth) {
      baseStyle.width = '100%';
      baseStyle.whiteSpace = 'normal';
      } else {
        // Keep default: no wrapping
        baseStyle.width = 'auto';
        baseStyle.whiteSpace = 'nowrap';
      }
      
      // Apply height if specified (for grid layout) - apply early to ensure it's set
      if (merged.position?.height !== undefined) {
        baseStyle.height = toPx(merged.position.height);
      } else if (merged.height !== undefined && merged.height !== null) {
        baseStyle.height = toPx(merged.height);
      }
      
      // When height is explicitly set but no gridRow is specified, use alignSelf to prevent grid stretching
      // This ensures height is respected instead of being controlled by grid-row
      const hasExplicitHeight = merged.position?.height !== undefined || merged.height !== undefined;
      if (hasExplicitHeight && !position?.gridRow) {
        baseStyle.alignSelf = 'start'; // Prevent grid from stretching header, allow explicit height
      }
    } else {
      // Use flex layout for three-section structure (left, center, right)
      // This is the default for sections structure and simple cases
      // Flex is more natural for horizontal three-column layout (left/center/right)
      baseStyle.display = 'flex';
      baseStyle.flexDirection = 'row';
      baseStyle.justifyContent = 'space-between'; // Space sections evenly
      baseStyle.alignItems = 'stretch';
      
      // Only allow wrapping if explicitly configured with gridColumn.end or width
      if (hasExplicitWidth) {
      baseStyle.width = '100%';
        baseStyle.whiteSpace = 'normal'; // Allow wrapping when explicitly configured
      } else {
        // Keep default: no wrapping
        baseStyle.width = 'auto';
        baseStyle.whiteSpace = 'nowrap'; // Prevent line breaks by default
      }
    }
    
    // Apply grid positioning for header itself
    if (position?.gridColumn || position?.gridRow) {
      // Use CSS Grid positioning
      if (position.gridColumn) {
        // If both start and span are provided, use shorthand to avoid overriding grid-column-start
        if (position.gridColumn.start !== undefined && position.gridColumn.span !== undefined) {
          baseStyle['grid-column'] = `${position.gridColumn.start} / span ${position.gridColumn.span}`;
        } else {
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
        // If both start and span are provided, use shorthand to avoid overriding grid-row-start
        if (position.gridRow.start !== undefined && position.gridRow.span !== undefined) {
          baseStyle['grid-row'] = `${position.gridRow.start} / span ${position.gridRow.span}`;
        } else {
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
      
      // After applying grid positioning, ensure width and whiteSpace are set correctly
      // Only allow wrapping if explicitly configured with gridColumn.end or width
      const hasExplicitWidth = position.gridColumn?.end !== undefined || position.width !== undefined;
      if (hasExplicitWidth) {
        baseStyle.width = position.width !== undefined 
          ? toPx(position.width) ?? '100%'
          : '100%';
        baseStyle.whiteSpace = 'normal'; // Allow wrapping when explicitly configured
      } else {
        // Keep default: no wrapping
        baseStyle.width = 'auto';
        baseStyle.whiteSpace = 'nowrap'; // Prevent line breaks by default
      }
    } else {
      // Fallback: use getUnifiedPositionStyle for legacy positioning
      const unifiedStyle = getUnifiedPositionStyle(merged.position, merged.position?.zIndex ?? headerDefaults.position?.zIndex ?? headerInternalDefaults.zIndex);
      Object.assign(baseStyle, unifiedStyle);
      
      // Preserve height if it was set in grid layout branch or if header.height is specified
      // getUnifiedPositionStyle might have set height from position.height, but we want to preserve header.height if specified
      const heightToPreserve = merged.height ?? (merged.position?.height !== undefined ? undefined : baseStyle.height);
      if (heightToPreserve !== undefined) {
        baseStyle.height = toPx(heightToPreserve);
      }
      
      // Default: header spans all columns, height is auto (based on content), and has auto width
      // Since dashboard-grid-layout always uses grid, we can always use grid-column
      // Height is auto by default - header will size based on content, not fixed grid rows
      // Use align-self: start to prevent grid from stretching header, allowing padding to affect height
      if (!position?.gridColumn && !position?.width && !merged.width) {
        baseStyle['grid-column'] = '1 / -1'; // Span from first column to last column
        // Don't set grid-row - let it use default row, but use align-self to prevent stretching
        baseStyle.width = 'auto'; // Default width is auto (no line break)
        baseStyle.whiteSpace = 'nowrap'; // Prevent line breaks
        // Only set height to auto if not explicitly specified
        if (merged.position?.height === undefined && merged.height === undefined) {
          baseStyle.height = 'auto'; // Height is auto, not fixed to grid rows
        }
        baseStyle.alignSelf = 'start'; // Prevent grid from stretching header, allow content-based height
        baseStyle.minHeight = 'fit-content'; // Ensure minimum height includes padding
      } else {
        // Ensure width is auto by default unless explicitly set in position or header.width
        if (!merged.position?.width && !merged.width) {
          baseStyle.width = 'auto';
          baseStyle.whiteSpace = 'nowrap'; // Prevent line breaks
        }
        // Height is auto by default - only set grid-row if explicitly specified
        // Only set height to auto if not explicitly specified
        if (!position?.gridRow && merged.position?.height === undefined && merged.height === undefined) {
          baseStyle.height = 'auto'; // Default height is auto, not fixed to grid rows
          baseStyle.alignSelf = 'start'; // Prevent grid from stretching header, allow content-based height
          baseStyle.minHeight = 'fit-content'; // Ensure minimum height includes padding
        }
      }
    }
    
    // Apply background from merged config (already has priority applied)
    if (merged.background) {
      const configBackground = merged.background;
      if (typeof configBackground === 'string') {
        baseStyle.background = configBackground;
        // Debug: log background application
        try {
          const isDev = (globalThis as any).import?.meta?.env?.DEV ?? false;
          if (isDev) {
            console.log('[Header] Background applied (string):', {
              value: configBackground,
              fromConfig: headerConfig?.background,
              fromTheme: dashboard.value?.theme?.commonStyles?.header?.background,
              fromDefaults: headerDefaults.background,
              merged: merged.background
            });
          }
        } catch {
          // Ignore errors in test environment
        }
      } else {
        const bgStyles = generateMultiLayerBackground(configBackground);
        Object.assign(baseStyle, bgStyles);
        if (configBackground.blur) {
          baseStyle.backdropFilter = `blur(${configBackground.blur}px)`;
        }
        // Debug: log background application
        try {
          const isDev = (globalThis as any).import?.meta?.env?.DEV ?? false;
          if (isDev) {
            console.log('[Header] Background applied (object):', {
              config: configBackground,
              styles: bgStyles,
              fromConfig: headerConfig?.background,
              fromTheme: dashboard.value?.theme?.commonStyles?.header?.background
            });
          }
        } catch {
          // Ignore errors in test environment
        }
      }
    } else {
      // Debug: log when background is not set
      try {
        const isDev = (globalThis as any).import?.meta?.env?.DEV ?? false;
        if (isDev) {
          console.log('[Header] No background applied:', {
            mergedBackground: merged.background,
            headerConfigBackground: headerConfig?.background,
            themeBackground: dashboard.value?.theme?.commonStyles?.header?.background,
            defaultBackground: headerDefaults.background
          });
        }
      } catch {
        // Ignore errors in test environment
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
      baseStyle.borderRadius = toPx(merged.borderRadius) ?? merged.borderRadius;
    }
    
    // Apply border (supports SVG via border.image)
    if (merged.border) {
      // Support SVG border via border.image
      if (merged.border.image) {
        baseStyle.borderImage = merged.border.image;
        baseStyle.borderStyle = 'solid';
        if (merged.border.width) {
          baseStyle.borderWidth = toPx(merged.border.width);
        }
      } else {
        // Standard border
        baseStyle.border = `${merged.border.width || '1px'} solid ${merged.border.color || '#e2e8f0'}`;
      }
      if (merged.border.radius) {
        baseStyle.borderRadius = toPx(merged.border.radius);
      }
    }
    
    if (merged.padding !== undefined) {
      baseStyle.padding = toPx(merged.padding);
    }
    
    // Apply margin if specified
    if (merged.margin !== undefined) {
      baseStyle.margin = toPx(merged.margin);
    }
    if (merged.marginTop !== undefined) {
      baseStyle.marginTop = toPx(merged.marginTop);
    }
    if (merged.marginLeft !== undefined) {
      baseStyle.marginLeft = toPx(merged.marginLeft);
    }
    if (merged.marginRight !== undefined) {
      baseStyle.marginRight = toPx(merged.marginRight);
    }
    if (merged.marginBottom !== undefined) {
      baseStyle.marginBottom = toPx(merged.marginBottom);
    }
    
    // Apply width if specified (priority: header.width > position.width)
    // This must be at the end to ensure it's not overridden by other code
    // Force apply width to ensure it's always set if specified
    // This is the final and definitive width setting
    if (merged.width !== undefined && merged.width !== null) {
      const widthValue = toPx(merged.width);
      if (widthValue) {
        baseStyle.width = widthValue;
      }
    }
    
    // Apply height if specified (priority: position.height > header.height)
    // This must be at the end to ensure it's not overridden by other code
    // Force apply height to ensure it's always set if specified
    // This is the final and definitive height setting
    const heightValue = merged.position?.height ?? merged.height;
    if (heightValue !== undefined && heightValue !== null) {
      const normalizedHeight = toPx(heightValue);
      if (normalizedHeight) {
        baseStyle.height = normalizedHeight;
      }

      // When height is explicitly set, lock min/max height to ensure the visual height is respected.
      // Without this, content/padding can make the rendered box appear taller than the configured height.
      if (normalizedHeight) {
        baseStyle.minHeight = normalizedHeight;
        baseStyle.maxHeight = normalizedHeight;
        baseStyle.overflow = 'hidden';
      }
      
      // When height is explicitly set but no gridRow is specified, ensure alignSelf is set
      // This prevents dashboard grid from stretching header and allows explicit height to work
      if (!position?.gridRow && baseStyle.alignSelf === undefined) {
        baseStyle.alignSelf = 'start'; // Prevent grid from stretching header, allow explicit height
      }
    }
    
    // Debug: log height value to console (remove in production)
    if (merged.height !== undefined || merged.position?.height !== undefined) {
      console.log('[Header] Height config:', {
        'header.height': merged.height,
        'position.height': merged.position?.height,
        'final height': baseStyle.height,
        'merged config': merged
      });
    }
    
    // Apply custom styles from merged config (highest priority)
    // This allows users to override any style property via dashboard JSON schema
    if (merged.styles) {
      Object.assign(baseStyle, normalizeCustomStyles(merged.styles));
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
      whiteSpace: 'nowrap', // Prevent title from wrapping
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
      // Note: whiteSpace is not allowed to be overridden - title must not wrap
      // Do not apply whiteSpace from titleStyle to ensure title never wraps
    }
    
    // Apply titleAlignment.horizontal as textAlign if titleStyle.textAlign is not set
    // This makes titleAlignment more useful by directly affecting text alignment
    if (!merged.titleStyle?.textAlign && merged.titleAlignment?.horizontal) {
      style.textAlign = merged.titleAlignment.horizontal;
    }
    
    // Ensure whiteSpace is always nowrap (title must not wrap)
    style.whiteSpace = 'nowrap';
    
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
    
    // Apply descriptionAlignment.horizontal as textAlign if descriptionStyle.textAlign is not set
    // This makes descriptionAlignment more useful by directly affecting text alignment
    const mergedAny = merged as any;
    if (!merged.descriptionStyle?.textAlign && mergedAny.descriptionAlignment?.horizontal) {
      style.textAlign = mergedAny.descriptionAlignment.horizontal;
    }
    
    return style;
  };

  /**
   * Get logo style
   * 
   * @param headerConfig - Header configuration object from dashboard JSON schema
   * @returns CSS style object for logo
   */
  /**
   * Get logo style
   * 
   * Logo src supports SVG images (including data URIs like data:image/svg+xml;base64,...)
   * Browsers natively support SVG in img tags
   * 
   * @param headerConfig - Header configuration object from dashboard JSON schema
   * @returns CSS style object for logo
   */
  const getLogoStyle = (headerConfig: HeaderConfig | undefined) => {
    const merged = getMergedConfig(headerConfig);
    const style: any = {};

    // Check if the original config had an explicit style object (even if empty)
    // This helps distinguish between "no style provided" vs "empty style provided"
    const originalStyle = headerConfig?.logo?.style;
    const isExplicitEmptyStyle = originalStyle !== undefined && Object.keys(originalStyle).length === 0;

    // Apply logo style from merged config (already has priority applied)
    // Note: margin and padding are applied to logo container, not the logo image itself
    if (merged.logo?.style && !isExplicitEmptyStyle) {
      // Only apply style if it wasn't explicitly set to empty object
      // Empty style object means "don't use style properties, use logo config instead"
      const logoStyle = merged.logo.style;
      if (logoStyle.width !== undefined) style.width = toPx(logoStyle.width);
      if (logoStyle.height !== undefined) style.height = toPx(logoStyle.height);
      if (logoStyle.maxWidth !== undefined) style.maxWidth = toPx(logoStyle.maxWidth);
      if (logoStyle.maxHeight !== undefined) style.maxHeight = toPx(logoStyle.maxHeight);
      if (logoStyle.objectFit) style.objectFit = logoStyle.objectFit;
      // Margin and padding are NOT applied to logo image - they go to container (see getHeaderLogoGridStyle)
      if (logoStyle.opacity !== undefined) style.opacity = logoStyle.opacity;
      if (logoStyle.filter) style.filter = logoStyle.filter;
      if (logoStyle.transform) style.transform = logoStyle.transform;
    }

    // Apply default width/height from logo config if not in style
    // Check if style.width/height are undefined (not just if style object exists)
    if (style.width === undefined && merged.logo?.width) {
      style.width = toPx(merged.logo.width);
    }
    if (style.height === undefined && merged.logo?.height) {
      style.height = toPx(merged.logo.height);
    }
    
    // Apply defaults from headerDefaults if nothing specified
    const defaultLogoStyle = headerDefaults.logo?.style;
    if (!style.width && defaultLogoStyle?.width) {
      style.width = toPx(defaultLogoStyle.width);
    }
    if (!style.height && defaultLogoStyle?.height) {
      style.height = toPx(defaultLogoStyle.height);
    }
    if (!style.maxHeight && defaultLogoStyle?.maxHeight) {
      style.maxHeight = toPx(defaultLogoStyle.maxHeight);
    }
    if (!style.objectFit && defaultLogoStyle?.objectFit) {
      style.objectFit = defaultLogoStyle.objectFit;
    }
    
    return style;
  };

  return {
    getHeaderStyle,
    getTitleStyle,
    getDescriptionStyle,
    getLogoStyle,
  };
}