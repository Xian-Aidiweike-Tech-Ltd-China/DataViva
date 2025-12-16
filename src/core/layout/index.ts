/**
 * Layout System
 * 
 * Core layout management services for the DataViva platform.
 * 
 * This module provides:
 * - Layout calculation services (no DOM manipulation)
 * - Position format conversion
 * - Responsive layout handling
 * - Layout validation
 * 
 * Usage:
 * ```typescript
 * import { layoutManager } from '@/core/layout';
 * 
 * // Calculate grid layout
 * const result = layoutManager.calculateGridLayout({
 *   type: 'grid',
 *   columns: 12,
 *   gap: 8
 * });
 * 
 * // Convert position
 * const styles = layoutManager.convertPosition({
 *   gridColumn: { start: 1, span: 3 },
 *   gridRow: { start: 1, span: 2 }
 * });
 * ```
 */

export { LayoutManager, layoutManager } from './LayoutManager';
export { GridLayoutManager } from './managers/GridLayoutManager';
export { calculateGridBackgroundStyles, calculateGridNetStyles } from './utils/layout-calculator';
export { FlexLayoutManager } from './managers/FlexLayoutManager';
export { AbsoluteLayoutManager } from './managers/AbsoluteLayoutManager';

export * from './types/layout-types';
export * from './utils/position-converter';
export * from './utils/responsive-handler';
export * from './utils/layout-calculator';



