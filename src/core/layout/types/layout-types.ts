/**
 * Layout System Type Definitions
 * 
 * Core layout types for the DataViva platform.
 * These types define the configuration interfaces for different layout systems.
 */

/**
 * Grid Layout Configuration
 */
export interface GridLayoutConfig {
  type: 'grid';
  columns: number;
  rows?: number;
  gap?: number | string;
  autoFlow?: 'row' | 'column';
  padding?: string | number;
  showGrid?: boolean;
  gridColor?: string;
}

/**
 * Flex Layout Configuration
 */
export interface FlexLayoutConfig {
  type: 'flex';
  direction?: 'row' | 'column';
  justifyContent?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly';
  alignItems?: 'flex-start' | 'center' | 'flex-end' | 'stretch' | 'baseline';
  gap?: number | string;
  wrap?: 'nowrap' | 'wrap' | 'wrap-reverse';
}

/**
 * Absolute Layout Configuration
 */
export interface AbsoluteLayoutConfig {
  type: 'absolute';
  position?: 'relative' | 'absolute' | 'fixed' | 'sticky';
}

/**
 * Layout Configuration Union Type
 */
export type LayoutConfig = GridLayoutConfig | FlexLayoutConfig | AbsoluteLayoutConfig;

/**
 * Layout Adjustment Result
 */
export interface LayoutAdjustment {
  styles: Record<string, any>;
  breakpoint: string;
  adjustments: Array<{
    elementId: string;
    changes: Record<string, any>;
  }>;
}

/**
 * Responsive Breakpoint Configuration
 */
export interface ResponsiveBreakpoints {
  xs?: number;
  sm?: number;
  md?: number;
  lg?: number;
  xl?: number;
  xxl?: number;
}

/**
 * Position Conversion Options
 */
export interface PositionConversionOptions {
  gridColumns?: number;
  gridRows?: number;
  preferGrid?: boolean;
}

/**
 * Layout Calculation Result
 */
export interface LayoutCalculationResult {
  styles: Record<string, any>;
  metadata?: {
    layoutType: string;
    calculatedAt: number;
    responsive?: boolean;
  };
}

/**
 * Layout Validation Result
 */
export interface LayoutValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

