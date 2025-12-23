# Plugin Theme Contributions Guide

This guide explains how plugin developers can contribute theme configurations that are automatically merged with built-in themes.

## Overview

Plugin theme contributions allow plugin developers to:
- Provide default styling for their plugins
- Ensure plugins look good with built-in themes
- Allow dashboard authors to override plugin styles when needed

**Priority Order:**
1. Built-in Theme (lowest priority)
2. Plugin Theme Contributions
3. Dashboard JSON Schema (highest priority)

## How It Works

When a theme is applied to a dashboard:
1. The platform loads the base theme (built-in or custom)
2. The platform discovers all plugin theme contributions
3. Plugin contributions are merged into the base theme
4. Dashboard JSON can still override everything

This means:
- Built-in themes provide the baseline
- Plugins can extend/override the built-in theme with plugin-owned defaults
- Dashboard authors still have full control

## Contribution Isolation (Sandbox Mode)

Plugin theme contributions are sandboxed:

- A plugin can only contribute to its own `theme.commonStyles[themeKey]`.
- Any out-of-scope keys under `commonStyles` are ignored and will emit a warning in development builds.

`themeKey` is usually the plugin ID, with aliases for compatibility:

- `echarts` -> `chart`
- `panel-plugin` -> `panel`

## Creating Plugin Theme Contributions

There are two ways to contribute themes from your plugin:

### Method 1: Using `theme-contribution.ts` (Recommended)

Create a `theme-contribution.ts` file in your plugin's root directory:

```typescript
// src/plugins/presentation/my-plugin/theme-contribution.ts
import type { ThemeConfig } from '@/types/dashboard';

const myPluginThemeContribution: Partial<ThemeConfig> = {
  commonStyles: {
    myPlugin: {
      // Your plugin's default styles
      cardStyle: {
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        borderRadius: '8px',
        padding: '16px'
      },
      titleStyle: {
        fontSize: '18px',
        fontWeight: '600',
        color: '#333'
      }
    }
  }
};

export default myPluginThemeContribution;
```ts

**Advantages:**
- Type-safe (TypeScript)
- Can use imports and logic
- Easy to maintain

### Method 2: Theme-specific contributions via `themes/{themeId}.json|ts`

If you want to contribute styles to a specific built-in theme (e.g. `factory-dark`), add one file per theme:

```
my-plugin/
  ├── themes/
  │   ├── factory-dark.json
  │   └── factory-dark.ts
  └── ...
```

The file can export either:

