/**
 * Flex Layout Manager
 * 
 * Provides flex layout calculation services.
 * Pure service layer - no DOM manipulation.
 */

import type { FlexLayoutConfig, LayoutCalculationResult } from '../types/layout-types';
import { calculateFlexLayoutStyles } from '../utils/layout-calculator';

export class FlexLayoutManager {
  /**
   * Calculate flex layout styles
   */
  calculateLayout(config: FlexLayoutConfig): LayoutCalculationResult {
    const styles = calculateFlexLayoutStyles(config);
    
    return {
      styles,
      metadata: {
        layoutType: 'flex',
        calculatedAt: Date.now()
      }
    };
  }
  
  /**
   * Validate flex layout config
   */
  validateConfig(config: FlexLayoutConfig): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (config.direction && !['row', 'column'].includes(config.direction)) {
      errors.push('Flex direction must be "row" or "column"');
    }
    
    if (config.justifyContent && ![
      'flex-start', 'center', 'flex-end', 'space-between', 
      'space-around', 'space-evenly'
    ].includes(config.justifyContent)) {
      errors.push('Invalid justifyContent value');
    }
    
    if (config.alignItems && ![
      'flex-start', 'center', 'flex-end', 'stretch', 'baseline'
    ].includes(config.alignItems)) {
      errors.push('Invalid alignItems value');
    }
    
    if (config.gap !== undefined && typeof config.gap === 'number' && config.gap < 0) {
      errors.push('Flex gap must be non-negative');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }
}



