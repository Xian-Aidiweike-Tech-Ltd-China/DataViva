# Modal Plugin

A highly customizable modal/dialog plugin that can contain child plugins. This plugin extends `BaseVisualizationPlugin` to provide full lifecycle management and composability.

## Features

- ✅ **Highly Customizable**: Full control over size, position, styling, and behavior
- ✅ **Child Plugin Support**: Can contain any other plugins as children
- ✅ **Event-Driven**: Can be opened/closed via events
- ✅ **Animations**: Support for fade, slide, zoom, bounce animations
- ✅ **Backdrop Control**: Customizable backdrop with click-to-close
- ✅ **Keyboard Support**: ESC key to close (configurable)
- ✅ **Responsive**: Adapts to container size
- ✅ **Z-Index Management**: Proper layering support
- ✅ **Lifecycle Management**: Uses RenderEngine for child plugin management

## Architecture Compliance

✅ **Extends BaseVisualizationPlugin**: Follows plugin architecture
✅ **Uses RenderEngine**: Consistent with platform pattern
✅ **Presentation Layer**: Pure UI component, no core modifications
✅ **Third-Party Ready**: Can be developed without core changes
✅ **JSON Configurable**: Fully configurable via JSON schema

## Installation

The plugin is automatically registered when imported in `src/plugins/index.ts`.

## Usage

### Basic Example

```json
{
  "pluginId": "modal",
  "config": {
    "title": "Settings",
    "size": {
      "width": "600px",
      "height": "400px"
    },
    "position": {
      "x": "center",
      "y": "center"
    },
    "backdrop": {
      "show": true,
      "closeOnClick": true
    },
    "closeOnEsc": true
  }
}
```

### With Child Plugins

```json
{
  "pluginId": "modal",
  "config": {
    "title": "Edit Configuration",
    "size": {
      "width": "medium",
      "height": "auto"
    },
    "children": [
      {
        "id": "config-form",
        "pluginId": "input",
        "config": {
          "label": "Name",
          "placeholder": "Enter name"
        }
      },
      {
        "id": "settings-table",
        "pluginId": "table",
        "config": {
          "columns": [...],
          "data": [...]
        }
      }
    ]
  }
}
```

### With Custom Styling

```json
{
  "pluginId": "modal",
  "config": {
    "title": "Custom Styled Modal",
    "modalStyle": {
      "borderRadius": "16px",
      "border": "2px solid #007bff"
    },
    "headerStyle": {
      "background": "linear-gradient(90deg, #007bff, #0056b3)",
      "color": "white"
    },
    "bodyStyle": {
      "padding": "24px",
      "background": "#f8f9fa"
    }
  }
}
```

## Configuration Options

### Size Configuration

```typescript
size?: {
  width?: 'auto' | 'small' | 'medium' | 'large' | 'full' | string;
  height?: 'auto' | 'small' | 'medium' | 'large' | 'full' | string;
  maxWidth?: string;
  maxHeight?: string;
  minWidth?: string;
  minHeight?: string;
}
```

**Preset sizes** †:
- `small`: 400px
- `medium`: 600px
- `large`: 800px
- `full`: 100%

### Position Configuration

```typescript
position?: {
  x?: 'left' | 'center' | 'right' | number;
  y?: 'top' | 'center' | 'bottom' | number;
}
```

### Animation Configuration

```typescript
animation?: {
  type?: 'fade' | 'slide' | 'zoom' | 'bounce' | 'none';
  duration?: number; // milliseconds
  easing?: string; // CSS easing function
}
```

### Backdrop Configuration

```typescript
backdrop?: {
  show?: boolean;
  color?: string;
  opacity?: number; // 0-1
  closeOnClick?: boolean;
}
```

### Layout Configuration

Same as PanelPlugin - supports `flex`, `grid`, and `absolute` layouts for child plugins.

## Event-Driven Usage

The modal can be controlled programmatically via the plugin instance:

```typescript
// Open modal
modalPlugin.open();

// Close modal
modalPlugin.close();

// Destroy modal
await modalPlugin.destroy();
```

## Lifecycle

The modal plugin follows the standard plugin lifecycle:

1. **initialize()**: Sets up configuration
2. **render()**: Creates overlay and modal structure, renders child plugins
3. **update()**: Updates configuration and child plugins
4. **resize()**: Resizes modal and child plugins
5. **destroy()**: Cleans up resources and child plugins

## Child Plugin Management

The modal uses `RenderEngine` to manage child plugins, ensuring:
- Consistent lifecycle management
- Proper data flow
- Event handling
- Resize handling

## Styling

All aspects of the modal can be customized:
- `modalStyle`: Modal container styles
- `overlayStyle`: Overlay/backdrop styles
- `headerStyle`: Header styles
- `bodyStyle`: Body content styles
- `footerStyle`: Footer styles

## Browser Compatibility

- Modern browsers with ES6+ support
- Requires `ResizeObserver` for optimal resize handling (polyfill available)

## Examples

See `examples/` directory for complete examples.

## Development

This plugin follows the standard plugin structure:
- `src/index.ts`: Main plugin class
- `src/types/index.ts`: Type definitions
- `plugin-list.ts`: Plugin registration
- `README.md`: This file

## License

Same as main project license.

