# Table Configuration Redesign Proposal

## Overview
This document proposes a redesign of table configuration properties in `demo-dashboard-split` to properly align with Naive UI DataTable props and improve consistency.

## Current State Analysis

### Theme.json Structure (commonStyles.table)
```json
{
  "table": {
    "striped": true,
    "compact": true,
    "headerStyle": {
      "color": "rgba(255, 255, 255, 0.9)",
      "backgroundColor": "rgba(45, 55, 72, 0.8)"
    },
    "rowStyle": {
      "color": "rgba(255, 255, 255, 0.9)"
    },
    "backgroundColor": "transparent",
    "hoverBackgroundColor": "rgba(255, 255, 255, 0.1)",
    "stripedBackgroundColor": "rgba(255, 255, 255, 0.05)",
    "scrollbarTrackColor": "rgba(255, 255, 255, 0.1)",
    "scrollbarThumbColor": "rgba(255, 255, 255, 0.3)",
    "scrollbarThumbHoverColor": "rgba(255, 255, 255, 0.5)"
  }
}
```

### Plugin-Level Configuration (overview.json)
```json
{
  "config": {
    "striped": true,
    "compact": true,
    "headerStyle": {
      "color": "#ffffff",
      "backgroundColor": "rgba(15, 23, 42, 0.8)",
      "fontWeight": "700",
      "letterSpacing": "0.8px",
      "borderBottom": "2px solid rgba(59, 130, 246, 0.3)"
    },
    "rowStyle": {
      "color": "rgba(255, 255, 255, 0.95)",
      "fontSize": "13px"
    },
    "backgroundColor": "transparent",
    "hoverBackgroundColor": "rgba(59, 130, 246, 0.15)",
    "stripedBackgroundColor": "rgba(255, 255, 255, 0.05)",
    "scrollbarTrackColor": "rgba(255, 255, 255, 0.1)",
    "scrollbarThumbColor": "rgba(59, 130, 246, 0.5)",
    "scrollbarThumbHoverColor": "rgba(59, 130, 246, 0.7)"
  }
}
```ts

## Issues with Current Structure

1. **Inconsistent Property Organization**: Properties are mixed between top-level and nested `styles` object
2. **Missing Naive UI Props**: Some Naive UI props are not exposed (e.g., `bordered`, `bottom-bordered`, `single-line`)
3. **`compact` vs `size`**: Uses `compact: true` instead of direct `size: "small"` (though mapping exists)
4. **Missing Properties**: Some useful Naive UI props are not available:
   - `bordered` / `bottom-bordered`
   - `single-line`
   - Column-level styling options

## Proposed Redesign

### Option 1: Align with Naive UI Props Structure (Recommended)

#### Theme.json Structure
```json
{
  "commonStyles": {
    "table": {
      "styles": {
        "bordered": false,
        "bottomBordered": false,
        "striped": true,
        "size": "small",
        "singleLine": true,
        "height": null,
        "maxHeight": null,
        "loading": false
      },
      "headerStyle": {
        "backgroundColor": "rgba(45, 55, 72, 0.8)",
        "color": "rgba(255, 255, 255, 0.9)",
        "fontSize": "14px",
        "fontWeight": "600",
        "padding": "12px 16px",
        "textAlign": "left",
        "letterSpacing": "0.5px",
        "borderBottom": "1px solid rgba(255, 255, 255, 0.1)",
        "borderImage": null
      },
      "rowStyle": {
        "color": "rgba(255, 255, 255, 0.9)",
        "fontSize": "13px",
        "backgroundColor": null
      },
      "colors": {
        "backgroundColor": "transparent",
        "stripedBackgroundColor": "rgba(255, 255, 255, 0.05)",
        "hoverBackgroundColor": "rgba(255, 255, 255, 0.1)"
      },
      "scrollbar": {
        "trackColor": "rgba(255, 255, 255, 0.1)",
        "thumbColor": "rgba(255, 255, 255, 0.3)",
        "thumbHoverColor": "rgba(255, 255, 255, 0.5)"
      }
    }
  }
}
```

#### Plugin-Level Configuration
```json
{
  "config": {
    "styles": {
      "bordered": false,
      "bottomBordered": false,
      "striped": true,
      "size": "small",
      "singleLine": true,
      "height": 400,
      "maxHeight": 600,
      "loading": false
    },
    "headerStyle": {
      "backgroundColor": "rgba(15, 23, 42, 0.8)",
      "color": "#ffffff",
      "fontSize": "14px",
      "fontWeight": "700",
      "padding": "12px 16px",
      "textAlign": "left",
      "letterSpacing": "0.8px",
      "borderBottom": "2px solid rgba(59, 130, 246, 0.3)",
      "borderImage": null
    },
    "rowStyle": {
      "color": "rgba(255, 255, 255, 0.95)",
      "fontSize": "13px",
      "backgroundColor": null
    },
    "colors": {
      "backgroundColor": "transparent",
      "stripedBackgroundColor": "rgba(255, 255, 255, 0.05)",
      "hoverBackgroundColor": "rgba(59, 130, 246, 0.15)"
    },
    "scrollbar": {
      "trackColor": "rgba(255, 255, 255, 0.1)",
      "thumbColor": "rgba(59, 130, 246, 0.5)",
      "thumbHoverColor": "rgba(59, 130, 246, 0.7)"
    }
  }
}
```ts

### Option 2: Keep Current Structure but Add Missing Props

