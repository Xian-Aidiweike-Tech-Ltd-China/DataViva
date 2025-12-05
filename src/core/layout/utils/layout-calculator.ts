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
  padding?: string | number,
  gridColor: string = 'rgba(0, 150, 255, 0.3)'
): Record<string, any> {
  // Extract numeric gap value
  const gapValue = typeof gap === 'number' 
    ? gap 
    : (typeof gap === 'string' ? parseFloat(gap.replace('px', '').replace('rem', '').replace('em', '')) || 0 : 0);
  
  // Calculate cell size: (100% - (N-1) * gap) / N
  const columnCellWidth = `calc((100% - ${(columns - 1) * gapValue}px) / ${columns})`;
  const rowCellHeight = `calc((100% - ${(rows - 1) * gapValue}px) / ${rows})`;
  
  // Background size should be (cell size + gap) to repeat correctly
  // The pattern repeats: cell + gap, so lines appear at cell boundaries
  const columnPatternSize = `calc(${columnCellWidth} + ${gapValue}px)`;
  // For rows with auto height, use the calculated row height + gap
  // This ensures the pattern aligns with actual grid rows
  const rowPatternSize = `calc(${rowCellHeight} + ${gapValue}px)`;
  
  // Line thickness equals gap value
  const lineThickness = `${gapValue}px`;
  
  // Lines at cell boundaries with thickness equal to gap
  // Background starts at 0,0 so first row is at the top
  // Background repeats to cover full height
  // For auto-height containers, the pattern repeats automatically
  // The rowPatternSize calculation ensures each pattern unit matches one row + gap
  const backgroundStyles: Record<string, any> = {
    backgroundImage: `linear-gradient(to right, ${gridColor} ${lineThickness}, transparent ${lineThickness}),
                      linear-gradient(to bottom, ${gridColor} ${lineThickness}, transparent ${lineThickness})`,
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
  
  if (config.gap !== undefined) {
    styles.gap = typeof config.gap === 'number' 
      ? `${config.gap}px` 
      : config.gap;
  }
  
  if (config.wrap) {
    styles.flexWrap = config.wrap;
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

