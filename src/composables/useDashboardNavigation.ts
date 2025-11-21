import type { ComputedRef } from 'vue';
import type { DashboardConfig, NavigationConfig } from '@/types/dashboard';
import { useDashboardStyles } from './useDashboardStyles';
import { navigationDefaults } from '@/config/defaults/navigation-defaults';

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
 * @returns Navigation-related style functions
 */
export function useDashboardNavigation(dashboard: ComputedRef<DashboardConfig | null>) {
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
        baseStyle.width = typeof pos.width === 'number' ? `${pos.width}px` : pos.width;
      }
      if (pos.height !== undefined) {
        baseStyle.height = typeof pos.height === 'number' ? `${pos.height}px` : pos.height;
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
    
    // Apply border from merged config (already has priority applied)
    if (merged.border) {
      if (typeof merged.border === 'string') {
        baseStyle.border = merged.border;
      } else {
        if (merged.border.width !== undefined && merged.border.color !== undefined) {
          baseStyle.border = `${merged.border.width} solid ${merged.border.color}`;
        } else if (merged.border.width !== undefined) {
          baseStyle.borderWidth = merged.border.width;
        } else if (merged.border.color !== undefined) {
          baseStyle.borderColor = merged.border.color;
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

  return {
    getMergedConfig,
    getNavigationStyle,
  };
}

