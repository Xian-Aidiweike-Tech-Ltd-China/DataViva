/**
 * Layout Calculator
 * 
 * Pure calculation functions for layout computations.
 * No DOM manipulation, only mathematical calculations.
 */

import type { 
  GridLayoutConfig, 
  FlexLayoutConfig, 
  AbsoluteLayoutConfig,
  LayoutCalculationResult 
} from '../types/layout-types';

/**
 * Parse padding value into individual sides
 * Supports: number, "16px", "16px 8px", "16px 8px 12px 10px"
 */
function parsePadding(padding?: string | number): { top: number; right: number; bottom: number; left: number } {
  const defaultPadding = { top: 0, right: 0, bottom: 0, left: 0 };
  
  if (padding === undefined) {
    return defaultPadding;
  }
  
  if (typeof padding === 'number') {
    return { top: padding, right: padding, bottom: padding, left: padding };
  }
  
  // Parse string padding (handles "16px", "16px 8px", "16px 8px 12px 10px")
  const parseValue = (val: string): number => {
    const parsed = parseFloat(val.replace('px', '').replace('rem', '').replace('em', '').trim());
    return isNaN(parsed) ? 0 : parsed;
  };
  
  const parts = padding.trim().split(/\s+/);
  
  if (parts.length === 1) {
    // Single value: applies to all sides
    const value = parseValue(parts[0]);
    return { top: value, right: value, bottom: value, left: value };
  } else if (parts.length === 2) {
    // Two values: top/bottom, left/right
    const topBottom = parseValue(parts[0]);
    const leftRight = parseValue(parts[1]);
    return { top: topBottom, right: leftRight, bottom: topBottom, left: leftRight };
  } else if (parts.length === 4) {
    // Four values: top, right, bottom, left
    return {
      top: parseValue(parts[0]),
      right: parseValue(parts[1]),
      bottom: parseValue(parts[2]),
      left: parseValue(parts[3])
    };
  }
  
  return defaultPadding;
}

/**
 * Calculate grid net div styles for debugging (showGrid)
 * 
 * Returns styles for a div that displays grid lines.
 * The div should be positioned inside the grid container with:
 * - z-index: lowest (most bottom layer)
 * - width: container width - padding-left - padding-right
 * - height: container height - padding-top - padding-bottom
 * - position: absolute, offset by padding values
 * 
 * Edge lines (top, bottom, left, right) use padding values
 * Middle lines use gap values
 * 
 * @param columns - Number of grid columns
 * @param rows - Number of grid rows
 * @param gap - Gap value (number in px or string)
 * @param padding - Padding value (number in px or string, supports CSS shorthand)
 * @param gridColor - Color for grid lines
 * @returns Styles for grid net div
 */
export function calculateGridNetStyles(
  columns: number,
  rows: number,
  gap: number | string,
  padding?: string | number,
  gridColor: string = 'rgba(100, 140, 255, 0.15)'
): Record<string, any> {
  // Extract numeric gap value
  const gapValue = typeof gap === 'number' 
    ? gap 
    : (typeof gap === 'string' ? parseFloat(gap.replace('px', '').replace('rem', '').replace('em', '')) || 0 : 0);
  
  // Parse padding into individual sides
  const paddingSides = parsePadding(padding);
  const paddingTop = paddingSides.top;
  const paddingRight = paddingSides.right;
  const paddingBottom = paddingSides.bottom;
  const paddingLeft = paddingSides.left;
  
  // Calculate cell size within the grid net div
  // The grid net div is positioned inside padding, so we don't need to account for padding here
  // Cell size = (div width - gap * (num - 1)) / num
  const columnCellWidth = `calc((100% - ${gapValue * (columns - 1)}px) / ${columns})`;
  const rowCellHeight = `calc((100% - ${gapValue * (rows - 1)}px) / ${rows})`;
  
  // Background pattern size for repeating pattern (cell + gap)
  const columnPatternSize = `calc(${columnCellWidth} + ${gapValue}px)`;
  const rowPatternSize = `calc(${rowCellHeight} + ${gapValue}px)`;
  
  // Use the recommended algorithm: calc(100% - gapValue) for transparent part
  // Horizontal gradient: creates vertical lines (between columns)
  // transparent width = calc(100% - gapValue) = columnCellWidth (cell width)
  // gridColor width = gapValue (gap between columns)
  // Since backgroundSize is columnPatternSize, gradient stops are relative to columnPatternSize
  // Pattern: transparent (cell) + gridColor (gap), repeating horizontally
  const horizontalGradient = `linear-gradient(to right, transparent 0px, transparent calc(100% - ${gapValue}px), ${gridColor} ${gapValue}px, ${gridColor} 100%)`;
  
  // Vertical gradient: creates horizontal lines (between rows)
  // transparent width = calc(100% - gapValue) = rowCellHeight (cell height)
  // gridColor width = gapValue (gap between rows)
  // Since backgroundSize is rowPatternSize, gradient stops are relative to rowPatternSize
  // Pattern: transparent (cell) + gridColor (gap), repeating vertically
  const verticalGradient = `linear-gradient(to bottom, transparent 0px, transparent calc(100% - ${gapValue}px), ${gridColor} ${gapValue}px, ${gridColor} 100%)`;
  
  // Calculate div size and position
  // Grid net div should cover the entire grid content area (excluding padding)
  // Height = grid container height - top padding - bottom padding
  // Width = grid container width - left padding - right padding
  const width = `calc(100% - ${paddingLeft}px - ${paddingRight}px)`;
  const height = `calc(100% - ${paddingTop}px - ${paddingBottom}px)`;
  
  const styles: Record<string, any> = {
    position: 'absolute',
    top: `${paddingTop}px`,
    left: `${paddingLeft}px`,
    width: width,
    height: height,
    zIndex: -1, // Lowest z-index, most bottom layer
    pointerEvents: 'none', // Don't interfere with interactions
    backgroundImage: `${horizontalGradient}, ${verticalGradient}`,
    backgroundSize: `${columnPatternSize} 100%, 100% ${rowPatternSize}`,
    backgroundPosition: '0 0',
    backgroundRepeat: 'repeat',
    backgroundAttachment: 'local', // Ensures background extends with content height and scrolls
  };
  
  return styles;
}

