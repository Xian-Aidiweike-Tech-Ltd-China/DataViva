# Header Structure Guide

## Overview

The dashboard header supports two main structure patterns:

1. **Sections Structure (Recommended)** - Three-section layout (left, center, right)
2. **Legacy Structure** - Independent positioning for title, description, logo, and children

### Automatic Structure Detection

**NEW**: The system now automatically uses sections structure for simple scenarios (only title/description/logo) to simplify configuration. You don't need to explicitly define `sections` for basic use cases.

**When sections are auto-detected:**
- Header has `showTitle`, `showDescription`, or `showLogo` enabled
- No complex positioning (`titlePosition`, `descriptionPosition`, `children`, `gridColumns`/`gridRows`)
- Sections structure is automatically used with sensible defaults

**When to explicitly define sections:**
- You need custom layouts per section
- You want to add plugins to specific sections
- You need fine-grained control over section styling

## Recommended Structure: Sections

The sections structure provides better organization and flexibility:

```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "showLogo": true,
    "sections": {
      "left": {
        "layout": "flex",
        "children": [...]
      },
      "center": {
        "layout": "grid",
        "gridColumns": 12,
        "gridRows": 2
      },
      "right": {
        "layout": "flex",
        "children": [...]
      }
    }
  }
}
```

### Section Layouts

Each section supports three layout types:

#### 1. Flex Layout
```json
{
  "layout": "flex",
  "flexDirection": "row",
  "justifyContent": "flex-start",
  "alignItems": "center",
  "gap": "12px"
}
```

#### 2. Grid Layout
```json
{
  "layout": "grid",
  "gridColumns": 12,
  "gridRows": 2,
  "gap": "8px"
}
```

#### 3. Absolute Layout
```json
{
  "layout": "absolute",
  "position": {
    "top": "0",
    "left": "0",
    "width": "200px",
    "height": "100%"
  }
}
```

## Structure Comparison

| Feature | Sections Structure | Legacy Structure |
|---------|-------------------|------------------|
| Complexity | Higher | Lower |
| Flexibility | High | Medium |
| Maintainability | High | Medium |
| Use Case | Complex layouts, multiple plugins | Simple layouts, title/logo only |

## Best Practices

### 1. Use Sections Structure for New Projects

The sections structure is recommended because:
- Clear semantic organization
- Easy to extend
- Supports independent layout per section
- **Auto-detected for simple scenarios** - no need to define sections explicitly for basic use cases

### 1.1. Simple Configuration (Auto-detected)

For simple headers with just title/description/logo, you can omit `sections` entirely:

```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "showLogo": true,
    "logo": {
      "src": "/logo.png"
    }
  }
}
```

The system automatically:
- Creates sections structure internally
- Places logo in left section
- Places title/description in center section (grid layout)
- Uses sensible defaults for layout

### 2. Layout Selection

- **Simple horizontal arrangement**: Use `layout: "flex"`
- **Complex grid layouts**: Use `layout: "grid"`
- **Absolute positioning**: Use `layout: "absolute"`

### 3. Positioning

- Prefer `gridColumn`/`gridRow` for grid-based positioning
- String keywords (e.g., `"center"`) only for simple cases
- Avoid mixing string and object positioning

### 4. Alignment Configuration

- `horizontal` → `justifyContent` (horizontal alignment)
- `vertical` → `alignItems` (vertical alignment)

### 5. Style Priority

```
Dashboard JSON > Theme > Defaults
```

### 6. Backward Compatibility

- Legacy structure (`children`, `titlePosition`, etc.) is still supported
- New projects should use `sections` structure

## Examples

### Example 1: Simple Auto-detected (No sections needed)

```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "showLogo": true,
    "logo": {
      "src": "/logo.png",
      "alt": "Logo"
    }
  }
}
```

**What happens**: Sections structure is automatically used with defaults.

### Example 2: Explicit Sections (Recommended for customization)

```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "sections": {
      "left": {
        "layout": "flex",
        "alignItems": "center"
      },
      "center": {
        "layout": "grid",
        "gridColumns": 12,
        "gridRows": 2,
        "gap": "8px"
      },
      "right": {
        "layout": "flex",
        "justifyContent": "flex-end",
        "children": [
          {
            "id": "header-nav",
            "type": "navigation",
            "pluginId": "navigation"
          }
        ]
      }
    }
  }
}
```

### Example 3: Legacy Structure (For complex positioning)

```json
{
  "header": {
    "showTitle": true,
    "titlePosition": {
      "gridColumn": { "start": 1, "span": 8 },
      "gridRow": { "start": 1, "span": 1 }
    },
    "gridColumns": 12,
    "gridRows": 2,
    "children": [
      {
        "id": "custom-widget",
        "type": "control",
        "pluginId": "custom",
        "position": {
          "gridColumn": { "start": 9, "span": 4 }
        }
      }
    ]
  }
}
```

See `public/demo-dashboard-split/header-examples.json` for more complete examples.

## When to Use Which Structure

### Use Sections Structure (Auto-detected or Explicit) When:
- ✅ Simple header with title/description/logo (auto-detected)
- ✅ Need to organize content into left/center/right areas
- ✅ Want to add plugins to specific sections
- ✅ Need different layouts per section (flex/grid/absolute)
- ✅ Building new dashboards

### Use Legacy Structure When:
- ⚠️ You have existing configurations with `titlePosition`/`descriptionPosition`
- ⚠️ You need complex grid positioning with `gridColumns`/`gridRows` at header level
- ⚠️ You have many `children` with custom positioning
- ⚠️ Migrating from older versions (temporary)

## Notes

1. **Auto-detection**: For simple scenarios (title/description/logo only), sections structure is automatically used even if not explicitly defined
2. **Center section**: Only renders when it has content (title, description, or children)
3. **Left/Right sections**: Only render when they have content or logo
4. **Explicit sections**: When `sections` is defined, `children`, `titlePosition`, etc. are ignored
5. **Height**: Explicitly set `height` to avoid layout issues
6. **Grid layout**: When using `gridColumns`/`gridRows` at header level, legacy structure is used
