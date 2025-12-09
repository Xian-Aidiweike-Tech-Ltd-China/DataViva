# Unified Positioning System

The dashboard now uses a unified positioning system that supports both grid-based and pixel-based positioning for all dashboard elements.

## Overview

All dashboard elements (headers, navigation, plugins, backgrounds) now use the same positioning interface, providing consistency and flexibility across the entire dashboard.

## UnifiedPosition Interface

```typescript
export interface UnifiedPosition {
  // Grid-based positioning (preferred)
  gridColumn?: {
    start?: number;
    end?: number;
    span?: number;
  };
  gridRow?: {
    start?: number;
    end?: number;
    span?: number;
  };
  
  // Fallback pixel-based positioning
  top?: string | number;
  left?: string | number;
  right?: string | number;
  width?: string | number;
  height?: string | number;
  
  // Z-index for layering
  zIndex?: number;
}
```

## Usage Examples

### Grid-Based Positioning (Preferred)

```json
{
  "position": {
    "gridColumn": {
      "start": 1,
      "end": 4,
      "span": 3
    },
    "gridRow": {
      "start": 1,
      "end": 2,
      "span": 1
    },
    "zIndex": 10
  }
}
```

### Pixel-Based Positioning (Fallback)

```json
{
  "position": {
    "top": "10px",
    "left": "20px",
    "width": "300px",
    "height": "80px",
    "zIndex": 10
  }
}
```

### Mixed Positioning

```json
{
  "position": {
    "gridColumn": {
      "start": 1,
      "span": 2
    },
    "top": "10px",
    "zIndex": 10
  }
}
```

## Supported Elements

### 1. Global Header
- Uses `HeaderConfig.position: UnifiedPosition` for positioning (gridColumn, gridRow, top, left, etc.)
- Uses `HeaderConfig.width`, `HeaderConfig.height`, `HeaderConfig.zIndex` for size and layering (independent from position)
- Positioned in the top row of the dashboard grid
- Example: Spans columns 1-3, row 1
- **Note**: `width`, `height`, and `zIndex` should be set directly on `HeaderConfig`, not inside `position` object

### 2. Global Navigation
- Uses `PageNavigationConfig.position: UnifiedPosition`
- Positioned in the top row of the dashboard grid
- Example: Spans columns 4-6, row 1

### 3. Plugin Panels
- Uses `PluginPosition: UnifiedPosition`
- Positioned within the page grid
- Supports both grid and legacy x,y,w,h positioning

### 4. Page Layouts
- Grid layouts automatically support the unified positioning
- CSS Grid properties are applied based on the position configuration

## Benefits

1. **Consistency**: All elements use the same positioning interface
2. **Flexibility**: Supports both grid and pixel positioning
3. **Responsive**: Grid positioning adapts to layout changes
4. **Precise Control**: Exact column/row positioning
5. **Backward Compatible**: Legacy x,y,w,h still works
6. **Layering**: Z-index support for proper stacking

## Migration Guide

### From Legacy x,y,w,h to Grid Positioning

**Before:**
```json
{
  "position": {
    "x": 0,
    "y": 0,
    "w": 2,
    "h": 3
  }
}
```

**After:**
```json
{
  "position": {
    "gridColumn": {
      "start": 1,
      "end": 3,
      "span": 2
    },
    "gridRow": {
      "start": 1,
      "end": 4,
      "span": 3
    }
  }
}
```

### From Pixel Positioning to Grid Positioning

**Before:**
```json
{
  "position": {
    "top": "10px",
    "left": "20px",
    "width": "300px",
    "height": "80px"
  }
}
```

**After:**
```json
{
  "position": {
    "gridColumn": {
      "start": 1,
      "end": 4,
      "span": 3
    },
    "gridRow": {
      "start": 1,
      "end": 2,
      "span": 1
    }
  }
}
```

## Best Practices

1. **Use Grid Positioning**: Prefer grid-based positioning for better responsiveness
2. **Consistent Z-Index**: Use appropriate z-index values for layering
3. **Grid Boundaries**: Ensure elements fit within the defined grid
4. **Responsive Design**: Consider how elements will adapt to different screen sizes
5. **Fallback Support**: Always provide pixel-based fallbacks when needed

## Implementation Details

The unified positioning system is implemented through:

1. **`UnifiedPosition` Interface**: Defines the positioning structure
2. **`getUnifiedPositionStyle()` Function**: Converts position config to CSS styles
3. **GridLayout Component**: Handles plugin positioning within pages
4. **DashboardViewer Component**: Handles header and navigation positioning
5. **Backward Compatibility**: Legacy positioning still works

This system provides a consistent, flexible, and powerful way to position all dashboard elements while maintaining backward compatibility with existing configurations.