/**
 * Calculate grid background styles for debugging (showGrid)
 * 
 * @deprecated Use calculateGridNetStyles instead, which creates a separate div
 * @param columns - Number of grid columns
 * @param rows - Number of grid rows
 * @param gap - Gap value (number in px or string)
 * @param padding - Padding value (number in px or string)
 * @param gridColor - Color for grid lines
 * @returns Background styles for grid visualization
 */
export function calculateGridBackgroundStyles(
  columns: number,
  rows: number,
  gap: number | string,
  padding?: string | number, // Padding value to account for in background calculations
  gridColor: string = 'rgba(100, 140, 255, 0.15)'
): Record<string, any> {
  // Extract numeric gap value
  const gapValue = typeof gap === 'number' 
    ? gap 
    : (typeof gap === 'string' ? parseFloat(gap.replace('px', '').replace('rem', '').replace('em', '')) || 0 : 0);
  
  // Extract numeric padding value (use the same value for all sides if single value)
  let paddingValue = 0;
  if (padding !== undefined) {
    if (typeof padding === 'number') {
      paddingValue = padding;
    } else if (typeof padding === 'string') {
      // Parse padding value (handles "16px", "1rem", etc.)
      const parsed = parseFloat(padding.replace('px', '').replace('rem', '').replace('em', '').trim());
      paddingValue = isNaN(parsed) ? 0 : parsed;
    }
  }
  
  // Calculate cell size using the formula: (containerSize - padding * 2 - gap * (num - 1)) / num
  // This accounts for: left/top padding + (num-1) gaps between cells + right/bottom padding
  // CSS Grid gap only controls spacing between grid items, NOT between items and container edges
  // For columns: left padding + (columns-1) gaps + right padding
  // columnCellWidth = (100% - paddingLeft - paddingRight - gap * (columns - 1)) / columns
  // Since we use the same padding value for all sides, it's: (100% - padding * 2 - gap * (columns - 1)) / columns
  // Example: 3 columns = 2 gaps (between col1-col2 and col2-col3), NOT 4 gaps
  const columnCellWidth = paddingValue > 0
    ? `calc((100% - ${paddingValue * 2}px - ${gapValue * (columns - 1)}px) / ${columns})`
    : `calc((100% - ${gapValue * (columns - 1)}px) / ${columns})`;
  
  // For rows: top padding + (rows-1) gaps + bottom padding
  // rowCellHeight = (100% - paddingTop - paddingBottom - gap * (rows - 1)) / rows
  // Since we use the same padding value for all sides, it's: (100% - padding * 2 - gap * (rows - 1)) / rows
  // Example: 3 rows = 2 gaps (between row1-row2 and row2-row3), NOT 4 gaps
  const rowCellHeight = paddingValue > 0
    ? `calc((100% - ${paddingValue * 2}px - ${gapValue * (rows - 1)}px) / ${rows})`
    : `calc((100% - ${gapValue * (rows - 1)}px) / ${rows})`;
  
  // Background size should be (cell size + gap) to repeat correctly
  // The pattern repeats: cell + gap, so lines appear at cell boundaries
  const columnPatternSize = `calc(${columnCellWidth} + ${gapValue}px)`;
  // For rows: pattern size = cell + gap = rowCellHeight + gapValue
  // This creates a repeating pattern where each unit is (cell + gap)
  // The background will repeat this pattern to show grid lines at cell boundaries
  const rowPatternSize = `calc(${rowCellHeight} + ${gapValue}px)`;
  
  // Line thickness equals gap value
  const lineThickness = `${gapValue}px`;
  
  // For horizontal lines (columns): line from 0 to gapValue, transparent from gapValue to patternSize
  // Since backgroundSize is set to columnPatternSize, the gradient covers one pattern unit
  // Pixel values in gradient stops are relative to the backgroundSize
  const horizontalGradient = `linear-gradient(to right, ${gridColor} 0, ${gridColor} ${lineThickness}, transparent ${lineThickness}, transparent 100%)`;
  
  // For vertical lines (rows): calculate transparent height correctly
  // According to CSS Grid specification: gap only controls spacing between grid items
  // Cell height = (containerHeight - padding * 2 - gap * (rows - 1)) / rows
  // This accounts for: top padding + (rows-1) gaps between cells + bottom padding
  // Pattern size = cell + gap = rowCellHeight + gapValue
  // 
  // The gradient pattern repeats: gap (colored line) + cell (transparent)
  // Since backgroundSize is rowPatternSize, the gradient covers one pattern unit (cell + gap)
  //
  // In the gradient, we need:
  // - From 0 to gapValue: color (the gap/line)
  // - From gapValue to (gapValue + cell height): transparent (the cell)
  //
  // Since backgroundSize is rowPatternSize = cell + gap, the gradient stops are relative to this size.
  // The browser will scale pixel values correctly relative to the calculated backgroundSize
  const verticalGradient = `linear-gradient(to bottom, ${gridColor} 0, ${gridColor} ${lineThickness}, transparent ${lineThickness}, transparent 100%)`;
  
  // Lines at cell boundaries with thickness equal to gap
  // Background starts at 0,0 so first row is at the top
  // Background repeats to cover full height
  // For auto-height containers, the pattern repeats automatically
  // The rowPatternSize calculation ensures each pattern unit matches one row + gap
  const backgroundStyles: Record<string, any> = {
    backgroundImage: `${horizontalGradient}, ${verticalGradient}`,
    backgroundSize: `${columnPatternSize} 100%, 100% ${rowPatternSize}`,
    backgroundPosition: '0 0',
    backgroundRepeat: 'repeat',
    backgroundAttachment: 'local' // Ensures background extends with content height and scrolls
  };
  
  return backgroundStyles;
}

