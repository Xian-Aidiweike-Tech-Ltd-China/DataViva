# JSON Schema 快速开始指南

## 🎯 5 分钟快速上手

本指南将展示如何从简单到复杂创建仪表板配置，使用渐进式示例。

---

## 级别 1：最小配置 ⭐

**最简单的插件配置 - 仅需 4 个字段！**

```json
{
  "id": "my-card",
  "pluginId": "card",
  "position": {
    "gridColumn": { "start": 1, "end": 2 },
    "gridRow": { "start": 1, "end": 2 }
  },
  "config": {
    "title": "温度",
    "value": "25°C"
  }
}
```

**您将得到：**
- ✅ 显示 "温度: 25°C" 的卡片
- ✅ 来自主题的默认样式
- ✅ 自动布局定位

**适用场景：** 需要简单显示，最小配置。

---

## 级别 2：基础配置 ⭐⭐

**添加数据源和基础样式**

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
    "title": "温度",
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

**您将得到：**
- ✅ 来自数据源的实时数据
- ✅ 带单位的格式化值
- ✅ 自定义圆角和内边距
- ✅ 主题样式仍然生效（背景、颜色等）

**适用场景：** 需要数据绑定和基础自定义。

---

## 级别 3：样式配置 ⭐⭐⭐

**添加自定义样式和动画**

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
    "title": "温度",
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

**您将得到：**
- ✅ 级别 2 的所有功能
- ✅ 自定义颜色和边框
- ✅ 数据变化动画
- ✅ 字体样式自定义

**适用场景：** 需要完整的视觉控制，同时保持主题兼容性。

---

## 级别 4：高级配置 ⭐⭐⭐⭐

**添加事件、嵌套配置和复杂布局**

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
    "title": "温度",
    "subtitle": "实时监控",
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

**您将得到：**
- ✅ 级别 3 的所有功能
- ✅ 事件处理
- ✅ 复杂布局选项
- ✅ 多个样式对象
- ✅ 交互功能

**适用场景：** 需要完整控制和交互性。

---

## 常见配置模式

### 模式 1：简单显示卡片

```json
{
  "id": "simple-card",
  "pluginId": "card",
  "position": {
    "gridColumn": { "start": 1, "end": 2 },
    "gridRow": { "start": 1, "end": 2 }
  },
  "config": {
    "title": "总用户数",
    "value": "1,234"
  }
}
```

### 模式 2：数据绑定卡片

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
    "title": "收入",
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

### 模式 3：带主题的样式卡片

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
    "title": "销售额",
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

**注意：** 主题提供 `backgroundColor`、`borderRadius`、`padding` 等。您只需覆盖需要的部分！

### 模式 4：最小配置图表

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

### 模式 5：完全自定义图表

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
      "text": "月度销售额",
      "left": "center"
    },
    "xAxis": {
      "type": "category",
      "data": ["一月", "二月", "三月"],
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

## 关键原则

### 1. 从简单开始，逐步增加复杂度

✅ **应该：** 从最小配置开始，根据需要添加功能  
❌ **不应该：** 如果不需要所有功能，不要复制复杂示例

### 2. 使用主题作为默认值

✅ **应该：** 让主题提供默认值，只覆盖需要的部分  
❌ **不应该：** 重新定义所有内容 - 主题已经提供了良好的默认值

### 3. 利用 `additionalProperties: true`

✅ **应该：** 添加任何需要的自定义属性  
❌ **不应该：** 担心 schema 验证会阻止您的自定义属性

### 4. 渐进式增强

```
级别 1: 基础显示
  ↓
级别 2: 添加数据源
  ↓
级别 3: 添加样式
  ↓
级别 4: 添加事件和高级功能
```

---

## Schema 结构总结

### 必需字段（最小配置）

```json
{
  "id": "string",           // 唯一标识符
  "pluginId": "string",     // 插件类型 (card, echarts, table, 等)
  "position": {             // 布局位置
    "gridColumn": { "start": 1, "end": 2 },
    "gridRow": { "start": 1, "end": 2 }
  },
  "config": {}              // 插件配置（可以为空！）
}
```

### 可选字段（根据需要添加）

```json
{
  "dataSource": "string",   // 数据源 ID
  "styles": {},             // CSS 样式
  "events": {},              // 事件处理器
  "version": "string"       // 插件版本
}
```

### Config 对象（完全开放）

`config` 对象接受**任何属性**：
- ✅ 插件特定属性（title, chartType, 等）
- ✅ 样式对象（cardStyle, titleStyle, 等）
- ✅ 嵌套配置（xAxis, yAxis, 等）
- ✅ 自定义属性（您自己的字段）
- ✅ 深层嵌套（任意深度）

---

## 快速参考

| 字段 | 必需 | 类型 | 描述 |
|-------|----------|------|-------------|
| `id` | ✅ 是 | string | 唯一插件实例 ID |
| `pluginId` | ✅ 是 | string | 插件类型标识符 |
| `position` | ✅ 是 | object | 网格位置 (gridColumn, gridRow) |
| `config` | ✅ 是 | object | 插件配置（可以为空） |
| `dataSource` | ❌ 否 | string | 数据源 ID |
| `styles` | ❌ 否 | object | CSS 样式 |
| `events` | ❌ 否 | object | 事件处理器 |
| `version` | ❌ 否 | string | 插件版本 |

---

## 下一步

- 📖 阅读 [完整自定义指南](../dashboard/DASHBOARD_JSON_CUSTOMIZATION.md) 了解高级功能
- 📚 查看 [Schema 架构](./JSON_SCHEMA_ARCHITECTURE_CN.md) 了解详细的 schema 结构
- 🎨 参阅 [主题系统](../themes/THEME_SYSTEM.md) 了解样式选项
- 🔌 查看 [插件开发](../plugin-development/PLUGIN_DEVELOPMENT.md) 了解如何创建自定义插件

---

**记住：** 从简单开始，根据需要增加复杂度。Schema 设计为灵活且宽容的！🚀

