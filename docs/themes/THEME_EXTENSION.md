# Theme Extension Guide

This guide explains how to extend built-in themes and create custom themes for your dashboards.

## Overview

The dashboard platform supports theme inheritance, allowing you to:
- **Extend built-in themes**: Inherit from existing themes and override specific properties
- **Create custom themes**: Build completely new themes from scratch
- **Combine multiple themes**: Merge multiple theme files with inheritance support

## Theme Structure

A theme consists of three files (or can be combined into one):

1. **theme-tokens.json**: Design tokens (colors, spacing, typography)
2. **theme-common-styles.json**: Component styles (panel, header, navigation, echarts, etc.)
3. **theme-backgrounds.json**: Background patterns and configurations

## Extending Built-in Themes

### Method 1: Using `extends` Property

You can extend a built-in theme by adding an `extends` property to your theme file:

```json
{
  "name": "My Custom Theme",
  "extends": "factory-dark",
  "tokens": {
    "colors": {
      "primary": "#10b981"
    }
  },
  "commonStyles": {
    "echarts": {
      "options": {
        "color": ["#10b981", "#3b82f6", "#f59e0b"]
      }
    }
  }
}
```

The `extends` property can be:
- A built-in theme ID (e.g., `"factory-dark"`)
- A URL to a theme file (e.g., `"/themes/custom-base/theme-tokens.json"`)
- An array of theme IDs/URLs (extends multiple themes in order)

### Programmatic theme extensions for plugins

Plugin developers can load and extend built-in themes directly from code by calling `resolveThemeConfigInput` in `src/utils/theme-loader.ts`. The helper resolves `extends` chains and merges tokens, backgrounds, and common styles automatically:

```ts
import { resolveThemeConfigInput } from '@/utils/theme-loader';

const neonFactoryDark = await resolveThemeConfigInput({
  name: 'Factory Dark Neon',
  extends: 'factory-dark',
  tokens: {
    colors: {
      accent: '#39ff14'
    }
  }
});
```ts

The dashboard loader also uses the same resolver, so `extends` definitions now work for both single-file dashboards and split manifests without any manual wiring.

### Plugin-owned slices of built-in themes

Each plugin can now define its portion of the built-in themes without touching `src/config/themes/*`:

- Add JSON files to `src/plugins/<category>/<plugin-id>/themes/{themeId}.json`
- Inside the JSON, define the plugin’s `commonStyles` fragment (e.g., `chart`, `table`, `button-group`)
- During build and at runtime, the platform automatically discovers these files and merges them into the corresponding built-in theme via `loadPluginThemeContributions`

Example (`src/plugins/presentation/echarts-plugin/themes/factory-dark.json`):

```json
{
  "chart": {
    "grid": {
      "left": "12%",
      "right": "10%"
    },
    "axisLabel": {
      "color": "#e2e8f0"
    }
  }
}
```ts

This snippet becomes part of `theme.commonStyles.chart` for `factory-dark`. No central registration is required; adding/removing the JSON file is enough.

### Method 2: Multiple Theme Files in Manifest

You can also extend themes by listing multiple theme files in your dashboard manifest:

```json
{
  "files": {
    "theme": [
      "/themes/factory-dark/theme-tokens.json",
      "/themes/factory-dark/theme-common-styles.json",
      "/themes/factory-dark/theme-backgrounds.json",
      "themes/my-custom-overrides.json"
    ]
  }
}
```ts

Files are merged in order, with later files overriding earlier ones.

## Creating Custom Themes

### Complete Custom Theme

Create a theme from scratch by defining all three files:

**theme-tokens.json**:
```json
{
  "name": "My Custom Theme",
  "tokens": {
    "colors": {
      "primary": "#10b981",
      "secondary": "#3b82f6",
      "background": "#0f172a",
      "surface": "#1e293b",
      "text": "#f1f5f9"
    },
    "spacing": {
      "xs": "4px",
      "sm": "8px",
      "md": "16px",
      "lg": "24px",
      "xl": "32px"
    },
    "typography": {
      "fontSizes": {
        "xs": "12px",
        "sm": "14px",
        "md": "16px",
        "lg": "20px",
        "xl": "24px"
      },
      "fontWeights": {
        "normal": 400,
        "medium": 500,
        "semibold": 600,
        "bold": 700
      }
    }
  }
}
```ts

**theme-common-styles.json**:
```json
{
  "commonStyles": {
    "panel": {
      "cardStyle": {
        "backgroundColor": "rgba(30, 41, 59, 0.8)",
        "borderRadius": "16px",
        "backdropFilter": "blur(20px)",
        "border": "1px solid rgba(16, 185, 129, 0.2)"
      }
    },
    "echarts": {
      "options": {
        "color": ["#10b981", "#3b82f6", "#f59e0b"],
        "grid": {
          "left": "10%",
          "right": "10%",
          "top": "15%",
          "bottom": "10%"
        }
      },
      "theme": "dark",
      "responsive": true
    },
    "header": {
      "background": "linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(59, 130, 246, 0.1) 100%)"
    }
  }
}
```ts

