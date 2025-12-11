# Header Title and Description Positioning Analysis

## Current Configuration

```json
{
  "showTitle": true,
  "showDescription": true,
  "titleAlignment": {
    "horizontal": "center",
    "vertical": "top"
  },
  "descriptionStyle": {
    "fontSize": "16px",
    "fontWeight": 400,
    "color": "#718096",
    "textAlign": "right",
    "margin": "0 0 0 0",
    "lineHeight": "1.5"
  },
  "sections": {
    "left": {
      "layout": "flex",
      "flexDirection": "row",
      "justifyContent": "flex-start",
      "alignItems": "center"
    },
    "right": {
      "layout": "flex",
      "flexDirection": "row",
      "justifyContent": "flex-end",
      "alignItems": "center"
    }
  },
  "background": {
    "color": "rgba(255, 255, 255, 0.95)"
  },
  "padding": "20px 24px"
}
```

## Expected Behavior Analysis

### Section Structure

1. **Left Section**: Defined with flex layout, `justifyContent: flex-start`, `alignItems: center`
2. **Center Section**: **NOT explicitly defined** - will be auto-created
3. **Right Section**: Defined with flex layout, `justifyContent: flex-end`, `alignItems: center`

### Center Section Auto-Creation

According to `getCenterSection()` logic:
- Since `headerConfig.sections` exists (left and right are defined), the auto-creation logic checks:
  - `hasSimpleContent`: ✅ (showTitle and showDescription are true)
  - `hasExplicitPositioning`: ❌ (no titlePosition, descriptionPosition, children, or gridColumns/gridRows)
  - `headerConfig.sections`: ✅ (exists, but center is not defined)

**Result**: When `sections` object exists but `center` is not defined, `getCenterSection()` returns an empty object `{}`.

However, `shouldRenderCenterSection()` will return `true` because:
- Title should be in center (default `titleSection: 'center'`)
- Description should be in center (default `descriptionSection: 'center'`)

### Title Positioning

**Container Style** (`getHeaderTitleGridStyle`):
- `display: flex` (from titleAlignment logic)
- `justifyContent: center` (from `titleAlignment.horizontal: "center"`)
- `alignItems: flex-start` (from `titleAlignment.vertical: "top"`)
- `height: fit-content` (default, since no explicit height and not in grid layout)

**Text Style** (`getTitleStyle`):
- `textAlign: center` (from `titleAlignment.horizontal: "center"` mapping, since `titleStyle.textAlign` is not set)

**Expected Visual Result**:
- Title container is centered horizontally within the center section
- Title text is centered within its container
- Title container height is `fit-content`, so vertical alignment (`top`) has minimal effect

### Description Positioning

**Container Style** (`getHeaderDescriptionGridStyle`):
- `display: flex` (if descriptionAlignment is set, but it's not in this config)
- Default flex alignment (likely `justifyContent: center`, `alignItems: center`)

**Text Style** (`getDescriptionStyle`):
- `textAlign: right` (from `descriptionStyle.textAlign: "right"`)

**Expected Visual Result**:
- Description container is centered horizontally within the center section (default flex behavior)
- Description text is right-aligned within its container
- This creates a visual inconsistency: container is centered, but text is right-aligned

## Issues Identified

### Issue 1: Center Section Layout

When `sections` object exists but `center` is not explicitly defined:
- `getCenterSection()` returns `{}` (empty object)
- The center section will use default flex layout from CSS, but no explicit layout configuration
- This may cause inconsistent behavior

### Issue 2: Description Alignment Inconsistency

- Description container is centered (default flex `justifyContent: center`)
- Description text is right-aligned (`textAlign: right`)
- This creates a confusing visual: the text block is centered, but the text inside is right-aligned

**Recommendation**: Add `descriptionAlignment: { horizontal: "right" }` to make the container also align right, matching the text alignment.

### Issue 3: Title Vertical Alignment

- `titleAlignment.vertical: "top"` sets `alignItems: flex-start` on the container
- But container height is `fit-content`, so vertical alignment has no visible effect
- To make vertical alignment work, the container needs a defined height (e.g., in a grid layout or explicit height)

## Recommended Configuration

To achieve consistent and predictable positioning:

```json
{
  "showTitle": true,
  "showDescription": true,
  "titleAlignment": {
    "horizontal": "center",
    "vertical": "top"
  },
  "descriptionAlignment": {
    "horizontal": "right",
    "vertical": "top"
  },
  "descriptionStyle": {
    "fontSize": "16px",
    "fontWeight": 400,
    "color": "#718096",
    "textAlign": "right",
    "margin": "0 0 0 0",
    "lineHeight": "1.5"
  },
  "sections": {
    "left": {
      "layout": "flex",
      "flexDirection": "row",
      "justifyContent": "flex-start",
      "alignItems": "center"
    },
    "center": {
      "layout": "flex",
      "flexDirection": "column",
      "justifyContent": "center",
      "alignItems": "center",
      "gap": "8px"
    },
    "right": {
      "layout": "flex",
      "flexDirection": "row",
      "justifyContent": "flex-end",
      "alignItems": "center"
    }
  },
  "background": {
    "color": "rgba(255, 255, 255, 0.95)"
  },
  "padding": "20px 24px"
}
```

**Key Changes**:
1. **Explicit center section**: Defines layout, flexDirection, justifyContent, alignItems, and gap
2. **descriptionAlignment**: Added to match `descriptionStyle.textAlign: "right"` for consistency

## Visual Layout

```
┌─────────────────────────────────────────────────────────┐
│ [Left Section]  │  [Center Section]  │  [Right Section] │
│                 │                     │                  │
│                 │    Title (centered) │                  │
│                 │  Description (→)   │                  │
│                 │                     │                  │
└─────────────────────────────────────────────────────────┘
```

- **Left Section**: Empty (no content configured)
- **Center Section**: 
  - Title: Centered horizontally, text centered
  - Description: Container centered, but text right-aligned (inconsistent)
- **Right Section**: Empty (no content configured)