/**
 * Calculate grid layout styles
 */
export function calculateGridLayoutStyles(
  config: GridLayoutConfig
): Record<string, any> {
  const styles: Record<string, any> = {
    display: 'grid',
    gridTemplateColumns: `repeat(${config.columns}, 1fr)`
  };
  
  if (config.rows) {
    styles.gridTemplateRows = `repeat(${config.rows}, 1fr)`;
  }
  
  if (config.gap !== undefined) {
    styles.gap = typeof config.gap === 'number' 
      ? `${config.gap}px` 
      : config.gap;
  }
  
  if (config.autoFlow) {
    styles.gridAutoFlow = config.autoFlow;
  }
  
  if (config.padding !== undefined) {
    styles.padding = typeof config.padding === 'number' 
      ? `${config.padding}px` 
      : config.padding;
  }
  
  // Add grid background visualization if enabled
  if (config.showGrid && config.rows) {
    const backgroundStyles = calculateGridBackgroundStyles(
      config.columns,
      config.rows,
      config.gap || 0,
      config.padding,
      config.gridColor
    );
    Object.assign(styles, backgroundStyles);
  }
  
  return styles;
}

/**
 * Calculate flex layout styles
 * 
 * Note: Instead of using CSS `gap` property (which may not work in all browsers),
 * we use margin + padding approach:
 * - Container padding = gap / 2
 * - Each child margin = gap / 2
 * This ensures consistent spacing: padding (gap/2) + margin (gap/2) = gap
 */