**theme-backgrounds.json**:
```json
{
  "backgrounds": {
    "default": {
      "type": "gradient",
      "config": {
        "type": "linear",
        "angle": 135,
        "colors": ["#0f172a", "#1e293b", "#334155"]
      }
    }
  }
}
```ts

### Using in Dashboard Manifest

Reference your custom theme in the dashboard manifest:

```json
{
  "files": {
    "theme": [
      "themes/my-custom-theme/theme-tokens.json",
      "themes/my-custom-theme/theme-common-styles.json",
      "themes/my-custom-theme/theme-backgrounds.json"
    ]
  }
}
```ts

Or use a single combined theme file:

```json
{
  "files": {
    "theme": "themes/my-custom-theme.json"
  }
}
```ts

## Advanced: Extending Multiple Themes

You can extend multiple themes by using an array:

```json
{
  "name": "Multi-Inheritance Theme",
  "extends": [
    "factory-dark",
    "/themes/custom-base/theme-tokens.json"
  ],
  "tokens": {
    "colors": {
      "primary": "#10b981"
    }
  }
}
```ts

Themes are merged in order, with your custom properties having the highest priority.

## Theme Merging Priority

The platform implements a **three-layer styling system**:

**Priority Order (highest to lowest):**
1. **Dashboard JSON Schema** - User configuration (highest priority, overrides everything)
2. **Built-in Theme** - Theme-specific styling (`theme.commonStyles[pluginType]`)
3. **Plugin Defaults** - Base default values (`src/config/defaults.ts`)

When themes are merged, the priority is:

1. **Plugin defaults** (from `src/config/defaults.ts` in each plugin)
2. **Base themes** (from `extends` array, in order)
3. **Current theme file** (your custom overrides)
4. **Dashboard JSON schema** (highest priority - overrides everything)

This ensures that:
- Plugin defaults provide the base layer
- Built-in theme provides theme-specific styling
- Your custom theme overrides specific properties
- Dashboard JSON can still override everything for specific instances

For detailed information, see [Styling System Architecture](../core-mechanisms/STYLING_SYSTEM.md).

## Examples

### Example 1: Extend Factory Dark with Custom Colors

**theme-tokens.json**:
```json
{
  "name": "Green Factory Dark",
  "extends": "factory-dark",
  "tokens": {
    "colors": {
      "primary": "#10b981",
      "accent": "#34d399"
    }
  }
}
```ts

### Example 2: Extend and Override ECharts Configuration

**theme-common-styles.json**:
```json
{
  "extends": "factory-dark",
  "commonStyles": {
    "echarts": {
      "options": {
        "color": ["#10b981", "#f59e0b", "#3b82f6"],
        "grid": {
          "left": "15%",
          "right": "15%"
        }
      }
    }
  }
}
```ts

### Example 3: Create Theme with Partial Extension

You can extend only specific files:

```json
{
  "files": {
    "theme": [
      "/themes/factory-dark/theme-tokens.json",
      "/themes/factory-dark/theme-backgrounds.json",
      "themes/my-custom-styles.json"
    ]
  }
}
```

This uses factory-dark tokens and backgrounds, but your custom styles.

## Best Practices

1. **Start with a base theme**: Extend a built-in theme rather than creating from scratch
2. **Override only what you need**: Don't duplicate entire theme files
3. **Use semantic naming**: Name your theme files clearly (e.g., `green-factory-dark`)
4. **Test incrementally**: Test your theme as you add overrides
5. **Document your changes**: Add comments or documentation for custom theme properties

## Available Built-in Themes

- **factory-dark**: Dark industrial theme with blue and purple accents

To see all available built-in themes, check `src/config/themes/themes.json`.

## Troubleshooting

### Theme not applying?

1. Check that theme files are accessible (correct paths in manifest)
2. Verify JSON syntax is valid
3. Check browser console for theme loading errors
4. Ensure `extends` property uses correct theme ID or URL

### Inheritance not working?

1. Verify `extends` property is at the top level of theme file
2. Check that extended theme ID exists or URL is accessible
3. Ensure theme files are loaded in correct order (if using array)

### Styles not overriding?

Remember the priority: Dashboard JSON > Built-in Theme > Plugin Defaults

If dashboard JSON has a style, it will override your theme. Remove it from dashboard JSON to use theme styles.

For detailed information about the three-layer styling system, see [Styling System Architecture](../core-mechanisms/STYLING_SYSTEM.md).



