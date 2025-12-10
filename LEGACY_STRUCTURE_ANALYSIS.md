# Legacy Structure Analysis

## User's Configuration

```json
{
  "showTitle": true,
  "showDescription": true,
  "showLogo": false,
  "titlePosition": {
    "gridColumn": {
      "start": 1,
      "span": 8
    },
    "gridRow": {
      "start": 1,
      "span": 1
    }
  },
  "descriptionPosition": {
    "gridColumn": {
      "start": 1,
      "span": 8
    },
    "gridRow": {
      "start": 2,
      "span": 1
    }
  },
  "gridColumns": 12,
  "gridRows": 2,
  "gap": "8px",
  "padding": "20px 24px",
  "background": {
    "color": "rgba(255, 255, 255, 0.95)"
  }
}
```

## Expected Behavior

This is a **legacy structure** because:
1. Has `titlePosition` and `descriptionPosition` (not sections)
2. Has `gridColumns` and `gridRows` at header level
3. No `sections` defined

**Should work:**
- Header uses CSS Grid layout (`display: grid`, `grid-template-columns: repeat(12, 1fr)`, `grid-template-rows: repeat(2, 1fr)`)
- Title positioned at `grid-column: 1 / span 8`, `grid-row: 1 / span 1`
- Description positioned at `grid-column: 1 / span 8`, `grid-row: 2 / span 1`

## Current Implementation

### 1. Structure Detection (`sections.ts`)

```typescript
const hasComplexPositioning = 
  headerConfig.titlePosition !== undefined ||  // ✓ true
  headerConfig.descriptionPosition !== undefined ||  // ✓ true
  (headerConfig.children && headerConfig.children.length > 0) ||
  (headerConfig.gridColumns !== undefined || headerConfig.gridRows !== undefined);  // ✓ true

// hasComplexPositioning = true → usesSections returns false (legacy structure)
```

✅ **Correct**: `usesSections` should return `false` for this config.

### 2. Header Layout (`styles.ts`)

```typescript
const explicitlyUsesGrid = explicitlySetGridColumns || explicitlySetGridRows;  // ✓ true
const usesLegacyStructure = 
  headerConfig?.titlePosition !== undefined ||  // ✓ true
  headerConfig?.descriptionPosition !== undefined;  // ✓ true

if (explicitlyUsesGrid || usesLegacyStructure || legacyNeedsGrid) {
  baseStyle.display = 'grid';
  baseStyle.gridTemplateColumns = `repeat(${gridColumns}, 1fr)`;
  baseStyle.gridTemplateRows = `repeat(${gridRows}, 1fr)`;
}
```

✅ **Correct**: Header should use grid layout.

### 3. Title Positioning (`positioning.ts`)

```typescript
if (merged.titlePosition) {
  const pos = merged.titlePosition;
  if (pos.gridColumn) {
    if (pos.gridColumn.start !== undefined) style['grid-column-start'] = pos.gridColumn.start;
    if (pos.gridColumn.span !== undefined) style['grid-column'] = `span ${pos.gridColumn.span}`;
  }
  if (pos.gridRow) {
    if (pos.gridRow.start !== undefined) style['grid-row-start'] = pos.gridRow.start;
    if (pos.gridRow.span !== undefined) style['grid-row'] = `span ${pos.gridRow.span}`;
  }
}
```

✅ **Correct**: Should apply `grid-column: 1 / span 8` and `grid-row: 1 / span 1`.

### 4. Rendering Path (`DashboardViewer.vue`)

**Sections path** (line 75):
```vue
<template v-if="usesSections(dashboard.header)">
  <!-- Title in center section -->
</template>
```

**Legacy path** (line 248):
```vue
<template v-else>
  <!-- Title directly in header -->
  <div class="header-title-item" :style="getHeaderTitleGridStyle(dashboard.header)">
</template>
```

✅ **Correct**: Should use legacy path.

## Potential Issues

1. **Grid positioning syntax**: CSS Grid uses `grid-column: start / end` or `grid-column: start / span N`
   - Current code sets `grid-column-start` and `grid-column: span N` separately
   - Should work, but might need to check if both are applied correctly

2. **Height issue**: Title container might have `height: fit-content`, preventing proper grid cell sizing

3. **Missing grid-row-end**: Only setting `grid-row-start` and `grid-row: span 1`, but should also set `grid-row-end` for clarity

## Verification Steps

1. Check if header has `display: grid`
2. Check if title has `grid-column: 1 / span 8` or `grid-column-start: 1; grid-column: span 8`
3. Check if title has `grid-row: 1 / span 1` or `grid-row-start: 1; grid-row: span 1`
4. Check if description has correct grid positioning
5. Verify grid cell heights are correct

---

**Generated**: $(date)
