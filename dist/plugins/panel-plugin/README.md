# Panel Plugin

A container panel plugin for organizing and managing child plugins in the visualization platform. The panel provides a flexible layout system with customizable styling and supports nested plugin hierarchies.

## Features

- ✅ **Container for Child Plugins**: Organize multiple plugins within a single panel
- ✅ **Flexible Layouts**: Support for flex, grid, and absolute positioning
- ✅ **Customizable Styling**: Full control over header, card, and content styles
- ✅ **Background Support**: Multi-layer background support (solid, gradient, image, pattern)
- ✅ **Theme Integration**: Automatic theme background resolution
- ✅ **Event-Driven Data Flow**: Child plugins receive data via events
- ✅ **Responsive**: Automatically adapts to container size
- ✅ **Header Management**: Optional header with customizable styling

## Usage

### Basic Configuration

```json
{
  "id": "my-panel",
  "type": "visualization",
  "pluginId": "panel",
  "config": {
    "title": "My Panel",
    "showHeader": true,
    "children": [
      {
        "id": "chart-1",
        "pluginId": "echarts",
        "dataSource": "my-data-source",
        "config": {
          "chartType": "line"
        }
      }
    ]
  }
}
```

### Advanced Configuration with Custom Styling

```json
{
  "id": "styled-panel",
  "type": "visualization",
  "pluginId": "panel",
  "config": {
    "title": "Advanced Panel",
    "showHeader": true,
    "headerStyle": {
      "padding": "16px 20px",
      "background": "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      "color": "#ffffff",
      "fontSize": "18px",
      "fontWeight": "700"
    },
    "cardStyle": {
      "background": "rgba(255, 255, 255, 0.95)",
      "borderRadius": "12px",
      "boxShadow": "0 4px 6px rgba(0, 0, 0, 0.1)"
    },
    "contentStyle": {
      "padding": "24px",
      "background": "transparent"
    },
    "layout": {
      "type": "flex",
      "direction": "column",
      "gap": 16
    },
    "children": [
      {
        "id": "chart-1",
        "pluginId": "echarts",
        "dataSource": "chart-data",
        "config": {
          "chartType": "bar"
        }
      },
      {
        "id": "table-1",
        "pluginId": "table",
        "dataSource": "table-data"
      }
    ]
  }
}
```

### Grid Layout

```json
{
  "id": "grid-panel",
  "type": "visualization",
  "pluginId": "panel",
  "config": {
    "title": "Grid Layout Panel",
    "layout": {
      "type": "grid",
      "gridColumns": 3,
      "gridRows": 2,
      "gap": 12
    },
    "children": [
      {
        "id": "card-1",
        "pluginId": "card",
        "position": {
          "gridColumn": { "start": 1, "end": 2 },
          "gridRow": { "start": 1, "end": 2 }
        }
      },
      {
        "id": "chart-1",
        "pluginId": "echarts",
        "position": {
          "gridColumn": { "start": 2, "end": 4 },
          "gridRow": { "start": 1, "end": 3 }
        }
      }
    ]
  }
}
```

## Configuration Options

### Header Configuration

- `title` (string): Panel title text
- `showHeader` (boolean): Whether to show the header (default: `true`)
- `headerStyle` (object): Header styling options
  - `padding`: Padding for header
  - `background`: Background color or gradient
  - `color`: Text color
  - `fontSize`: Font size
  - `fontWeight`: Font weight
  - `borderBottom`: Bottom border style
  - `textAlign`: Text alignment

### Card Styling

- `cardStyle` (object): Main panel container styling
  - `background`: Background color, gradient, or image
  - `borderRadius`: Border radius
  - `border`: Border style
  - `boxShadow`: Box shadow
  - `padding`: Padding
  - `margin`: Margin
  - `width`: Width
  - `height`: Height
  - `overflow`: Overflow behavior

### Content Styling

- `contentStyle` (object): Content area styling
  - `padding`: Padding for content area
  - `background`: Background color
  - `borderRadius`: Border radius
  - `overflow`: Overflow behavior
  - `flex`: Flex property
  - `color`: Text color

### Layout Configuration

- `layout` (object): Layout configuration
  - `type`: Layout type (`"flex"`, `"grid"`, or `"absolute"`)
  - `direction`: Flex direction (`"row"` or `"column"`) - for flex layout
  - `gap`: Gap between items
  - `gridColumns`: Number of grid columns - for grid layout
  - `gridRows`: Number of grid rows - for grid layout
  - `justifyContent`: Horizontal alignment
  - `alignItems`: Vertical alignment

### Background Configuration

