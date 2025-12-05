/**
 * Position Format Converter
 * 
 * Converts between different position formats:
 * - UnifiedPosition (grid-based and pixel-based)
 * - Legacy x,y,w,h format
 * - CSS style objects
 */

import type { UnifiedPosition } from '@/types/dashboard';
import type { PositionConversionOptions } from '../types/layout-types';

/**
 * Convert UnifiedPosition to CSS style object
 */
export function convertUnifiedPositionToStyles(
  position: UnifiedPosition,
  _options?: PositionConversionOptions
): Record<string, any> {
  const styles: Record<string, any> = {};
  
  // Handle grid-based positioning (preferred)
  if (position.gridColumn || position.gridRow) {
    if (position.gridColumn) {
      if (position.gridColumn.start) {
        styles.gridColumnStart = position.gridColumn.start;
      }
      if (position.gridColumn.end) {
        styles.gridColumnEnd = position.gridColumn.end;
      }
      if (position.gridColumn.span) {
        styles.gridColumn = `span ${position.gridColumn.span}`;
      }
    }
    
    if (position.gridRow) {
      if (position.gridRow.start) {
        styles.gridRowStart = position.gridRow.start;
      }
      if (position.gridRow.end) {
        styles.gridRowEnd = position.gridRow.end;
      }
      if (position.gridRow.span) {
        styles.gridRow = `span ${position.gridRow.span}`;
      }
    }
  } else {
    // Handle pixel-based positioning (fallback)
    const posAny = position as any;
    if (posAny.top !== undefined || posAny.left !== undefined || 
        posAny.right !== undefined || posAny.bottom !== undefined) {
      styles.position = 'absolute';
      
      if (posAny.top !== undefined) {
        styles.top = typeof posAny.top === 'number' 
          ? `${posAny.top}px` 
          : posAny.top;
      }
      if (posAny.left !== undefined) {
        styles.left = typeof posAny.left === 'number' 
          ? `${posAny.left}px` 
          : posAny.left;
      }
      if (posAny.right !== undefined) {
        styles.right = typeof posAny.right === 'number' 
          ? `${posAny.right}px` 
          : posAny.right;
      }
      if (posAny.bottom !== undefined) {
        styles.bottom = typeof posAny.bottom === 'number' 
          ? `${posAny.bottom}px` 
          : posAny.bottom;
      }
    }
    if (position.width !== undefined) {
      styles.width = typeof position.width === 'number' 
        ? `${position.width}px` 
        : position.width;
    }
    if (position.height !== undefined) {
      styles.height = typeof position.height === 'number' 
        ? `${position.height}px` 
        : position.height;
    }
  }
  
  // Handle z-index
  if (position.zIndex !== undefined) {
    styles.zIndex = position.zIndex;
  }
  
  return styles;
}

/**
 * Convert legacy x,y,w,h format to UnifiedPosition
 */
export function convertLegacyPositionToUnified(
  x: number,
  y: number,
  w: number,
  h: number,
  _gridColumns?: number
): UnifiedPosition {
  
  return {
    gridColumn: {
      start: x + 1, // CSS grid is 1-indexed
      end: x + w + 1,
      span: w
    },
    gridRow: {
      start: y + 1, // CSS grid is 1-indexed
      end: y + h + 1,
      span: h
    }
  };
}

/**
 * Convert UnifiedPosition to legacy x,y,w,h format
 */
export function convertUnifiedToLegacyPosition(
  position: UnifiedPosition
): { x: number; y: number; w: number; h: number } | null {
  if (position.gridColumn && position.gridRow) {
    const x = (position.gridColumn.start || 1) - 1; // Convert to 0-indexed
    const y = (position.gridRow.start || 1) - 1;
    const w = position.gridColumn.span || 
              ((position.gridColumn.end || 0) - (position.gridColumn.start || 1));
    const h = position.gridRow.span || 
              ((position.gridRow.end || 0) - (position.gridRow.start || 1));
    
    return { x, y, w, h };
  }
  
  return null;
}

/**
 * Convert CSS style object to UnifiedPosition
 */
export function convertStylesToUnifiedPosition(
  styles: Record<string, any>
): Partial<UnifiedPosition> {
  const position: Partial<UnifiedPosition> = {};
  
  // Check for grid positioning
  if (styles.gridColumnStart || styles.gridColumnEnd || styles.gridColumn) {
    position.gridColumn = {};
    if (styles.gridColumnStart) {
      position.gridColumn.start = styles.gridColumnStart;
    }
    if (styles.gridColumnEnd) {
      position.gridColumn.end = styles.gridColumnEnd;
    }
    if (styles.gridColumn && typeof styles.gridColumn === 'string') {
      const spanMatch = styles.gridColumn.match(/span\s+(\d+)/);
      if (spanMatch) {
        position.gridColumn.span = parseInt(spanMatch[1], 10);
      }
    }
  }
  
  if (styles.gridRowStart || styles.gridRowEnd || styles.gridRow) {
    position.gridRow = {};
    if (styles.gridRowStart) {
      position.gridRow.start = styles.gridRowStart;
    }
    if (styles.gridRowEnd) {
      position.gridRow.end = styles.gridRowEnd;
    }
    if (styles.gridRow && typeof styles.gridRow === 'string') {
      const spanMatch = styles.gridRow.match(/span\s+(\d+)/);
      if (spanMatch) {
        position.gridRow.span = parseInt(spanMatch[1], 10);
      }
    }
  }
  
  // Check for pixel positioning
  if (styles.position === 'absolute' || styles.position === 'fixed') {
    if (styles.top !== undefined) {
      position.top = styles.top;
    }
    if (styles.left !== undefined) {
      position.left = styles.left;
    }
    if (styles.right !== undefined) {
      position.right = styles.right;
    }
    if (styles.bottom !== undefined) {
      (position as any).bottom = styles.bottom;
    }
    if (styles.width !== undefined) {
      position.width = styles.width;
    }
    if (styles.height !== undefined) {
      position.height = styles.height;
    }
  }
  
  if (styles.zIndex !== undefined) {
    position.zIndex = styles.zIndex;
  }
  
  return position;
}

