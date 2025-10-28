# Panel Plugin

A container plugin for organizing and grouping other visualization plugins with customizable headers, styling, and layout options.

## Features

- ✅ **Child Plugin Support**: Can contain multiple visualization plugins
- ✅ **Flexible Layout**: Grid and flexbox layout options
- ✅ **Header Control**: Show/hide header with custom styling
- ✅ **Full Style Customization**: Customize header, card, and content styles
- ✅ **Data Source Propagation**: Pass data sources to child plugins
- ✅ **Responsive**: Automatically adapts to container size

## Usage

### Basic Panel

```json
{
  "id": "my-panel",
  "pluginId": "panel",
  "type": "container",
  "config": {
    "title": "My Panel",
    "showHeader": true,
    "plugins": [
      {
        "id": "child-chart",
        "pluginId": "echarts",
        "config": {
          "options": { "series": [{ "type": "bar", "data": [1, 2, 3] }] }
        }
      }
    ]
  }
}
```

### Advanced Panel with Multiple Plugins

```json
{
  "id": "complex-panel",
  "pluginId": "panel",
  "config": {
    "title": "Analytics Dashboard",
    "showHeader": true,
    "headerStyle": {
      "backgroundColor": "#1890ff",
      "color": "#ffffff",
      "padding": "16px",
      "fontSize": "18px",
      "fontWeight": "600"
    },
    "cardStyle": {
      "backgroundColor": "#ffffff",
      "border": "1px solid #e0e0e0",
      "borderRadius": "8px",
      "boxShadow": "0 2px 4px rgba(0,0,0,0.1)"
    },
    "plugins": [
      {
        "id": "chart-1",
        "pluginId": "echarts",
        "dataSource": "temperature-data",
        "config": {}
      },
      {
        "id": "chart-2",
        "pluginId": "echarts",
        "dataSource": "pressure-data",
        "config": {}
      }
    ]
  }
}
```

## Layout Options

### Grid Layout

```json
{
  "config": {
    "layout": {
      "type": "grid",
      "columns": 2,
      "rows": 2,
      "gap": "16px"
    }
  }
}
```

### Flexbox Layout

```json
{
  "config": {
    "layout": {
      "type": "flex",
      "direction": "row",
      "justifyContent": "space-between",
      "alignItems": "stretch",
      "gap": "16px"
    }
  }
}
```

## Child Plugin Configuration

Child plugins inherit the panel's data source if not specified:

```json
{
  "config": {
    "dataSource": "my-data-source",
    "plugins": [
      {
        "id El "child-1",
        "pluginId": "echarts",
        // Will use "my-data-source" by default
        "config": {}
      },
      {
        "id": "child-2",
        "pluginId": "table",
        "dataSource": "other-data-source", // Override parent data source
        "config": {}
      }
    ]
  }
}
```

## Styling

### Header Style

```json
{
  "headerStyle": {
    "backgroundColor": "#f5f5f5",
    "color": "#333",
    "padding": "16px",
    "fontSize": "16px",
    "fontWeight": "600",
    "borderBottom": "1px solid #e0e0e0"
  }
}
```

### Card Style

```json
{
  "cardStyle": {
    "backgroundColor": "#ffffff",
    "border": "1px solid #e0e0e0",
    "borderRadius": "8px",
    "padding": "0",
    "boxShadow": "0 2px 4px rgba(0,0,0,0.1)"
  }
}
```

### Content Style

```json
{
  "contentStyle": {
    "padding": "16px",
    "backgroundColor": "#fafafa",
    "borderRadius": "0"
  }
}
```

## API

### Methods

- `initialize(config)`: Initialize the panel with configuration
- `render(container, data, config)`: Render the panel with child plugins
- `update(data, config)`: Update panel and child plugins
- `resize()`: Handle container resize
- `destroy()`: Clean up and destroy the panel and child plugins
- `setTheme(theme)`: Apply theme styling to panel and children

## Examples

### Equipment Monitoring Panel

```json
{
  "id": "equipment-panel",
  "pluginId": "panel",
  "config": {
    "title": "Equipment Status",
    "showHeader": true,
    "plugins": [
      {
        "id": "status-chart",
        "pluginId": "echarts",
        "config": {
          "options": {
            "series": [{ "type": "pie", "data": [] }]
          }
        }
      },
      {
        "id": "status-table",
        "pluginId": "table",
        "config": {}
      }
    ]
  }
}
```

### Multi-Plugin Dashboard

```json
{
  "id": "dashboard-panel",
  "pluginId": "panel",
  "config": {
    "title": "Production Dashboard",
    "layout": {
      "type": "grid",
      "columns": 2,
      "gap": "16px"
    },
    "plugins": [
      {
        "id": "line-chart",
        "pluginId": "echarts",
        "position": { "gridColumn": "1", "gridRow": "1" }
      },
      {
        "id": "bar-chart",
        "pluginId": "echarts",
        "position": { "gridColumn": "2", "gridRow": "1" }
      },
      {
        "id": "data-table",
        "pluginId": "table",
        "position": { "gridColumn": "1 / -1", "gridRow": "2" }
      }
    ]
  }
}
```

## Plugin Registration

The plugin is automatically registered via `plugin-list.ts` and can be used immediately in any dashboard configuration.

