# Dashboard JSON Schema - Full Customization Guide

## 🚀 Quick Start

**New to dashboard configuration?** Start here:

1. 📖 **[Quick Start Guide](../json-schema/JSON_SCHEMA_QUICK_START.md)** | **[中文版](../json-schema/JSON_SCHEMA_QUICK_START_CN.md)** - Progressive examples from simple (4 fields) to complex
2. 📚 **[Common Patterns](../json-schema/JSON_SCHEMA_COMMON_PATTERNS.md)** | **[中文版](../json-schema/JSON_SCHEMA_COMMON_PATTERNS_CN.md)** - Ready-to-use configuration templates
3. 🎯 **Minimal Example:**
   ```json
   {
     "id": "my-card",
     "pluginId": "card",
     "position": { "gridColumn": { "start": 1, "end": 2 }, "gridRow": { "start": 1, "end": 2 } },
     "config": { "title": "Temperature", "value": "25°C" }
   }
   ```
   That's it! Just 4 required fields. Everything else is optional.

---

## ✅ Yes! Everything is Fully Customizable via Dashboard JSON

**All plugin styling, parameters, and configuration can be set in the dashboard JSON schema** and will be fully respected by plugins. The system is designed for **complete customization through JSON configuration**.

## Architecture: Open Configuration System

### Schema Definition

The dashboard JSON schema uses **open objects** for plugin configuration:

```json
{
  "PluginInstanceConfig": {
    "properties": {
      "config": {
        "type": "object",
        "description": "Plugin-specific configuration"
        // ✅ NO additionalProperties: false - accepts ANY properties!
      },
      "styles": {
        "type": "object",
        "description": "Plugin-specific styles",
        "additionalProperties": true  // ✅ Accepts ANY style properties!
      }
    }
  }
}
```ts

**Key Points:**
- ✅ `config` object accepts **any properties** (no restrictions)
- ✅ `styles` object accepts **any CSS properties** (`additionalProperties: true`)
- ✅ All properties are **passed directly** to plugins
- ✅ Plugins **respect all** configuration properties

## How Configuration Flows

```
Dashboard JSON
    ↓
PluginInstanceConfig.config
    ↓
RenderEngine (passes through)
    ↓
Plugin.render(container, data, config)
    ↓
Plugin uses config directly
```

### Code Flow

1. **Dashboard JSON**:
```json
{
  "id": "my-plugin",
  "pluginId": "echarts",
  "config": {
    "chartType": "bar",
    "xAxis": { "type": "category" },
    "customProperty": "any value",
    "nested": {
      "deep": {
        "config": "fully supported"
      }
    }
  }
}
```ts

2. **RenderEngine passes config**:
```typescript
// src/core/render-engine/strategies/StandardRenderStrategy.ts
await instance.render(
  context.container,
  context.data,
  context.config  // ✅ Full config object passed directly
);
```ts

3. **Plugin receives config**:
```typescript
// In your plugin
async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  // ✅ config contains ALL properties from JSON
  const chartType = config.chartType;
  const xAxis = config.xAxis;
  const customProperty = config.customProperty;  // ✅ Any property works!
  const nested = config.nested.deep.config;      // ✅ Nested objects work!
}
```ts

## What Can Be Customized

### 1. Plugin Configuration (`config`)

**Everything in the `config` object is customizable:**

```json
{
  "config": {
    // ✅ Plugin-specific parameters
    "title": "My Chart",
    "chartType": "bar",
    
    // ✅ Nested configuration objects
    "xAxis": {
      "type": "category",
      "axisLabel": {
        "show": true,
        "color": "#ffffff",
        "fontSize": 14
      }
    },
    
    // ✅ Style objects
    "cardStyle": {
      "backgroundColor": "#ffffff",
      "borderRadius": "12px",
      "padding": "20px",
      "border": "2px solid rgba(59, 130, 246, 0.6)",
      "boxShadow": "0 4px 12px rgba(59, 130, 246, 0.2)"
    },
    
    // ✅ Any custom properties
    "customProperty": "any value",
    "myNestedConfig": {
      "level1": {
        "level2": "deep nesting works!"
      }
    }
  }
}
```ts

