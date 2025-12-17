# Header Styles Support

## Overview

The dashboard header now supports a `styles` object for complete CSS customization, bringing it in line with other dashboard elements (navigation, page, plugin, background).

## Implementation Date

2024 - Added `styles` support to header configuration

## Changes

### Schema Update

Added `styles` property to `header` object in `dashboard-schema.json`:

```json
{
  "header": {
    "styles": {
      "type": "object",
      "description": "Custom CSS styles for the header container. Allows arbitrary CSS properties for advanced styling.",
      "additionalProperties": true
    }
  }
}
```

### Type Definition Update

Added `styles` property to `HeaderConfig` interface in `src/types/dashboard.ts`:

```typescript
export interface HeaderConfig {
  // ... other properties
  /** 
   * Custom CSS styles for the header container. Allows arbitrary CSS properties for advanced styling.
   * Supports any CSS property for complete control over header appearance.
   */
  styles?: Record<string, any>;
}
```

### Implementation Update

Added styles application logic in `src/composables/useDashboardHeader/styles.ts`:

```typescript
// Apply custom styles from merged config (highest priority)
// This allows users to override any style property via dashboard JSON schema
if (merged.styles) {
  Object.assign(baseStyle, merged.styles);
}
```

## Usage

### Basic Example

```json
{
  "header": {
    "showTitle": true,
    "background": "#ffffff",
    "padding": "20px",
    "styles": {
      "backgroundColor": "rgba(255, 255, 255, 0.9)",
      "backdropFilter": "blur(10px)",
      "boxShadow": "0 2px 8px rgba(0, 0, 0, 0.1)",
      "borderRadius": "8px"
    }
  }
}
```

### Advanced Example

```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "background": "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    "styles": {
      "backgroundColor": "rgba(102, 126, 234, 0.95)",
      "backdropFilter": "blur(20px) saturate(180%)",
      "boxShadow": "0 4px 16px rgba(0, 0, 0, 0.2)",
      "borderRadius": "0 0 16px 16px",
      "transition": "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
      "transform": "translateY(0)",
      "opacity": 1
    }
  }
}
```

## Priority Order

The `styles` object has **highest priority** and will override all other style configurations:

1. **Dashboard JSON `styles`** (highest priority) ← **New**
2. Dashboard JSON other properties (background, border, padding, etc.)
3. Built-in theme styles
4. Default values (lowest priority)

## Complete Dashboard Elements Styles Support

Now all dashboard elements support `styles` configuration:

| Element | Property | Status |
|---------|----------|--------|
| Navigation | `navigation.styles` | ✅ Supported |
| Header | `header.styles` | ✅ **New** |
| Page | `pages[].styles` | ✅ Supported |
| Plugin | `plugins[].styles` | ✅ Supported |
| Global Background | `globalBackground.containerStyle` | ✅ Supported |
| Background Config | `background.styles` | ✅ Supported |

## Benefits

1. **Consistency**: Header now follows the same styling pattern as other elements
2. **Flexibility**: Complete control over header appearance via CSS properties
3. **Priority**: Styles object has highest priority, ensuring user configuration takes precedence
4. **Extensibility**: Supports any CSS property through `additionalProperties: true`

## Related Documentation

- [Dashboard JSON Customization](./DASHBOARD_JSON_CUSTOMIZATION.md) - Complete customization guide
- [Header Structure Guide](./HEADER_STRUCTURE_GUIDE.md) - Header structure and layout options
- [Styling System Architecture](../core-mechanisms/STYLING_SYSTEM.md) - Three-layer styling system
