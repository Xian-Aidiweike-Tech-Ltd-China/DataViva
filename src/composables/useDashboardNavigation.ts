import type { ComputedRef, Ref } from 'vue';
import type { DashboardConfig, NavigationConfig } from '@/types/dashboard';
import { useDashboardStyles } from './useDashboardStyles';
import { toPx } from './useDashboardHeader/helpers';
import { navigationDefaults } from '@/config/defaults/navigation-defaults';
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
  const { generateMultiLayerBackground } = useDashboardStyles(dashboard);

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

    // Explicit width/height on navigation root (preferred over position width/height)
    if (merged.width !== undefined) {
      baseStyle.width = toPx(merged.width);
    }
    if (merged.height !== undefined) {
      baseStyle.height = toPx(merged.height);
    }
    
    // Z-index (only if specified)
    if (merged.position && typeof merged.position === 'object' && 'zIndex' in merged.position) {
      baseStyle['z-index'] = (merged.position as any).zIndex;
    }
    
    // Pointer events (only if specified)
    if ((merged as any).pointerEvents !== undefined) {
      baseStyle['pointer-events'] = (merged as any).pointerEvents;
    }
    
    const position = merged.position;
    
    // Handle grid-based positioning (preferred)
    if (position && typeof position === 'object' && ('gridColumn' in position || 'gridRow' in position)) {
      const pos = position as any;
      // Use CSS Grid positioning
      if (pos.gridColumn) {
        if (pos.gridColumn.start !== undefined) {
          baseStyle['grid-column-start'] = pos.gridColumn.start;
        }
        if (pos.gridColumn.end !== undefined) {
          baseStyle['grid-column-end'] = pos.gridColumn.end;
        }
        if (pos.gridColumn.span !== undefined) {
          baseStyle['grid-column'] = `span ${pos.gridColumn.span}`;
        }
      }
      
      if (pos.gridRow) {
        if (pos.gridRow.start !== undefined) {
          baseStyle['grid-row-start'] = pos.gridRow.start;
        }
        if (pos.gridRow.end !== undefined) {
          baseStyle['grid-row-end'] = pos.gridRow.end;
        }
        if (pos.gridRow.span !== undefined) {
          baseStyle['grid-row'] = `span ${pos.gridRow.span}`;
        }
      }
    } else if (position && typeof position === 'object' && ('x' in position || 'y' in position)) {
      // Handle x,y,w,h positioning - use grid positioning
      const pos = position as any;
      if (pos.w !== undefined) {
        baseStyle['grid-column'] = `span ${pos.w} / span ${pos.w}`;
      }
      if (pos.h !== undefined) {
        baseStyle['grid-row'] = `span ${pos.h} / span ${pos.h}`;
      }
      if (pos.x !== undefined) {
        baseStyle['grid-column-start'] = pos.x + 1; // CSS grid is 1-indexed
      }
      if (pos.y !== undefined) {
        baseStyle['grid-row-start'] = pos.y + 1; // CSS grid is 1-indexed
      }
    } else if (position && typeof position === 'object') {
      // Fallback to pixel-based absolute positioning
      const pos = position as any;
      baseStyle.position = 'absolute' as const;
      if (pos.top !== undefined) {
        baseStyle.top = typeof pos.top === 'number' ? `${pos.top}px` : pos.top;
      }
      if (pos.left !== undefined) {
        baseStyle.left = typeof pos.left === 'number' ? `${pos.left}px` : pos.left;
      }
      if (pos.right !== undefined) {
        baseStyle.right = typeof pos.right === 'number' ? `${pos.right}px` : pos.right;
      }
      if (pos.bottom !== undefined) {
        baseStyle.bottom = typeof pos.bottom === 'number' ? `${pos.bottom}px` : pos.bottom;
      }
      if (pos.width !== undefined) {
        // Only set from position if root width not provided
        if (baseStyle.width === undefined) {
          baseStyle.width = toPx(pos.width);
        }
      }
      if (pos.height !== undefined) {
        // Only set from position if root height not provided
        if (baseStyle.height === undefined) {
          baseStyle.height = toPx(pos.height);
        }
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
      } else if ((alignment as any).direction !== undefined) {
        baseStyle.flexDirection = (alignment as any).direction;
      }
      if (alignment.gap !== undefined) {
        baseStyle.gap = alignment.gap;
      }
      if ((alignment as any).alignItems !== undefined) {
        baseStyle.alignItems = (alignment as any).alignItems;
      } else if (alignment.vertical !== undefined) {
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
      } else if (alignment.horizontal !== undefined) {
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
      if (alignment.wrap !== undefined) {
        baseStyle.flexWrap = alignment.wrap ? 'wrap' : 'nowrap';
      }
    }
    
    // Apply custom styles if provided (highest priority)
    if (merged.styles) {
      Object.assign(baseStyle, merged.styles);
    }
    
    // If navigation is in header and no explicit height is set, set height to 100%
    if (!baseStyle.height && (!position || typeof position === 'string' || !('height' in position))) {
      baseStyle.height = '100%';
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
          baseStyle.borderRadius = typeof merged.border.radius === 'number' 
            ? `${merged.border.radius}px` 
            : merged.border.radius;
        }
      }
    }
    
    // Apply padding from merged config (already has priority applied)
    if (merged.padding !== undefined) {
      baseStyle.padding = typeof merged.padding === 'number' 
        ? `${merged.padding}px` 
        : merged.padding;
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
    const buttonStyle = dashboard.value?.navigation?.buttonStyle;
    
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
    const buttonStyle = childConfig?.buttonStyle || dashboard.value?.navigation?.buttonStyle;
    
    if (!buttonStyle) return {};
    
    const style: any = {};
    
    // Apply transparent background if specified
    if (buttonStyle.backgroundColor === 'transparent' || buttonStyle.backgroundColor === '') {
      style.backgroundColor = 'transparent';
    }
    
    // Apply border styles if specified
    if (buttonStyle.border) style.border = buttonStyle.border;
    if (buttonStyle.borderBottom) style.borderBottom = buttonStyle.borderBottom;
    if (buttonStyle.borderImage) style.borderImage = buttonStyle.borderImage;
    
    if (isActive) {
      if (buttonStyle.activeColor && buttonStyle.backgroundColor !== 'transparent') style.backgroundColor = buttonStyle.activeColor;
      if (buttonStyle.activeTextColor) style.color = buttonStyle.activeTextColor;
      if (buttonStyle.activeBorderColor) style.borderColor = buttonStyle.activeBorderColor;
      if (buttonStyle.activeBoxShadow) style.boxShadow = buttonStyle.activeBoxShadow;
    } else {
      if (buttonStyle.color && buttonStyle.backgroundColor !== 'transparent') style.backgroundColor = buttonStyle.color;
      if (buttonStyle.textColor) style.color = buttonStyle.textColor;
      if (buttonStyle.borderColor) style.borderColor = buttonStyle.borderColor;
      if (buttonStyle.boxShadow) style.boxShadow = buttonStyle.boxShadow;
    }
    
    if (buttonStyle.padding) style.padding = buttonStyle.padding;
    if (buttonStyle.fontSize) style.fontSize = buttonStyle.fontSize;
    if (buttonStyle.fontWeight) style.fontWeight = buttonStyle.fontWeight;
    if (buttonStyle.borderRadius) style.borderRadius = buttonStyle.borderRadius;
    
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
      if (button.style.borderRadius) style.borderRadius = button.style.borderRadius;
      if (button.style.padding) style.padding = button.style.padding;
      if (button.style.fontSize) style.fontSize = button.style.fontSize;
      if (button.style.fontWeight) style.fontWeight = button.style.fontWeight;
    }
    
    // Apply global button style as fallback
    if (buttonStyle) {
      if (!style.backgroundColor && buttonStyle.color) style.backgroundColor = buttonStyle.color;
      if (!style.color && buttonStyle.textColor) style.color = buttonStyle.textColor;
      // Note: buttonStyle.border is not a standard property, skip it
      if (!style.borderColor && buttonStyle.borderColor) style.borderColor = buttonStyle.borderColor;
      if (!style.borderRadius && buttonStyle.borderRadius) style.borderRadius = buttonStyle.borderRadius;
      if (!style.padding && buttonStyle.padding) style.padding = buttonStyle.padding;
      if (!style.fontSize && buttonStyle.fontSize) style.fontSize = buttonStyle.fontSize;
      if (!style.fontWeight && buttonStyle.fontWeight) style.fontWeight = buttonStyle.fontWeight;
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
   * @returns CSS style object for tabs
   */
  const getTabStyle = () => {
    const tabStyle = dashboard.value?.navigation?.tabStyle;
    
    if (!tabStyle) return { width: '100%', background: 'rgba(255, 255, 255, 0.1)', borderRadius: '8px', padding: '8px' };
    
    const style: any = { width: '100%' };
    
    if (tabStyle.color) style.background = tabStyle.color;
    if (tabStyle.borderRadius) style.borderRadius = tabStyle.borderRadius;
    if (tabStyle.padding) style.padding = tabStyle.padding;
    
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
    if (isActive && buttonStyle.activeBackgroundColor !== undefined) {
      styles.push(`background: ${buttonStyle.activeBackgroundColor}`);
    } else if (buttonStyle.backgroundColor !== undefined) {
      styles.push(`background: ${buttonStyle.backgroundColor}`);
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
      styles.push(`padding: ${buttonStyle.padding}`);
    }
    
    // Font size
    if (buttonStyle.fontSize !== undefined) {
      styles.push(`font-size: ${buttonStyle.fontSize}`);
    }
    
    // Font weight
    if (buttonStyle.fontWeight !== undefined) {
      styles.push(`font-weight: ${buttonStyle.fontWeight}`);
    }
    
    // Border radius
    if (buttonStyle.borderRadius !== undefined) {
      styles.push(`border-radius: ${buttonStyle.borderRadius}`);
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
      styles.push(`gap: ${alignment.gap}`);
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
    
    if (navConfig?.customContent) {
      // If customContent is provided, use it directly but inject page data
      let content = navConfig.customContent;
      
      // Replace placeholders with actual page data
      if (dashboard.value?.pages) {
        dashboard.value.pages.forEach((page) => {
          const isActive = currentPageId.value === page.id;
          const activeClass = isActive ? 'active' : '';
          const styleString = getCustomButtonStyleString(buttonStyle, isActive);
          const buttonHtml = `
            <button 
              class="nav-custom-btn ${activeClass}" 
              data-page-id="${page.id}"
              ${styleString ? `style="${styleString}"` : ''}
            >
              ${page.title}
            </button>
          `;
          // Replace {{page}} or similar placeholders if they exist
          content = content.replace(/\{\{page\}\}/g, buttonHtml);
        });
        
        // If no placeholder was found, generate default buttons
        if (!content.includes('data-page-id')) {
          const buttons = dashboard.value.pages.map((page) => {
            const isActive = currentPageId.value === page.id;
            const styleString = getCustomButtonStyleString(buttonStyle, isActive);
            return `
              <button 
                class="nav-custom-btn ${isActive ? 'active' : ''}" 
                data-page-id="${page.id}"
                ${styleString ? `style="${styleString}"` : ''}
              >
                ${page.title}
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
        const isActive = currentPageId.value === page.id;
        const styleString = getCustomButtonStyleString(buttonStyle, isActive);
        return `
          <button 
            class="nav-custom-btn ${isActive ? 'active' : ''}" 
            data-page-id="${page.id}"
            ${styleString ? `style="${styleString}"` : ''}
          >
            ${page.title}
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

