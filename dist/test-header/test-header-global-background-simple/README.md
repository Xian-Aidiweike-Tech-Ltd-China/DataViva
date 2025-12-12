# Global Background Test

This test case demonstrates how to configure and test global background in the dashboard.

## Configuration

The global background is configured in `globalBackground.json` with the following options:

### 1. Solid Color Background
```json
{
  "type": "solid",
  "containerStyle": {
    "backgroundColor": "#1a1a2e"
  }
}
```

### 2. Gradient Background
```json
{
  "type": "solid",
  "containerStyle": {
    "backgroundImage": "linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
  }
}
```

### 3. Image Background
```json
{
  "type": "image",
  "containerStyle": {
    "backgroundImage": "url('/path/to/image.jpg')",
    "backgroundSize": "cover",
    "backgroundPosition": "center"
  }
}
```

### 4. SVG Background
```json
{
  "type": "solid",
  "containerStyle": {
    "backgroundImage": "data:image/svg+xml;base64,..."
  }
}
```

### 5. Plugin-based Background (GIS Map)
```json
{
  "type": "map",
  "pluginId": "gis",
  "version": "1.0.0",
  "config": {
    "title": "Global Factory Map",
    "showHeader": false,
    "initialView": {
      "longitude": 108.765245,
      "latitude": 34.44044,
      "height": 4000
    }
  }
}
```

## Testing

To test this configuration:

1. Update `.env.local`:
```bash
VITE_DASHBOARD_URL=/test-header/test-header-global-background-simple/manifest.json
```

2. Start the development server:
```bash
npm run dev
```

3. Open the browser and navigate to the dashboard URL

## Features

- Global background persists across page switches
- Supports multiple background types: solid, gradient, image, SVG, and plugin-based
- Configurable container styles (position, z-index, opacity, etc.)
- Can be combined with decorative panels
- Priority: Dashboard JSON > Theme > Defaults