### 2. Plugin Styles (`styles`)

**Any CSS property can be set:**

```json
{
  "styles": {
    // ✅ Standard CSS properties
    "position": "relative",
    "zIndex": 10,
    "width": "100%",
    "height": "100%",
    
    // ✅ Any additional CSS properties
    "backdropFilter": "blur(20px)",
    "transform": "translateZ(0)",
    "willChange": "transform",
    "transition": "all 0.3s ease",
    
    // ✅ Custom CSS variables
    "--custom-color": "#409EFF",
    "--custom-spacing": "20px"
  }
}
```ts

### 3. Complete Example: ECharts Plugin

**✅ All ECharts properties and styles are fully configurable via dashboard JSON schema!**

```json
{
  "id": "my-chart",
  "pluginId": "echarts",
  "config": {
    // ✅ Plugin-level configuration
    "theme": "dark",                    // ECharts theme: 'default', 'dark', 'light', 'vintage', etc.
    "renderer": "canvas",               // Rendering engine: 'canvas' or 'svg'
    "responsive": true,                 // Enable responsive chart
    "notMerge": false,                  // Whether to merge with previous option
    "lazyUpdate": false,                // Whether to update chart lazily
    "width": 800,                       // Chart width (optional, auto-sized by default)
    "height": 600,                      // Chart height (optional, auto-sized by default)
    "events": {                         // Event handlers
      "click": "onChartClick",
      "legendselectchanged": "onLegendChange"
    },
    
    // ✅ Full ECharts options configuration (accepts ALL ECharts option properties)
    "options": {
      "title": {
        "text": "My Chart Title",
        "subtext": "Subtitle",
        "left": "center",
        "top": "10px",
        "textStyle": {
          "color": "#ffffff",
          "fontSize": 18,
          "fontWeight": "bold"
        },
        // ✅ Any ECharts title property can be configured
        "show": true,
        "link": "https://example.com",
        "target": "blank"
      },
      
      "tooltip": {
        "trigger": "axis",
        "formatter": "{b}: {c}",
        "backgroundColor": "rgba(0, 0, 0, 0.8)",
        "borderColor": "#409EFF",
        "textStyle": {
          "color": "#ffffff"
        },
        // ✅ Any ECharts tooltip property can be configured
        "axisPointer": {
          "type": "shadow"
        }
      },
      
      "legend": {
        "data": ["Series A", "Series B"],
        "orient": "horizontal",
        "left": "center",
        "top": "40px",
        "textStyle": {
          "color": "#ffffff",
          "fontSize": 12
        },
        // ✅ Any ECharts legend property can be configured
        "selectedMode": true,
        "icon": "circle"
      },
      
      "grid": {
        "left": "12%",
        "right": "8%",
        "top": "20%",
        "bottom": "15%",
        "containLabel": true,
        "backgroundColor": "transparent",
        // ✅ Any ECharts grid property can be configured
        "borderColor": "rgba(255, 255, 255, 0.1)"
      },
      
      "xAxis": {
        "type": "category",
        "data": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        "name": "Date",
        "nameLocation": "middle",
        "axisLabel": {
          "show": true,
          "color": "rgba(255, 255, 255, 0.95)",
          "fontSize": 13,
          "fontWeight": "500",
          "rotate": 0
        },
        "axisLine": {
          "show": true,
          "lineStyle": {
            "color": "rgba(255, 255, 255, 0.2)",
            "width": 1
          }
        },
        "axisTick": {
          "show": true,
          "alignWithLabel": true
        },
        "splitLine": {
          "show": false
        },
        // ✅ Any ECharts axis property can be configured
        "boundaryGap": true,
        "min": null,
        "max": null
      },
      
      "yAxis": {
        "type": "value",
        "name": "Value",
        "nameLocation": "middle",
        "axisLabel": {
          "show": true,
          "color": "rgba(255, 255, 255, 0.95)",
          "fontSize": 13,
          "formatter": "{value}"
        },
        "axisLine": {
          "show": true,
          "lineStyle": {
            "color": "rgba(255, 255, 255, 0.2)"
          }
        },
        "splitLine": {
          "show": true,
          "lineStyle": {
            "color": "rgba(255, 255, 255, 0.1)"
          }
        },
        // ✅ Any ECharts axis property can be configured
        "scale": false,
        "min": 0,
        "max": null
      },
      
      "series": [
        {
          "name": "Series A",
          "type": "bar",
          "data": [120, 200, 150, 80, 70, 110, 130],
          "itemStyle": {
            "color": "#3b82f6",
            "borderRadius": [4, 4, 0, 0]
          },
          "lineStyle": {
            "width": 2,
            "type": "solid"
          },
          "areaStyle": {
            "opacity": 0.3
          },
          "label": {
            "show": true,
            "position": "top",
            "color": "#ffffff"
          },
          "emphasis": {
            "itemStyle": {
              "shadowBlur": 10,
              "shadowColor": "rgba(59, 130, 246, 0.5)"
            }
          },
          "markPoint": {
            "data": [
              { "type": "max", "name": "Max" }
            ]
          },
          "markLine": {
            "data": [
              { "type": "average", "name": "Average" }
            ]
          },
          // ✅ Any ECharts series property can be configured
          "stack": null,
          "barWidth": null,
          "barGap": "20%"
        }
      ],
      
      "animation": {
        "duration": 1000,
        "easing": "cubicOut",
        "delay": 0
      },
      
      "color": [
        "#3b82f6",
        "#8b5cf6",
        "#10b981",
        "#f59e0b",
        "#ef4444"
      ],
      
      // ✅ Any other ECharts option can be configured
      "backgroundColor": "transparent",
      "textStyle": {
        "fontFamily": "Arial, sans-serif"
      },
      "brush": {
        "toolbox": ["rect", "polygon", "lineX", "lineY", "keep", "clear"]
      },
      "dataZoom": [
        {
          "type": "slider",
          "start": 0,
          "end": 100
        }
      ],
      "visualMap": {
        "min": 0,
        "max": 100,
        "inRange": {
          "color": ["#50a3ba", "#eac736", "#d94e5d"]
        }
      }
    },
    
    // ✅ Custom properties (also supported)
    "dataFormat": {
      "xField": "date",
      "yField": "value"
    },
    "customProperty": "any value"
  },
  
  "styles": {
    "position": "relative",
    "zIndex": 10,
    // ✅ Any CSS property can be configured
    "width": "100%",
    "height": "100%",
    "minHeight": "300px",
    "borderRadius": "8px",
    "boxShadow": "0 2px 8px rgba(0, 0, 0, 0.1)"
  }
}
```ts

