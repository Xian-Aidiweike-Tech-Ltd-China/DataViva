# JSON Schema Quick Start Guide

## 🎯 Getting Started in 5 Minutes

This guide shows you how to create dashboard configurations from simple to complex, using progressive examples.

---

## Level 1: Minimal Configuration ⭐

**The simplest possible plugin configuration - just 4 fields!**

```json
{
  "id": "my-card",
  "pluginId": "card",
  "position": {
    "gridColumn": { "start": 1, "end": 2 },
    "gridRow": { "start": 1, "end": 2 }
  },
  "config": {
    "title": "Temperature",
    "value": "25°C"
  }
}
```

**What you get:**
- ✅ A card showing "Temperature: 25°C"
- ✅ Default styling from theme
- ✅ Automatic layout positioning

**Use when:** You want a simple display with minimal configuration.

---

## Level 2: Basic Configuration ⭐⭐

**Add data source and basic styling**

```json
{
  "id": "temperature-card",
  "pluginId": "card",
  "dataSource": "environmental-metrics-source",
  "position": {
    "gridColumn": { "start": 1, "end": 2 },
    "gridRow": { "start": 1, "end": 2 }
  },
  "config": {
    "title": "Temperature",
    "dataFormat": {
      "valueField": "temperature.value"
    },
    "valueFormat": {
      "type": "number",
      "unit": "°C",
      "unitPosition": "suffix"
    },
    "cardStyle": {
      "borderRadius": "12px",
      "padding": "20px"
    }
  }
}
```

**What you get:**
- ✅ Live data from data source
- ✅ Formatted value with unit
- ✅ Custom border radius and padding
- ✅ Theme styles still apply (background, colors, etc.)

**Use when:** You need data binding and basic customization.

---

## Level 3: Styled Configuration ⭐⭐⭐

**Add custom styles and animations**

```json
{
  "id": "temperature-card",
  "pluginId": "card",
  "dataSource": "environmental-metrics-source",
  "position": {
    "gridColumn": { "start": 1, "end": 2 },
    "gridRow": { "start": 1, "end": 2 }
  },
  "config": {
    "title": "Temperature",
    "dataFormat": {
      "valueField": "temperature.value"
    },
    "valueFormat": {
      "type": "number",
      "unit": "°C",
      "unitPosition": "suffix",
      "numberFormat": {
        "minimumFractionDigits": 1,
        "maximumFractionDigits": 1
      }
    },
    "dataChangeAnimation": {
      "enabled": true,
      "type": "pulse",
      "duration": 600
    },
    "cardStyle": {
      "border": "2px solid rgba(59, 130, 246, 0.6)",
      "borderRadius": "20px",
      "boxShadow": "0 4px 12px rgba(59, 130, 246, 0.2)"
    },
    "titleStyle": {
      "fontSize": "14px",
      "color": "rgba(255, 255, 255, 0.9)"
    },
    "valueStyle": {
      "fontSize": "28px",
      "fontWeight": "700",
      "color": "rgba(59, 130, 246, 1)"
    }
  }
}
```

**What you get:**
- ✅ All Level 2 features
- ✅ Custom colors and borders
- ✅ Data change animations
- ✅ Typography customization

**Use when:** You want full visual control while keeping theme compatibility.

---

## Level 4: Advanced Configuration ⭐⭐⭐⭐

**Add events, nested configs, and complex layouts**

```json
{
  "id": "temperature-card",
  "pluginId": "card",
  "dataSource": "environmental-metrics-source",
  "position": {
    "gridColumn": { "start": 1, "end": 2 },
    "gridRow": { "start": 1, "end": 2 }
  },
  "styles": {
    "zIndex": 10,
    "transition": "all 0.3s ease"
  },
  "events": {
    "onClick": "card:temperature:clicked",
    "onHover": "card:temperature:hovered"
  },
  "config": {
    "title": "Temperature",
    "subtitle": "Real-time monitoring",
    "icon": "🌡️",
    "dataFormat": {
      "valueField": "temperature.value"
    },
    "valueFormat": {
      "type": "number",
      "unit": "°C",
      "unitPosition": "suffix",
      "numberFormat": {
        "minimumFractionDigits": 1,
        "maximumFractionDigits": 1,
        "useGrouping": false
      }
    },
    "dataChangeAnimation": {
      "enabled": true,
      "type": "pulse",
      "duration": 600,
      "easing": "ease-out",
      "target": "value"
    },
    "layout": "vertical",
    "alignment": {
      "horizontal": "center",
      "vertical": "center"
    },
    "cardStyle": {
      "border": "2px solid rgba(59, 130, 246, 0.6)",
      "borderRadius": "20px",
      "boxShadow": "0 4px 12px rgba(59, 130, 246, 0.2)",
      "height": "100%"
    },
    "titleStyle": {
      "fontSize": "14px",
      "fontWeight": "500",
      "color": "rgba(255, 255, 255, 0.9)",
      "marginBottom": "8px"
    },
    "valueStyle": {
      "fontSize": "28px",
      "fontWeight": "700",
      "color": "rgba(59, 130, 246, 1)",
      "lineHeight": "1.2"
    },
    "subtitleStyle": {
      "fontSize": "12px",
      "color": "rgba(255, 255, 255, 0.7)"
    },
    "iconStyle": {
      "fontSize": "36px",
      "opacity": 0.9
    },
    "clickable": true,
    "hoverEffect": true
  }
}
```

**What you get:**
- ✅ All Level 3 features
- ✅ Event handling
- ✅ Complex layout options
- ✅ Multiple style objects
- ✅ Interactive features

**Use when:** You need full control and interactivity.

---

## Common Configuration Patterns

### Pattern 1: Simple Display Card

