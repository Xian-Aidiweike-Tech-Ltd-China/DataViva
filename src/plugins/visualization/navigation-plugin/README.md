# Navigation Plugin

A highly customizable navigation plugin for dashboard page switching with multiple layout types and full styling control.

## Features

- ✅ **Multiple Layout Types**: Buttons, tabs, sidebar, and breadcrumb
- ✅ **Flexible Positioning**: Absolute positioning with grid or pixel-based coordinates
- ✅ **Full Style Customization**: Control every aspect of appearance
- ✅ **Active State Management**: Automatic active page highlighting
- ✅ **Icon Support**: Add icons to navigation items
- ✅ **Responsive**: Adapts to container size
- ✅ **Event Broadcasting**: Emits navigation events to the dashboard

## Navigation Types

### 1. Buttons

Horizontal or vertical button group for page navigation.

```json
{
  "type": "buttons",
  "pages": [
    { "id": "overview", "title": "Overview", "icon": "📊" },
    { "id": "analytics", "title": "Analytics", "icon": "📈" }
  ]
}
```

### 2. Tabs

Tab-based navigation with underline indicator.

```json
{
  "type": "tabs",
  "pages": [
    { "id": "page1", "title": "Page 1" },
    { "id": "page2", "title": "Page 2" }
  ]
}
```

### 3. Sidebar

Vertical sidebar navigation for vertical layouts.

```json
{
  "type": "sidebar",
  "pages": [
    { "id": "dashboard", "title": "Dashboard", "icon": "🏠" },
    { "id": "settings", "title": "Settings", "icon": "⚙️" }
  ]
}
```

### 4. Breadcrumb

Breadcrumb navigation showing current page path.

```json
{
  "type": "breadcrumb",
  "pages": [
    { "id": "home", "title": "Home" },
    { "id": "products", "title": "Products" },
    { "id": "item", "title": "Item" }
  ]
}
```

## Configuration

### Basic Usage

```json
{
  "id": "main-navigation",
  "pluginId": "navigation",
  "config": {
    "type": "buttons",
    "pages": [
      { "id": "page1", "title": "Page 1" },
      { "id": "page2", "title": "Page 2" }
    ]
  }
}
```

### Advanced Configuration

```json
{
  "id": "advanced-navigation",
  "pluginId": "navigation",
  "config": {
    "type": "sidebar",
    "direction": "column",
    "alignment": {
      "horizontal": "left",
      "vertical": "top"
    },
    "gap": "4px",
    "wrap": false,
    "containerStyle": "background: #f5f5f5; padding: 16px;",
    "sidebarStyle": {
      "base": {
        "padding": "12px 16px",
        "fontSize": "14px",
        "borderRadius": "8px",
        "color": "#333"
      },
      "active": {
        "backgroundColor": "#e6f4ff",
        "color": "#1890ff"
      }
    },
    "pages": [
      { "id": "dashboard", "title": "Dashboard", "icon": "🏠" },
      { "id": "analytics", "title": "Analytics", "icon": "📊" },
      { "id": "settings", "title": "Settings", "icon": "⚙️" }
    ]
  }
}
```

## Styling

### Button Style

```json
{
  "buttonStyle": {
    "base": {
      "padding": "8px  call16px",
      "fontSize": "14px",
      "borderRadius": "4px",
      "border": "1px solid #e0e0e0",
      "backgroundColor": "transparent",
      "color": "#333"
    },
    "active": {
      "backgroundColor": "#1890ff",
      "color": "#ffffff",
      "borderColor": "#1890ff"
    }
  }
}
```

### Tab Style

```json
{
  "tabStyle": {
    "base": {
      "padding": "8px 16px",
      "fontSize": "14px",
      "color": "#666"
    },
    "active": {
      "color": "#1890ff",
      "borderColor": "#1890ff"
    }
  }
}
```

### Sidebar Style

```json
{
  "sidebarStyle": {
    "base": {
      "padding": "12px 16px",
      "fontSize": "14px",
      "borderRadius": "4px",
      "color": "#333"
    },
    "active": {
      "backgroundColor": "#e6f4ff",
      "color": "#1890ff"
    }
  }
}
```

## Layout Configuration

```json
{
  "direction": "column",
  "alignment": {
    "horizontal": "left",
    "vertical": "top"
  },
  "gap": "8px",
  "wrap": false
}
```

## Events

The plugin broadcasts `navigate` events that can be listened to by other plugins:

```typescript
// Listen for navigation events
eventBus.on('navigate', (event) => {
  console.log('Navigating to:', event.target);
});
```

## API

### Methods

- `initialize(config)`: Initialize the navigation plugin
- `render(container, data, config)`: Render the navigation
- `update(data, config)`: Update navigation with new config/active page
- `resize()`: Handle container resize
- `destroy()`: Clean up the plugin

### Callbacks

```json
{
  "onPageChange": "function(pageId) { /* handle page change */ }"
}
```

## Positioning

The navigation supports both absolute and grid-based positioning:

```json
{
  "position": {
    "gridColumn": { "start": 6, "end": 8 },
    "gridRow": { "start": 3, "end": 7 }
  }
}
```

Or absolute positioning:

```json
{
  "position": {
    "top": "0px",
    "left": "0px",
    "width": "200px",
    "height": "100%"
  }
}
```

## Examples

See the examples in the documentation for various use cases and configurations.

