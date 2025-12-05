/**
 * Responsive Layout Handler
 * 
 * Handles responsive breakpoints and layout adjustments
 */

import type { ResponsiveBreakpoints, LayoutAdjustment } from '../types/layout-types';

/**
 * Default breakpoints
 */
export const DEFAULT_BREAKPOINTS: Required<ResponsiveBreakpoints> = {
  xs: 0,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  xxl: 1536
};

/**
 * Get current breakpoint based on window width
 */
export function getCurrentBreakpoint(
  width: number,
  breakpoints: ResponsiveBreakpoints = DEFAULT_BREAKPOINTS
): string {
  const bp = { ...DEFAULT_BREAKPOINTS, ...breakpoints };
  
  if (width >= bp.xxl) return 'xxl';
  if (width >= bp.xl) return 'xl';
  if (width >= bp.lg) return 'lg';
  if (width >= bp.md) return 'md';
  if (width >= bp.sm) return 'sm';
  return 'xs';
}

/**
 * Check if current width matches breakpoint
 */
export function matchesBreakpoint(
  width: number,
  breakpoint: string,
  breakpoints: ResponsiveBreakpoints = DEFAULT_BREAKPOINTS
): boolean {
  const current = getCurrentBreakpoint(width, breakpoints);
  return current === breakpoint;
}

/**
 * Check if width is above breakpoint
 */
export function isAboveBreakpoint(
  width: number,
  breakpoint: string,
  breakpoints: ResponsiveBreakpoints = DEFAULT_BREAKPOINTS
): boolean {
  const breakpointOrder = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'];
  const currentIndex = breakpointOrder.indexOf(getCurrentBreakpoint(width, breakpoints));
  const targetIndex = breakpointOrder.indexOf(breakpoint);
  
  return currentIndex > targetIndex;
}

/**
 * Check if width is below breakpoint
 */
export function isBelowBreakpoint(
  width: number,
  breakpoint: string,
  breakpoints: ResponsiveBreakpoints = DEFAULT_BREAKPOINTS
): boolean {
  const breakpointOrder = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'];
  const currentIndex = breakpointOrder.indexOf(getCurrentBreakpoint(width, breakpoints));
  const targetIndex = breakpointOrder.indexOf(breakpoint);
  
  return currentIndex < targetIndex;
}

/**
 * Calculate responsive layout adjustments
 */
export function calculateResponsiveAdjustments(
  width: number,
  breakpoints: ResponsiveBreakpoints = DEFAULT_BREAKPOINTS
): LayoutAdjustment {
  const currentBreakpoint = getCurrentBreakpoint(width, breakpoints);
  
  return {
    styles: {},
    breakpoint: currentBreakpoint,
    adjustments: []
  };
}

/**
 * Get responsive grid columns based on breakpoint
 */
export function getResponsiveGridColumns(
  breakpoint: string,
  defaultColumns: number = 12
): number {
  const breakpointColumns: Record<string, number> = {
    xs: 4,
    sm: 6,
    md: 8,
    lg: 12,
    xl: 12,
    xxl: 12
  };
  
  return breakpointColumns[breakpoint] || defaultColumns;
}

