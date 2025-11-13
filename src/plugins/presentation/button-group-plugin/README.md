# Button Group Plugin

A customizable button group plugin for the visualization platform with full event handling and style customization capabilities.

## Features

- ✅ **Multiple Action Types**: Event emission, navigation, custom handlers, and callbacks
- ✅ **Full Style Customization**: Control all button styles (defaults to Naive UI)
- ✅ **Active State Management**: Optional active button state tracking
- ✅ **Flexible Layout**: Horizontal or vertical layouts with custom alignment
- ✅ **Icon Support**: Add icons to buttons
- ✅ **Responsive**: Automatically adapts to container size
- ✅ **Event Broadcasting**: Emits events to dashboard-wide plugins

## Usage

### Basic Configuration

```json
{
  "id": "my-button-group",
  "type": "control",
  "pluginId": "button-group",
  "config": {
    "buttons": [
      {
        "id": "btn-1",
        "label": "Click Me",
        "action": "event",
        "eventName": "my-custom-event"
      }
    ]
  }
}
```

### Advanced Configuration with Custom Styling

```json
{
  "id": "styled-button-group",
  "type": "control",
  "pluginId": "button-group",
  "config": {
    "buttons": [
      {
        "id": "primary-btn",
        "label": "Primary Action",
        "icon": "🚀",
        "action": "event",
        "eventName": "primary-action",
        "buttonStyle": {
          "type": "primary",
          "size": "large",
          "shape": "round",
          "padding": "12px 24px",
          "fontSize": "16px",
          "fontWeight": "600"
        }
      },
      {
        "id": "secondary-btn",
        "label": "Secondary",
        "action": "navigate",
        "target": "overview",
        "buttonStyle": {
          "type": "default",
          "variant": "outlined"
        }
      }
    ],
    "layout": {
      "type": "horizontal",
      "gap": "16px",
      "wrap": false
    },
    "alignment": {
      "horizontal": "center",
      "vertical": "middle"
    },
    "enableActiveState": true,
    "activeButtonId": "primary-btn"
  }
}
```

## Button Actions

### 1. Event Action
Emits an event that other plugins can listen to:

```json
{
  "id": "event-btn",
  "label": "Trigger Event",
  "action": "event",
  "eventName": "data-refresh"
}
```

### 2. Navigate Action
Triggers page navigation:

```json
{
  "id": "nav-btn",
  "label": "Go to Overview",
  "action": "navigate",
  "target": "overview-page-id"
}
```

### 3. Custom Handler
Calls a custom handler:

```json
{
  "id": "custom-btn",
  "label": "Custom Action",
  "action": "custom",
  "customHandler": "handleCustomAction"
}
```

### 4. Callback
General callback for custom logic:

```json
{
  "id": "callback-btn",
  "label": "Callback",
  "action": "callback"
}
```

## Styling Options

### Naive UI Properties

- `size`: `tiny` | `small` | `medium` | `large`
- `type`: `default` | `tertiary` | `primary` | `success` | `info` | `warning` | `error`
- `variant`: `default` | `+: INFO` | `text`
- `shape`: `square` | `round` | `circle`

### Custom CSS Properties

- `color`: Background color
- `textColor`: Text color
- `borderColor`: Border color
- `padding`: Padding
- `fontSize`: Font size
- `fontWeight`: Font weight
- `borderRadius`: Border radius
- `boxShadow`: Box shadow

### Active State Styling

- `activeColor`: Active background color
- `activeTextColor`: Active text color
- `activeBorderColor`: Active border color
- `activeBoxShadow`: Active box shadow

### Icon Styling

- `iconSize`: Icon size
- `iconColor`: Icon color

## Layout Options

```json
{
  "layout": {
    "type": "horizontal",  // or "vertical"
    "direction": "row",    // "row" | "column" | "row-reverse" | "column-reverse"
    "wrap": false,
    "gap": "8px"
  }
}
```

## Alignment Options

```json
{
  "alignment": {
    "horizontal": "left" | "center" | "right" | "space-between" | "space-around" | "space-evenly",
    "vertical": "top" | "middle" | "bottom" | "stretch"
  }
}
```

## Container Styling

```json
{
  "containerStyle": {
    "padding": "16px",
    "margin": "0",
    "backgroundColor": "transparent",
    "border": "1px solid #ccc",
    "borderRadius": "8px",
    "boxShadow": "0 2px 4px rgba(0,0,0,0.1)"
  }
}
```

## Event Handling

The plugin broadcasts events that other plugins can subscribe to using `broadcastToPlugins()`. Events are scoped to the dashboard level.

### Listening to Button Events

```typescript
// In another plugin
this.subscribeToBroadcasts('my-custom-event', (payload, message) => {
  console.log('Button clicked:', payload);
});
```

## API

### Methods

- `initialize(config)`: Initialize the plugin with configuration
- `render(container, data, config)`: Render the button group
- `update(data, config)`: Update button group with new data/configuration
- `resize()`: Handle container resize
- `destroy()`: Clean up and destroy the plugin

### Events Emitted

- `button-click`: Emitted when any button is clicked
- Custom events as specified by button configuration
- `navigate`: Emitted for navigation actions
- Custom handler events as specified

## Examples

### Filter Buttons

```json
{
  "id": "filter-buttons",
  "config": {
    "enableActiveState": true,
    "buttons": [
      {
        "id": "all",
        "label": "All",
        "action": "event",
        "eventName": "filter-all",
        "buttonStyle": {
          "type": "primary",
          "size": "small"
        }
      },
      {
        "id": "active",
        "label": "Active",
        "action": "event",
        "eventName": "filter-active",
        "buttonStyle": {
          "type": "default",
          "size": "small"
        }
      }
    ]
  }
}
```

### Tab Navigation

```json
{
  "id": "tab-navigation",
  "config": {
    "enableActiveState": true,
    "buttons": [
      {
        "id": "tab-1",
        "label": "Dashboard",
        "icon": "📊",
        "action": "navigate",
        "target": "dashboard"
      },
      {
        "id": "tab-2",
        "label": "Analytics",
        "icon": "📈",
        "action": "navigate",
        "target": "analytics"
      }
    ],
    "layout": {
      "type": "horizontal",
      "gap": "0"
    }
  }
}
```

## Plugin Registration

The plugin is auto-discovered via its `plugin-list.ts` file and registered in `src/plugins/index.ts`. It can be used immediately in any dashboard configuration.

