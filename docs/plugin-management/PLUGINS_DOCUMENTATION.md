# Plugins Documentation

## Table of Contents

1. [Overview](#overview)
2. [Visualization Plugins](#visualization-plugins)
   - [ECharts Plugin](#echarts-plugin)
   - [Table Plugin](#table-plugin)
   - [GIS Plugin](#gis-plugin)
   - [Panel Plugin](#panel-plugin)
   - [Card Plugin](#card-plugin)
   - [Button Group Plugin](#button-group-plugin)
   - [Modal Plugin](#modal-plugin)
   - [View Switcher Plugin](#view-switcher-plugin)
3. [Data Source Plugins](#data-source-plugins)
   - [HTTP API Plugin](#http-api-plugin)
   - [Static Data Plugin](#static-data-plugin)
4. [Plugin Architecture](#plugin-architecture)
5. [Common Patterns](#common-patterns)
6. [Best Practices](#best-practices)

---

## Overview

The platform provides a comprehensive set of built-in plugins organized into two main categories:

- **Visualization Plugins**: Render data as charts, tables, maps, and UI components
- **Data Source Plugins**: Fetch and provide data from various sources

All plugins follow the same architecture and can be extended or replaced by third-party developers.

---

## Visualization Plugins

### ECharts Plugin

**Plugin ID**: `echarts`  
**Type**: `chart`  
**Category**: `visualization`  
**Version**: `0.1.0`

#### Description

Powerful chart visualization plugin based on Apache ECharts, supporting all chart types including line charts, bar charts, pie charts, scatter plots, radar charts, gauge charts, and more.

#### Features

- ✅ **All Chart Types**: Line, bar, pie, scatter, radar, gauge, heatmap, and more
- ✅ **Interactive Charts**: Zoom, pan, brush, data zoom, and legend interaction
- ✅ **Real-time Updates**: Efficient data updates without full re-render
- ✅ **Responsive**: Automatic resize handling and container adaptation
- ✅ **Themes**: Support for custom ECharts themes and automatic plugin theme contributions
- ✅ **Data Binding**: Automatic data mapping from data sources
- ✅ **Export**: Export charts as images (PNG/JPG)
- ✅ **Loading Animation**: Built-in loading states

#### Capabilities

- `render` - Render charts
- `update` - Update chart data/configuration
- `resize` - Handle container resize
- `interactive` - User interactions (click, zoom, etc.)
- `export` - Export charts as images

#### Configuration Schema

```typescript
{
  options: object;          // ECharts configuration options (required)
  theme?: string;          // Chart theme name (default: 'default')
  renderer?: 'canvas' | 'svg';  // Renderer type (default: 'canvas')
  responsive?: boolean;    // Enable responsive chart (default: true)
}
```ts

#### Usage Examples

**Basic Line Chart**:
```json
{
  "id": "line-chart",
  "pluginId": "echarts",
  "type": "chart",
  "config": {
    "options": {
      "title": { "text": "Temperature Trend" },
      "tooltip": { "trigger": "axis" },
      "xAxis": {
        "type": "category",
        "data": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
      },
      "yAxis": { "type": "value" },
      "series": [{
        "name": "Temperature",
        "type": "line",
        "data": [20, 22, 21, 25, 23, 24, 22]
      }]
    }
  }
}
```ts

**Bar Chart**:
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
```ts

**Pie Chart**:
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
```ts

#### Supported Chart Types

- **Line Charts**: Basic, smooth, step, area
- **Bar Charts**: Horizontal, vertical, stack, waterfall
- **Pie Charts**: Donut, rose, multi-pie
- **Scatter Charts**: Bubble, multi-series
- **Radar Charts**: Multi-dimension radar
- **Gauge Charts**: Speedometer, thermometer
- **Heatmap**: 2D heatmap, calendar heatmap
- **Tree Charts**: Tree, treemap
- **Graph**: Network graph
- **Boxplot**: Statistical boxplot
- **Candlestick**: OHLC charts
- **Parallel**: Parallel coordinates
- **Sankey**: Flow diagrams
- **Funnel**: Funnel charts
- **3D Charts**: 3D scatter, 3D surface

#### API Methods

- `initialize(config)`: Initialize the plugin with configuration
- `render(container, data, config)`: Render the chart
- `update(data, config)`: Update chart with new data/configuration
- `resize()`: Handle container resize
- `destroy()`: Clean up and destroy the plugin
- `setTheme(theme)`: Apply ECharts theme

---

### Table Plugin

**Plugin ID**: `table`  
**Type**: `table`  
**Category**: `visualization`  
**Version**: `0.1.0`

#### Description

A powerful data table visualization plugin with sorting, filtering, pagination, and full customization capabilities using Naive UI.

#### Features

- ✅ **Data Sorting**: Single and multi-column sorting
- ✅ **Filtering**: Column-based filtering with multiple operators
- ✅ **Pagination**: Configurable pagination with size picker
- ✅ **Row Selection**: Single or multiple row selection
- ✅ **Export**: Export to CSV or JSON
- ✅ **Customizable Styling**: Full control over headers, rows, and cells
- ✅ **Data Binding**: Automatic column generation from data sources
- ✅ **Responsive**: Automatically adapts to container size

#### Capabilities

- `render` - Render tables
- `update` - Update table data/configuration
- `resize` - Handle container resize
- `sort` - Sort data by columns
- `filter` - Filter data
- `pagination` - Paginate data
- `export` - Export to CSV/JSON

#### Configuration Schema

```typescript
{
  columns?: array;          // Table column definitions
  data?: array;            // Table data
  pagination?: {
    enabled?: boolean;      // Enable pagination (default: true)
    pageSize?: number;     // Items per page
    pageSizes?: array;     // Available page sizes
    showSizePicker?: boolean;
    showTotal?: boolean;
  };
  sorting?: {
    enabled?: boolean;      // Enable sorting (default: true)
    multiple?: boolean;    // Multiple column sorting
  };
  filtering?: {
    enabled?: boolean;      // Enable filtering (default: true)
    multiple?: boolean;   // Multiple filter support
  };
  headerStyle?: object;    // Header styling
  cardStyle?: object;      // Card styling
  contentStyle?: object;   // Content styling
}
```ts

#### Usage Examples

**Basic Table**:
```json
{
  "id": "simple-table",
  "pluginId": "table",
  "type": "table",
  "config": {
    "columns": [
      { "key": "id", "title": "ID", "sortable": true },
      { "key": "name", "title": "Name", "sortable": true },
      { "key": "value", "title": "Value" }
    ],
    "data": [
      { "id": 1, "name": "Item 1", "value": 100 },
      { "id": 2, "name": "Item 2", "value": 200 }
    ]
  }
}
```ts

**Advanced Table with Pagination**:
```json
{
  "id": "advanced-table",
  "pluginId": "table",
  "config": {
    "columns": [
      { "key": "id", "title": "ID", "sortable": true, "width": 100 },
      { "key": "name", "title": "Name", "sortable": true },
      { "key": "status", "title": "Status", "sortable": true }
    ],
    "pagination": {
      "enabled": true,
      "pageSize": 10,
      "pageSizes": [10, 25, 50, 100],
      "showSizePicker": true,
      "showTotal": true
    },
    "sorting": {
      "enabled": true,
      "multiple": false
    },
    "filtering": {
      "enabled": true,
      "multiple": true
    }
  }
}
```ts

#### API Methods

- `initialize(config)`: Initialize the plugin
- `render(container, data, config)`: Render the table
- `update(data, config)`: Update table data
- `resize()`: Handle container resize
- `destroy()`: Clean up plugin
- `sort(columnKey, order)`: Programmatically sort
- `filter(columnKey, value)`: Programmatically filter
- `exportToCSV()`: Export to CSV
- `exportToJSON()`: Export to JSON

---

### GIS Plugin

**Plugin ID**: `gis-plugin`  
**Type**: `map`  
**Category**: `visualization`  
**Version**: `0.1.0`

#### Description

A powerful GIS visualization plugin that combines CesiumJS and Three.js to support a wide range of 3D model formats for geospatial visualization.

#### Features

- ✅ **Hybrid Model Loading**: Combines CesiumJS native support with Three.js loaders
- ✅ **20+ 3D Model Formats**: Support for industry-standard and specialized formats
- ✅ **Automatic Format Detection**: Intelligently routes models to appropriate loaders
- ✅ **Fallback Handling**: Graceful degradation when models fail to load
- ✅ **Performance Optimized**: Uses Cesium for supported formats, Three.js for others
- ✅ **Geospatial Integration**: Proper coordinate system handling and positioning
- ✅ **Coordinate System Support**: WGS84, GCJ-02, and BD-09 transformations
- ✅ **Automatic Coordinate Detection**: Smart detection of input coordinate systems
- ✅ **High Precision Transformations**: Accurate coordinate conversions with validation

#### Capabilities

- `render` - Render 3D maps
- `update` - Update map entities
- `resize` - Handle container resize
- `interactive` - Map interactions (zoom, pan, click)
- `3d` - 3D rendering support

#### Configuration Schema

```typescript
{
  accessToken?: string;     // Cesium Ion access token
  initialView?: {
    longitude?: number;
    latitude?: number;
    height?: number;
  };
  terrain?: {
    provider?: string;      // Terrain provider (default: 'cesium-world-terrain')
  };
  entities?: array;         // 3D entities to display
  controls?: object;       // Map control configuration
  modelLoader?: {
    useHybrid?: boolean;   // Use hybrid loading
    preferCesium?: boolean; // Prefer Cesium for formats
  };
  coordinateSystem?: {
    input?: 'WGS84' | 'GCJ02' | 'BD09';
    output?: 'WGS84' | 'GCJ02' | 'BD09';
    autoDetect?: boolean;
  };
}
```ts

#### Supported 3D Model Formats

**CesiumJS Native**:
- glTF (.gltf)
- GLB (.glb)

**Three.js Supported**:
- OBJ (.obj)
- STL (.stl)
- FBX (.fbx)
- COLLADA (.dae)
- PLY (.ply)
- 3DS (.3ds)
- And 15+ more formats

#### Supported Coordinate Systems

- **WGS84**: Global GPS standard
- **GCJ-02**: Chinese Mars coordinate system
- **BD-09**: Baidu coordinate system

#### Usage Examples

**Basic Map**:
```json
{
  "id": "gis-map",
  "pluginId": "gis-plugin",
  "type": "map",
  "config": {
    "accessToken": "your-cesium-token",
    "initialView": {
      "longitude": 118.7679,
      "latitude": 32.0420,
      "height": 10000
    }
  }
}
```ts

**Map with 3D Models**:
```json
{
  "id": "gis-with-models",
  "pluginId": "gis-plugin",
  "config": {
    "entities": [
      {
        "id": "building-1",
        "type": "model",
        "position": {
          "longitude": 118.7679,
          "latitude": 32.0420,
          "height": 0
        },
        "modelUrl": "/models/building.glb",
        "scale": 1.0
      }
    ],
    "modelLoader": {
      "useHybrid": true,
      "preferCesium": true
    }
  }
}
```ts

#### API Methods

- `initialize(config)`: Initialize the plugin
- `render(container, data, config)`: Render the map
- `update(data, config)`: Update map entities
- `resize()`: Handle container resize
- `destroy()`: Clean up plugin
- `transformCoordinates(coords, from, to)`: Transform coordinates
- `detectCoordinateSystem(coords, context)`: Detect coordinate system

---

### Panel Plugin

**Plugin ID**: `panel`  
**Type**: `container`  
**Category**: `visualization`  
**Version**: `0.1.0`

#### Description

Container panel for grouping other plugins and organizing dashboard layouts.

#### Features

- ✅ **Container Layout**: Group multiple plugins together
- ✅ **Flexible Layouts**: Flex, grid, or absolute positioning
- ✅ **Styling**: Full control over panel appearance
- ✅ **Header Support**: Optional title and header styling
- ✅ **Responsive**: Adapts to container size

#### Capabilities

- `render` - Render panel container
- `update` - Update panel configuration
- `resize` - Handle container resize
- `layout` - Layout management

#### Configuration Schema

```typescript
{
  title?: string;          // Panel title
  layout?: 'flex' | 'grid' | 'absolute';  // Layout type (default: 'flex')
  background?: string;      // Background color
  padding?: string;        // Padding (default: '16px')
  headerStyle?: object;    // Header styling
  cardStyle?: object;      // Card styling
  contentStyle?: object;   // Content styling
}
```ts

#### Usage Examples

**Basic Panel**:
```json
{
  "id": "panel-container",
  "pluginId": "panel",
  "type": "container",
  "config": {
    "title": "Statistics Panel",
    "layout": "flex",
    "padding": "16px"
  }
}
```ts

---

### Card Plugin

**Plugin ID**: `card`  
**Type**: `control`  
**Category**: `visualization`  
**Version**: `0.1.0`

#### Description

Highly customizable card visualization plugin with icons, text, values, and flexible alignment options for displaying KPIs and metrics.

#### Features

- ✅ **KPI Display**: Perfect for key performance indicators
- ✅ **Flexible Layouts**: Vertical, horizontal, centered, or custom
- ✅ **Icon Support**: Emoji or character icons
- ✅ **Customizable Styling**: Full control over all card elements
- ✅ **Interactive**: Clickable cards with hover effects
- ✅ **Data Binding**: Bind data from data sources

#### Capabilities

- `render` - Render card
- `update` - Update card data/configuration
- `resize` - Handle container resize
- `interactive` - Click and hover interactions
- `customizable` - Full styling customization

#### Configuration Schema

```typescript
{
  title?: string;          // Card title
  subtitle?: string;       // Card subtitle
  value?: string | number;  // Card value
  description?: string;    // Card description
  icon?: string;           // Icon emoji or character
  layout?: 'vertical' | 'horizontal' | 'centered' | 'custom';
  alignment?: {
    horizontal?: 'left' | 'center' | 'right';
    vertical?: 'top' | 'center' | 'bottom';
  };
  cardStyle?: object;      // Card styling
  titleStyle?: object;     // Title styling
  valueStyle?: object;     // Value styling
  iconStyle?: object;      // Icon styling
  clickable?: boolean;     // Make card clickable
  hoverEffect?: boolean;   // Enable hover effect
  onClick?: string;        // Action on click
  dataBinding?: {
    titleField?: string;
    valueField?: string;
    descriptionField?: string;
  };
}
```ts

#### Usage Examples

**KPI Card**:
```json
{
  "id": "kpi-card",
  "pluginId": "card",
  "type": "control",
  "config": {
    "title": "Total Sales",
    "value": "¥1,234,567",
    "subtitle": "This Month",
    "icon": "💰",
    "layout": "vertical",
    "alignment": {
      "horizontal": "center",
      "vertical": "center"
    }
  }
}
```ts

---

### Button Group Plugin

**Plugin ID**: `button-group`  
**Type**: `control`  
**Category**: `visualization`  
**Version**: `0.1.0`

#### Description

Customizable button group plugin with event handling and full style customization for dashboard interactions.

#### Features

- ✅ **Multiple Buttons**: Define multiple buttons in a group
- ✅ **Event Emission**: Emit events on button click
- ✅ **Navigation**: Support for navigation actions
- ✅ **Custom Actions**: Custom callback handlers
- ✅ **Flexible Layout**: Horizontal or vertical arrangement
- ✅ **Active State**: Track active button state
- ✅ **Full Styling**: Complete control over button appearance

#### Capabilities

- `render` - Render button group
- `update` - Update button configuration
- `resize` - Handle container resize
- `interactive` - Button interactions
- `event-emission` - Emit events

#### Configuration Schema

```typescript
{
  buttons: array;          // Button configurations (required)
  layout?: {
    type?: 'horizontal' | 'vertical';
    gap?: string | number;
    wrap?: boolean;
  };
  alignment?: {
    horizontal?: string;
    vertical?: string;
  };
  containerStyle?: object;
  enableActiveState?: boolean;
  activeButtonId?: string;
}
```ts

**Button Configuration**:
```typescript
{
  id: string;             // Button ID (required)
  label: string;          // Button label (required)
  icon?: string;          // Button icon
  action: 'event' | 'navigate' | 'custom' | 'callback';  // Action type
  eventName?: string;     // Event name for 'event' action
  target?: string;        // Target for 'navigate' action
  disabled?: boolean;      // Disable button
  tooltip?: string;        // Tooltip text
  visible?: boolean;      // Show/hide button
  buttonStyle?: object;    // Button styling
}
```ts

#### Usage Examples

**Event Buttons**:
```json
{
  "id": "action-buttons",
  "pluginId": "button-group",
  "type": "control",
  "config": {
    "buttons": [
      {
        "id": "refresh",
        "label": "Refresh",
        "icon": "🔄",
        "action": "event",
        "eventName": "data-refresh"
      },
      {
        "id": "export",
        "label": "Export",
        "icon": "📥",
        "action": "event",
        "eventName": "data-export"
      }
    ],
    "layout": {
      "type": "horizontal",
      "gap": "8px"
    }
  }
}
```ts

---

### Modal Plugin

**Plugin ID**: `modal`  
**Type**: `control`  
**Category**: `visualization`  
**Version**: `0.1.0`

#### Description

Highly customizable modal with fixed and draggable modes for displaying content in overlays.

#### Features

- ✅ **Modal Display**: Display content in modal overlay
- ✅ **Draggable**: Support for draggable modals
- ✅ **Fixed Mode**: Fixed position modals
- ✅ **Child Plugins**: Contain other plugins inside modal
- ✅ **Event Controlled**: Open/close via events
- ✅ **Full Customization**: Complete styling control

#### Capabilities

- `render` - Render modal
- `update` - Update modal configuration
- `resize` - Handle container resize
- `interactive` - Modal interactions

#### Configuration Schema

```typescript
{
  modalId: string;         // Modal ID (required)
  open?: boolean;          // Modal open state
  title?: string;          // Modal title
  showHeader?: boolean;    // Show header
  showCloseButton?: boolean;  // Show close button
  size?: object;           // Modal size
  mode?: 'fixed' | 'draggable';  // Modal mode
  position?: object;       // Modal position
  backdrop?: object;       // Backdrop configuration
  closeOnEsc?: boolean;    // Close on ESC key
  closable?: boolean;      // Allow closing
  children?: array;        // Child plugin configurations
  openEventName?: string;  // Event to open modal
  closeEventName?: string; // Event to close modal
}
```ts

#### Usage Examples

**Basic Modal**:
```json
{
  "id": "info-modal",
  "pluginId": "modal",
  "type": "control",
  "config": {
    "modalId": "info-modal-1",
    "title": "Information",
    "showHeader": true,
    "showCloseButton": true,
    "mode": "fixed",
    "size": {
      "width": "600px",
      "height": "400px"
    }
  }
}
```ts

---

### View Switcher Plugin

**Plugin ID**: `view-switcher`  
**Type**: `control`  
**Category**: `visualization`  
**Version**: `0.1.0`

#### Description

A highly customizable container plugin for switching between multiple views inside panels, modals, and other containers. Supports grid/absolute/flex positioning and configurable button group placement.

#### Features

- ✅ **Multiple Views**: Switch between different views, each containing their own set of child plugins
- ✅ **Configurable Button Group**: Position, orientation, alignment, and styling can be fully customized
- ✅ **Flexible Layouts**: Support for grid, flex, and absolute positioning
- ✅ **Child Plugin Management**: Each view can contain multiple child plugins with independent positioning
- ✅ **Animation Support**: Configurable view transition animations
- ✅ **Event Emission**: Emit events when views change

#### Capabilities

- `render` - Render the view switcher
- `update` - Update configuration or data
- `resize` - Handle container resize
- `layout` - Manage child plugin layouts
- `child-management` - Manage child plugin lifecycle
- `interactive` - Interactive view switching

#### Configuration Schema

```typescript
{
  views: ViewConfig[];        // Array of view configurations (required)
  defaultView?: string;       // ID of default active view
  buttonGroup?: {
    position?: 'top' | 'bottom' | 'left' | 'right' | 'absolute';
    orientation?: 'horizontal' | 'vertical';
    alignment?: {
      horizontal?: 'left' | 'center' | 'right' | 'space-between' | 'space-around' | 'space-evenly';
      vertical?: 'top' | 'center' | 'bottom' | 'stretch';
    };
    gap?: string | number;
    wrap?: boolean;
    style?: object;
    buttonStyle?: object;
    absolute?: object;
  };
  layout?: {
    type: 'grid' | 'flex' | 'absolute';
    gridColumns?: number;
    gridRows?: number;
    direction?: 'row' | 'column';
    justifyContent?: string;
    alignItems?: string;
    gap?: number | string;
  };
  containerStyle?: object;
  animation?: {
    type?: 'none' | 'fade' | 'slide' | 'zoom';
    duration?: number;
    easing?: string;
  };
  events?: {
    onViewChange?: string;   // Event name to emit when view changes
  };
}
```ts

#### Usage Examples

**Basic View Switcher**:
```json
{
  "id": "view-switcher-1",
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
```ts

**Advanced Configuration with Grid Layout**:
```json
{
  "id": "advanced-view-switcher",
  "pluginId": "view-switcher",
  "config": {
    "views": [
      {
        "id": "dashboard-view",
        "label": "Dashboard",
        "icon": "📊",
        "plugins": [
          {
            "id": "chart1",
            "pluginId": "echarts",
            "gridColumn": { "start": 1, "end": 7 },
            "gridRow": { "start": 1, "end": 2 }
          },
          {
            "id": "table1",
            "pluginId": "table",
            "gridColumn": { "start": 7, "end": 13 },
            "gridRow": { "start": 1, "end": 2 }
          }
        ]
      }
    ],
    "defaultView": "dashboard-view",
    "buttonGroup": {
      "position": "absolute",
      "absolute": {
        "top": "10px",
        "right": "10px",
        "zIndex": 100
      },
      "orientation": "vertical",
      "buttonStyle": {
        "size": "medium",
        "activeColor": "#1890ff"
      }
    },
    "layout": {
      "type": "grid",
      "gridColumns": 12,
      "gridRows": 6,
      "gap": 16
    },
    "animation": {
      "type": "fade",
      "duration": 300
    },
    "events": {
      "onViewChange": "view-changed"
    }
  }
}
```ts

**Absolute Positioning for Child Plugins**:
```json
{
  "id": "absolute-view-switcher",
  "pluginId": "view-switcher",
  "config": {
    "views": [
      {
        "id": "overlay-view",
        "label": "Overlay",
        "plugins": [
          {
            "id": "floating-chart",
            "pluginId": "echarts",
            "absolute": {
              "top": "50px",
              "left": "100px",
              "width": "400px",
              "height": "300px",
              "zIndex": 10
            }
          }
        ]
      }
    ],
    "layout": {
      "type": "absolute"
    }
  }
}
```ts

---

## Data Source Plugins

### HTTP API Plugin

**Plugin ID**: `http-api-plugin`  
**Type**: `data-source`  
**Category**: `data-source`  
**Version**: `0.1.0`

#### Description

Fetch data from HTTP/HTTPS APIs with support for polling, caching, and transformation.

#### Features

- ✅ **HTTP Methods**: GET, POST, PUT, DELETE support
- ✅ **Polling**: Automatic data polling at intervals
- ✅ **Caching**: Response caching for performance
- ✅ **Headers**: Custom HTTP headers
- ✅ **Request Body**: Support for POST/PUT requests
- ✅ **Error Handling**: Graceful error handling
- ✅ **Data Transformation**: Automatic data transformation

#### Capabilities

- `fetch` - Fetch data from API
- `poll` - Poll API at intervals
- `transform` - Transform response data
- `cache` - Cache responses

#### Configuration Schema

```typescript
{
  url: string;             // API endpoint URL (required)
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';  // HTTP method (default: 'GET')
  headers?: object;        // HTTP headers
  body?: any;              // Request body (for POST/PUT)
  pollingInterval?: number;  // Polling interval in milliseconds
}
```ts

#### Usage Examples

**Basic GET Request**:
```json
{
  "id": "api-data",
  "pluginId": "http-api-plugin",
  "type": "data-source",
  "config": {
    "url": "https://api.example.com/data",
    "method": "GET"
  }
}
```ts

**POST Request with Polling**:
```json
{
  "id": "polling-api",
  "pluginId": "http-api-plugin",
  "config": {
    "url": "https://api.example.com/status",
    "method": "POST",
    "body": {
      "filter": "active"
    },
    "pollingInterval": 5000,
    "headers": {
      "Authorization": "Bearer token"
    }
  }
}
```ts

---

### Static Data Plugin

**Plugin ID**: `static-data-plugin`  
**Type**: `data-source`  
**Category**: `data-source`  
**Version**: `0.1.0`

#### Description

Provide static or inline data for testing, demos, or fixed data sources.

#### Features

- ✅ **Static Data**: Provide inline data
- ✅ **Data Transformation**: Transform static data
- ✅ **Simple**: Easy to use for testing

#### Capabilities

- `provide` - Provide static data
- `transform` - Transform data format

#### Configuration Schema

```typescript
{
  data: any;               // Static data to provide (required)
}
```ts

#### Usage Examples

**Static Data**:
```json
{
  "id": "static-data",
  "pluginId": "static-data-plugin",
  "type": "data-source",
  "config": {
    "data": [
      { "name": "Item 1", "value": 100 },
      { "name": "Item 2", "value": 200 },
      { "name": "Item 3", "value": 300 }
    ]
  }
}
```ts

---

## Plugin Architecture

### Common Structure

All plugins follow a consistent structure:

```
plugin-name/
├── src/
│   ├── index.ts              # Main plugin class
│   ├── components/           # Vue components (optional)
│   ├── utils/               # Utility functions (optional)
│   ├── types/               # TypeScript types (optional)
│   └── schemas/             # Configuration schemas (optional)
├── plugin-list.ts           # Plugin registration
├── package.json             # Plugin metadata
└── README.md                # Documentation
```

### Registration

All plugins are registered via `plugin-list.ts`:

```typescript
export const pluginList: PluginListConfig = {
  id: 'plugin-id',
  name: 'Plugin Name',
  category: 'visualization' | 'data-source',
  type: 'chart' | 'table' | 'map' | 'control' | 'data-source',
  // ... configuration
};

export const pluginClass = PluginClass;
```ts

### Base Classes

- **BasePlugin**: Base class for all plugins
- **BaseVisualizationPlugin**: Base class for visualization plugins

---

## Common Patterns

### Data Binding

Plugins can bind to data sources:

```json
{
  "id": "chart-1",
  "pluginId": "echarts",
  "dataSource": {
    "pluginId": "http-api-plugin",
    "config": {
      "url": "/api/data"
    }
  }
}
```ts

### Event Communication

Plugins can communicate via events:

```json
{
  "id": "button-1",
  "pluginId": "button-group",
  "config": {
    "buttons": [{
      "id": "refresh",
      "action": "event",
      "eventName": "data-refresh"
    }]
  }
}
```ts

### Plugin Composition

Plugins can be composed together:

```json
{
  "id": "panel-1",
  "pluginId": "panel",
  "config": {
    "title": "Statistics",
    "children": [
      { "pluginId": "card", "config": { "title": "KPI 1" } },
      { "pluginId": "card", "config": { "title": "KPI 2" } }
    ]
  }
}
```ts

---

## Plugin Theme Contributions

Plugins can contribute default styling that is automatically merged with built-in themes. This allows plugins to provide sensible defaults while still allowing themes and dashboard authors to override them.

**Priority**: Built-in Theme < Plugin Contributions < Dashboard JSON

### How It Works

When a theme is applied to a dashboard:
1. The platform loads the base theme (built-in or custom)
2. The platform discovers all plugin theme contributions
3. Plugin contributions are merged into the base theme
4. Dashboard JSON can still override everything

### Creating Theme Contributions

Plugins can contribute themes in two ways:

**Method 1: Using `theme-contribution.ts`** (Recommended):
```typescript
// src/plugins/presentation/my-plugin/theme-contribution.ts
import type { ThemeConfig } from '@/types/dashboard';

const myPluginThemeContribution: Partial<ThemeConfig> = {
  commonStyles: {
    myPlugin: {
      cardStyle: {
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderRadius: '12px'
      }
    }
  }
};

export default myPluginThemeContribution;
```ts

**Method 2: Using `theme/` directory**:
```
my-plugin/
  ├── theme/
  │   ├── theme-tokens.json
  │   ├── theme-common-styles.json
  │   └── theme-backgrounds.json
  └── ...
```

### Benefits

- ✅ **Automatic discovery** - No manual registration needed
- ✅ **Self-contained** - Plugin styling stays with plugin code
- ✅ **Flexible** - Themes can override plugin defaults
- ✅ **Full control** - Dashboard JSON can override everything

For detailed information, see [Plugin Theme Contributions Guide](./PLUGIN_THEME_CONTRIBUTIONS.md).

---

## Best Practices

1. **Use Data Sources**: Always use data source plugins for data fetching
2. **Event Communication**: Use events for plugin communication
3. **Configuration**: Provide sensible defaults in configuration schemas
4. **Theme Contributions**: Provide default styling via theme contributions
5. **Error Handling**: Implement proper error handling
6. **Documentation**: Document all configuration options
7. **Testing**: Test plugins with various data formats
8. **Performance**: Optimize rendering for large datasets
9. **Accessibility**: Ensure plugins are accessible

---

## Conclusion

This documentation covers all built-in plugins in the platform. Each plugin provides specific functionality while following the same architecture and patterns. For more information on developing custom plugins, see the [Plugin Development Manual](./PLUGIN_DEVELOPMENT_MANUAL.md).

