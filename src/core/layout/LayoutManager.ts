/**
 * Layout Manager
 * 
 * Core layout management service for the DataViva platform.
 * Provides unified interface for all layout types.
 * 
 * This is a pure service layer - no DOM manipulation, only calculations.
 */

import type { 
  LayoutConfig, 
  GridLayoutConfig,
  FlexLayoutConfig,
  AbsoluteLayoutConfig,
  LayoutCalculationResult,
  LayoutValidationResult,
  LayoutAdjustment,
  ResponsiveBreakpoints
} from './types/layout-types';
import type { UnifiedPosition } from '@/types/dashboard';
import { GridLayoutManager } from './managers/GridLayoutManager';
import { FlexLayoutManager } from './managers/FlexLayoutManager';
import { AbsoluteLayoutManager } from './managers/AbsoluteLayoutManager';
import { convertUnifiedPositionToStyles } from './utils/position-converter';
import { 
  getCurrentBreakpoint, 
  calculateResponsiveAdjustments,
  getResponsiveGridColumns
} from './utils/responsive-handler';
import { calculateLayoutStyles } from './utils/layout-calculator';

export class LayoutManager {
  private static instance: LayoutManager;
  
  private gridManager: GridLayoutManager;
  private flexManager: FlexLayoutManager;
  private absoluteManager: AbsoluteLayoutManager;
  
  private constructor() {
    this.gridManager = new GridLayoutManager();
    this.flexManager = new FlexLayoutManager();
    this.absoluteManager = new AbsoluteLayoutManager();
  }
  
  /**
   * Get singleton instance
   */
  static getInstance(): LayoutManager {
    if (!this.instance) {
      this.instance = new LayoutManager();
    }
    return this.instance;
  }
  
  /**
   * Calculate layout styles based on config type
   */
  calculateLayout(config: LayoutConfig): LayoutCalculationResult {
    return calculateLayoutStyles(config);
  }
  
  /**
   * Calculate grid layout styles
   */
  calculateGridLayout(config: GridLayoutConfig): LayoutCalculationResult {
    return this.gridManager.calculateLayout(config);
  }
  
  /**
   * Calculate flex layout styles
   */
  calculateFlexLayout(config: FlexLayoutConfig): LayoutCalculationResult {
    return this.flexManager.calculateLayout(config);
  }
  
  /**
   * Calculate absolute layout styles
   */
  calculateAbsoluteLayout(config: AbsoluteLayoutConfig): LayoutCalculationResult {
    return this.absoluteManager.calculateLayout(config);
  }
  
  /**
   * Convert UnifiedPosition to CSS style object
   */
  convertPosition(
    position: UnifiedPosition,
    options?: {
      gridColumns?: number;
      gridRows?: number;
      preferGrid?: boolean;
    }
  ): Record<string, any> {
    return convertUnifiedPositionToStyles(position, options);
  }
  
  /**
   * Calculate grid item styles from position
   */
  calculateGridItemStyles(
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
    return this.gridManager.calculateItemStyles(position, gridColumns);
  }
  
  /**
   * Calculate responsive layout adjustments
   */
  calculateResponsiveLayout(
    containerWidth: number,
    _config: LayoutConfig,
    breakpoints?: ResponsiveBreakpoints
  ): LayoutAdjustment {
    return calculateResponsiveAdjustments(containerWidth, breakpoints);
  }
  
  /**
   * Get current breakpoint
   */
  getCurrentBreakpoint(
    width: number,
    breakpoints?: ResponsiveBreakpoints
  ): string {
    return getCurrentBreakpoint(width, breakpoints);
  }
  
  /**
   * Get responsive grid columns
   */
  getResponsiveGridColumns(
    breakpoint: string,
    defaultColumns: number = 12
  ): number {
    return getResponsiveGridColumns(breakpoint, defaultColumns);
  }
  
  /**
   * Validate layout configuration
   */
  validateLayoutConfig(config: LayoutConfig): LayoutValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    switch (config.type) {
      case 'grid':
        const gridValidation = this.gridManager.validateConfig(config);
        errors.push(...gridValidation.errors);
        break;
      case 'flex':
        const flexValidation = this.flexManager.validateConfig(config);
        errors.push(...flexValidation.errors);
        break;
      case 'absolute':
        const absoluteValidation = this.absoluteManager.validateConfig(config);
        errors.push(...absoluteValidation.errors);
        break;
      default:
        warnings.push(`Unknown layout type: ${(config as any).type}`);
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }
  
  /**
   * Handle container resize (calculate new layout)
   */
  handleResize(
    containerWidth: number,
    _containerHeight: number,
    config: LayoutConfig,
    breakpoints?: ResponsiveBreakpoints
  ): LayoutAdjustment {
    return this.calculateResponsiveLayout(containerWidth, config, breakpoints);
  }
}

// Export singleton instance
export const layoutManager = LayoutManager.getInstance();

