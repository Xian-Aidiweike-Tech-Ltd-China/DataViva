/**
 * Grid Layout Manager
 * 
 * Provides grid layout calculation services.
 * Pure service layer - no DOM manipulation.
 */

import type { GridLayoutConfig, LayoutCalculationResult } from '../types/layout-types';
import { calculateGridLayoutStyles, calculateGridItemStyles } from '../utils/layout-calculator';

export class GridLayoutManager {
  /**
   * Calculate grid layout styles
   */
  calculateLayout(config: GridLayoutConfig): LayoutCalculationResult {
    const styles = calculateGridLayoutStyles(config);
    
    return {
      styles,
      metadata: {
        layoutType: 'grid',
        calculatedAt: Date.now()
      }
    };
  }
  
  /**
   * Calculate grid item styles from position
   */
  calculateItemStyles(
    position: {
      gridColumn?: { start?: number; end?: number; span?: number };
      gridRow?: { start?: number; end?: number; span?: number };
      x?: number;
      y?: number;
      w?: number;
      h?: number;
    },
    gridColumns: number = 12
  ): Record<string, any> {
    return calculateGridItemStyles(position, gridColumns);
  }
  
  /**
   * Validate grid layout config
   */
  validateConfig(config: GridLayoutConfig): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (config.columns < 1 || config.columns > 24) {
      errors.push('Grid columns must be between 1 and 24');
    }
    
    if (config.rows !== undefined && (config.rows < 1 || config.rows > 100)) {
      errors.push('Grid rows must be between 1 and 100');
    }
    
    if (config.gap !== undefined && typeof config.gap === 'number' && config.gap < 0) {
      errors.push('Grid gap must be non-negative');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }
}