export function calculateFlexLayoutStyles(
  config: FlexLayoutConfig
): Record<string, any> {
  const styles: Record<string, any> = {
    display: 'flex'
  };
  
  if (config.direction) {
    styles.flexDirection = config.direction;
  }
  
  if (config.justifyContent) {
    styles.justifyContent = config.justifyContent;
  }
  
  if (config.alignItems) {
    styles.alignItems = config.alignItems;
  }
  
  if (config.wrap) {
    styles.flexWrap = config.wrap;
  }
  
  // Add gap property to styles if configured (for CSS gap support in modern browsers)
  // Also use margin + padding as fallback for better browser compatibility
  if (config.gap !== undefined && config.gap !== null) {
    // Set gap property for modern browsers that support CSS gap
    const gapString = typeof config.gap === 'number' 
      ? `${config.gap}px`
      : String(config.gap);
    styles.gap = gapString;
    
    // Use margin + padding instead of gap for better browser compatibility
    // Note: Container padding should be automatically calculated from gap
    // If container already has padding, it should be preserved and gap padding added to it
    // This function only calculates gap-based padding, existing padding should be merged separately
    // Default padding is 0 - only apply padding when gap is explicitly configured
    // Calculate gap value (convert to number if string)
    const gapValue = typeof config.gap === 'number' 
      ? config.gap 
      : parseFloat(String(config.gap).replace('px', '').replace('rem', '').replace('em', '')) || 0;
    
    // Only apply padding if gap value is valid and greater than 0
    if (gapValue > 0) {
      const gapHalf = gapValue / 2;
      const gapHalfPx = `${gapHalf}px`;
      
      // Set container padding based on flex direction
      // These padding values will be merged with existing container padding
      if (config.direction === 'row') {
        styles.paddingLeft = gapHalfPx;
        styles.paddingRight = gapHalfPx;
      } else {
        // direction is 'column' (or undefined, but default is now 'row' so this is explicit column)
        styles.paddingTop = gapHalfPx;
        styles.paddingBottom = gapHalfPx;
      }
    } else {
      // Gap is 0 or invalid, set padding to 0
      if (config.direction === 'row') {
        styles.paddingLeft = '0';
        styles.paddingRight = '0';
      } else {
        styles.paddingTop = '0';
        styles.paddingBottom = '0';
      }
    }
    
    // Note: Child element margins should be set separately when rendering children
    // This function only returns container styles
    // Child margins will be applied in the plugin rendering code
  } else {
    // No gap configured, default padding is 0
    // Don't set padding properties - let CSS defaults handle it
  }
  
  return styles;
}

/**
 * Calculate absolute layout styles
 */
export function calculateAbsoluteLayoutStyles(
  config: AbsoluteLayoutConfig
): Record<string, any> {
  const styles: Record<string, any> = {
    position: config.position || 'relative'
  };
  
  return styles;
}

/**
 * Calculate layout styles based on config type
 */
export function calculateLayoutStyles(
  config: GridLayoutConfig | FlexLayoutConfig | AbsoluteLayoutConfig
): LayoutCalculationResult {
  let styles: Record<string, any>;
  
  switch (config.type) {
    case 'grid':
      styles = calculateGridLayoutStyles(config);
      break;
    case 'flex':
      styles = calculateFlexLayoutStyles(config);
      break;
    case 'absolute':
      styles = calculateAbsoluteLayoutStyles(config);
      break;
    default:
      styles = {};
  }
  
  return {
    styles,
    metadata: {
      layoutType: config.type,
      calculatedAt: Date.now()
    }
  };
}

/**
 * Calculate grid item styles from position
 */
export function calculateGridItemStyles(
  position: {
    gridColumn?: { start?: number; end?: number; span?: number };
    gridRow?: { start?: number; end?: number; span?: number };
    x?: number;
    y?: number;
    w?: number;
    h?: number;
  },
  _gridColumns: number = 12
): Record<string, any> {
  const styles: Record<string, any> = {};
  
  // Handle unified grid positioning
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
  } else if (position.x !== undefined || position.y !== undefined) {
    // Handle legacy x,y,w,h positioning
    const x = position.x || 0;
    const y = position.y || 0;
    const w = position.w || 1;
    const h = position.h || 1;
    
    styles.gridColumnStart = x + 1; // CSS grid is 1-indexed
    styles.gridColumnEnd = x + w + 1;
    styles.gridRowStart = y + 1; // CSS grid is 1-indexed
    styles.gridRowEnd = y + h + 1;
  }
  
  return styles;
}

