# Table Configuration Redesign for Naive UI DataTable

## Overview
The table configuration in `demo-dashboard-split` has been redesigned to properly align with Naive UI DataTable props, ensuring better compatibility and maintainability.

## Changes Made

### 1. Theme Configuration (`theme.json`)

**Before:**
```json
"table": {
  "striped": true,
  "compact": true,
  "headerStyle": { ... },
  "rowStyle": { ... },
  ...
}
```ts

**After:**
```json
"table": {
  "styles": {
    "bordered": false,
    "striped": true,
    "size": "small",
    "loading": false
  },
  "headerStyle": {
    "color": "rgba(255, 255, 255, 0.9)",
    "backgroundColor": "rgba(45, 55, 72, 0.8)",
    "fontSize": "14px",
    "fontWeight": "600",
    "padding": "12px 16px",
    "textAlign": "left",
    "letterSpacing": "0.5px",
    "borderBottom": "2px solid rgba(59, 130, 246, 0.3)"
  },
  "rowStyle": {
    "color": "rgba(255, 255, 255, 0.9)",
    "fontSize": "13px",
    "backgroundColor": "transparent"
  },
  ...
}
```ts

### 2. Plugin Configuration (`overview.json`)

**Key Changes:**
- Replaced top-level `striped` and `compact` with `styles` object
- Mapped `compact: true` → `styles.size: "small"` (Naive UI standard)
- Added explicit `styles.bordered` and `styles.loading` properties
- Enhanced `headerStyle` with all Naive UI-compatible properties
- Enhanced `rowStyle` with explicit `fontSize` and `backgroundColor`

### 3. TypeScript Types (`TableTypes.ts`)

**Updated `headerStyle` interface:**
```typescript
headerStyle?: {
  color?: string;
  backgroundColor?: string;
  padding?: string;
  fontSize?: string;
  fontWeight?: string;
  textAlign?: 'left' | 'center' | 'right';
  letterSpacing?: string;      // Added
  borderBottom?: string;        // Added
  borderImage?: string;         // Added
};
```ts

## Naive UI DataTable Props Mapping

### Direct Props (via `styles` object)
| Configuration Property | Naive UI Prop | Type | Description |
|----------------------|---------------|------|-------------|
| `styles.bordered` | `:bordered` | `boolean` | Table borders |
| `styles.striped` | `:striped` | `boolean` | Alternating row colors |
| `styles.size` | `:size` | `"small" \| "medium" \| "large"` | Cell padding/font size |
| `styles.height` | `:height` | `string \| number` | Fixed table height |
| `styles.maxHeight` | `:max-height` | `string \| number` | Maximum height (enables scrolling) |
| `styles.loading` | `:loading` | `boolean` | Loading spinner |

### Function Props (via computed properties)
| Configuration Property | Naive UI Prop | Implementation |
|----------------------|---------------|----------------|
| `headerStyle.*` | `:header-cell-style` | `getHeaderCellStyle` computed property |
| `rowStyle.*` | `:row-props` | `getRowProps` computed property |
| `stripedBackgroundColor` | `:row-class-name` | `getRowClassName` computed property |

### HTML Props
| Configuration Property | Naive UI Prop | Implementation |
|----------------------|---------------|----------------|
| `backgroundColor` | `:style` | `tableStyle` computed property |
| `backgroundColor` | `:class-name` | `tableClassName` computed property |

### CSS Variables (via container style)
| Configuration Property | CSS Variable | Purpose |
|----------------------|--------------|---------|
| `hoverBackgroundColor` | `--hover-bg-color` | Row hover effect |
| `scrollbarTrackColor` | `--scrollbar-track-color` | Scrollbar track |
| `scrollbarThumbColor` | `--scrollbar-thumb-color` | Scrollbar thumb |
| `scrollbarThumbHoverColor` | `--scrollbar-thumb-hover-color` | Scrollbar thumb hover |

## Migration Guide

### For Theme Configuration

**Old format:**
```json
{
  "table": {
    "striped": true,
    "compact": true
  }
}
```ts

**New format:**
```json
{
  "table": {
    "styles": {
      "striped": true,
      "size": "small"  // compact: true → size: "small"
    }
  }
}
```ts

### For Plugin Configuration

**Old format:**
```json
{
  "config": {
    "striped": true,
    "compact": true,
    "headerStyle": {
      "color": "#ffffff"
    }
  }
}
```ts

**New format:**
```json
{
  "config": {
    "styles": {
      "bordered": false,
      "striped": true,
      "size": "small",
      "loading": false
    },
    "headerStyle": {
      "color": "#ffffff",
      "fontSize": "14px",
      "fontWeight": "600",
      "padding": "12px 16px",
      "textAlign": "left"
    }
  }
}
```

## Benefits

1. **Better Alignment with Naive UI**: Properties now directly map to Naive UI DataTable props
2. **Type Safety**: TypeScript types match the actual Naive UI prop structure
3. **Consistency**: All styling properties follow the same structure
4. **Maintainability**: Easier to understand and maintain
5. **Reactivity**: All properties are properly reactive through computed properties
6. **Extensibility**: Easy to add new Naive UI props in the future

## Backward Compatibility

The `DataTable.vue` component maintains backward compatibility by:
- Checking both `config.styles.striped` and `config.striped`
- Mapping `compact: true` → `size: "small"` automatically
- Supporting both old and new configuration formats

## Next Steps

1. ✅ Updated `theme.json` table section
2. ✅ Updated `overview.json` table configurations
3. ✅ Updated `TableTypes.ts` type definitions
4. ✅ Verified build succeeds
5. ⏳ Test in browser to ensure styling is applied correctly