- `background` (object): Panel background configuration
  - `type`: Background type (`"solid"`, `"gradient"`, `"image"`, `"pattern"`)
  - `color`: Color for solid background
  - `gradient`: Gradient configuration
  - `image`: Image configuration
  - `pattern`: Pattern configuration
  - `opacity`: Background opacity

### Children Configuration

- `children` (array): Array of child plugin configurations
  - Each child follows the standard plugin configuration format
  - Children can have their own `dataSource` and `config`
  - Children can use `position` for grid/absolute layouts

## Child Plugin Positioning

### Flex Layout Positioning

For flex layouts, children are positioned in order. Use `position` for grid layouts:

```json
{
  "id": "child-plugin",
  "pluginId": "echarts",
  "position": {
    "gridColumn": { "start": 1, "end": 3 },
    "gridRow": { "start": 1, "end": 2 }
  }
}
```

### Grid Layout Positioning

- `gridColumn.start`: Starting column (1-based)
- `gridColumn.end`: Ending column (exclusive)
- `gridRow.start`: Starting row (1-based)
- `gridRow.end`: Ending row (exclusive)

## Data Flow

The panel plugin uses an event-driven data flow:

1. **Initial Render**: Child plugins are rendered immediately, even without data
2. **Data Updates**: When data sources update, they emit `data:updated` events
3. **Event Listening**: Child plugins listen for `data:updated` events matching their data source ID
4. **Automatic Updates**: Child plugins automatically update when data arrives

This ensures:
- ✅ No blocking on data loading
- ✅ Real-time updates when data changes
- ✅ Decoupled communication between data sources and visualizations

## Theme Integration

The panel plugin automatically integrates with dashboard themes:

- **Theme Backgrounds**: Resolves background references from `theme.backgrounds`
- **Theme Styles**: Uses `theme.commonStyles.panel` for default styling
- **Background Resolution**: Supports string references to theme backgrounds

Example theme background reference:

```json
{
  "background": "monitoring-pattern"
}
```

This will resolve to `theme.backgrounds.monitoring-pattern` if defined.

## Examples

### Simple Panel with Chart

```json
{
  "id": "chart-panel",
  "type": "visualization",
  "pluginId": "panel",
  "config": {
    "title": "Sales Chart",
    "children": [
      {
        "id": "sales-chart",
        "pluginId": "echarts",
        "dataSource": "sales-data",
        "config": {
          "chartType": "line"
        }
      }
    ]
  }
}
```

### Panel with Multiple Children

```json
{
  "id": "dashboard-panel",
  "type": "visualization",
  "pluginId": "panel",
  "config": {
    "title": "Dashboard Overview",
    "layout": {
      "type": "flex",
      "direction": "column",
      "gap": 16
    },
    "children": [
      {
        "id": "kpi-card",
        "pluginId": "card",
        "config": {
          "title": "Total Sales",
          "value": "$1,234,567"
        }
      },
      {
        "id": "sales-chart",
        "pluginId": "echarts",
        "dataSource": "sales-data",
        "config": {
          "chartType": "bar"
        }
      },
      {
        "id": "sales-table",
        "pluginId": "table",
        "dataSource": "sales-data"
      }
    ]
  }
}
```

## Architecture

The panel plugin:

- ✅ Extends `BasePresentationPlugin`
- ✅ Implements all required lifecycle methods
- ✅ Uses event-driven communication for child plugins
- ✅ Supports theme integration
- ✅ Provides flexible layout system
- ✅ Handles responsive resizing

## Best Practices

1. **Use Flex Layout for Simple Arrangements**: Flex is ideal for vertical or horizontal stacks
2. **Use Grid Layout for Complex Layouts**: Grid provides precise control over positioning
3. **Leverage Theme Backgrounds**: Use theme background references for consistency
4. **Optimize Child Count**: Too many children may impact performance
5. **Use Data Sources**: Connect child plugins to data sources for automatic updates

## Troubleshooting

### Child Plugins Not Rendering

- Check that child plugins have valid `pluginId` values
- Verify that child plugins are registered in `src/plugins/index.ts`
- Check browser console for plugin loading errors

### Layout Issues

- Ensure `layout.type` matches your positioning needs
- For grid layouts, verify `gridColumns` and `gridRows` are set
- Check that child `position` values are within grid bounds

### Background Not Showing

- Verify background configuration format
- Check theme background references are defined
- Ensure `cardStyle.background` isn't overriding theme backgrounds

---

**Plugin ID**: `panel`  
**Type**: `container`  
**Category**: `visualization`  
**Version**: `1.0.0`

