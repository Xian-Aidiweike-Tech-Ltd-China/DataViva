# ECharts Plugin Configuration Priority

## Overview

The ECharts plugin now implements a three-layer configuration system with clear priority:

**Priority Order (highest to lowest):**
1. **Dashboard JSON Schema** - User configuration from dashboard JSON
2. **Built-in Theme** - Predefined theme configurations
3. **Default Values** - Base default configuration

## Architecture

### 1. Default Values (`src/config/defaults.ts`)

Contains all default values for ECharts properties and styles. These are the base layer that everything else builds upon.

**Key Features:**
- Complete default configuration for all ECharts options
- Default plugin-level settings (theme, renderer, responsive, etc.)
- Default container styles
- Helper functions to get defaults

**Example:**
```typescript
import { getDefaultOptions, getDefaultPluginConfig } from './config';

const defaults = getDefaultOptions();
const pluginDefaults = getDefaultPluginConfig();
```

### 2. Built-in Themes (Global Theme System)

**Each visual plugin defines its own part of the built-in theme.**

ECharts plugin reads theme styles from the global theme system:
- `theme.commonStyles.chart` (preferred, uses plugin type)
- `theme.commonStyles.echarts` (fallback, uses plugin ID)

Theme styles are defined in:
- `src/config/themes/{theme-name}/theme-common-styles.json`
- Under `commonStyles.chart` or `commonStyles.echarts`

**Example theme definition:**
```json
{
  "commonStyles": {
    "chart": {
      "grid": {
        "left": "15%",
        "right": "10%",
        "top": "20%",
        "bottom": "15%"
      },
      "axisLabel": {
        "color": "#e2e8f0",
        "fontSize": 12
      },
      "legend": {
        "textStyle": {
          "color": "#e2e8f0",
          "fontSize": 12
        }
      }
    }
  }
}
```

The plugin automatically reads these styles via `getThemeStyles()` method.

### 3. Configuration Merger (`src/config/configMerger.ts`)

Handles merging configurations with the correct priority order.

**Key Functions:**
- `mergeEChartsOptions()` - Merges ECharts options with priority
- `mergePluginConfig()` - Merges plugin-level configuration
- `mergeCompleteConfig()` - Main function for complete configuration merging
- `getFinalEChartsOptions()` - Gets final merged options for ECharts

**Example:**
```typescript
import { mergeCompleteConfig } from './config';

const dashboardConfig = {
  theme: 'dark',
  options: {
    title: { text: 'My Chart' },
    xAxis: { type: 'category' }
  }
};

const { pluginConfig, echartsOptions } = mergeCompleteConfig(dashboardConfig);
// Result: echartsOptions has dark theme applied, then dashboard config overrides
```

## Configuration Flow

```
Dashboard JSON Config
    ↓
mergeCompleteConfig()
    ↓
1. Start with Defaults (defaults.ts)
    ↓
2. Apply Theme (theme.commonStyles.chart from global theme system) - overrides defaults
    ↓
3. Apply Dashboard JSON - overrides theme and defaults
    ↓
Final Merged Configuration
```

**Note:** Each visual plugin defines its own part of the built-in theme in the global theme system.

## Usage in Dashboard JSON

### All Properties Configurable

**Every property and style can be configured via dashboard JSON schema:**

```json
{
  "id": "my-chart",
  "pluginId": "echarts",
  "config": {
    "theme": "dark",
    "renderer": "canvas",
    "responsive": true,
    "options": {
      "title": {
        "text": "My Chart",
        "textStyle": {
          "color": "#fff",
          "fontSize": 20
        }
      },
      "xAxis": {
        "type": "category",
        "axisLabel": {
          "color": "#999",
          "fontSize": 12
        }
      },
      "series": [{
        "type": "bar",
        "itemStyle": {
          "color": "#3b82f6"
        }
      }]
    }
  }
}
```

### Priority Example

**Scenario:** Dashboard JSON specifies a color, theme also has a color, and defaults have a color.

```json
{
  "config": {
    "theme": "dark",
    "options": {
      "color": ["#ff0000", "#00ff00"]  // This will override theme and defaults
    }
  }
}
```

**Result:**
1. Default color palette is applied first
2. Dark theme color palette overrides defaults
3. Dashboard JSON color palette overrides theme (final result)

## Schema Configuration

The schema (`EChartsPluginSchema.ts`) has been updated to:

1. **Allow all properties** - `additionalProperties: true` on all objects
2. **Support all ECharts options** - Any ECharts option can be configured via JSON
3. **Maintain type safety** - TypeScript types still provide type checking

## Implementation Details

### File Structure

```
src/plugins/presentation/echarts-plugin/src/
├── config/
│   ├── defaults.ts          # Default values
│   ├── themes.ts            # @deprecated - kept for backward compatibility
│   ├── configMerger.ts      # Configuration merger (reads from global theme system)
│   └── index.ts             # Exports
├── schemas/
│   └── EChartsPluginSchema.ts  # Schema with additionalProperties: true
└── index.ts                 # Main plugin (uses config merger, reads theme from global system)

Global Theme System:
src/config/themes/{theme-name}/
└── theme-common-styles.json  # Contains commonStyles.chart or commonStyles.echarts
```

### Integration Points

1. **Plugin Initialization** - Uses `mergeCompleteConfig()` in `initialize()`
2. **Plugin Render** - Uses `mergeCompleteConfig()` in `render()`
3. **Plugin Update** - Uses `mergeCompleteConfig()` in `update()`

## Benefits

1. ✅ **Complete Customization** - Every property can be configured via JSON
2. ✅ **Clear Priority** - Predictable configuration merging
3. ✅ **Theme Support** - Built-in themes from global theme system with easy override
4. ✅ **Maintainable** - Defaults in plugin, themes in global theme system
5. ✅ **Extensible** - Easy to add new themes or modify defaults
6. ✅ **Plugin-Specific Themes** - Each plugin defines its own part of the theme

## Testing Priority

To verify the priority is working correctly:

1. Set a property in defaults.ts
2. Override it in a theme (themes.ts)
3. Override it again in dashboard JSON
4. Verify dashboard JSON value is used (highest priority)