**Key Points:**
- ✅ **All ECharts options** can be configured in `config.options`
- ✅ **All plugin properties** (theme, renderer, responsive, etc.) can be configured
- ✅ **All nested objects** (title, tooltip, legend, grid, xAxis, yAxis, series, etc.) accept any ECharts properties
- ✅ **All CSS styles** can be configured in `styles`
- ✅ **Custom properties** are also supported
- ✅ **No restrictions** - the schema allows `additionalProperties: true` for maximum flexibility

### 4. Complete Example: Card Plugin

```json
{
  "id": "my-card",
  "pluginId": "card",
  "config": {
    // ✅ Content configuration
    "title": "Temperature",
    "value": "25°C",
    "subtitle": "Current",
    "icon": "🌡️",
    
    // ✅ Layout configuration
    "layout": "vertical",
    "alignment": {
      "horizontal": "center",
      "vertical": "center"
    },
    
    // ✅ Full style customization
    "cardStyle": {
      "backgroundColor": "transparent",
      "borderRadius": "12px",
      "padding": "20px",
      "border": "2px solid rgba(59, 130, 246, 0.6)",
      "boxShadow": "0 4px 12px rgba(59, 130, 246, 0.2)",
      "backdropFilter": "blur(10px)",
      "transition": "all 0.3s ease"
    },
    
    "titleStyle": {
      "color": "rgba(255, 255, 255, 0.9)",
      "fontSize": "14px",
      "fontWeight": "500",
      "textAlign": "center"
    },
    
    "valueStyle": {
      "color": "rgba(59, 130, 246, 1)",
      "fontSize": "28px",
      "fontWeight": "700",
      "textShadow": "0 2px 4px rgba(0, 0, 0, 0.2)"
    },
    
    "subtitleStyle": {
      "color": "rgba(255, 255, 255, 0.7)",
      "fontSize": "12px"
    },
    
    "iconStyle": {
      "fontSize": "36px",
      "filter": "drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2))"
    }
  }
}
```ts

