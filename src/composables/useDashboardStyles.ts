import type { ComputedRef } from 'vue';
import type { DashboardConfig } from '@/types/dashboard';
import { layoutManager } from '@/core/layout';

/**
 * Composable for dashboard style calculation utilities
 * 
 * Provides helper functions for generating CSS styles from dashboard configuration,
 * including backgrounds, shadows, positioning, and layout styles.
 * 
 * @param _dashboard - Computed reference to the dashboard configuration (currently unused but kept for future use)
 * @returns Style calculation functions
 */
export function useDashboardStyles(_dashboard: ComputedRef<DashboardConfig | null>) {
  /**
   * Generate multi-layer background styles from configuration
   * 
   * Supports layered backgrounds: color (bottom), pattern, gradient, image (top)
   * 
   * SVG Support:
   * - background.image.url can be an SVG URL or data URI (data:image/svg+xml;base64,...)
   * - SVG images are handled the same way as regular images
   * 
   * @param background - Background configuration object
   * @returns CSS style object with background properties
   */
  const generateMultiLayerBackground = (background: any): Record<string, any> => {
    const styles: Record<string, any> = {};
    
    if (!background) return styles;
    
    // Ensure background extends into border area
    styles.backgroundOrigin = 'border-box';
    
    // Array to store multiple background layers (in order: color, pattern, gradient, image)
    const backgroundLayers: string[] = [];
    const backgroundSizes: string[] = [];
    const backgroundPositions: string[] = [];
    const backgroundRepeats: string[] = [];
    
    // 1. Solid color (bottom layer)
    if (background.color && (!background.type || background.type === 'solid')) {
      styles.backgroundColor = background.color;
    }
    
    // 2. Pattern (second layer)
    if (background.pattern) {
      const pattern = background.pattern;
      if (pattern.type === 'grid') {
        backgroundLayers.push(`linear-gradient(${pattern.color || 'rgba(255,255,255,0.1)'} 1px, transparent 1px), linear-gradient(90deg, ${pattern.color || 'rgba(255,255,255,0.1)'} 1px, transparent 1px)`);
        backgroundSizes.push(`${pattern.size || 30}px ${pattern.size || 30}px`);
        backgroundPositions.push('center');
        backgroundRepeats.push('repeat');
      } else if (pattern.type === 'dots') {
        backgroundLayers.push(`radial-gradient(circle, ${pattern.color || 'rgba(255,255,255,0.1)'} 1px, transparent 1px)`);
        backgroundSizes.push(`${pattern.size || 30}px ${pattern.size || 30}px`);
        backgroundPositions.push('center');
        backgroundRepeats.push('repeat');
      }
    }
    
    // 3. Gradient (third layer)
    if (background.gradient) {
      const gradient = background.gradient;
      const colors = gradient.colors.join(', ');
      if (gradient.type === 'linear') {
        const angle = gradient.angle || 0;
        backgroundLayers.push(`linear-gradient(${angle}deg, ${colors})`);
      } else {
        const position = gradient.position || 'center';
        backgroundLayers.push(`radial-gradient(${position}, ${colors})`);
      }
      backgroundSizes.push('100% 100%');
      backgroundPositions.push('center');
      backgroundRepeats.push('no-repeat');
    }
    
    // 4. Image (top layer)
    if (background.image && background.image.url) {
      backgroundLayers.push(`url(${background.image.url})`);
      backgroundSizes.push(background.image.size || '100% 100%');
      backgroundPositions.push(background.image.position || 'center');
      backgroundRepeats.push(background.image.repeat || 'no-repeat');
    }
    
    // Apply combined backgrounds
    if (backgroundLayers.length > 0) {
      styles.backgroundImage = backgroundLayers.join(', ');
      styles.backgroundSize = backgroundSizes.join(', ');
      styles.backgroundPosition = backgroundPositions.join(', ');
      styles.backgroundRepeat = backgroundRepeats.join(', ');
    }
    
    // Apply opacity if specified at top level
    if (background.opacity !== undefined) {
      styles.opacity = background.opacity;
    }
    
    return styles;
  };

  /**
   * Generate inner shadow CSS string from configuration
   * 
   * @param innerShadow - Inner shadow configuration object
   * @returns CSS box-shadow string
   */
  const generateInnerShadow = (innerShadow: any): string => {
    if (!innerShadow) return '';
    
    const shadows: string[] = [];
    
    // Generate inset shadows for each specified side
    if (innerShadow.top) {
      shadows.push(`inset 0 ${innerShadow.top.size || 10}px ${innerShadow.top.blur || 10}px -${innerShadow.top.spread || 0}px ${innerShadow.top.color || 'rgba(0, 0, 0, 0.3)'}`);
    }
    if (innerShadow.bottom) {
      shadows.push(`inset 0 -${innerShadow.bottom.size || 10}px ${innerShadow.bottom.blur || 10}px -${innerShadow.bottom.spread || 0}px ${innerShadow.bottom.color || 'rgba(0, 0, 0, 0.3)'}`);
    }
    if (innerShadow.left) {
      shadows.push(`inset ${innerShadow.left.size || 10}px 0 ${innerShadow.left.blur || 10}px -${innerShadow.left.spread || 0}px ${innerShadow.left.color || 'rgba(0, 0, 0, 0.3)'}`);
    }
    if (innerShadow.right) {
      shadows.push(`inset -${innerShadow.right.size || 10}px 0 ${innerShadow.right.blur || 10}px -${innerShadow.right.spread || 0}px ${innerShadow.right.color || 'rgba(0, 0, 0, 0.3)'}`);
    }
    
    return shadows.join(', ');
  };

  /**
   * Get unified position style from position configuration
   * 
   * Supports grid-based positioning (preferred) and absolute positioning (fallback)
   * Uses core layout service for position conversion.
   * 
   * @param position - Position configuration object
   * @param defaultZIndex - Default z-index value
   * @param gridColumns - Grid columns for grid-based positioning (default: 12)
   * @returns CSS style object with positioning properties
   */
  const getUnifiedPositionStyle = (position: any, defaultZIndex: number = 10, gridColumns: number = 12) => {
    const baseStyle: any = {
      'z-index': position?.zIndex || defaultZIndex,
      'pointer-events': 'auto' as const,
    };

    // Use core layout service to convert position
    if (position) {
      const positionStyles = layoutManager.convertPosition(position, {
        gridColumns
      });
      Object.assign(baseStyle, positionStyles);
    }

    return baseStyle;
  };

  /**
   * Convert string position keywords to absolute positioning styles
   * 
   * Supports keywords like 'top-left', 'center', 'bottom-right', etc.
   * 
   * @param positionStr - Position string (e.g., 'top-left', 'center')
   * @returns CSS style object with absolute positioning
   */
  const getStringPositionStyle = (positionStr: string): any => {
    const style: any = {
      position: 'absolute'
    };
    
    // Parse position string
    const parts = positionStr.split('-');
    const first = parts[0];
    const second = parts[1];
    
    let vertical: 'top' | 'bottom' | 'center' = 'center';
    let horizontal: 'left' | 'right' | 'center' = 'center';
    
    // Determine vertical position
    if (first === 'top') {
      vertical = 'top';
    } else if (first === 'bottom') {
      vertical = 'bottom';
    } else if (first === 'center' && !second) {
      vertical = 'center';
    } else if (first === 'left' || first === 'right') {
      // For 'left' or 'right' alone, center vertically
      // Also handle 'left-center' and 'right-center' explicitly
      if (second === 'center') {
        vertical = 'center';
      } else {
        vertical = 'center';
      }
    }
    
    // Determine horizontal position
    if (second === 'left') {
      horizontal = 'left';
    } else if (second === 'center') {
      horizontal = 'center';
    } else if (second === 'right') {
      horizontal = 'right';
    } else if (first === 'left') {
      horizontal = 'left';
    } else if (first === 'right') {
      horizontal = 'right';
    } else if (first === 'center' && !second) {
      horizontal = 'center';
    } else if (first === 'top' || first === 'bottom') {
      // For 'top' or 'bottom' alone, center horizontally
      horizontal = 'center';
    }
    
    // Apply vertical positioning
    if (vertical === 'top') {
      style.top = '0';
    } else if (vertical === 'bottom') {
      style.bottom = '0';
    } else {
      // Center vertically
      style.top = '50%';
      // For left-center and right-center, we'll apply transformY(-50%) in the transforms section
    }
    
    // Apply horizontal positioning
    if ((first === 'left' && second === 'center')) {
      style.left = '0';
    } else if ((first === 'right' && second === 'center')) {
      style.right = '0';
    } else if (horizontal === 'left') {
      style.left = '0';
    } else if (horizontal === 'right') {
      style.right = '0';
    } else {
      style.left = '50%';
    }
    
    // Apply transform for centering
    const transforms: string[] = [];
    if (vertical === 'center') {
      // For left-center and right-center, we need to center vertically
      if ((first === 'left' && second === 'center') || 
          (first === 'right' && second === 'center')) {
        transforms.push('translateY(-50%)');
      } else if (first !== 'left' && first !== 'right') {
        // For other center positions, use standard centering
        transforms.push('translateY(-50%)');
      }
    }
    if (horizontal === 'center' && first !== 'left' && first !== 'right') {
      transforms.push('translateX(-50%)');
    }
    
    if (transforms.length > 0) {
      if (transforms.length === 2) {
        style.transform = 'translate(-50%, -50%)';
      } else {
        style.transform = transforms[0];
      }
    }
    
    return style;
  };

  return {
    generateMultiLayerBackground,
    generateInnerShadow,
    getUnifiedPositionStyle,
    getStringPositionStyle,
  };
}

