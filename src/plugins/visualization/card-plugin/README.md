# Card Plugin

A highly customizable card visualization plugin for displaying key performance indicators (KPIs), metrics, and information with flexible layouts, styling, and data binding options.

## Features

- ✅ **Flexible Layout**: Vertical, horizontal, centered, or custom layouts
- ✅ **Alignment Control**: Full control over horizontal and vertical alignment
- ✅ **Icon Support**: Display emoji or character icons
- ✅ **Multiple Data Fields**: Title, subtitle, value, description, and icon
- ✅ **Full Style Customization**: Customize every aspect of the card appearance
- ✅ **Clickable Cards**: Optional click handling with hover effects
- ✅ **Data Binding**: Automatic data mapping from data sources
- ✅ **Responsive**: Automatically adapts to container size

## Usage

### Basic Configuration

```json
{
  "id": "my-card",
  "type": "control",
  "pluginId": "card",
  "config": {
    "title": "Total Users",
    "value": "1,234",
    "layout": "vertical"
  }
}
```

### Advanced Configuration with Data Source

```json
{
  "id": "kpi-card",
  "type": "control",
  "pluginId": "card",
  "dataSource": "test-card-data-source",
  "config": {
    "layout": "horizontal",
    "alignment": {
      "horizontal": "center",
      "vertical": "center"
    },
    "cardStyle": {
      "backgroundColor": "#ffffff",
      "borderRadius": "8px",
      "padding": "24px",
      "boxShadow": "0 2px 4px rgba(0,0,0,0.1)"
    },
    "titleStyle": {
      "color": "#666",
      "fontSize": "14px",
      "fontWeight": "500"
    },
    "valueStyle": {
      "color": "#1890ff",
      "fontSize": "32px",
      "fontWeight": "bold"
    },
    "iconStyle": {
      "fontSize": "48px"
    },
    "clickable": true,
    "hoverEffect": true
  }
}
```

## Layout Options

### Vertical Layout (Default)

```json
{
  "layout": "vertical"
}
```

Arranges elements vertically: Icon → Title → Value → Subtitle → Description

### Horizontal Layout

```json
{
  "layout": "horizontal"
}
```

Arranges elements horizontally: Icon | Title, Value | Subtitle, Description

### Centered Layout

```json
{
  "layout": "centered"
}
```

Centers all content vertically and horizontally

## Alignment Options

```json
{
  "alignment": {
    "horizontal": "left" | "center" | "right",
    "vertical": "top" | "center" | "bottom"
  }
}
```

## Data Binding

The card plugin supports automatic data mapping from data sources. Configure the data source with `dataMapping`:

### Data Source Configuration

```json
{
  "dataSources": {
    "my-data-source": {
      "type": "http",
      "endpoint": "https://api.example.com/metrics",
      "dataMapping": {
        "nameField": "title",
        "valueField": "value",
        "subtitleField": "subtitle",
        "descriptionField": "description",
        "iconField": "icon"
      }
    }
  }
}
```

### Card Configuration

```json
{
  "id": "card-with-data",
  "pluginId": "card",
  "dataSource": "my-data-source"
}
```

The card will automatically extract and display data from the data source using the field mappings.

## Styling Options

### Card Style

```json
{
  "cardStyle": {
    "backgroundColor": "#ffffff",
    "border": "1px solid #e0e0e0",
    "borderRadius": "8px",
    "boxShadow": "0 2px 8px rgba(0,0,0,0.1)",
    "padding": "16px",
    "margin": "0",
    "width": "100%",
    "height": "auto"
  }
}
```

### Text Styles

```json
{
  "titleStyle": {
    "color": "#333",
    "fontSize": "14px",
    "fontWeight": "600"
  },
  "valueStyle": {
    "color": "#1890ff",
    "fontSize": "32px",
    "fontWeight": "bold"
  },
  "subtitleStyle": {
    "color": "#666",
    "fontSize": "12px",
    "fontWeight": "400"
  },
  "descriptionStyle": {
    "color": "#999",
    "fontSize": "12px",
    "fontWeight": "300"
  }
}
```

### Icon Style

```json
{
  "iconStyle": {
    "fontSize": "48px",
    "color": "#1890ff",
    "margin": "0 16px 0 0"
  }
}
```

## Interactivity

### Clickable Card

```json
{
  "config": {
    "clickable": true,
    "onClick": "navigate-to-details"
  }
}
```

### Hover Effect

```json
{
  "config": {
    "hoverEffect": true,
    "onHover": "show-tooltip"
  }
}
```

## Legacy Data Binding (Backward Compatibility)

The plugin supports legacy `dataBinding` configuration:

```json
{
  "dataBinding": {
    "titleField": "title",
    "valueField": "value",
    "subtitleField": "subtitle",
    "descriptionField": "description",
    "iconField": "icon"
  }
}
```

## Examples

### KPI Card with Icon

```json
{
  "id": "revenue-card",
  "config": {
    "icon": "💰",
    "title": "Revenue",
    "value": "$125,000",
    "subtitle": "+12% from last month",
    "description": "Current period revenue",
    "layout": "vertical",
    "cardStyle": {
      "backgroundColor": "#f0f9ff",
      "borderRadius": "12px",
      "padding": "24px"
    }
  }
}
```

### Status Card with Data Binding

```json
{
  "id": "system-status",
  "pluginId": "card",
  "dataSource": "system-metrics-source",
  "config": {
    "layout": "horizontal",
    "alignment": {
      "horizontal": "center",
      "vertical": "center"
    },
    "cardStyle": {
      "backgroundColor": "#f0fff4",
      "border": "2px solid #52c41a",
      "borderRadius": "8px"
    },
    "valueStyle": {
      "fontSize": "24px",
      "color": "#52c41estead"
    }
  }
}
```

### Compact Card

```json
{
  "id": "compact-metric",
  "config": {
    "layout": "horizontal",
    "alignment": {
      "horizontal": "left",
      "vertical": "center"
    },
    "cardStyle": {
      "padding": "12px",
      "backgroundColor": "transparent",
      "border": "none"
    },
    "iconStyle": {
      "fontSize": "24px"
    },
    "valueStyle": {
      "fontSize": "18px"
    }
  }
}
```

## API

### Methods

- `initialize(config)`: Initialize the plugin with configuration
- `render(container, data, config)`: Render the card
- `update(data, config)`: Update card with new data/configuration
- `resize()`: Handle container resize
- `destroy()`: Clean up and destroy the plugin
- `setTheme(theme)`: Apply theme styling

### Data Format

The card expects data in the following format:

```typescript
{
  title?: string;
  value?: string | number;
  subtitle?: string;
  description?: string;
  icon?: string;
}
```

Or from a UnifiedDataSet:

```typescript
{
  data: [{
    value: {
      title: "Card Title",
      value: "123",
      subtitle: "Subtitle",
      description: "Description",
      icon: "🔵"
    }
  }]
}
```

## Plugin Registration

The plugin is automatically registered via `plugin-list.ts` and can be used immediately in any dashboard configuration.

