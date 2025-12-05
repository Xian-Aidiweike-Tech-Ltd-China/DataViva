/**
 * Absolute Layout Manager
 * 
 * Provides absolute positioning calculation services.
 * Pure service layer - no DOM manipulation.
 */

import type { AbsoluteLayoutConfig, LayoutCalculationResult } from '../types/layout-types';
import { calculateAbsoluteLayoutStyles } from '../utils/layout-calculator';

export class AbsoluteLayoutManager {
  /**
   * Calculate absolute layout styles
   */
  calculateLayout(config: AbsoluteLayoutConfig): LayoutCalculationResult {
    const styles = calculateAbsoluteLayoutStyles(config);
    
    return {
      styles,
      metadata: {
        layoutType: 'absolute',
        calculatedAt: Date.now()
      }
    };
  }
  
  /**
   * Validate absolute layout config
   */
  validateConfig(config: AbsoluteLayoutConfig): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (config.position && ![
      'relative', 'absolute', 'fixed', 'sticky'
    ].includes(config.position)) {
      errors.push('Invalid position value');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }
}



