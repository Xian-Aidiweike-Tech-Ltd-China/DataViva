# ECharts Chart Data Formats

This document provides comprehensive data format examples for all 21 ECharts chart types supported by the plugin.

## Table of Contents

- [Basic Charts](#basic-charts)
- [Special Charts](#special-charts)
- [Relationship Charts](#relationship-charts)
- [Tree Charts](#tree-charts)
- [Geographic Charts](#geographic-charts)
- [Advanced Charts](#advanced-charts)
- [Custom Charts](#custom-charts)

---

## Basic Charts

### 1. Line Chart (`line`)

**Data Format**: Array of numbers or array of objects

```json
{
  "options": {
    "xAxis": {
      "type": "category",
      "data": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    },
    "yAxis": { "type": "value" },
    "series": [{
      "type": "line",
      "data": [820, 932, 901, 934, 1290, 1330, 1320]
    }]
  }
}
```

**Alternative Format** (with data source):
```json
{
  "options": {
    "series": [{
      "type": "line",
      "data": [
        { "value": 820, "name": "Mon" },
        { "value": 932, "name": "Tue" }
      ]
    }]
  }
}
```

### 2. Bar Chart (`bar`)

**Data Format**: Array of numbers

```json
{
  "options": {
    "xAxis": {
      "type": "category",
      "data": ["Product A", "Product B", "Product C"]
    },
    "yAxis": { "type": "value" },
    "series": [{
      "type": "bar",
      "data": [120, 200, 150]
    }]
  }
}
```

### 3. Pie Chart (`pie`)

**Data Format**: Array of objects with `name` and `value`

```json
{
  "options": {
    "series": [{
      "type": "pie",
      "radius": "50%",
      "data": [
        { "value": 1048, "name": "Search Engine" },
        { "value": 735, "name": "Direct" },
        { "value": 580, "name": "Email" }
      ]
    }]
  }
}
```

**Alternative Format** (key-value object):
```json
{
  "options": {
    "series": [{
      "type": "pie",
      "data": [
        { "name": "A", "value": 10 },
        { "name": "B", "value": 20 }
      ]
    }]
  }
}
```

### 4. Scatter Chart (`scatter`)

**Data Format**: Array of coordinate pairs `[x, y]`

```json
{
  "options": {
    "xAxis": { "type": "value" },
    "yAxis": { "type": "value" },
    "series": [{
      "type": "scatter",
      "data": [[10, 20], [15, 25], [20, 30], [25, 35]]
    }]
  }
}
```

**Alternative Format** (object array):
```json
{
  "options": {
    "series": [{
      "type": "scatter",
      "data": [
        { "value": [10, 20], "name": "Point 1" },
        { "value": [15, 25], "name": "Point 2" }
      ]
    }]
  }
}
```

### 5. Area Chart (`area`)

**Data Format**: Same as line chart, with `areaStyle` property

```json
{
  "options": {
    "xAxis": { "type": "category", "data": ["Mon", "Tue", "Wed"] },
    "yAxis": { "type": "value" },
    "series": [{
      "type": "line",
      "areaStyle": {},
      "data": [820, 932, 901]
    }]
  }
}
```

### 6. Funnel Chart (`funnel`)

**Data Format**: Array of objects with `name` and `value`

```json
{
  "options": {
    "series": [{
      "type": "funnel",
      "data": [
        { "value": 60, "name": "Visit" },
        { "value": 40, "name": "Inquiry" },
        { "value": 20, "name": "Order" },
        { "value": 10, "name": "Click" }
      ]
    }]
  }
}
```

---

## Special Charts

### 7. Radar Chart (`radar`)

**Data Format**: Requires `radar` indicator configuration and array of value arrays

```json
{
  "options": {
    "radar": {
      "indicator": [
        { "name": "Sales", "max": 6500 },
        { "name": "Administration", "max": 16000 },
        { "name": "Information Technology", "max": 30000 }
      ]
    },
    "series": [{
      "type": "radar",
      "data": [
        {
          "value": [4200, 3000, 20000],
          "name": "Budget"
        },
        {
          "value": [5000, 14000, 28000],
          "name": "Spending"
        }
      ]
    }]
  }
}
```

### 8. Gauge Chart (`gauge`)

**Data Format**: Array with single object containing `value`

```json
{
  "options": {
    "series": [{
      "type": "gauge",
      "data": [{ "value": 50, "name": "Speed" }],
      "min": 0,
      "max": 100
    }]
  }
}
```

**Single Value Format**:
```json
{
  "options": {
    "series": [{
      "type": "gauge",
      "data": [{ "value": 75 }]
    }]
  }
}
```

### 9. Heatmap (`heatmap`)

**Data Format**: Array of `[x, y, value]` triplets

```json
{
  "options": {
    "xAxis": {
      "type": "category",
      "data": ["Mon", "Tue", "Wed", "Thu", "Fri"]
    },
    "yAxis": {
      "type": "category",
      "data": ["Morning", "Afternoon", "Evening"]
    },
    "series": [{
      "type": "heatmap",
      "data": [
        [0, 0, 5], [0, 1, 1], [0, 2, 0],
        [1, 0, 2], [1, 1, 0], [1, 2, 2]
      ]
    }]
  }
}
```

### 10. Candlestick Chart (`candlestick`)

**Data Format**: Array of `[open, close, low, high]` quadruplets

```json
{
  "options": {
    "xAxis": {
      "type": "category",
      "data": ["Mon", "Tue", "Wed", "Thu", "Fri"]
    },
    "yAxis": { "type": "value" },
    "series": [{
      "type": "candlestick",
      "data": [
        [20, 34, 10, 38],
        [40, 35, 30, 50],
        [31, 38, 33, 44],
        [38, 15, 5, 42],
        [20, 25, 15, 30]
      ]
    }]
  }
}
```

### 11. Boxplot Chart (`boxplot`)

**Data Format**: Array of `[min, Q1, median, Q3, max]` quintuplets

```json
{
  "options": {
    "xAxis": {
      "type": "category",
      "data": ["Category A", "Category B", "Category C"]
    },
    "yAxis": { "type": "value" },
    "series": [{
      "type": "boxplot",
      "data": [
        [850, 900, 950, 980, 1070],
        [960, 1000, 1010, 1030, 1100],
        [880, 920, 950, 990, 1060]
      ]
    }]
  }
}
```

### 12. Effect Scatter Chart (`effectScatter`)

**Data Format**: Same as scatter chart

```json
{
  "options": {
    "xAxis": { "type": "value" },
    "yAxis": { "type": "value" },
    "series": [{
      "type": "effectScatter",
      "data": [[10, 20], [15, 25], [20, 30]]
    }]
  }
}
```

---

## Relationship Charts

### 13. Graph Chart (`graph`)

**Data Format**: Requires `nodes` and `links` arrays (not in `data`)

```json
{
  "options": {
    "series": [{
      "type": "graph",
      "data": [],  // data can be empty
      "nodes": [
        { "id": "1", "name": "Node 1", "value": 10 },
        { "id": "2", "name": "Node 2", "value": 20 },
        { "id": "3", "name": "Node 3", "value": 15 }
      ],
      "links": [
        { "source": "1", "target": "2", "value": 5 },
        { "source": "2", "target": "3", "value": 3 }
      ]
    }]
  }
}
```

### 14. Sankey Diagram (`sankey`)

**Data Format**: Requires `nodes` and `links` arrays

```json
{
  "options": {
    "series": [{
      "type": "sankey",
      "data": [],  // data can be empty
      "nodes": [
        { "name": "Source A" },
        { "name": "Source B" },
        { "name": "Target 1" },
        { "name": "Target 2" }
      ],
      "links": [
        { "source": "Source A", "target": "Target 1", "value": 5 },
        { "source": "Source A", "target": "Target 2", "value": 3 },
        { "source": "Source B", "target": "Target 1", "value": 8 }
      ]
    }]
  }
}
```

### 15. Lines Chart (`lines`)

**Data Format**: Array of objects with `coords` array

```json
{
  "options": {
    "geo": {
      "map": "china"
    },
    "series": [{
      "type": "lines",
      "data": [
        {
          "coords": [[116.7, 39.53], [121.48, 31.22]],
          "lineStyle": { "color": "#ff6e76" }
        },
        {
          "coords": [[116.7, 39.53], [104.06, 30.67]],
          "lineStyle": { "color": "#ff6e76" }
        }
      ]
    }]
  }
}
```

---

## Tree Charts

### 16. Treemap Chart (`treemap`)

**Data Format**: Hierarchical tree structure

```json
{
  "options": {
    "series": [{
      "type": "treemap",
      "data": [
        {
          "name": "Root",
          "value": 100,
          "children": [
            {
              "name": "Category A",
              "value": 50,
              "children": [
                { "name": "Item A1", "value": 30 },
                { "name": "Item A2", "value": 20 }
              ]
            },
            {
              "name": "Category B",
              "value": 50,
              "children": [
                { "name": "Item B1", "value": 25 },
                { "name": "Item B2", "value": 25 }
              ]
            }
          ]
        }
      ]
    }]
  }
}
```

### 17. Sunburst Chart (`sunburst`)

**Data Format**: Same hierarchical structure as treemap

```json
{
  "options": {
    "series": [{
      "type": "sunburst",
      "data": [
        {
          "name": "Root",
          "value": 100,
          "children": [
            {
              "name": "Level 1 - A",
              "value": 50,
              "children": [
                { "name": "Level 2 - A1", "value": 30 },
                { "name": "Level 2 - A2", "value": 20 }
              ]
            },
            {
              "name": "Level 1 - B",
              "value": 50,
              "children": [
                { "name": "Level 2 - B1", "value": 25 },
                { "name": "Level 2 - B2", "value": 25 }
              ]
            }
          ]
        }
      ]
    }]
  }
}
```

---

## Geographic Charts

### 18. Map Chart (`map`)

**Data Format**: Array of objects with `name` and `value`

```json
{
  "options": {
    "geo": {
      "map": "china"
    },
    "series": [{
      "type": "map",
      "data": [
        { "name": "北京", "value": 177 },
        { "name": "上海", "value": 42 },
        { "name": "广东", "value": 102 }
      ]
    }]
  }
}
```

---

## Advanced Charts

### 19. Parallel Coordinates (`parallel`)

**Data Format**: Requires `parallelAxis` configuration and array of value arrays

```json
{
  "options": {
    "parallelAxis": [
      { "dim": 0, "name": "Price" },
      { "dim": 1, "name": "Net Weight" },
      { "dim": 2, "name": "Amount" },
      { "dim": 3, "name": "Score" }
    ],
    "series": [{
      "type": "parallel",
      "data": [
        [12.99, 100, 82, "A"],
        [9.99, 80, 77, "A"],
        [20, 120, 60, "B"]
      ]
    }]
  }
}
```

### 20. Pictorial Bar Chart (`pictorialBar`)

**Data Format**: Array of objects with `name` and `value`

```json
{
  "options": {
    "xAxis": {
      "type": "category",
      "data": ["Mon", "Tue", "Wed", "Thu", "Fri"]
    },
    "yAxis": { "type": "value" },
    "series": [{
      "type": "pictorialBar",
      "data": [
        { "value": 120, "name": "Mon" },
        { "value": 200, "name": "Tue" },
        { "value": 150, "name": "Wed" }
      ],
      "symbol": "rect"
    }]
  }
}
```

### 21. Theme River Chart (`themeRiver`)

**Data Format**: Requires `singleAxis` configuration and array of `[date, value, name]` triplets

```json
{
  "options": {
    "singleAxis": {
      "type": "time"
    },
    "series": [{
      "type": "themeRiver",
      "data": [
        ["2015/11/08", 10, "Theme A"],
        ["2015/11/09", 15, "Theme A"],
        ["2015/11/10", 35, "Theme A"],
        ["2015/11/08", 35, "Theme B"],
        ["2015/11/09", 36, "Theme B"],
        ["2015/11/10", 37, "Theme B"]
      ]
    }]
  }
}
```

---

## Custom Charts

### 22. Custom Series (`custom`)

**Data Format**: Fully customizable, depends on custom renderer implementation

```json
{
  "options": {
    "series": [{
      "type": "custom",
      "renderItem": "function(params, api) { ... }",
      "data": [/* custom data format */]
    }]
  }
}
```

---

## Data Source Integration

All chart types support automatic data mapping from `UnifiedDataSet` format. The plugin will automatically detect data patterns and map them to the appropriate chart format.

### Example with Data Source

```json
{
  "id": "my-chart",
  "pluginId": "echarts",
  "dataSource": "my-data-source",
  "config": {
    "options": {
      "series": [{
        "type": "line"
      }]
    }
  }
}
```

The plugin will automatically:
1. Fetch data from the data source
2. Detect the data pattern
3. Map it to the appropriate chart format
4. Render the chart

---

## Notes

- **Graph and Sankey**: These chart types require `nodes` and `links` properties directly on the series object, not in the `data` array. The `data` array can be empty.
- **Radar, Parallel, Map, Theme River**: These require additional configuration objects (`radar`, `parallelAxis`, `geo`, `singleAxis`) in the `options` object.
- **Tree Charts**: Require hierarchical data structures with `children` arrays.
- **All charts**: Support `additionalProperties: true`, allowing any ECharts native properties to be configured.

For more details, refer to the [ECharts Official Documentation](https://echarts.apache.org/en/option.html#series).