### 5. Complete Example: Panel Plugin

```json
{
  "id": "my-panel",
  "pluginId": "panel",
  "config": {
    "title": "My Panel",
    "showHeader": true,
    
    // ✅ Header styling
    "headerStyle": {
      "padding": "16px 20px 12px 24px",
      "background": "linear-gradient(135deg, rgba(59, 130, 246, 0.15) 0%, transparent 100%)",
      "borderBottom": "2px solid",
      "borderImage": "linear-gradient(90deg, rgba(59, 130, 246, 0.5) 0%, transparent 100%) 1",
      "fontWeight": "700",
      "fontSize": "16px",
      "color": "#ffffff",
      "textShadow": "0 3px 12px rgba(0, 0, 0, 0.5)"
    },
    
    // ✅ Panel container styling
    "cardStyle": {
      "borderRadius": "20px",
      "backdropFilter": "blur(20px) saturate(200%)",
      "background": "linear-gradient(145deg, rgba(26, 32, 44, 0.65) 0%, rgba(30, 41, 59, 0.6) 100%)",
      "padding": "0",
      "overflow": "hidden",
      "transition": "all 0.4s cubic-bezier(0.4, 0, 0.2, 1)"
    },
    
    // ✅ Content area styling
    "contentStyle": {
      "padding": "24px 28px",
      "background": "linear-gradient(180deg, rgba(0, 0, 0, 0.08) 0%, transparent 100%)",
      "overflow": "auto"
    },
    
    // ✅ Layout configuration
    "layout": {
      "type": "grid",
      "gridColumns": 2,
      "gridRows": 2,
      "gap": 16
    }
  }
}
```ts

## Real-World Examples from Dashboard

### Example 1: Button Group with Full Styling

```json
{
  "id": "my-buttons",
  "pluginId": "button-group",
  "config": {
    "buttons": [
      {
        "id": "btn-1",
        "label": "Button 1",
        "buttonStyle": {
          "backgroundColor": "rgba(59, 130, 246, 1)",
          "textColor": "rgba(255, 255, 255, 0.95)",
          "borderColor": "rgba(59, 130, 246, 0.3)",
          "padding": "10px 20px",
          "borderRadius": "12px",
          "fontSize": "14px",
          "fontWeight": "600",
          "letterSpacing": "0.5px",
          "border": "1px solid rgba(59, 130, 246, 0.3)",
          "transition": "all 0.3s ease",
          "activeColor": "rgba(37, 99, 235, 1)",
          "hoverColor": "rgba(96, 165, 250, 1)"
        }
      }
    ],
    "containerStyle": {
      "padding": "0",
      "borderRadius": "20px",
      "border": "none"
    },
    "layout": {
      "direction": "row",
      "gap": "12px"
    },
    "alignment": {
      "horizontal": "center",
      "vertical": "top"
    }
  }
}
```ts

### Example 2: Table with Full Configuration

```json
{
  "id": "my-table",
  "pluginId": "table",
  "config": {
    "columns": [
      {
        "key": "name",
        "title": "Name",
        "width": "200px",
        "align": "left"
      }
    ],
    "tableStyle": {
      "borderRadius": "8px",
      "overflow": "hidden"
    },
    "headerStyle": {
      "backgroundColor": "rgba(59, 130, 246, 0.1)",
      "fontWeight": "600"
    },
    "rowStyle": {
      "borderBottom": "1px solid rgba(255, 255, 255, 0.1)"
    }
  }
}
```

