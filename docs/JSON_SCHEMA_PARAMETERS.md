# JSON Schema Parameters Documentation

This document provides a comprehensive reference for all JSON schema parameters used in the Data Visualization platform. It covers dashboard configuration, plugin configurations, and data source schemas.

## Table of Contents

1. [Dashboard Configuration](#dashboard-configuration)
2. [Plugin Configurations](#plugin-configurations)
   - [Panel Plugin](#panel-plugin)
   - [Table Plugin](#table-plugin)
   - [GIS Plugin](#gis-plugin)
   - [ECharts Plugin](#echarts-plugin)
   - [Card Plugin](#card-plugin)
   - [Button Group Plugin](#button-group-plugin)
   - [View Switcher Plugin](#view-switcher-plugin)
3. [Data Source Schemas](#data-source-schemas)
   - [HTTP API Plugin](#http-api-plugin)
   - [Static Data Plugin](#static-data-plugin)
   - [Data Source Schema](#data-source-schema)

---

## Dashboard Configuration

### Root Level Properties

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `version` | `string` | Yes | Dashboard version using semantic versioning (pattern: `^\d+\.\d+\.\d+$`) | - |
| `metadata` | `object` | Yes | Dashboard metadata | - |
| `navigation` | `object` | Yes | Navigation configuration | - |
| `pages` | `array` | Yes | Array of page configurations | - |
| `header` | `object` | No | Header configuration | - |
| `globalBackground` | `object` | No | Global background configuration | - |
| `layout` | `object` | No | Global layout configuration | - |
| `theme` | `object` | No | Theme configuration | - |
| `errorHandling` | `object` | No | Error handling configuration | - |

### Metadata Object

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `title` | `string` | Yes | Dashboard title (1-100 characters) | - |
| `createdAt` | `string` | Yes | Creation timestamp in ISO 8601 format | - |
| `description` | `string` | No | Dashboard description (max 500 characters) | - |
| `updatedAt` | `string` | No | Last update timestamp in ISO 8601 format | - |
| `author` | `string` | No | Dashboard author (max 100 characters) | - |
| `tags` | `array<string>` | No | Dashboard tags for categorization (max 10 items, unique) | - |

### Navigation Object

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `type` | `string` | Yes | Navigation type: `"tabs"`, `"sidebar"`, `"breadcrumb"`, `"dropdown"`, `"none"`, `"buttons"` | - |
| `position` | `string` or `UnifiedPosition` | Yes | Navigation position: `"top"`, `"left"`, `"right"`, `"bottom"`, or unified position object | - |
| `defaultPage` | `string` | Yes | Default page ID | - |
| `persistState` | `boolean` | No | Whether to persist navigation state | `false` |
| `animation` | `object` | No | Animation configuration | - |
| `alignment` | `object` | No | Alignment configuration | - |
| `customButtons` | `array<CustomNavigationButton>` | No | Custom navigation buttons | - |
| `buttonStyle` | `object` | No | Button styling configuration | - |
| `background` | `BackgroundConfig` | No | Background configuration | - |
| `border` | `BorderConfig` | No | Border configuration | - |
| `padding` | `string` | No | Padding CSS value | - |

#### Navigation Animation

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `type` | `string` | No | Animation type: `"slide"`, `"fade"`, `"zoom"`, `"none"` | `"slide"` |
| `duration` | `number` | No | Animation duration in milliseconds (0-5000) | `300` |

#### Navigation Alignment

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `horizontal` | `string` | No | Horizontal alignment: `"left"`, `"center"`, `"right"`, `"space-between"`, `"space-around"`, `"space-evenly"` | - |
| `vertical` | `string` | No | Vertical alignment: `"top"`, `"center"`, `"bottom"`, `"stretch"` | - |
| `gap` | `string` | No | Gap between items (pattern: `^\d+(\.\d+)?(px\|rem\|em\|%)$`) | - |
| `wrap` | `boolean` | No | Allow wrapping | - |

#### Navigation Button Style

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `size` | `string` | No | Button size: `"tiny"`, `"small"`, `"medium"`, `"large"` | - |
| `type` | `string` | No | Button type: `"primary"`, `"default"`, `"tertiary"`, `"info"`, `"success"`, `"warning"`, `"error"` | - |
| `variant` | `string` | No | Button variant: `"default"`, `"dashed"`, `"text"` | - |
| `shape` | `string` | No | Button shape: `"round"`, `"square"`, `"circle"` | - |
| `color` | `string` | No | Button color (hex pattern: `^#([A-Fa-f0-9]{6}\|[A-Fa-f0-9]{3})$`) | - |
| `activeColor` | `string` | No | Active button color (hex) | - |
| `textColor` | `string` | No | Text color (hex) | - |
| `activeTextColor` | `string` | No | Active text color (hex) | - |
| `borderColor` | `string` | No | Border color (hex or rgba) | - |
| `activeBorderColor` | `string` | No | Active border color (hex or rgba) | - |
| `padding` | `string` | No | Padding CSS value | - |
| `fontSize` | `string` | No | Font size (pattern: `^\d+(\.\d+)?(px\|rem\|em)$`) | - |
| `fontWeight` | `string` or `number` | No | Font weight | - |
| `borderRadius` | `string` | No | Border radius (pattern: `^\d+(\.\d+)?(px\|rem\|em)$`) | - |
| `boxShadow` | `string` | No | Box shadow CSS value | - |
| `activeBoxShadow` | `string` | No | Active box shadow CSS value | - |

### Header Object

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `showTitle` | `boolean` | No | Show dashboard title | `true` |
| `showDescription` | `boolean` | No | Show dashboard description | `false` |
| `position` | `UnifiedPosition` | No | Header position | - |
| `titleAlignment` | `object` | No | Title alignment | - |
| `titleStyle` | `TextStyle` | No | Title text style | - |
| `descriptionStyle` | `TextStyle` | No | Description text style | - |
| `background` | `BackgroundConfig` | No | Background configuration | - |
| `border` | `BorderConfig` | No | Border configuration | - |
| `padding` | `string` | No | Padding CSS value | - |

### Global Background Object

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `type` | `string` | No | Background type: `"map"`, `"image"`, `"gradient"`, `"solid"`, `"pattern"` | - |
| `pluginId` | `string` | No | Plugin ID for background (min 1 character) | - |
| `version` | `string` | No | Plugin version (pattern: `^\d+\.\d+\.\d+$`) | - |
| `config` | `object` | No | Plugin-specific configuration | - |

### Layout Object

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `type` | `string` | Yes | Layout type: `"grid"`, `"flex"`, `"freeform"`, `"responsive"`, `"css-grid"` | - |
| `grid` | `object` | No | Grid layout configuration | - |

#### Grid Configuration

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `columns` | `integer` | No | Number of grid columns (1-24) | `12` |
| `rows` | `integer` | No | Number of grid rows (1-50) | - |
| `gap` | `string` | No | Gap between grid items (pattern: `^\d+(\.\d+)?(px\|rem\|em)$`) | `"8px"` |
| `padding` | `string` | No | Grid padding CSS value | - |
| `showGrid` | `boolean` | No | Show grid lines for debugging | `false` |
| `gridColor` | `string` | No | Grid line color (hex or rgba) | - |

### Theme Object

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `name` | `string` | No | Theme name (min 1 character) | - |
| `tokens` | `object` | No | Theme tokens | - |
| `commonStyles` | `object` | No | Reusable style definitions | - |
| `variables` | `object` | No | Theme variables for backward compatibility | - |
| `backgrounds` | `object` | No | Background definitions | - |

#### Theme Tokens

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `colors` | `object` | No | Color tokens (pattern properties: `^[a-zA-Z][a-zA-Z0-9]*$`) | - |
| `spacing` | `object` | No | Spacing tokens (pattern properties: `^[a-zA-Z][a-zA-Z0-9]*$`) | - |
| `typography` | `object` | No | Typography tokens | - |

#### Typography Tokens

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `fontSizes` | `object` | No | Font size tokens (pattern properties: `^[a-zA-Z][a-zA-Z0-9]*$`) | - |
| `fontWeights` | `object` | No | Font weight tokens (pattern properties: `^[a-zA-Z][a-zA-Z0-9]*$`) | - |

### Error Handling Object

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `onPluginError` | `string` | No | Error handling strategy: `"fallback"`, `"hide"`, `"show-error"` | `"fallback"` |
| `fallbackPlugins` | `object` | No | Fallback plugin mappings (pattern properties: `^[a-zA-Z][a-zA-Z0-9-]*$`) | - |
| `retryAttempts` | `integer` | No | Number of retry attempts (0-5) | `3` |

### Page Configuration

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `id` | `string` | Yes | Page ID (pattern: `^[a-zA-Z][a-zA-Z0-9-_]*$`) | - |
| `title` | `string` | Yes | Page title (min 1 character) | - |
| `description` | `string` | No | Page description | - |
| `icon` | `string` | No | Page icon | - |
| `order` | `integer` | No | Display order (min 0) | - |
| `hidden` | `boolean` | No | Hide page from navigation | `false` |
| `roles` | `array<string>` | No | Required roles to access page | - |
| `layout` | `object` | Yes | Page layout configuration | - |
| `plugins` | `array<PluginInstanceConfig>` | Yes | Array of plugin instances | - |

#### Page Layout

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `type` | `string` | Yes | Layout type: `"grid"`, `"flex"`, `"freeform"`, `"responsive"`, `"css-grid"` | - |
| `gridColumns` | `integer` | No | Number of grid columns (1-24) | - |
| `gridRows` | `integer` | No | Number of grid rows (1-50) | - |
| `gap` | `integer` | No | Gap between items in pixels (min 0) | - |
| `gridColor` | `string` | No | Grid line color (hex or rgba) | - |
| `showGrid` | `boolean` | No | Show grid lines | - |
| `padding` | `string` | No | Padding CSS value | - |

### Plugin Instance Configuration

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `id` | `string` | Yes | Plugin instance ID (pattern: `^[a-zA-Z][a-zA-Z0-9-_]*$`) | - |
| `type` | `string` | Yes | Plugin type: `"chart"`, `"map"`, `"table"`, `"kpi"`, `"ai-insight"`, `"vr-scene"`, `"control"`, `"navigation"`, `"static"`, `"visualization"` | - |
| `pluginId` | `string` | Yes | Plugin ID (min 1 character) | - |
| `version` | `string` | No | Plugin version (pattern: `^\d+\.\d+\.\d+$`) | - |
| `position` | `UnifiedPosition` | Yes | Plugin position | - |
| `config` | `object` | No | Plugin-specific configuration | - |
| `styles` | `object` | No | Plugin-specific styles | - |
| `events` | `object` | No | Event handlers for plugin interactions | - |
| `onEvent` | `object` | No | Map of event names to handler event names | - |

#### Unified Position

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `gridColumn` | `object` | No | Grid column position | - |
| `gridRow` | `object` | No | Grid row position | - |
| `x` | `number` | No | X position in pixels | - |
| `y` | `number` | No | Y position in pixels | - |
| `w` | `number` | No | Width in pixels (min 1) | - |
| `h` | `number` | No | Height in pixels (min 1) | - |
| `zIndex` | `integer` | No | Z-index | - |
| `top` | `string` or `number` | No | Top position | - |
| `left` | `string` or `number` | No | Left position | - |
| `right` | `string` or `number` | No | Right position | - |
| `bottom` | `string` or `number` | No | Bottom position | - |
| `width` | `string` or `number` | No | Width | - |
| `height` | `string` or `number` | No | Height | - |
| `transform` | `string` | No | CSS transform | - |

#### Grid Column/Row

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `start` | `integer` | No | Start position (min 1 for column, min 0 for row) | - |
| `end` | `integer` | No | End position (min 1) | - |
| `span` | `integer` | No | Span (min 1) | - |

#### Background Config

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `type` | `string` | No | Background type: `"solid"`, `"gradient"`, `"image"`, `"pattern"` | - |
| `color` | `string` | No | Background color (hex or rgba) | - |
| `gradient` | `object` | No | Gradient configuration | - |
| `image` | `object` | No | Image configuration | - |
| `pattern` | `object` | No | Pattern configuration | - |
| `opacity` | `number` | No | Opacity (0-1) | - |
| `blur` | `number` | No | Blur amount (min 0) | - |

#### Border Config

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `width` | `string` | No | Border width (pattern: `^\d+(\.\d+)?(px\|rem\|em)$`) | - |
| `color` | `string` | No | Border color (hex or rgba) | - |
| `radius` | `number` | No | Border radius (min 0) | - |

#### TextStyle

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `fontSize` | `string` | No | Font size (pattern: `^\d+(\.\d+)?(px\|rem\|em)$`) | - |
| `fontWeight` | `string` or `number` | No | Font weight | - |
| `color` | `string` | No | Text color (hex or rgba) | - |
| `textAlign` | `string` | No | Text alignment: `"left"`, `"center"`, `"right"`, `"justify"` | - |
| `margin` | `string` | No | Margin CSS value | - |
| `lineHeight` | `string` or `number` | No | Line height | - |
| `fontFamily` | `string` | No | Font family | - |
| `textShadow` | `string` | No | Text shadow CSS value | - |
| `letterSpacing` | `string` | No | Letter spacing | - |
| `opacity` | `number` | No | Opacity (0-1) | - |

---

## Plugin Configurations

### Panel Plugin

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `title` | `string` | Yes | Panel title | - |
| `subtitle` | `string` | No | Panel subtitle | - |
| `position` | `object` | No | Panel position and size | - |
| `background` | `object` | No | Panel background configuration | - |
| `layout` | `object` | No | Panel layout configuration | - |
| `children` | `array` | No | Child plugins configuration | - |
| `styles` | `object` | No | Panel styling configuration | - |
| `interactions` | `object` | No | Panel interaction configuration | - |
| `events` | `object` | No | Event handlers configuration | - |

#### Panel Position

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `x` | `number` | No | X position in pixels | - |
| `y` | `number` | No | Y position in pixels | - |
| `w` | `number` | No | Width in pixels (min 100) | - |
| `h` | `number` | No | Height in pixels (min 100) | - |

#### Panel Background

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `type` | `string` | No | Background type: `"solid"`, `"gradient"`, `"image"`, `"pattern"` | `"solid"` |
| `color` | `string` | No | Background color (hex pattern: `^#([A-Fa-f0-9]{6}\|[A-Fa-f0-9]{3})$`) | - |
| `gradient` | `object` | No | Gradient configuration | - |
| `image` | `object` | No | Image configuration | - |
| `pattern` | `object` | No | Pattern configuration | - |
| `opacity` | `number` | No | Overall background opacity (0-1) | - |

#### Panel Layout

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `type` | `string` | No | Layout type: `"flex"`, `"grid"`, `"absolute"` | `"flex"` |
| `direction` | `string` | No | Flex direction: `"row"`, `"column"` | `"column"` |
| `gap` | `number` | No | Gap between items in pixels (min 0) | - |
| `justifyContent` | `string` | No | Justify content: `"start"`, `"end"`, `"center"`, `"space-between"`, `"space-around"`, `"space-evenly"` | `"start"` |
| `alignItems` | `string` | No | Align items: `"start"`, `"end"`, `"center"`, `"stretch"`, `"baseline"` | `"start"` |
| `gridColumns` | `number` | No | Number of grid columns (min 1) | - |

#### Panel Styles

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `padding` | `string` | No | Panel padding (CSS value) | `"16px"` |
| `margin` | `string` | No | Panel margin (CSS value) | `"0"` |
| `borderRadius` | `string` | No | Panel border radius (CSS value) | `"8px"` |
| `border` | `string` | No | Panel border (CSS value) | `"1px solid #e0e0e0"` |
| `boxShadow` | `string` | No | Panel box shadow (CSS value) | `"0 2px 8px rgba(0, 0, 0, 0.1)"` |
| `zIndex` | `number` | No | Panel z-index | `1` |

#### Panel Interactions

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `draggable` | `boolean` | No | Enable dragging | `false` |
| `resizable` | `boolean` | No | Enable resizing | `false` |
| `selectable` | `boolean` | No | Enable selection | `true` |
| `collapsible` | `boolean` | No | Enable collapsing | `false` |
| `collapsed` | `boolean` | No | Initial collapsed state | `false` |

### Table Plugin

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `data` | `array<object>` | Yes | Table data array of objects | - |
| `columns` | `array<ColumnConfig>` | Yes | Column definitions | - |
| `pagination` | `object` | No | Pagination configuration | - |
| `sorting` | `object` | No | Sorting configuration | - |
| `filtering` | `object` | No | Filtering configuration | - |
| `selection` | `object` | No | Row selection configuration | - |
| `styles` | `object` | No | Table styling configuration | - |
| `export` | `object` | No | Export configuration | - |
| `events` | `object` | No | Event handlers configuration | - |

#### Column Configuration

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `key` | `string` | Yes | Column key (data property name) | - |
| `title` | `string` | Yes | Column display title | - |
| `type` | `string` | No | Column data type: `"text"`, `"number"`, `"date"`, `"boolean"`, `"custom"` | `"text"` |
| `sortable` | `boolean` | No | Whether column is sortable | `true` |
| `filterable` | `boolean` | No | Whether column is filterable | `false` |
| `width` | `number` or `string` | No | Column width in pixels (min 50) or percentage | - |
| `minWidth` | `number` or `string` | No | Minimum column width (min 50) or percentage | - |
| `maxWidth` | `number` or `string` | No | Maximum column width (min 50) or percentage | - |
| `align` | `string` | No | Text alignment: `"left"`, `"center"`, `"right"` | `"left"` |
| `ellipsis` | `boolean` | No | Enable text ellipsis for overflow | `false` |
| `resizable` | `boolean` | No | Whether column is resizable | `true` |
| `fixed` | `string` | No | Fixed column position: `"left"`, `"right"` | - |
| `render` | `string` | No | Custom render function name | - |
| `formatter` | `string` | No | Data formatter function name | - |
| `sorter` | `string` | No | Custom sort function name | - |
| `filterOptions` | `array` | No | Filter options for select filters | - |

#### Pagination Configuration

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `enabled` | `boolean` | No | Enable pagination | `true` |
| `pageSize` | `number` | No | Items per page (1-1000) | `10` |
| `pageSizes` | `array<number>` | No | Available page sizes | `[10, 25, 50, 100]` |
| `showSizePicker` | `boolean` | No | Show page size picker | `true` |
| `showQuickJumper` | `boolean` | No | Show quick page jumper | `false` |
| `showTotal` | `boolean` | No | Show total items count | `true` |

#### Sorting Configuration

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `enabled` | `boolean` | No | Enable sorting | `true` |
| `multiple` | `boolean` | No | Allow multiple column sorting | `false` |
| `defaultSortOrder` | `array` | No | Default sort order | - |

#### Filtering Configuration

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `enabled` | `boolean` | No | Enable filtering | `false` |
| `multiple` | `boolean` | No | Allow multiple filters | `true` |
| `clearable` | `boolean` | No | Allow clearing filters | `true` |

#### Selection Configuration

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `enabled` | `boolean` | No | Enable row selection | `false` |
| `multiple` | `boolean` | No | Allow multiple row selection | `true` |
| `type` | `string` | No | Selection type: `"checkbox"`, `"radio"` | `"checkbox"` |

#### Table Styles

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `size` | `string` | No | Table size: `"small"`, `"medium"`, `"large"` | `"medium"` |
| `bordered` | `boolean` | No | Show table borders | `false` |
| `striped` | `boolean` | No | Alternating row colors | `false` |
| `hoverable` | `boolean` | No | Row hover effects | `true` |
| `height` | `number` | No | Fixed table height in pixels (min 100) | - |
| `maxHeight` | `number` | No | Maximum table height in pixels (min 100) | - |
| `loading` | `boolean` | No | Show loading state | `false` |

#### Export Configuration

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `enabled` | `boolean` | No | Enable export functionality | `false` |
| `formats` | `array<string>` | No | Available export formats: `"csv"`, `"excel"`, `"pdf"`, `"json"` | `["csv", "excel"]` |
| `filename` | `string` | No | Default export filename | `"table-export"` |

### GIS Plugin

The GIS plugin has extensive configuration options. See the full schema file for complete details. Key sections include:

- **Initial View**: Camera position and orientation
- **Coordinate System**: WGS84, GCJ02, BD09 support
- **Entities**: Points, polylines, polygons, 3D models
- **Model Loader**: Hybrid Cesium/Three.js model loading
- **Geometry Renderer**: Complex geometry rendering
- **Masking**: Area masking configuration
- **Terrain**: Terrain provider configuration

#### Initial View

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `longitude` | `number` | Yes | Longitude in decimal degrees (-180 to 180) | `108.94234` |
| `latitude` | `number` | Yes | Latitude in decimal degrees (-90 to 90) | `34.26101` |
| `height` | `number` | No | Height in meters (min 0) | `1500` |
| `coordinateSystem` | `string` | No | Coordinate system: `"WGS84"`, `"GCJ02"`, `"BD09"` | `"WGS84"` |
| `heading` | `number` | No | Camera heading in degrees (0-360) | `45` |
| `pitch` | `number` | No | Camera pitch in degrees (-90 to 90) | `-30` |
| `range` | `number` | No | Camera distance from target in meters (100-10000) | `1000` |

#### Coordinate System

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `input` | `string` | No | Input coordinate system: `"WGS84"`, `"GCJ02"`, `"BD09"` | `"GCJ02"` |
| `output` | `string` | No | Output coordinate system: `"WGS84"`, `"GCJ02"`, `"BD09"` | `"WGS84"` |
| `autoDetect` | `boolean` | No | Automatically detect input coordinate system | `true` |

#### Entity Configuration

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `id` | `string` | Yes | Unique identifier for the entity | - |
| `type` | `string` | Yes | Entity type: `"point"`, `"polyline"`, `"polygon"`, `"model"`, `"circle"`, `"ellipse"`, `"box"`, `"cylinder"`, `"corridor"`, `"wall"`, `"rectangle"`, `"label"`, `"billboard"`, `"polylineVolume"` | - |
| `renderer` | `string` | No | Renderer: `"cesium"`, `"threejs"`, `"auto"` | `"auto"` |
| `position` | `Coordinate` | No | Position of the entity | - |
| `positions` | `array<Coordinate>` | No | Array of positions for polylines and polygons | - |
| `modelUrl` | `string` | No | URL to 3D model file | - |
| `modelType` | `string` | No | 3D model format type | - |
| `scale` | `number` | No | Scale factor (min 0) | `1.0` |
| `rotation` | `object` | No | Rotation angles in degrees | - |
| `properties` | `object` | No | Custom properties | - |
| `style` | `object` | No | Visual style properties | - |
| `visibility` | `object` | No | Visibility settings | - |
| `interactions` | `object` | No | Interaction settings | - |

#### Masking Configuration

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `enabled` | `boolean` | No | Enable/disable area masking | `false` |
| `polygon` | `array<Coordinate>` | Yes | Array of coordinate points defining polygon boundary (min 3 points) | - |
| `inverse` | `boolean` | No | Show inside (true) or outside (false) polygon | `true` |
| `edgeColor` | `string` | No | Boundary edge line color | `"#ffffff"` |
| `edgeWidth` | `number` | No | Boundary edge line width in pixels (min 0) | `1.0` |

### ECharts Plugin

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `options` | `object` | Yes | ECharts configuration options | - |
| `theme` | `string` | No | Chart theme: `"default"`, `"dark"`, `"light"`, `"vintage"`, `"macarons"`, `"infographic"`, `"shine"`, `"roma"` | `"default"` |
| `renderer` | `string` | No | Rendering engine: `"canvas"`, `"svg"` | `"canvas"` |
| `responsive` | `boolean` | No | Enable responsive chart | `true` |
| `width` | `number` | No | Chart width in pixels (min 100) | - |
| `height` | `number` | No | Chart height in pixels (min 100) | - |
| `events` | `object` | No | Event handlers configuration | - |
| `notMerge` | `boolean` | No | Whether to merge with previous option | `false` |
| `lazyUpdate` | `boolean` | No | Whether to update chart lazily | `false` |

#### ECharts Options

The `options` object follows the standard ECharts configuration format. Key properties include:

- `title`: Chart title configuration
- `tooltip`: Tooltip configuration
- `legend`: Legend configuration
- `grid`: Grid configuration
- `xAxis`: X-axis configuration
- `yAxis`: Y-axis configuration
- `series`: Chart series configuration (array)
- `animation`: Animation configuration
- `color`: Color palette (array)

### Card Plugin

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `title` | `string` | No | Card title | - |
| `subtitle` | `string` | No | Card subtitle | - |
| `value` | `number` or `string` | No | Card value | - |
| `description` | `string` | No | Card description | - |
| `icon` | `string` | No | Card icon | - |
| `layout` | `string` | No | Layout: `"vertical"`, `"horizontal"`, `"centered"`, `"custom"` | - |
| `alignment` | `object` | No | Alignment configuration | - |
| `cardStyle` | `object` | No | Card styling | - |
| `titleStyle` | `object` | No | Title styling | - |
| `subtitleStyle` | `object` | No | Subtitle styling | - |
| `valueStyle` | `object` | No | Value styling | - |
| `descriptionStyle` | `object` | No | Description styling | - |
| `iconStyle` | `object` | No | Icon styling | - |
| `clickable` | `boolean` | No | Enable click interaction | - |
| `hoverEffect` | `boolean` | No | Enable hover effect | - |
| `onClick` | `string` | No | Click event handler | - |
| `onHover` | `string` | No | Hover event handler | - |
| `dataBinding` | `object` | No | Data binding configuration | - |
| `tooltip` | `object` | No | Tooltip configuration | - |

### Button Group Plugin

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `buttons` | `array<ButtonConfig>` | Yes | Array of button configurations (min 1) | - |
| `layout` | `object` | No | Button layout configuration | - |
| `alignment` | `object` | No | Button alignment configuration | - |
| `containerStyle` | `object` | No | Container styling | - |
| `enableActiveState` | `boolean` | No | Enable active state tracking | `false` |
| `activeButtonId` | `string` | No | Initially active button ID | - |

#### Button Configuration

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `id` | `string` | Yes | Unique button identifier | - |
| `label` | `string` | Yes | Button label text | - |
| `action` | `string` | Yes | Button action type: `"event"`, `"navigate"`, `"custom"`, `"callback"` | - |
| `icon` | `string` | No | Button icon (emoji or icon class) | - |
| `eventName` | `string` | No | Event name to emit (for action: event) | - |
| `eventData` | `object` | No | Custom data to include in event payload (for action: event) | - |
| `target` | `string` | No | Target page ID or URL (for action: navigate) | - |
| `customHandler` | `string` | No | Custom handler function name (for action: custom) | - |
| `disabled` | `boolean` | No | Whether the button is disabled | - |
| `tooltip` | `string` | No | Button tooltip text | - |
| `visible` | `boolean` | No | Whether the button is visible | - |
| `buttonStyle` | `object` | No | Custom button styling | - |

#### Button Layout

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `type` | `string` | No | Layout type: `"horizontal"`, `"vertical"` | `"horizontal"` |
| `direction` | `string` | No | Direction: `"row"`, `"column"`, `"row-reverse"`, `"column-reverse"` | - |
| `wrap` | `boolean` | No | Allow buttons to wrap | `false` |
| `gap` | `string` or `number` | No | Gap between buttons | `"8px"` |

#### Button Alignment

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `horizontal` | `string` | No | Horizontal alignment: `"left"`, `"center"`, `"right"`, `"space-between"`, `"space-around"`, `"space-evenly"` | - |
| `vertical` | `string` | No | Vertical alignment: `"top"`, `"middle"`, `"bottom"`, `"stretch"` | - |

### View Switcher Plugin

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `views` | `array<ViewConfig>` | Yes | Array of view configurations (min 1) | - |
| `defaultView` | `string` | No | ID of the default active view | - |
| `buttonGroup` | `object` | No | Button group configuration | - |
| `layout` | `object` | No | Layout configuration for view containers | - |
| `containerStyle` | `object` | No | Container styling | - |
| `animation` | `object` | No | View transition animation | - |
| `events` | `object` | No | Event configuration | - |

#### View Configuration

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `id` | `string` | Yes | Unique view identifier | - |
| `label` | `string` | Yes | View label displayed in button | - |
| `icon` | `string` | No | Icon emoji or character for the view | - |
| `disabled` | `boolean` | No | Whether the view is disabled | `false` |
| `visible` | `boolean` | No | Whether the view button is visible | `true` |
| `plugins` | `array` | No | Child plugins for this view | - |

---

## Data Source Schemas

### HTTP API Plugin

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `endpoints` | `object` | Yes | API endpoints configuration | - |
| `cacheTTL` | `number` | No | Cache time-to-live in milliseconds | `300000` |
| `pollingInterval` | `number` | No | Polling interval in milliseconds | `0` |
| `timeout` | `number` | No | Request timeout in milliseconds | `10000` |
| `retries` | `number` | No | Number of retry attempts | `3` |
| `headers` | `object` | No | Default request headers | - |

### Static Data Plugin

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `data` | `array<object>` | Yes | Static data array | - |
| `schema` | `object` | No | Data schema definition | - |
| `refreshInterval` | `number` | No | Data refresh interval in milliseconds | `0` |

#### Static Data Schema

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `fields` | `array` | No | Field definitions | - |

#### Field Definition

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `name` | `string` | No | Field name | - |
| `type` | `string` | No | Field type | - |
| `description` | `string` | No | Field description | - |

### Data Source Schema

The data source schema defines the structure of data returned by data sources. It follows JSON Schema format.

#### DataSourceSchema Interface

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `type` | `string` | No | Schema type: `"object"`, `"array"` | - |
| `description` | `string` | No | Schema description | - |
| `properties` | `object` | No | Object properties (for type: object) | - |
| `items` | `DataSourceFieldSchema` | No | Array item schema (for type: array) | - |
| `required` | `array<string>` | No | Required property names | - |
| `additionalProperties` | `boolean` | No | Allow additional properties | - |

#### DataSourceFieldSchema Interface

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `name` | `string` | No | Field name | - |
| `type` | `string` | No | Field type: `"string"`, `"number"`, `"boolean"`, `"date"`, `"object"`, `"array"` | - |
| `description` | `string` | No | Field description | - |
| `required` | `boolean` | No | Whether field is required | - |
| `items` | `DataSourceFieldSchema` | No | Array item schema (for type: array) | - |
| `properties` | `object` | No | Object properties (for type: object) | - |
| `constraints` | `object` | No | Field constraints | - |

#### Field Constraints

| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `min` | `number` | No | Minimum value (for numbers) | - |
| `max` | `number` | No | Maximum value (for numbers) | - |
| `pattern` | `string` | No | Pattern regex (for strings) | - |
| `enum` | `array` | No | Allowed values | - |
| `minLength` | `number` | No | Minimum length (for strings) | - |
| `maxLength` | `number` | No | Maximum length (for strings) | - |

---

## Common Patterns

### Color Values

Colors can be specified in multiple formats:
- Hex: `#ffffff`, `#fff`
- RGB: `rgb(255, 255, 255)`
- RGBA: `rgba(255, 255, 255, 0.5)`
- Named colors: `white`, `black`, `red`, etc.

### Size Values

Sizes can be specified as:
- Pixels: `"16px"`, `"100px"`
- Relative units: `"1rem"`, `"2em"`
- Percentages: `"50%"`, `"100%"`

### Position Values

Positions can be specified as:
- Numbers: `100`, `200`
- Strings with units: `"100px"`, `"50%"`

### Event Names

Common event names used across plugins:
- `gis:entity:toggle` - Toggle GIS entity visibility
- `gis:entity:show` - Show GIS entity
- `gis:entity:hide` - Hide GIS entity
- `gis:feature:toggle` - Toggle GIS feature group visibility
- `gis:camera:flyTo` - Fly camera to position
- `gis:camera:setView` - Set camera view
- `gis:view:switch` - Switch GIS view

---

## Validation

All schemas support validation. Use the validation functions provided by each plugin:

- `validatePanelConfig(config)` - Panel plugin
- `validateTableConfig(config)` - Table plugin
- `validateEChartsConfig(config)` - ECharts plugin
- `validateButtonGroupConfig(config)` - Button group plugin
- `validateViewSwitcherConfig(config)` - View switcher plugin
- `validateHttpApiConfig(config)` - HTTP API plugin
- `validateStaticDataConfig(config)` - Static data plugin
- `DataSourceSchemaValidator.validate(data, schema)` - Data source schema

---

## Examples

### Complete Dashboard Example

```json
{
  "version": "1.0.0",
  "metadata": {
    "title": "My Dashboard",
    "createdAt": "2024-01-01T00:00:00Z",
    "author": "John Doe"
  },
  "navigation": {
    "type": "tabs",
    "position": "top",
    "defaultPage": "page1"
  },
  "pages": [
    {
      "id": "page1",
      "title": "Page 1",
      "layout": {
        "type": "grid",
        "gridColumns": 12,
        "gridRows": 24
      },
      "plugins": [
        {
          "id": "panel1",
          "type": "visualization",
          "pluginId": "panel-plugin",
          "position": {
            "gridColumn": { "start": 1, "end": 6 },
            "gridRow": { "start": 1, "end": 12 }
          },
          "config": {
            "title": "My Panel",
            "layout": {
              "type": "flex",
              "direction": "column"
            }
          }
        }
      ]
    }
  ]
}
```

### Table Plugin Example

```json
{
  "data": [
    { "name": "Item 1", "value": 100 },
    { "name": "Item 2", "value": 200 }
  ],
  "columns": [
    {
      "key": "name",
      "title": "Name",
      "type": "text",
      "sortable": true
    },
    {
      "key": "value",
      "title": "Value",
      "type": "number",
      "sortable": true,
      "align": "right"
    }
  ],
  "pagination": {
    "enabled": true,
    "pageSize": 10
  }
}
```

### GIS Plugin Example

```json
{
  "initialView": {
    "longitude": 108.94234,
    "latitude": 34.26101,
    "height": 1500,
    "coordinateSystem": "WGS84"
  },
  "coordinateSystem": "GCJ02",
  "entities": [
    {
      "id": "point1",
      "type": "point",
      "position": {
        "longitude": 108.94234,
        "latitude": 34.26101
      },
      "style": {
        "color": "#ff0000",
        "size": 10
      }
    }
  ]
}
```

---

## Notes

- All numeric values should be within their specified ranges
- String patterns must match the specified regex patterns
- Required fields must be present in the configuration
- Default values are applied when optional fields are omitted
- Plugin-specific configurations may have additional parameters not documented here
- Refer to individual plugin documentation for advanced usage

---

*Last updated: 2024-01-01*

