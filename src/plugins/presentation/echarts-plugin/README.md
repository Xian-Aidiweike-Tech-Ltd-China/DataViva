# ECharts Plugin

Powerful chart visualization plugin based on Apache ECharts, supporting all chart types including line charts, bar charts, pie charts, scatter plots, radar charts, gauge charts, and more.

## Features

- ✅ **All Chart Types**: Line, bar, pie, scatter, radar, gauge, heatmap, and more
- ✅ **Interactive Charts**: Zoom, pan, brush, data zoom, and legend interaction
- ✅ **Real-time Updates**: Efficient data updates without full re-render
- ✅ **Responsive**: Automatic resize handling and container adaptation
- ✅ **Themes**: Support for custom ECharts themes
- ✅ **Data Binding**: Automatic data mapping from data sources
- ✅ **Export**: Export charts as images (PNG/JPG)
- ✅ **Loading Animation**: Built-in loading states
- ✅ **Full JSON Configuration**: **All ECharts properties and styles can be configured via dashboard JSON schema** - no restrictions!

## Usage

### Basic Configuration

```json
{
  "id": "my-chart",
  "pluginId": "echarts",
  "type": "chart",
  "config": {
    "options": {
      "xAxis": {
        "type": "category",
        "data": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
      },
      "yAxis": {
        "type": "value"
      },
      "series": [{
        "data": [820, 932, 901, 934, 1290, 1330, 1320],
        "type": "line"
      }]
    }
  }
}
```

### Line Chart

```json
{
  "id": "line-chart",
  "pluginId": "echarts",
  "config": {
    "options": {
      "title": { "text": "Temperature Trend" },
      "tooltip": { "trigger": "axis" },
      "xAxis": { "type": "category" },
      "yAxis": { "type": "value" },
      "series": [{
        "name": "Temperature",
        "type": "line",
        "data": [20, 22, 21, 25, 23, 24, 22]
      }]
    }
  }
}
```

### Bar Chart

```json
{
  "id": "bar-chart",
  "pluginId": "echarts",
  "config": {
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
}
```

### Pie Chart

```json
{
  "id": "pie-chart",
  "pluginId": "echarts",
  "config": {
    "options": {
      "tooltip": { "trigger": "item" },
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
}
```

## Data Binding

The ECharts plugin supports automatic data mapping from data sources:

### Data Source Configuration

```json
{
  "dataSources": {
    "temperature-data": {
      "type": "http",
      "endpoint": "https://api.example.com/temperature",
      "dataMapping": {
        "xField": "times",
        "yField": "temperatures"
      }
    }
  }
}
```

### Chart with Data Source

```json
{
  "id": "temperature-chart",
  "pluginId": "echarts",
  "dataSource": "temperature-data",
  "config": {
    "options": {
      "series": [{
        "type": "line"
      }]
    }
  }
}
```

## Advanced Configuration

### ✅ Full JSON Configuration Support

**All ECharts properties and styles can be configured via dashboard JSON schema!**

The ECharts plugin schema allows `additionalProperties: true` for maximum flexibility:

1. **Plugin Properties**: All plugin-level properties (`theme`, `renderer`, `responsive`, `width`, `height`, `events`, `notMerge`, `lazyUpdate`) can be configured
2. **ECharts Options**: All properties in `config.options` accept any ECharts option properties
3. **Nested Objects**: All nested objects (title, tooltip, legend, grid, xAxis, yAxis, series, etc.) accept any ECharts properties
4. **CSS Styles**: All CSS properties in `styles` object
5. **Custom Properties**: Any custom properties are also supported

### Custom Theme

```json
{
  "config": {
    "theme": "dark",
    "options": {
      // ✅ Any ECharts options can be configured here
    }
  }
}
```

### Responsive Chart

```json
{
  "config": {
    "responsive": true,
    "options": {
      // Chart will automatically resize
    }
  }
}
```

### SVG Renderer

```json
{
  "config": {
    "renderer": "svg",
    "options": {
      // Better for large datasets
    }
  }
}
```

## Events

The plugin supports ECharts native events:

```typescript
// Click event
chart.on('click', (params) => {
  console.log('Chart clicked:', params);
});

// Data zoom event
chart.on('datazoom', (params) => {
  console.log('Data zoomed:', params);
});
```

## API

### Methods

- `initialize(config)`: Initialize the plugin with configuration
- `render(container, data, config)`: Render the chart
- `update(data, config)`: Update chart with new data/configuration
- `resize()`: Handle container resize
- `destroy()`: Clean up and destroy the plugin
- `setTheme(theme)`: Apply ECharts theme
- `setOption(option, notMerge?, lazyUpdate?)`: Update ECharts options

## Chart Types Supported

The ECharts plugin supports **all 21 chart types** from Apache ECharts:

### Basic Charts (6 types)
- **line**: Line charts (basic, smooth, step, area)
- **bar**: Bar charts (horizontal, vertical, stack, waterfall)
- **pie**: Pie charts (donut, rose, multi-pie)
- **scatter**: Scatter plots (bubble, multi-series)
- **area**: Area charts (stacked area, stream)
- **funnel**: Funnel charts

### Special Charts (6 types)
- **radar**: Radar charts (multi-dimension radar)
- **gauge**: Gauge charts (speedometer, thermometer, progress)
- **heatmap**: Heatmaps (2D heatmap, calendar heatmap)
- **candlestick**: K-line/Candlestick charts (OHLC financial charts)
- **boxplot**: Boxplot charts (statistical distribution)
- **effectScatter**: Effect scatter charts (animated scatter plots)

### Relationship Charts (3 types)
- **graph**: Graph/Network charts (node-link diagrams)
- **sankey**: Sankey diagrams (flow diagrams)
- **lines**: Lines charts (path/route visualization)

### Tree Charts (2 types)
- **treemap**: Treemap charts (hierarchical data visualization)
- **sunburst**: Sunburst charts (multi-level pie charts)

### Geographic Charts (1 type)
- **map**: Map charts (geographic data visualization)

### Advanced Charts (3 types)
- **parallel**: Parallel coordinates (multi-variable analysis)
- **pictorialBar**: Pictorial bar charts (icon-based bar charts)
- **themeRiver**: Theme river charts (theme evolution over time)

### Custom (1 type)
- **custom**: Custom series (fully customizable chart types)

All chart types support automatic data mapping from `UnifiedDataSet` format and can be configured via JSON schema.

## Documentation

- **[Chart Data Formats](./CHART_DATA_FORMATS.md)**: Comprehensive data format examples for all 21 chart types
- **[Configuration Priority](./CONFIGURATION_PRIORITY.md)**: Detailed explanation of configuration priority and merging

## Plugin Registration

The plugin is automatically registered via `plugin-list.ts` and can be used immediately in any dashboard configuration.

For complete ECharts documentation, visit: https://echarts.apache.org/