## Configuration Categories

### 1. Functional Parameters

```json
{
  "config": {
    "chartType": "bar",           // Chart type
    "dataFormat": {               // Data mapping
      "xField": "date",
      "yField": "value"
    },
    "title": "My Chart",          // Content
    "showLegend": true            // Feature flags
  }
}
```

### 2. Style Objects

```json
{
  "config": {
    "cardStyle": {                // Container styles
      "backgroundColor": "#fff",
      "borderRadius": "12px",
      "padding": "20px"
    },
    "titleStyle": {               // Text styles
      "color": "#333",
      "fontSize": "16px",
      "fontWeight": "600"
    },
    "valueStyle": {               // Value styles
      "color": "#409EFF",
      "fontSize": "24px"
    }
  }
}
```

### 3. Nested Configuration

```json
{
  "config": {
    "xAxis": {                    // Nested config objects
      "type": "category",
      "axisLabel": {
        "show": true,
        "color": "#fff",
        "fontSize": 12
      },
      "axisLine": {
        "lineStyle": {
          "color": "#ccc",
          "width": 1
        }
      }
    }
  }
}
```

### 4. Layout Configuration

```json
{
  "config": {
    "layout": {
      "type": "grid",
      "gridColumns": 2,
      "gridRows": 2,
      "gap": 16
    },
    "alignment": {
      "horizontal": "center",
      "vertical": "center"
    }
  }
}
```ts

## Validation and Schema

### Plugin-Specific Schemas

Each plugin defines its own `configSchema` in `plugin-list.ts`:

```typescript
// In plugin-list.ts
export const pluginList: PluginListConfig = {
  // ...
  configSchema: {
    type: 'object',
    properties: {
      title: { type: 'string' },
      cardStyle: {
        type: 'object',
        properties: {
          backgroundColor: { type: 'string' },
          borderRadius: { type: 'string' }
          // ✅ Can define specific properties
        },
        additionalProperties: true  // ✅ But also allows any additional properties!
      }
    },
    additionalProperties: true  // ✅ Allows any custom properties!
  }
};
```ts

### Dashboard Schema Validation

The dashboard schema validates structure but **allows any properties** in `config`:

```json
{
  "config": {
    "type": "object",
    "description": "Plugin-specific configuration"
    // ✅ No additionalProperties: false - accepts ANY properties!
  }
}
```

## Best Practices

### 1. Organize Configuration Hierarchically

```json
{
  "config": {
    // Content
    "title": "My Chart",
    "subtitle": "Subtitle",
    
    // Functional
    "chartType": "bar",
    "dataFormat": { ... },
    
    // Styling (grouped by element)
    "cardStyle": { ... },
    "titleStyle": { ... },
    "valueStyle": { ... },
    
    // Layout
    "layout": { ... },
    "alignment": { ... }
  }
}
```

### 2. Use Consistent Naming

```json
{
  "config": {
    // ✅ Use consistent suffixes
    "cardStyle": { ... },      // Container style
    "headerStyle": { ... },    // Header style
    "contentStyle": { ... },   // Content style
    "titleStyle": { ... },     // Title style
    "valueStyle": { ... }      // Value style
  }
}
```

### 3. Leverage CSS Properties

```json
{
  "config": {
    "cardStyle": {
      // ✅ Standard CSS properties
      "backgroundColor": "#fff",
      "borderRadius": "12px",
      "padding": "20px",
      
      // ✅ Advanced CSS properties
      "backdropFilter": "blur(20px)",
      "transform": "translateZ(0)",
      "willChange": "transform",
      "transition": "all 0.3s ease",
      
      // ✅ CSS custom properties
      "--custom-color": "#409EFF"
    }
  }
}
```ts

## Limitations

### ❌ What Cannot Be Customized

1. **Plugin Structure**: You cannot change the plugin's internal structure (methods, lifecycle)
2. **Core Functionality**: You cannot override core plugin behavior (only configure it)
3. **Plugin Dependencies**: You cannot change which libraries a plugin uses

