# JSON Schema 常见配置模式

本文档提供常见仪表板场景的即用配置模式。

---

## 目录

1. [卡片插件模式](#卡片插件模式)
2. [图表插件模式](#图表插件模式)
3. [表格插件模式](#表格插件模式)
4. [面板插件模式](#面板插件模式)
5. [GIS 插件模式](#gis-插件模式)
6. [数据源模式](#数据源模式)
7. [布局模式](#布局模式)

---

## 卡片插件模式

### 模式 1：简单 KPI 卡片

```json
{
  "id": "kpi-card",
  "pluginId": "card",
  "position": {
    "gridColumn": { "start": 1, "end": 2 },
    "gridRow": { "start": 1, "end": 2 }
  },
  "config": {
    "title": "总收入",
    "value": "$1,234,567",
    "subtitle": "本月"
  }
}
```

### 模式 2：带格式化的数据绑定卡片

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
    "title": "收入",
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

### 模式 3：带动画的卡片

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
    "title": "温度",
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

### 模式 4：样式卡片（主题 + 自定义）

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
    "title": "销售额",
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

**注意：** 主题提供 `backgroundColor`、`borderRadius`、`padding` 等。您只需覆盖边框和颜色！

### 模式 5：交互式卡片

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
    "title": "点击我！",
    "value": "100",
    "clickable": true,
    "hoverEffect": true
  }
}
```

---

## 图表插件模式

### 模式 1：简单折线图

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

### 模式 2：自定义柱状图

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
      "text": "月度销售额",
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

### 模式 3：饼图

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

## 表格插件模式

### 模式 1：简单数据表格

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
      { "key": "name", "title": "名称" },
      { "key": "value", "title": "值" },
      { "key": "status", "title": "状态" }
    ]
  }
}
```

### 模式 2：带排序和筛选的表格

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
      { "key": "name", "title": "名称", "sortable": true },
      { "key": "value", "title": "值", "sortable": true, "type": "number" },
      { "key": "status", "title": "状态", "filterable": true }
    ],
    "pagination": {
      "enabled": true,
      "pageSize": 10
    }
  }
}
```

---

## 面板插件模式

### 模式 1：简单面板容器

```json
{
  "id": "my-panel",
  "pluginId": "panel",
  "position": {
    "gridColumn": { "start": 1, "end": 6 },
    "gridRow": { "start": 1, "end": 6 }
  },
  "config": {
    "title": "指标面板",
    "children": [
      {
        "id": "card-1",
        "pluginId": "card",
        "config": {
          "title": "卡片 1",
          "value": "100"
        }
      }
    ]
  }
}
```

### 模式 2：带标题样式的面板

```json
{
  "id": "styled-panel",
  "pluginId": "panel",
  "position": {
    "gridColumn": { "start": 1, "end": 6 },
    "gridRow": { "start": 1, "end": 6 }
  },
  "config": {
    "title": "指标",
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

## GIS 插件模式

### 模式 1：简单地图视图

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

### 模式 2：带标记的地图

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

## 数据源模式

### 模式 1：HTTP API 数据源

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

### 模式 2：静态数据源

```json
{
  "id": "static-data-source",
  "type": "static",
  "data": [
    { "id": 1, "name": "项目 1", "value": 100 },
    { "id": 2, "name": "项目 2", "value": 200 }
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

## 布局模式

### 模式 1：网格布局（12 列）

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

### 模式 2：响应式布局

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

## 最佳实践

### 1. 使用主题作为默认值

✅ **好的做法：**
```json
{
  "config": {
    "cardStyle": {
      "border": "2px solid rgba(59, 130, 246, 0.6)"
    }
  }
}
```
主题提供：`backgroundColor`、`borderRadius`、`padding` 等。

❌ **避免：**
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
重新定义主题默认值会使维护变得困难。

### 2. 渐进式配置

从最小配置开始，根据需要添加功能：

```json
// 步骤 1: 基础
{ "config": { "title": "卡片", "value": "100" } }

// 步骤 2: 添加数据
{ "dataSource": "source", "config": { "dataFormat": { "valueField": "value" } } }

// 步骤 3: 添加样式
{ "config": { "cardStyle": { "border": "..." } } }

// 步骤 4: 添加动画
{ "config": { "dataChangeAnimation": { "enabled": true } } }
```

### 3. 重用模式

为常见模式创建模板配置：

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

## 快速参考

### 最小插件配置
```json
{
  "id": "plugin-id",
  "pluginId": "card",
  "position": { "gridColumn": { "start": 1, "end": 2 }, "gridRow": { "start": 1, "end": 2 } },
  "config": {}
}
```

### 常见位置值
- **全宽：** `{ "start": 1, "end": 12 }`
- **半宽：** `{ "start": 1, "end": 6 }` 或 `{ "start": 7, "end": 12 }`
- **三分之一宽：** `{ "start": 1, "end": 4 }`
- **四分之一宽：** `{ "start": 1, "end": 3 }`

### 常见样式覆盖
- **仅边框：** `{ "border": "2px solid rgba(59, 130, 246, 0.6)" }`
- **仅颜色：** `{ "valueStyle": { "color": "rgba(59, 130, 246, 1)" } }`
- **仅大小：** `{ "valueStyle": { "fontSize": "28px" } }`

---

**记住：** 这些模式是起点。根据需要自定义！🎨