```json
{
  "id": "simple-card",
  "pluginId": "card",
  "position": {
    "gridColumn": { "start": 1, "end": 2 },
    "gridRow": { "start": 1, "end": 2 }
  },
  "config": {
    "title": "Total Users",
    "value": "1,234"
  }
}
```

### Pattern 2: Data-Bound Card

```json
{
  "id": "data-card",
  "pluginId": "card",
  "dataSource": "my-data-source",
  "position": {
    "gridColumn": { "start": 1, "end": 2 },
    "gridRow": { "start": 1, "end": 2 }
  },
  "config": {
    "title": "Revenue",
    "dataFormat": {
      "valueField": "revenue"
    },
    "valueFormat": {
      "type": "currency",
      "currency": "USD"
    }
  }
}
```

### Pattern 3: Styled Card with Theme

```json
{
  "id": "styled-card",
  "pluginId": "card",
  "dataSource": "my-data-source",
  "position": {
    "gridColumn": { "start": 1, "end": 2 },
    "gridRow": { "start": 1, "end": 2 }
  },
  "config": {
    "title": "Sales",
    "dataFormat": {
      "valueField": "sales"
    },
    "cardStyle": {
      "border": "2px solid rgba(59, 130, 246, 0.6)",
      "boxShadow": "0 4px 12px rgba(59, 130, 246, 0.2)"
    }
  }
}
```

**Note:** Theme provides `backgroundColor`, `borderRadius`, `padding`, etc. You only override what you need!

### Pattern 4: Chart with Minimal Config

```json
{
  "id": "my-chart",
  "pluginId": "echarts",
  "dataSource": "chart-data-source",
  "position": {
    "gridColumn": { "start": 1, "end": 6 },
    "gridRow": { "start": 1, "end": 4 }
  },
  "config": {
    "chartType": "line",
    "xAxis": {
      "type": "category"
    },
    "yAxis": {
      "type": "value"
    }
  }
}
```

### Pattern 5: Chart with Full Customization

```json
{
  "id": "custom-chart",
  "pluginId": "echarts",
  "dataSource": "chart-data-source",
  "position": {
    "gridColumn": { "start": 1, "end": 6 },
    "gridRow": { "start": 1, "end": 4 }
  },
  "config": {
    "chartType": "bar",
    "title": {
      "text": "Monthly Sales",
      "left": "center"
    },
    "xAxis": {
      "type": "category",
      "data": ["Jan", "Feb", "Mar"],
      "axisLabel": {
        "color": "#fff",
        "fontSize": 12
      }
    },
    "yAxis": {
      "type": "value",
      "axisLabel": {
        "color": "#fff"
      }
    },
    "series": [{
      "type": "bar",
      "data": [120, 200, 150],
      "itemStyle": {
        "color": "#3b82f6"
      }
    }]
  }
}
```

---

## Key Principles

### 1. Start Simple, Add Complexity

✅ **Do:** Start with minimal config, add features as needed  
❌ **Don't:** Copy complex examples if you don't need all features

### 2. Use Theme for Defaults

✅ **Do:** Let theme provide defaults, only override what you need  
❌ **Don't:** Redefine everything - theme already provides good defaults

### 3. Leverage `additionalProperties: true`

✅ **Do:** Add any custom properties you need  
❌ **Don't:** Worry about schema validation blocking your custom properties

### 4. Progressive Enhancement

```
Level 1: Basic display
  ↓
Level 2: Add data source
  ↓
Level 3: Add styling
  ↓
Level 4: Add events and advanced features
```

---

## Schema Structure Summary

### Required Fields (Minimum)

```json
{
  "id": "string",           // Unique identifier
  "pluginId": "string",     // Plugin type (card, echarts, table, etc.)
  "position": {             // Layout position
    "gridColumn": { "start": 1, "end": 2 },
    "gridRow": { "start": 1, "end": 2 }
  },
  "config": {}              // Plugin configuration (can be empty!)
}
```

### Optional Fields (Add as needed)

```json
{
  "dataSource": "string",   // Data source ID
  "styles": {},             // CSS styles
  "events": {},              // Event handlers
  "version": "string"       // Plugin version
}
```

### Config Object (Fully Open)

The `config` object accepts **any properties**:
- ✅ Plugin-specific properties (title, chartType, etc.)
- ✅ Style objects (cardStyle, titleStyle, etc.)
- ✅ Nested configurations (xAxis, yAxis, etc.)
- ✅ Custom properties (your own fields)
- ✅ Deep nesting (any depth)

---

## Quick Reference

| Field | Required | Type | Description |
|-------|----------|------|-------------|
| `id` | ✅ Yes | string | Unique plugin instance ID |
| `pluginId` | ✅ Yes | string | Plugin type identifier |
| `position` | ✅ Yes | object | Grid position (gridColumn, gridRow) |
| `config` | ✅ Yes | object | Plugin configuration (can be empty) |
| `dataSource` | ❌ No | string | Data source ID |
| `styles` | ❌ No | object | CSS styles |
| `events` | ❌ No | object | Event handlers |
| `version` | ❌ No | string | Plugin version |

---

## Next Steps

- 📖 Read [Full Customization Guide](../dashboard/DASHBOARD_JSON_CUSTOMIZATION.md) for advanced features
- 📚 Check [Schema Architecture](./JSON_SCHEMA_ARCHITECTURE.md) for detailed schema structure
- 🎨 See [Theme System](../themes/THEME_SYSTEM.md) for styling options
- 🔌 Review [Plugin Development](../plugin-development/PLUGIN_DEVELOPMENT.md) for creating custom plugins

---

**Remember:** Start simple, add complexity as needed. The schema is designed to be flexible and forgiving! 🚀

