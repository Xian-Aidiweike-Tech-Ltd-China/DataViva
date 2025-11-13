# View Switcher Plugin

A highly customizable container plugin for switching between multiple views inside panels, modals, and other containers.

## Features

- **Multiple Views**: Switch between different views, each containing their own set of child plugins
- **Configurable Button Group**: Position, orientation, alignment, and styling can be fully customized
- **Flexible Layouts**: Support for grid, flex, and absolute positioning
- **Child Plugin Management**: Each view can contain multiple child plugins with independent positioning
- **Animation Support**: Configurable view transition animations
- **Event Emission**: Emit events when views change

## Configuration

### Basic Example

```json
{
  "pluginId": "view-switcher",
  "config": {
    "views": [
      {
        "id": "chart-view",
        "label": "Charts",
        "plugins": [
          {
            "id": "chart1",
            "pluginId": "echarts",
            "config": {
              "chartType": "line"
            }
          }
        ]
      },
      {
        "id": "table-view",
        "label": "Tables",
        "plugins": [
          {
            "id": "table1",
            "pluginId": "table",
            "config": {
              "columns": [],
              "data": []
            }
          }
        ]
      }
    ],
    "buttonGroup": {
      "position": "top",
      "orientation": "horizontal",
      "alignment": {
        "horizontal": "center"
      }
    },
    "layout": {
      "type": "flex",
      "direction": "column",
      "gap": 16
    }
  }
}
```

### Advanced Configuration

```json
{
  "pluginId": "view-switcher",
  "config": {
    "views": [
      {
        "id": "view1",
        "label": "View 1",
        "icon": "📊",
        "plugins": [
          {
            "id": "plugin1",
            "pluginId": "echarts",
            "config": {},
            "gridColumn": { "start": 1, "end": 7 },
            "gridRow": { "start": 1, "end": 2 }
          }
        ]
      }
    ],
    "defaultView": "view1",
    "buttonGroup": {
      "position": "absolute",
      "absolute": {
        "top": "10px",
        "right": "10px",
        "zIndex": 100
      },
      "orientation": "vertical",
      "alignment": {
        "vertical": "top"
      },
      "gap": "12px",
      "buttonStyle": {
        "size": "medium",
        "type": "primary",
        "activeColor": "#1890ff",
        "activeTextColor": "#ffffff"
      }
    },
    "layout": {
      "type": "grid",
      "gridColumns": 12,
      "gridRows": 6,
      "gap": 16
    },
    "containerStyle": {
      "backgroundColor": "#f5f5f5",
      "borderRadius": "8px",
      "padding": "16px"
    },
    "animation": {
      "type": "fade",
      "duration": 300,
      "easing": "ease-in-out"
    },
    "events": {
      "onViewChange": "view-changed"
    }
  }
}
```

## Configuration Schema

### Views

Array of view configurations. Each view contains:
- `id`: Unique view identifier (required)
- `label`: Display label for the button (required)
- `icon`: Optional icon emoji or character
- `disabled`: Whether the view is disabled (default: false)
- `visible`: Whether the button is visible (default: true)
- `plugins`: Array of child plugin configurations

### Button Group

Configuration for the view switcher button group:
- `position`: `'top' | 'bottom' | 'left' | 'right' | 'absolute'` (default: 'top')
- `orientation`: `'horizontal' | 'vertical'` (default: 'horizontal')
- `alignment`: Object with `horizontal` and `vertical` alignment options
- `gap`: Gap between buttons (default: '8px')
- `wrap`: Allow buttons to wrap (default: false)
- `style`: Custom styling for the button group container
- `buttonStyle`: Custom styling for individual buttons
- `absolute`: Absolute positioning configuration (when position is 'absolute')

### Layout

Configuration for child plugin layout:
- `type`: `'grid' | 'flex' | 'absolute'` (default: 'flex')
- For grid: `gridColumns`, `gridRows`
- For flex: `direction`, `justifyContent`, `alignItems`
- `gap`: Gap between items (default: 16)

### Container Style

Custom styling for the main container:
- `backgroundColor`
- `borderRadius`
- `border`
- `padding`
- `margin`
- `boxShadow`

### Animation

View transition animation configuration:
- `type`: `'none' | 'fade' | 'slide' | 'zoom'` (default: 'fade')
- `duration`: Animation duration in milliseconds (default: 300)
- `easing`: CSS easing function (default: 'ease-in-out')

### Events

- `onViewChange`: Event name to emit when view changes

## Child Plugin Positioning

### Grid Layout

```json
{
  "gridColumn": { "start": 1, "end": 7 },
  "gridRow": { "start": 1, "end": 2 }
}
```

### Absolute Layout

```json
{
  "absolute": {
    "top": "10px",
    "left": "20px",
    "width": "300px",
    "height": "200px",
    "zIndex": 10
  }
}
```

### Flex Layout

```json
{
  "flex": {
    "order": 1,
    "flex": "1 1 0%",
    "alignSelf": "stretch"
  }
}
```

## Capabilities

- `render`: Render the plugin
- `update`: Update plugin configuration or data
- `resize`: Handle container resize
- `layout`: Manage child plugin layouts
- `child-management`: Manage child plugin lifecycle
- `interactive`: Interactive view switching