- A namespaced object: `{ [themeKey]: { ... } }`
- Or a direct object: `{ ... }` (treated as the plugin's own styles)

Both end up merged into `theme.commonStyles[themeKey]`.

### Method 3: Using `theme/` Directory (Legacy / optional)

Create a `theme/` directory in your plugin with JSON files:

```
my-plugin/
  ├── theme/
  │   ├── theme-tokens.json
  │   ├── theme-common-styles.json
  │   └── theme-backgrounds.json
  └── ...
```

**theme-common-styles.json:**
```json
{
  "commonStyles": {
    "myPlugin": {
      "cardStyle": {
        "backgroundColor": "rgba(255, 255, 255, 0.9)",
        "borderRadius": "8px",
        "padding": "16px"
      }
    }
  }
}
```ts

**Advantages:**
- Simple JSON format
- No compilation needed
- Easy to edit

## Plugin ID in Theme Contributions

Your plugin's theme contributions are automatically associated with your plugin ID.

- The authoritative plugin ID is read from your plugin's `plugin-list.ts`.
- The filesystem directory name is only used as a fallback.

## Example: ECharts Plugin

The ECharts plugin provides theme contributions for chart styling:

```typescript
// src/plugins/presentation/echarts-plugin/theme-contribution.ts
const echartsThemeContribution: Partial<ThemeConfig> = {
  commonStyles: {
    echarts: {
      options: {
        grid: {
          containLabel: true,
          backgroundColor: 'transparent'
        },
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' }
        }
      },
      theme: 'default',
      responsive: true
    }
  }
};
```ts

This ensures that:
- ECharts charts have sensible defaults
- Built-in themes can override these defaults
- Dashboard JSON can still customize everything

## Theme Contribution Structure

Plugin theme contributions follow the same structure as regular themes:

```typescript
{
  name?: string;              // Optional: theme name
  tokens?: {                  // Design tokens
    colors?: { ... },
    spacing?: { ... },
    typography?: { ... }
  },
  commonStyles?: {            // Component styles
    [pluginId]: {             // Use your plugin ID as the key
      // Your plugin's styles
    },
    // Note: contributions are sandboxed; a plugin can only write to its own key.
  },
  backgrounds?: { ... }       // Background configurations
}
```ts

## Best Practices

### 1. Use Your Plugin ID

Always use your plugin ID as the key in `commonStyles`:

```typescript
commonStyles: {
  myPlugin: {  // ✅ Use your plugin ID
    // Your styles
  }
}
```ts

### 2. Provide Sensible Defaults

Provide defaults that work well in most scenarios:

```typescript
commonStyles: {
  myPlugin: {
    cardStyle: {
      backgroundColor: 'rgba(255, 255, 255, 0.9)',  // ✅ Works in light themes
      borderRadius: '8px',
      padding: '16px'
    }
  }
}
```ts

### 3. Don't Override Everything

Only contribute what's necessary. Let themes and dashboard authors customize the rest:

```typescript
// ✅ Good: Only essential defaults
commonStyles: {
  myPlugin: {
    minHeight: '200px',
    defaultAnimation: 'fade'
  }
}

// ❌ Bad: Too many overrides
commonStyles: {
  myPlugin: {
    backgroundColor: '#fff',
    color: '#000',
    fontSize: '14px',
    fontWeight: '400',
    padding: '16px',
    margin: '8px',
    // ... too many specific values
  }
}
```ts

### 4. Consider Theme Compatibility

Provide defaults that work with both light and dark themes:

```typescript
// ✅ Good: Uses transparency and relative colors
commonStyles: {
  myPlugin: {
    cardStyle: {
      backgroundColor: 'rgba(255, 255, 255, 0.9)',  // Works in light themes
      border: '1px solid rgba(0, 0, 0, 0.1)'        // Subtle border
    }
  }
}

// Or provide theme-aware defaults
commonStyles: {
  myPlugin: {
    cardStyle: {
      // These will be overridden by theme-specific styles
      backgroundColor: 'var(--theme-surface, rgba(255, 255, 255, 0.9))'
    }
  }
}
```ts

### 5. Document Your Contributions

Add comments explaining what your theme contributions do:

```typescript
/**
 * My Plugin Theme Contribution
 * 
 * Provides default styling for My Plugin that works well with most themes.
 * Dashboard authors can override these in their dashboard JSON.
 */
const myPluginThemeContribution: Partial<ThemeConfig> = {
  // ...
};
```

## Testing Your Theme Contributions

1. **Create your theme contribution** (using either method above)
2. **Build your plugin** to ensure it compiles
3. **Load a dashboard** with a built-in theme
4. **Check the browser console** for any theme loading errors
5. **Verify your styles are applied** to your plugin instances

## Troubleshooting

### Theme contributions not applying?

1. **Check file location**: Ensure `theme-contribution.ts` is in your plugin's root directory
2. **Check plugin ID**: Ensure your plugin ID matches the directory name
3. **Check JSON syntax**: If using JSON files, ensure they're valid
4. **Check console**: Look for theme loading errors in the browser console

### Styles being overridden?

Remember the priority: Built-in Theme < Plugin Contributions < Dashboard JSON

If dashboard JSON has styles, they will override your contributions. This is by design - dashboard authors have full control.

### Multiple plugins contributing to the same key?

If multiple contributions target the same `themeKey` (e.g. multiple files under the same plugin, or multiple merge stages), they are merged in discovery order. Later values override earlier ones for conflicting properties.

## Examples

See the ECharts plugin for a complete example:
- `src/plugins/presentation/echarts-plugin/theme-contribution.ts`
- `src/plugins/presentation/echarts-plugin/theme/theme-common-styles.json`

## Summary

Plugin theme contributions allow you to:
- ✅ Provide sensible defaults for your plugin
- ✅ Ensure your plugin works well with built-in themes
- ✅ Allow dashboard authors to override everything
- ✅ Keep your plugin self-contained

The platform automatically discovers and merges your contributions - no manual registration needed!