### ✅ What Can Be Customized

1. **All Visual Styling**: Colors, fonts, sizes, borders, shadows, etc.
2. **All Parameters**: Chart types, data formats, layout options, etc.
3. **All Behavior**: Event handlers, interactions, animations, etc.
4. **All Content**: Titles, labels, text, icons, etc.
5. **All Layout**: Positioning, sizing, alignment, gaps, etc.

## Styling System Priority

The platform implements a **three-layer styling system** that ensures all properties can be configured via dashboard JSON while providing sensible defaults and theme support:

**Priority Order (highest to lowest):**
1. **Dashboard JSON Schema** - Your configuration (highest priority, overrides everything)
2. **Built-in Theme** - Theme-specific styling (`theme.commonStyles[pluginType]`)
3. **Plugin Defaults** - Base default values (`src/config/defaults.ts`)

### How It Works

When you configure a plugin in dashboard JSON:

```json
{
  "id": "my-plugin",
  "pluginId": "panel-plugin",
  "config": {
    "cardStyle": {
      "backgroundColor": "#1a1a1a",
      "borderRadius": "12px"
    }
  }
}
```ts

The system merges configurations in this order:
1. Starts with plugin defaults (e.g., `borderRadius: '4px'`)
2. Applies theme styles (e.g., `backgroundColor: 'rgba(255, 255, 255, 0.05)'`)
3. **Your dashboard JSON overrides everything** (e.g., `backgroundColor: '#1a1a1a'`, `borderRadius: '12px'`)

**Result:** Your JSON configuration always takes precedence, ensuring complete control.

### Deep Merging

Nested style objects are deeply merged, so you can override specific properties:

```json
{
  "config": {
    "cardStyle": {
      "borderRadius": "12px"  // Only overrides borderRadius, keeps other properties from theme/defaults
    }
  }
}
```

For detailed information, see [Styling System Architecture](../core-mechanisms/STYLING_SYSTEM.md).

## Dashboard Element Styles Support

All dashboard elements support `styles` object for complete CSS customization:

### ✅ Elements with `styles` Support

1. **Navigation** - `navigation.styles`
2. **Header** - `header.styles` (newly added)
3. **Page** - `pages[].styles`
4. **Plugin** - `plugins[].styles`
5. **Global Background** - `globalBackground.containerStyle` (equivalent to styles)
6. **Background Config** - `background.styles`

### Example: Header Styles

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
      "borderRadius": "8px",
      "transition": "all 0.3s ease"
    }
  }
}
```

The `styles` object has **highest priority** and will override all other style configurations.

## Summary

✅ **Everything is customizable via dashboard JSON**  
✅ **`config` object accepts any properties**  
✅ **`styles` object accepts any CSS properties**  
✅ **All dashboard elements support `styles`** (navigation, header, page, plugin, background)  
✅ **All properties are passed directly to plugins**  
✅ **Plugins respect all configuration properties**  
✅ **Nested objects are fully supported**  
✅ **No restrictions on property names or values**  
✅ **Dashboard JSON has highest priority** - overrides themes and defaults

**The dashboard JSON schema is designed for complete customization - you have full control over every aspect of plugin appearance and behavior through JSON configuration!**

---

## Related Documentation

- 📖 **[Quick Start Guide](../json-schema/JSON_SCHEMA_QUICK_START.md)** | **[中文版](../json-schema/JSON_SCHEMA_QUICK_START_CN.md)** - Progressive examples from simple to complex
- 📚 **[Common Patterns](../json-schema/JSON_SCHEMA_COMMON_PATTERNS.md)** | **[中文版](../json-schema/JSON_SCHEMA_COMMON_PATTERNS_CN.md)** - Ready-to-use configuration templates
- 🏗️ **[Schema Architecture](../json-schema/JSON_SCHEMA_ARCHITECTURE.md)** | **[中文版](../json-schema/JSON_SCHEMA_ARCHITECTURE_CN.md)** - Detailed schema structure and definitions

