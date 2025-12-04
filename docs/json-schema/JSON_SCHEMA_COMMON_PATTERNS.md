# JSON Schema Common Configuration Patterns

This document provides ready-to-use configuration patterns for common dashboard scenarios.

---

## Table of Contents

1. [Card Plugin Patterns](#card-plugin-patterns)
2. [Chart Plugin Patterns](#chart-plugin-patterns)
3. [Table Plugin Patterns](#table-plugin-patterns)
4. [Panel Plugin Patterns](#panel-plugin-patterns)
5. [GIS Plugin Patterns](#gis-plugin-patterns)
6. [Data Source Patterns](#data-source-patterns)
7. [Layout Patterns](#layout-patterns)

---

## Card Plugin Patterns

### Pattern 1: Simple KPI Card

```json
{
  "id": "kpi-card",
  "pluginId": "card",
  "position": {
    "gridColumn": { "start": 1, "end": 2 },
    "gridRow": { "start": 1, "end": 2 }
  },
  "config": {
    "title": "Total Revenue",
    "value": "$1,234,567",
    "subtitle": "This month"
  }
}
```

### Pattern 2: Data-Bound Card with Formatting

```json
{
  "id": "revenue-card",
  "pluginId": "card",
  "dataSource": "sales-data",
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
      "currency": "USD",
      "numberFormat": {
        "useGrouping": true
      }
    }
  }
}
```

### Pattern 3: Card with Animation

```json
{
  "id": "animated-card",
  "pluginId": "card",
  "dataSource": "metrics-source",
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
      "unit": "°C"
    },
    "dataChangeAnimation": {
      "enabled": true,
      "type": "pulse",
      "duration": 600,
      "target": "value"
    }
  }
}
```

### Pattern 4: Styled Card (Theme + Custom)

```json
{
  "id": "styled-card",
  "pluginId": "card",
  "dataSource": "metrics-source",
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
    },
    "valueStyle": {
      "color": "rgba(59, 130, 246, 1)",
      "fontSize": "28px"
    }
  }
}
```

**Note:** Theme provides `backgroundColor`, `borderRadius`, `padding`, etc. You only override borders and colors!

### Pattern 5: Interactive Card

```json
{
  "id": "interactive-card",
  "pluginId": "card",
  "dataSource": "metrics-source",
  "position": {
    "gridColumn": { "start": 1, "end": 2 },
    "gridRow": { "start": 1, "end": 2 }
  },
  "events": {
    "onClick": "card:clicked",
    "onHover": "card:hovered"
  },
  "config": {
    "title": "Click me!",
    "value": "100",
    "clickable": true,
    "hoverEffect": true
  }
}
```

---

## Chart Plugin Patterns

### Pattern 1: Simple Line Chart

```json
{
  "id": "line-chart",
  "pluginId": "echarts",
  "dataSource": "time-series-data",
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

### Pattern 2: Bar Chart with Customization

```json
{
  "id": "bar-chart",
  "pluginId": "echarts",
  "dataSource": "sales-data",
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
      "itemStyle": {
        "color": "#3b82f6"
      }
    }]
  }
}
```

### Pattern 3: Pie Chart

```json
{
  "id": "pie-chart",
  "pluginId": "echarts",
  "dataSource": "category-data",
  "position": {
    "gridColumn": { "start": 1, "end": 4 },
    "gridRow": { "start": 1, "end": 4 }
  },
  "config": {
    "chartType": "pie",
    "series": [{
      "type": "pie",
      "radius": "60%",
      "label": {
        "show": true,
        "formatter": "{b}: {c} ({d}%)"
      }
    }]
  }
}
```

---

## Table Plugin Patterns

### Pattern 1: Simple Data Table

```json
{
  "id": "data-table",
  "pluginId": "table",
  "dataSource": "table-data",
  "position": {
    "gridColumn": { "start": 1, "end": 12 },
    "gridRow": { "start": 1, "end": 6 }
  },
  "config": {
    "columns": [
      { "key": "name", "title": "Name" },
      { "key": "value", "title": "Value" },
      { "key": "status", "title": "Status" }
    ]
  }
}
```

### Pattern 2: Table with Sorting and Filtering

```json
{
  "id": "advanced-table",
  "pluginId": "table",
  "dataSource": "table-data",
  "position": {
    "gridColumn": { "start": 1, "end": 12 },
    "gridRow": { "start": 1, "end": 6 }
  },
  "config": {
    "columns": [
      { "key": "name", "title": "Name", "sortable": true },
      { "key": "value", "title": "Value", "sortable": true, "type": "number" },
      { "key": "status", "title": "Status", "filterable": true }
    ],
    "pagination": {
      "enabled": true,
      "pageSize": 10
    }
  }
}
```

---

## Panel Plugin Patterns

### Pattern 1: Simple Panel Container

```json
{
  "id": "my-panel",
  "pluginId": "panel",
  "position": {
    "gridColumn": { "start": 1, "end": 6 },
    "gridRow": { "start": 1, "end": 6 }
  },
  "config": {
    "title": "Metrics Panel",
    "children": [
      {
        "id": "card-1",
        "pluginId": "card",
        "config": {
          "title": "Card 1",
          "value": "100"
        }
      }
    ]
  }
}
```

### Pattern 2: Panel with Header Styling

```json
{
  "id": "styled-panel",
  "pluginId": "panel",
  "position": {
    "gridColumn": { "start": 1, "end": 6 },
    "gridRow": { "start": 1, "end": 6 }
  },
  "config": {
    "title": "Metrics",
    "showHeader": true,
    "headerStyle": {
      "backgroundColor": "rgba(59, 130, 246, 0.1)",
      "padding": "16px",
      "borderBottom": "1px solid rgba(59, 130, 246, 0.3)"
    },
    "contentStyle": {
      "padding": "20px"
    },
    "children": []
  }
}
```

---

## GIS Plugin Patterns

### Pattern 1: Simple Map View

```json
{
  "id": "map-view",
  "pluginId": "gis",
  "position": {
    "gridColumn": { "start": 1, "end": 12 },
    "gridRow": { "start": 1, "end": 8 }
  },
  "config": {
    "accessToken": "your-cesium-token",
    "initialView": {
      "longitude": 108.94234,
      "latitude": 34.26101,
      "height": 1500,
      "coordinateSystem": "WGS84"
    }
  }
}
```

### Pattern 2: Map with Entities

```json
{
  "id": "map-with-markers",
  "pluginId": "gis",
  "position": {
    "gridColumn": { "start": 1, "end": 12 },
    "gridRow": { "start": 1, "end": 8 }
  },
  "config": {
    "accessToken": "your-cesium-token",
    "initialView": {
      "longitude": 108.94234,
      "latitude": 34.26101,
      "height": 1500
    },
    "entities": [
      {
        "id": "marker-1",
        "type": "point",
        "position": {
          "longitude": 108.94234,
          "latitude": 34.26101,
          "height": 0
        },
        "style": {
          "color": "#3b82f6",
          "size": 10
        }
      }
    ]
  }
}
```

---

## Data Source Patterns

### Pattern 1: HTTP API Data Source

```json
{
  "id": "api-data-source",
  "type": "http",
  "endpoint": "https://api.example.com/data",
  "enableRefresh": true,
  "refreshInterval": 5000,
  "dataSchema": {
    "type": "array",
    "itemFields": {
      "id": "string",
      "name": "string",
      "value": "number"
    }
  }
}
```

### Pattern 2: Static Data Source

```json
{
  "id": "static-data-source",
  "type": "static",
  "data": [
    { "id": 1, "name": "Item 1", "value": 100 },
    { "id": 2, "name": "Item 2", "value": 200 }
  ],
  "dataSchema": {
    "type": "array",
    "itemFields": {
      "id": "number",
      "name": "string",
      "value": "number"
    }
  }
}
```

---

## Layout Patterns

### Pattern 1: Grid Layout (12 columns)

```json
{
  "layout": {
    "type": "grid",
    "grid": {
      "columns": 12,
      "gap": "16px"
    }
  },
  "plugins": [
    {
      "id": "card-1",
      "position": {
        "gridColumn": { "start": 1, "end": 4 },
        "gridRow": { "start": 1, "end": 2 }
      }
    },
    {
      "id": "card-2",
      "position": {
        "gridColumn": { "start": 4, "end": 7 },
        "gridRow": { "start": 1, "end": 2 }
      }
    },
    {
      "id": "chart-1",
      "position": {
        "gridColumn": { "start": 1, "end": 12 },
        "gridRow": { "start": 2, "end": 6 }
      }
    }
  ]
}
```

### Pattern 2: Responsive Layout

```json
{
  "layout": {
    "type": "responsive",
    "breakpoints": {
      "mobile": { "maxWidth": 768 },
      "tablet": { "minWidth": 769, "maxWidth": 1024 },
      "desktop": { "minWidth": 1025 }
    }
  }
}
```

---

## Best Practices

### 1. Use Theme for Defaults

✅ **Good:**
```json
{
  "config": {
    "cardStyle": {
      "border": "2px solid rgba(59, 130, 246, 0.6)"
    }
  }
}
```
Theme provides: `backgroundColor`, `borderRadius`, `padding`, etc.

❌ **Avoid:**
```json
{
  "config": {
    "cardStyle": {
      "backgroundColor": "transparent",
      "borderRadius": "20px",
      "padding": "20px",
      "border": "2px solid rgba(59, 130, 246, 0.6)"
    }
  }
}
```
Redefining theme defaults makes maintenance harder.

### 2. Progressive Configuration

Start with minimal config, add features as needed:

```json
// Step 1: Basic
{ "config": { "title": "Card", "value": "100" } }

// Step 2: Add data
{ "dataSource": "source", "config": { "dataFormat": { "valueField": "value" } } }

// Step 3: Add styling
{ "config": { "cardStyle": { "border": "..." } } }

// Step 4: Add animation
{ "config": { "dataChangeAnimation": { "enabled": true } } }
```

### 3. Reuse Patterns

Create template configurations for common patterns:

```json
{
  "cardTemplate": {
    "pluginId": "card",
    "config": {
      "layout": "vertical",
      "alignment": { "horizontal": "center", "vertical": "center" }
    }
  }
}
```

---

## Quick Reference

### Minimal Plugin Config
```json
{
  "id": "plugin-id",
  "pluginId": "card",
  "position": { "gridColumn": { "start": 1, "end": 2 }, "gridRow": { "start": 1, "end": 2 } },
  "config": {}
}
```

### Common Position Values
- **Full width:** `{ "start": 1, "end": 12 }`
- **Half width:** `{ "start": 1, "end": 6 }` or `{ "start": 7, "end": 12 }`
- **Third width:** `{ "start": 1, "end": 4 }`
- **Quarter width:** `{ "start": 1, "end": 3 }`

### Common Style Overrides
- **Border only:** `{ "border": "2px solid rgba(59, 130, 246, 0.6)" }`
- **Color only:** `{ "valueStyle": { "color": "rgba(59, 130, 246, 1)" } }`
- **Size only:** `{ "valueStyle": { "fontSize": "28px" } }`

---

**Remember:** These patterns are starting points. Customize as needed! 🎨

