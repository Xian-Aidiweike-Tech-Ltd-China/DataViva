import type { HeaderConfig, HeaderSection } from '@/types/dashboard';
import { headerDefaults, headerInternalDefaults } from '@/config/defaults/header-defaults';
import { useDashboardStyles } from '../useDashboardStyles';
import { toPx } from './helpers';
import type { ComputedRef } from 'vue';
import type { DashboardConfig } from '@/types/dashboard';

/**
 * Create section-related functions for header
 * 
 * @param dashboard - Computed reference to the dashboard configuration
 * @param getMergedConfig - Function to get merged header configuration
 * @returns Section-related functions
 */
export function createSectionFunctions(
  dashboard: ComputedRef<DashboardConfig | null>,
  getMergedConfig: (headerConfig: HeaderConfig | undefined) => HeaderConfig
) {
  const { generateMultiLayerBackground, getUnifiedPositionStyle } = useDashboardStyles(dashboard);

  /**
   * Get header section style (for left, center, right sections)
   * 
   * @param section - Header section configuration
   * @param headerConfig - Full header configuration (to check if header uses grid layout)
   * @param sectionType - Type of section: 'left', 'center', or 'right'
   * @returns CSS style object for header section
   */
  const getHeaderSectionStyle = (section: any, headerConfig?: HeaderConfig | undefined, sectionType?: 'left' | 'center' | 'right') => {
    // If section is not provided, check if we should auto-create it for auto-detected scenarios
    if (!section && headerConfig && sectionType) {
      // Check if this is an auto-detected simple scenario
      const hasSimpleContent = 
        (headerConfig.showTitle !== false) ||
        (headerConfig.showDescription !== false) ||
        (headerConfig.showLogo !== false && headerConfig.logo?.src);
      
      const hasComplexPositioning = 
        headerConfig.titlePosition !== undefined ||
        headerConfig.descriptionPosition !== undefined ||
        (headerConfig.children && headerConfig.children.length > 0) ||
        (headerConfig.gridColumns !== undefined || headerConfig.gridRows !== undefined);
      
      // Auto-create default section for simple scenarios
      if (hasSimpleContent && !hasComplexPositioning && !headerConfig.sections) {
        if (sectionType === 'left' || sectionType === 'right') {
          // Default flex layout for left/right sections
          section = {
            layout: 'flex',
            flexDirection: 'row',
            justifyContent: sectionType === 'left' ? 'flex-start' : 'flex-end',
            alignItems: 'center'
          };
        } else if (sectionType === 'center') {
          // Default flex layout for center section (vertical stacking for title/description)
          section = {
            layout: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'flex-start',
            gap: headerInternalDefaults.sectionGap
          };
        }
      } else {
        // Not auto-detected, return empty
        return {};
      }
    }
    
    if (!section) return {};
    
    const style: any = {};
    const layout = section.layout || 'flex';
    
    // Check if header uses sections structure
    // When using sections structure, header uses Flex layout, so sections don't need grid positioning
    const isSectionsStructure = usesSections(headerConfig);
    
    // Check if header uses grid layout (only for legacy structure, not sections structure)
    // Even if gridColumns/gridRows are set, if using sections structure, header uses Flex layout
    const merged = headerConfig ? getMergedConfig(headerConfig) : null;
    const headerUsesGrid = !isSectionsStructure && merged && (merged.gridColumns !== undefined || merged.gridRows !== undefined);
    
    // If header uses grid layout (legacy structure only), sections need grid positioning
    // When using sections structure, header uses Flex layout, so sections use flex properties instead
    if (headerUsesGrid && sectionType) {
      const gridColumns = merged!.gridColumns ?? headerDefaults.gridColumns ?? headerInternalDefaults.sectionGridColumns;
      
      // Check if left and right sections exist and have content
      const leftSection = headerConfig?.sections?.left;
      const rightSection = headerConfig?.sections?.right;
      const hasLeft = leftSection && (
        (Array.isArray(leftSection.children) && leftSection.children.length > 0) ||
        leftSection.layout ||
        leftSection.gridColumns !== undefined ||
        leftSection.gridRows !== undefined ||
        leftSection.gap !== undefined ||
        leftSection.flexDirection !== undefined ||
        leftSection.justifyContent !== undefined ||
        leftSection.alignItems !== undefined ||
        leftSection.flexWrap !== undefined ||
        leftSection.position ||
        leftSection.padding !== undefined ||
        leftSection.background !== undefined ||
        leftSection.border !== undefined ||
        (leftSection.style && Object.keys(leftSection.style).length > 0)
      );
      const hasRight = rightSection && (
        (Array.isArray(rightSection.children) && rightSection.children.length > 0) ||
        rightSection.layout ||
        rightSection.gridColumns !== undefined ||
        rightSection.gridRows !== undefined ||
        rightSection.gap !== undefined ||
        rightSection.flexDirection !== undefined ||
        rightSection.justifyContent !== undefined ||
        rightSection.alignItems !== undefined ||
        rightSection.flexWrap !== undefined ||
        rightSection.position ||
        rightSection.padding !== undefined ||
        rightSection.background !== undefined ||
        rightSection.border !== undefined ||
        (rightSection.style && Object.keys(rightSection.style).length > 0)
      );
      
      // Calculate left and right section end positions for center width calculation
      let leftEnd = 0;
      let rightStart = gridColumns + 1;
      
      if (hasLeft && leftSection) {
        if (leftSection.position?.gridColumn) {
          const gc = leftSection.position.gridColumn;
          if (gc.end !== undefined) {
            leftEnd = gc.end;
          } else if (gc.start !== undefined && gc.span !== undefined) {
            leftEnd = gc.start + gc.span;
          } else if (gc.span !== undefined) {
            leftEnd = gc.span; // If only span is specified, assume starts at 1
          } else {
            leftEnd = 4; // Default: left section is columns 1-3, ends at 4
          }
        } else {
          leftEnd = 4; // Default: left section is columns 1-3, ends at 4
        }
      }
      
      if (hasRight && rightSection) {
        if (rightSection.position?.gridColumn) {
          const gc = rightSection.position.gridColumn;
          if (gc.start !== undefined) {
            rightStart = gc.start;
          } else if (gc.end !== undefined && gc.span !== undefined) {
            rightStart = gc.end - gc.span;
          } else {
            rightStart = gridColumns - 2; // Default: right section starts at column 10 (for 12-column grid)
          }
        } else {
          rightStart = gridColumns - 2; // Default: right section starts at column 10 (for 12-column grid)
        }
      }
      
      // Default grid positioning for sections
      if (sectionType === 'left') {
        // Left section: columns 1-3 (or use section.position if specified)
        if (section.position?.gridColumn) {
          const gc = section.position.gridColumn;
          if (gc.start !== undefined && gc.span !== undefined) {
            style['grid-column'] = `${gc.start} / span ${gc.span}`;
          } else if (gc.start !== undefined && gc.end !== undefined) {
            style['grid-column-start'] = gc.start;
            style['grid-column-end'] = gc.end;
          } else {
            if (gc.start !== undefined) style['grid-column-start'] = gc.start;
            if (gc.end !== undefined) style['grid-column-end'] = gc.end;
            if (gc.span !== undefined) style['grid-column'] = `span ${gc.span}`;
          }
        } else {
          style['grid-column'] = '1 / 4'; // Default: first 3 columns
        }
        // Apply gridRow if specified
        if (section.position?.gridRow) {
          const gr = section.position.gridRow;
          if (gr.start !== undefined && gr.span !== undefined) {
            style['grid-row'] = `${gr.start} / span ${gr.span}`;
          } else if (gr.start !== undefined && gr.end !== undefined) {
            style['grid-row-start'] = gr.start;
            style['grid-row-end'] = gr.end;
          } else {
            if (gr.start !== undefined) style['grid-row-start'] = gr.start;
            if (gr.end !== undefined) style['grid-row-end'] = gr.end;
            if (gr.span !== undefined) style['grid-row'] = `span ${gr.span}`;
          }
        }
      } else if (sectionType === 'center') {
        // Center section: dynamic width based on left and right sections
        if (section.position?.gridColumn) {
          // Use explicit position if specified
          const gc = section.position.gridColumn;
          if (gc.start !== undefined && gc.span !== undefined) {
            style['grid-column'] = `${gc.start} / span ${gc.span}`;
          } else if (gc.start !== undefined && gc.end !== undefined) {
            style['grid-column-start'] = gc.start;
            style['grid-column-end'] = gc.end;
          } else {
            if (gc.start !== undefined) style['grid-column-start'] = gc.start;
            if (gc.end !== undefined) style['grid-column-end'] = gc.end;
            if (gc.span !== undefined) style['grid-column'] = `span ${gc.span}`;
          }
        } else {
          // Dynamic width calculation based on left and right sections
          if (!hasLeft && !hasRight) {
            // Case 1: No left and no right - center takes full width
            style['grid-column'] = '1 / -1';
          } else if (hasLeft && !hasRight) {
            // Case 2: Has left but no right - center takes remaining width after left
            style['grid-column'] = `${leftEnd} / -1`;
          } else if (!hasLeft && hasRight) {
            // Case 3: Has right but no left - center takes remaining width before right
            style['grid-column'] = `1 / ${rightStart + 1}`;
          } else {
            // Case 4: Has both left and right - center takes middle
            style['grid-column'] = `${leftEnd} / ${rightStart + 1}`;
          }
        }
        // Apply gridRow if specified
        if (section.position?.gridRow) {
          const gr = section.position.gridRow;
          if (gr.start !== undefined && gr.span !== undefined) {
            style['grid-row'] = `${gr.start} / span ${gr.span}`;
          } else if (gr.start !== undefined && gr.end !== undefined) {
            style['grid-row-start'] = gr.start;
            style['grid-row-end'] = gr.end;
          } else {
            if (gr.start !== undefined) style['grid-row-start'] = gr.start;
            if (gr.end !== undefined) style['grid-row-end'] = gr.end;
            if (gr.span !== undefined) style['grid-row'] = `span ${gr.span}`;
          }
        }
      } else if (sectionType === 'right') {
        // Right section: columns 10-12 (or use section.position if specified)
        if (section.position?.gridColumn) {
          const gc = section.position.gridColumn;
          if (gc.start !== undefined && gc.span !== undefined) {
            style['grid-column'] = `${gc.start} / span ${gc.span}`;
          } else if (gc.start !== undefined && gc.end !== undefined) {
            style['grid-column-start'] = gc.start;
            style['grid-column-end'] = gc.end;
          } else {
            if (gc.start !== undefined) style['grid-column-start'] = gc.start;
            if (gc.end !== undefined) style['grid-column-end'] = gc.end;
            if (gc.span !== undefined) style['grid-column'] = `span ${gc.span}`;
          }
        } else {
          // Right section typically takes last 3 columns
          const defaultRightStart = gridColumns - 2;
          style['grid-column'] = `${defaultRightStart + 1} / -1`;
        }
        // Apply gridRow if specified
        if (section.position?.gridRow) {
          const gr = section.position.gridRow;
          if (gr.start !== undefined && gr.span !== undefined) {
            style['grid-row'] = `${gr.start} / span ${gr.span}`;
          } else if (gr.start !== undefined && gr.end !== undefined) {
            style['grid-row-start'] = gr.start;
            style['grid-row-end'] = gr.end;
          } else {
            if (gr.start !== undefined) style['grid-row-start'] = gr.start;
            if (gr.end !== undefined) style['grid-row-end'] = gr.end;
            if (gr.span !== undefined) style['grid-row'] = `span ${gr.span}`;
          }
        }
      }
    } else if (isSectionsStructure && sectionType) {
      // When using sections structure, header uses Flex layout
      // Sections use flex properties for width and positioning
      // Left section: flex-shrink: 0 (fixed width based on content)
      // Center section: flex: 1 1 auto (takes remaining space)
      // Right section: flex-shrink: 0 (fixed width based on content)
      
      // Apply position if specified (overrides default flex behavior)
      if (section.position) {
        const posStyle = getUnifiedPositionStyle(section.position);
        Object.assign(style, posStyle);
        // If position specifies width/height, don't apply default flex properties
        if (section.position.width !== undefined || section.position.height !== undefined) {
          // Position-based sizing takes precedence
        } else {
          // Apply default flex properties only if position doesn't specify width/height
          if (sectionType === 'left') {
            style.flexShrink = 0;
            style.flexGrow = 0;
            style.flexBasis = 'auto';
          } else if (sectionType === 'center') {
            style.flex = '1 1 auto';
            style.minWidth = 0; // Allow shrinking below content size
          } else if (sectionType === 'right') {
            style.flexShrink = 0;
            style.flexGrow = 0;
            style.flexBasis = 'auto';
          }
        }
      } else {
        // No position specified, use default flex properties
        if (sectionType === 'left') {
          style.flexShrink = 0;
          style.flexGrow = 0;
          style.flexBasis = 'auto';
        } else if (sectionType === 'center') {
          style.flex = '1 1 auto';
          style.minWidth = 0; // Allow shrinking below content size
        } else if (sectionType === 'right') {
          style.flexShrink = 0;
          style.flexGrow = 0;
          style.flexBasis = 'auto';
        }
      }
    }
    
    // Apply layout-specific styles for section's internal layout
    if (layout === 'grid') {
      style.display = 'grid';
      const gridColumns = section.gridColumns ?? headerInternalDefaults.sectionGridColumns;
      const gridRows = section.gridRows ?? headerInternalDefaults.sectionGridRows;
      const gap = section.gap ?? headerInternalDefaults.sectionGridGap;
      style.gridTemplateColumns = `repeat(${gridColumns}, 1fr)`;
      style.gridTemplateRows = `repeat(${gridRows}, 1fr)`;
      style.gap = typeof gap === 'number' ? `${gap}px` : gap;
    } else if (layout === 'flex') {
      style.display = 'flex';
      style.flexDirection = section.flexDirection || 'row';
      const hasAlignmentProps = !!(headerConfig?.titleAlignment || (headerConfig as any)?.descriptionAlignment);
      // If center section is auto-created and alignment props exist, leave alignment unset
      // so titleAlignment/descriptionAlignment can drive it. Otherwise use defaults.
      if (section.justifyContent !== undefined) {
        style.justifyContent = section.justifyContent;
      } else if (!(sectionType === 'center' && hasAlignmentProps)) {
        style.justifyContent = 'flex-start';
      }
      if (section.alignItems !== undefined) {
        style.alignItems = section.alignItems;
      } else if (!(sectionType === 'center' && hasAlignmentProps)) {
        style.alignItems = 'center';
      }
      if (section.flexWrap) {
        style.flexWrap = section.flexWrap;
      }
    } else if (layout === 'absolute') {
      style.position = 'absolute';
      if (section.position) {
        const posStyle = getUnifiedPositionStyle(section.position);
        Object.assign(style, posStyle);
      }
    }
    
    // Simple normalize helper: numbers -> px, otherwise passthrough (keeps multi-value strings)
    const normalize = (val: any) => typeof val === 'number' ? `${val}px` : val;
    
    // Apply section-specific styles
    // Support width and height directly on section (convenience properties)
    // Use toPx helper to support calc() and other CSS functions
    if (section.width !== undefined) {
      style.width = toPx(section.width);
    }
    if (section.height !== undefined) {
      style.height = toPx(section.height);
    }
    
    // Margin support (all sides or individual sides)
    if (section.margin !== undefined) {
      style.margin = normalize(section.margin);
    }
    if (section.marginLeft !== undefined) {
      style.marginLeft = normalize(section.marginLeft);
    }
    if (section.marginRight !== undefined) {
      style.marginRight = normalize(section.marginRight);
    }
    if (section.marginTop !== undefined) {
      style.marginTop = normalize(section.marginTop);
    }
    if (section.marginBottom !== undefined) {
      style.marginBottom = normalize(section.marginBottom);
    }
    
    // Padding support (all sides or individual sides)
    if (section.padding !== undefined) {
      style.padding = normalize(section.padding);
    }
    if (section.paddingLeft !== undefined) {
      style.paddingLeft = normalize(section.paddingLeft);
    }
    if (section.paddingRight !== undefined) {
      style.paddingRight = normalize(section.paddingRight);
    }
    if (section.paddingTop !== undefined) {
      style.paddingTop = normalize(section.paddingTop);
    }
    if (section.paddingBottom !== undefined) {
      style.paddingBottom = normalize(section.paddingBottom);
    }
    
    if (section.background) {
      if (typeof section.background === 'string') {
        style.background = section.background;
      } else {
        const bgStyles = generateMultiLayerBackground(section.background);
        Object.assign(style, bgStyles);
      }
    }
    
    // Apply border (supports SVG via border.image)
    if (section.border) {
      // Support SVG border via border.image
      if (section.border.image) {
        style.borderImage = section.border.image;
        if (section.border.width) {
          style.borderWidth = toPx(section.border.width);
        }
      } else {
        // Standard border
        style.border = `${section.border.width || '1px'} solid ${section.border.color || '#e2e8f0'}`;
      }
      if (section.border.radius) {
        style.borderRadius = `${section.border.radius}px`;
      }
    }
    
    // Apply custom styles
    if (section.style) {
      Object.assign(style, section.style);
    }
    
    return style;
  };

  /**
   * Determine whether a header section has any meaningful content or styling.
   */
  const hasSectionContent = (section?: HeaderSection): boolean => {
    if (!section) {
      return false;
    }

    const hasChildren = Array.isArray(section.children) && section.children.length > 0;
    const hasLayout = !!section.layout;
    const hasGridConfig =
      section.gridColumns !== undefined ||
      section.gridRows !== undefined ||
      section.gap !== undefined;
    const hasFlexConfig =
      section.flexDirection !== undefined ||
      section.justifyContent !== undefined ||
      section.alignItems !== undefined ||
      section.flexWrap !== undefined;
    const hasPosition = !!section.position;
    const hasPadding = section.padding !== undefined;
    const hasBackground = section.background !== undefined;
    const hasBorder = section.border !== undefined;
    const hasStyle = !!(section.style && Object.keys(section.style).length > 0);

    return (
      hasChildren ||
      hasLayout ||
      hasGridConfig ||
      hasFlexConfig ||
      hasPosition ||
      hasPadding ||
      hasBackground ||
      hasBorder ||
      hasStyle
    );
  };

  /**
   * Get the center section, creating it if it doesn't exist.
   * The center section is always present to host title and description.
   * 
   * When sections are auto-detected (simple scenario), automatically creates
   * a default center section with flex layout (vertical stacking for title/description).
   * 
   * @param headerConfig - Header configuration
   * @returns Center section (created if not present)
   */
  const getCenterSection = (headerConfig: HeaderConfig | undefined): HeaderSection => {
    if (!headerConfig) return {};
    
    // If sections are explicitly defined, use them
    if (headerConfig.sections?.center) {
      return headerConfig.sections.center;
    }
    
    // If sections structure is auto-detected but not defined, create default center section
    // Check for simple scenario: only title/description/logo, no complex positioning
    const hasSimpleContent = 
      (headerConfig.showTitle !== false) ||
      (headerConfig.showDescription !== false) ||
      (headerConfig.showLogo !== false && headerConfig.logo?.src);
    
    // Check for explicit complex positioning (titlePosition/descriptionPosition)
    const hasExplicitPositioning = 
      headerConfig.titlePosition !== undefined ||
      headerConfig.descriptionPosition !== undefined;
    
    // When sections exist but center is missing, auto-create a reasonable center
    // to host title/description/logo so they don't fall back to header root.
    if (headerConfig.sections && !headerConfig.sections.center && hasSimpleContent && !hasExplicitPositioning) {
      const hasAlignmentProps = !!(headerConfig.titleAlignment || (headerConfig as any).descriptionAlignment);
      return {
        layout: 'flex',
        flexDirection: 'column',
        // Only set justifyContent/alignItems when no explicit alignment props are provided;
        // this lets titleAlignment/descriptionAlignment control alignment when center is auto-created.
        ...(hasAlignmentProps ? {} : {
          justifyContent: 'center',
          alignItems: 'flex-start',
        }),
        gap: headerConfig.gap ?? headerDefaults.gap ?? headerInternalDefaults.sectionGap
      };
    }
    
    // Check if gridRows is explicitly set to 1 (single row layout)
    const isSingleRowLayout = headerConfig.gridRows === 1;
    
    // Auto-create default center section for simple scenarios
    if (hasSimpleContent && !hasExplicitPositioning && !headerConfig.sections) {
      // Default flex layout for center section (vertical stacking for title/description)
      const hasAlignmentProps = !!(headerConfig.titleAlignment || (headerConfig as any).descriptionAlignment);
      return {
        layout: 'flex',
        flexDirection: 'column',
        // Allow titleAlignment/descriptionAlignment to control alignment when center is auto-created
        ...(hasAlignmentProps ? {} : {
          justifyContent: 'center',
          alignItems: 'flex-start',
        }),
        gap: headerConfig.gap ?? headerDefaults.gap ?? headerInternalDefaults.sectionGap
      };
    }
    
    // Special case: single row layout (gridRows: 1) with children but no explicit positioning
    // Auto-create center section for children (use flex for consistency)
    if (isSingleRowLayout && !hasExplicitPositioning && !headerConfig.sections) {
      return {
        layout: 'flex',
        flexDirection: 'row',
        justifyContent: 'flex-start',
        alignItems: 'center',
        gap: headerConfig.gap ?? headerDefaults.gap ?? headerInternalDefaults.sectionGap
      };
    }
    
    // Otherwise return empty (legacy structure or no sections)
    return {};
  };

  /**
   * Check whether the center section should render.
   * Center section should render if:
   * 1. It has content (children, layout, styles, etc.)
   * 2. Title or description is enabled and should be displayed in center section
   * 3. Logo is configured to be displayed in center section
   */
  const shouldRenderCenterSection = (headerConfig: HeaderConfig | undefined): boolean => {
    if (!headerConfig) return false;
    
    // Check if center section has explicit content
    const hasContent = hasSectionContent(headerConfig.sections?.center);
    
    // Check if logo should be displayed in center section
    const logoSection = headerConfig.logoSection ?? 'left'; // Default: left
    const shouldShowLogo = logoSection === 'center' && 
                          headerConfig.showLogo !== false && 
                          headerConfig.logo?.src && 
                          !headerConfig.sections?.center?.children?.some(c => c.id === 'header-logo');
    
    // Check if title or description should be displayed in center section
    const titleSection = headerConfig.titleSection ?? 'center'; // Default: center
    const descriptionSection = headerConfig.descriptionSection ?? 'center'; // Default: center
    
    const shouldShowTitle = headerConfig.showTitle !== false && titleSection === 'center';
    const shouldShowDescription = headerConfig.showDescription !== false && descriptionSection === 'center';
    
    // Check if effective title/description actually exists
    // Priority: header override > dashboard metadata
    const effectiveTitle = headerConfig.title ?? dashboard.value?.metadata?.title;
    const effectiveDescription = headerConfig.description ?? dashboard.value?.metadata?.description;
    const hasTitleMetadata = !!effectiveTitle;
    const hasDescriptionMetadata = !!effectiveDescription;
    
    // Check if title/description are not in children (if using sections)
    const hasTitleInChildren = headerConfig.sections?.center?.children?.some(c => c.id === 'header-title');
    const hasDescriptionInChildren = headerConfig.sections?.center?.children?.some(c => c.id === 'header-description');
    
    const shouldShowNativeTitle = shouldShowTitle && hasTitleMetadata && !hasTitleInChildren;
    const shouldShowNativeDescription = shouldShowDescription && hasDescriptionMetadata && !hasDescriptionInChildren;
    
    return hasContent || shouldShowLogo || shouldShowNativeTitle || shouldShowNativeDescription;
  };

  /**
   * Check whether the left section should render.
   * Left section should render if:
   * 1. It has content (children, layout, styles, etc.)
   * 2. Logo is enabled and should be displayed in left section
   * 3. Title or description is configured to be displayed in left section
   */
  const shouldRenderLeftSection = (headerConfig: HeaderConfig | undefined): boolean => {
    if (!headerConfig) return false;
    
    const hasContent = hasSectionContent(headerConfig.sections?.left);
    
    // Check if logo should be displayed in left section
    const logoSection = headerConfig.logoSection ?? 'left'; // Default: left
    const shouldShowLogo = logoSection === 'left' && 
                          headerConfig.showLogo !== false && 
                          headerConfig.logo?.src && 
                          !headerConfig.sections?.left?.children?.some(c => c.id === 'header-logo');
    
    // Check if title or description should be displayed in left section
    const titleSection = headerConfig.titleSection ?? 'center'; // Default: center
    const descriptionSection = headerConfig.descriptionSection ?? 'center'; // Default: center

    const effectiveTitle = headerConfig.title ?? dashboard.value?.metadata?.title;
    const effectiveDescription = headerConfig.description ?? dashboard.value?.metadata?.description;
    
    const shouldShowTitleInLeft = titleSection === 'left' && 
                                  headerConfig.showTitle !== false &&
                                  !!effectiveTitle &&
                                  !headerConfig.sections?.left?.children?.some(c => c.id === 'header-title');
    const shouldShowDescriptionInLeft = descriptionSection === 'left' && 
                                        headerConfig.showDescription !== false &&
                                        !!effectiveDescription &&
                                        !headerConfig.sections?.left?.children?.some(c => c.id === 'header-description');
    
    return hasContent || shouldShowLogo || shouldShowTitleInLeft || shouldShowDescriptionInLeft;
  };

  /**
   * Check whether the right section should render.
   * Right section should render if:
   * 1. It has content (children, layout, styles, etc.)
   * 2. Header has children at top level (auto-migration)
   * 3. Title or description is configured to be displayed in right section
   * 4. Logo is configured to be displayed in right section
   */
  const shouldRenderRightSection = (headerConfig: HeaderConfig | undefined): boolean => {
    if (!headerConfig) return false;
    
    // Check if right section has explicit content
    const hasContent = hasSectionContent(headerConfig.sections?.right);
    
    // If using sections structure and header has children at top level,
    // they should be rendered in right section (auto-migration)
    if (usesSections(headerConfig) && headerConfig.children && headerConfig.children.length > 0) {
      return true;
    }
    
    // Check if logo should be displayed in right section
    const logoSection = headerConfig.logoSection ?? 'left'; // Default: left
    const shouldShowLogo = logoSection === 'right' && 
                          headerConfig.showLogo !== false && 
                          headerConfig.logo?.src && 
                          !headerConfig.sections?.right?.children?.some(c => c.id === 'header-logo');
    
    // Check if title or description should be displayed in right section
    const titleSection = headerConfig.titleSection ?? 'center'; // Default: center
    const descriptionSection = headerConfig.descriptionSection ?? 'center'; // Default: center

    const effectiveTitle = headerConfig.title ?? dashboard.value?.metadata?.title;
    const effectiveDescription = headerConfig.description ?? dashboard.value?.metadata?.description;
    
    const shouldShowTitleInRight = titleSection === 'right' && 
                                   headerConfig.showTitle !== false &&
                                   !!effectiveTitle &&
                                   !headerConfig.sections?.right?.children?.some(c => c.id === 'header-title');
    const shouldShowDescriptionInRight = descriptionSection === 'right' && 
                                         headerConfig.showDescription !== false &&
                                         !!effectiveDescription &&
                                         !headerConfig.sections?.right?.children?.some(c => c.id === 'header-description');
    
    return hasContent || shouldShowLogo || shouldShowTitleInRight || shouldShowDescriptionInRight;
  };
  
  /**
   * Get right section, auto-creating it if needed for header-level children
   */
  const getRightSection = (headerConfig: HeaderConfig | undefined): HeaderSection => {
    if (!headerConfig) return {};
    
    // If sections are explicitly defined, use them
    if (headerConfig.sections?.right) {
      return headerConfig.sections.right;
    }
    
    // If using sections structure and header has children at top level,
    // auto-create right section for them
    if (usesSections(headerConfig) && headerConfig.children && headerConfig.children.length > 0) {
      return {
        layout: 'flex',
        justifyContent: 'flex-end',
        alignItems: 'center',
        children: headerConfig.children
      };
    }
    
    return {};
  };

  /**
   * Check if header uses sections structure
   * 
   * Automatically uses sections structure for simple scenarios (only title/description/logo)
   * to simplify configuration. For complex scenarios with custom positioning or children,
   * explicitly define sections or use legacy structure.
   * 
   * @param headerConfig - Header configuration
   * @returns true if header uses sections structure
   */
  const usesSections = (headerConfig: HeaderConfig | undefined): boolean => {
    if (!headerConfig) return false;
    
    // Explicitly defined sections - always use sections structure
    if (headerConfig.sections) {
      return true;
    }
    
    // Auto-detect simple scenario: only title/description/logo, no complex positioning
    // Use sections structure automatically for better organization
    const hasSimpleContent = 
      (headerConfig.showTitle !== false) ||
      (headerConfig.showDescription !== false) ||
      (headerConfig.showLogo !== false && headerConfig.logo?.src);
    
    // Check for explicit complex positioning (titlePosition/descriptionPosition)
    const hasExplicitPositioning = 
      headerConfig.titlePosition !== undefined ||
      headerConfig.descriptionPosition !== undefined;
    
    // Check if gridRows is explicitly set to 1 (single row layout - perfect for sections)
    const isSingleRowLayout = headerConfig.gridRows === 1;
    
    // Check if header has children at top level
    const hasChildren = headerConfig.children && headerConfig.children.length > 0;
    
    // If has simple content but no explicit positioning and no children, auto-use sections structure
    // This simplifies configuration for common cases
    if (hasSimpleContent && !hasExplicitPositioning && !hasChildren) {
      return true;
    }
    
    // Special case: single row layout (gridRows: 1) with children but no explicit positioning
    // Use sections structure for better organization (left/center/right layout)
    if (isSingleRowLayout && !hasExplicitPositioning) {
      return true;
    }
    
    // Otherwise, use legacy structure
    return false;
  };

  return {
    getHeaderSectionStyle,
    hasSectionContent,
    getCenterSection,
    getRightSection,
    shouldRenderCenterSection,
    shouldRenderLeftSection,
    shouldRenderRightSection,
    usesSections,
  };
}