#### Theme.json Structure (Minimal Changes)
```json
{
  "commonStyles": {
    "table": {
      "bordered": false,
      "bottomBordered": false,
      "striped": true,
      "size": "small",
      "compact": true,
      "singleLine": true,
      "height": null,
      "maxHeight": null,
      "loading": false,
      "headerStyle": {
        "backgroundColor": "rgba(45, 55, 72, 0.8)",
        "color": "rgba(255, 255, 255, 0.9)",
        "fontSize": "14px",
        "fontWeight": "600",
        "padding": "12px 16px",
        "textAlign": "left",
        "letterSpacing": "0.5px",
        "borderBottom": "1px solid rgba(255, 255, 255, 0.1)",
        "borderImage": null
      },
      "rowStyle": {
        "color": "rgba(255, 255, 255, 0.9)",
        "fontSize": "13px",
        "backgroundColor": null
      },
      "backgroundColor": "transparent",
      "stripedBackgroundColor": "rgba(255, 255, 255, 0.05)",
      "hoverBackgroundColor": "rgba(255, 255, 255, 0.1)",
      "scrollbarTrackColor": "rgba(255, 255, 255, 0.1)",
      "scrollbarThumbColor": "rgba(255, 255, 255, 0.3)",
      "scrollbarThumbHoverColor": "rgba(255, 255, 255, 0.5)"
    }
  }
}
```ts

## Mapping to Naive UI Props

| Configuration Property | Naive UI Prop | Type | Notes |
|------------------------|---------------|------|-------|
| `styles.bordered` | `bordered` | `boolean` | Direct mapping |
| `styles.bottomBordered` | `bottom-bordered` | `boolean` | Direct mapping |
| `styles.striped` | `striped` | `boolean` | Direct mapping |
| `styles.size` | `size` | `"small" \| "medium" \| "large"` | Direct mapping (replaces `compact`) |
| `styles.singleLine` | `single-line` | `boolean` | Direct mapping |
| `styles.height` | `height` | `string \| number` | Direct mapping |
| `styles.maxHeight` | `max-height` | `string \| number` | Direct mapping |
| `styles.loading` | `loading` | `boolean` | Direct mapping |
| `headerStyle.*` | `header-cell-style` | Function | Applied via computed function |
| `rowStyle.*` | `row-props` | Function | Applied via computed function |
| `colors.*` | CSS variables | CSS | Applied via container styles |
| `scrollbar.*` | CSS variables | CSS | Applied via container styles |

## Recommended Changes

### 1. Update TypeScript Types
```typescript
export interface TableStyles {
  bordered?: boolean;
  bottomBordered?: boolean;
  striped?: boolean;
  size?: 'small' | 'medium' | 'large';
  compact?: boolean; // Deprecated, use size instead
  singleLine?: boolean;
  height?: number | string;
  maxHeight?: number | string;
  loading?: boolean;
}

export interface TableHeaderStyle {
  backgroundColor?: string;
  color?: string;
  fontSize?: string;
  fontWeight?: string | number;
  padding?: string;
  textAlign?: 'left' | 'center' | 'right';
  letterSpacing?: string;
  borderBottom?: string;
  borderImage?: string | null;
}

export interface TableRowStyle {
  color?: string;
  fontSize?: string;
  backgroundColor?: string;
}

export interface TableColors {
  backgroundColor?: string;
  stripedBackgroundColor?: string;
  hoverBackgroundColor?: string;
}

export interface TableScrollbar {
  trackColor?: string;
  thumbColor?: string;
  thumbHoverColor?: string;
}

export interface TablePluginConfig {
  // ... existing properties
  styles?: TableStyles;
  headerStyle?: TableHeaderStyle;
  rowStyle?: TableRowStyle;
  colors?: TableColors;
  scrollbar?: TableScrollbar;
  // Deprecated (for backward compatibility)
  backgroundColor?: string;
  stripedBackgroundColor?: string;
  hoverBackgroundColor?: string;
  scrollbarTrackColor?: string;
  scrollbarThumbColor?: string;
  scrollbarThumbHoverColor?: string;
}
```

### 2. Update BasePresentationPlugin
Ensure `mergeThemeStyles` properly handles the new structure:
- Merge `styles` object
- Merge `headerStyle` object
- Merge `rowStyle` object
- Merge `colors` object
- Merge `scrollbar` object
- Support deprecated top-level properties for backward compatibility

### 3. Update DataTable.vue
Ensure all new properties are properly accessed and applied:
- Access `config.styles.bordered` for `bordered` prop
- Access `config.styles.bottomBordered` for `bottom-bordered` prop
- Access `config.styles.singleLine` for `single-line` prop
- Support both new nested structure and deprecated top-level properties

## Migration Path

1. **Phase 1**: Add new properties alongside existing ones (backward compatible)
2. **Phase 2**: Update documentation and examples to use new structure
3. **Phase 3**: Add deprecation warnings for old properties
4. **Phase 4**: Remove deprecated properties in next major version

## Benefits

1. **Better Alignment**: Properties directly map to Naive UI props
2. **Clearer Organization**: Related properties grouped logically
3. **Type Safety**: Better TypeScript support with proper interfaces
4. **Extensibility**: Easier to add new Naive UI props in the future
5. **Consistency**: Same structure in theme and plugin config

## Backward Compatibility

The redesign maintains backward compatibility by:
- Supporting both old and new property structures
- Mapping `compact: true` to `size: "small"`
- Supporting top-level color properties alongside nested `colors` object
- Supporting top-level scrollbar properties alongside nested `scrollbar` object

