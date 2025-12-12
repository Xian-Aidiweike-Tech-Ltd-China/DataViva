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
 * Calculate grid background styles for debugging (showGrid)
 * 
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
  _padding?: string | number, // Currently unused, kept for API compatibility
  gridColor: string = 'rgba(100, 140, 255, 0.15)'
): Record<string, any> {
  // Extract numeric gap value
  const gapValue = typeof gap === 'number' 
    ? gap 
    : (typeof gap === 'string' ? parseFloat(gap.replace('px', '').replace('rem', '').replace('em', '')) || 0 : 0);
  
  // Calculate cell size using the formula: (containerSize - lineThickness * (num + 1)) / num
  // This accounts for: left/top line + (num-1) middle lines + right/bottom line = (num+1) lines
  // For columns: left line + (columns-1) middle lines + right line = (columns+1) lines
  // columnCellWidth = (100% - lineThickness * (columns + 1)) / columns
  const columnCellWidth = `calc((100% - ${gapValue * (columns + 1)}px) / ${columns})`;
  
  // For rows: top line + (rows-1) middle lines + bottom line = (rows+1) lines
  // rowCellHeight = (100% - lineThickness * (rows + 1)) / rows
  const rowCellHeight = `calc((100% - ${gapValue * (rows + 1)}px) / ${rows})`;
  
  // Background size should be (cell size + gap) to repeat correctly
  // The pattern repeats: cell + gap, so lines appear at cell boundaries
  const columnPatternSize = `calc(${columnCellWidth} + ${gapValue}px)`;
  // For rows: pattern size = cell + line = rowCellHeight + lineThickness
  // = (100% - lineThickness * (rows + 1)) / rows + lineThickness
  // = (100% - lineThickness * (rows + 1) + lineThickness * rows) / rows
  // = (100% - lineThickness) / rows
  const rowPatternSize = `calc(${rowCellHeight} + ${gapValue}px)`;
  
  // Line thickness equals gap value
  const lineThickness = `${gapValue}px`;
  
  // For horizontal lines (columns): line from 0 to gapValue, transparent from gapValue to patternSize
  // Since backgroundSize is set to columnPatternSize, the gradient covers one pattern unit
  // Pixel values in gradient stops are relative to the backgroundSize
  const horizontalGradient = `linear-gradient(to right, ${gridColor} 0, ${gridColor} ${lineThickness}, transparent ${lineThickness}, transparent 100%)`;
  
  // For vertical lines (rows): calculate transparent height correctly
  // According to the formula: cell height = (containerHeight - lineThickness * (rows + 1)) / rows
  // This accounts for: top line + (rows-1) middle lines + bottom line = (rows+1) lines
  // Pattern size = line + cell = lineThickness + cell height
  // 
  // Cell height = (100% - lineThickness * (rows + 1)) / rows
  // Pattern size (rowPatternSize) = cell + line = (100% - lineThickness * (rows + 1)) / rows + lineThickness
  // = (100% - lineThickness * (rows + 1) + lineThickness * rows) / rows
  // = (100% - lineThickness) / rows
  //
  // In the gradient, we need:
  // - From 0 to lineThickness: color (the line)
  // - From lineThickness to (lineThickness + cell height): transparent (the cell)
  //
  // Since backgroundSize is rowPatternSize, the gradient stops are relative to this size.
  // Line percentage = lineThickness / rowPatternSize = lineThickness / ((100% - lineThickness) / rows)
  // = lineThickness * rows / (100% - lineThickness)
  //
  // Cell end percentage = (lineThickness + cell height) / rowPatternSize
  // = (lineThickness + (100% - lineThickness * (rows + 1)) / rows) / ((100% - lineThickness) / rows)
  // = (lineThickness * rows + 100% - lineThickness * (rows + 1)) / (100% - lineThickness)
  // = (lineThickness * rows + 100% - lineThickness * rows - lineThickness) / (100% - lineThickness)
  // = (100% - lineThickness) / (100% - lineThickness)
  // = 100%
  //
  // So the gradient should be: color 0 to lineThickness, transparent lineThickness to 100%
  // But we need to calculate lineThickness as a percentage of rowPatternSize
  // Since CSS doesn't support calc() in gradient stops, we use pixel values
  // The browser should scale them correctly relative to the calculated backgroundSize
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

