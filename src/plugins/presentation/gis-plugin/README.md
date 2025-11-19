# GIS Plugin with Hybrid 3D Model Support

A powerful GIS visualization plugin that combines CesiumJS and Three.js to support a wide range of 3D model formats for geospatial visualization.

## Features

- **Hybrid Model Loading**: Combines CesiumJS native support with Three.js loaders
- **20+ 3D Model Formats**: Support for industry-standard and specialized formats
- **Automatic Format Detection**: Intelligently routes models to appropriate loaders
- **Fallback Handling**: Graceful degradation when models fail to load
- **Performance Optimized**: Uses Cesium for supported formats, Three.js for others
- **Geospatial Integration**: Proper coordinate system handling and positioning
- **Coordinate System Support**: WGS84, GCJ-02, and BD-09 transformations
- **Automatic Coordinate Detection**: Smart detection of input coordinate systems
- **High Precision Transformations**: Accurate coordinate conversions with validation
- **CZML Support**: Full support for CZML (Cesium Language) with time-based animations
- **Time-based Animations**: Automatic clock configuration for time-varying data
- **Data Source Management**: Support for CZML, GeoJSON, KML, and TopoJSON

## Supported 3D Model Formats

### CesiumJS Native Formats
- **glTF** (.gltf) - GL Transmission Format (JSON)
- **GLB** (.glb) - GL Transmission Format (Binary)

### Three.js Supported Formats
- **OBJ** (.obj) - Wavefront OBJ
- **STL** (.stl) - Stereolithography
- **FBX** (.fbx) - Autodesk Filmbox
- **COLLADA** (.dae) - COLLAborative Design Activity
- **PLY** (.ply) - Polygon File Format
- **3DS** (.3ds) - 3D Studio
- **AWD** (.awd) - Away3D
- **BVH** (.bvh) - Biovision Hierarchy (motion capture)
- **G-Code** (.gcode) - 3D printing instructions
- **MD2** (.md2) - Quake 2 model format
- **PMD/PMX** (.pmd, .pmx) - MikuMikuDance formats
- **PDB** (.pdb) - Protein Data Bank
- **PRWM** (.prwm) - Progressive Web Mesh
- **SEA3D** (.sea) - SEA3D format
- **VRML** (.wrl) - Virtual Reality Modeling Language
- **X3D** (.x3d) - Extensible 3D Graphics
- **IFC** (.ifc) - Industry Foundation Classes (BIM)

## Supported Coordinate Systems

### WGS84 (World Geodetic System 1984)
- **Region**: Global
- **Usage**: GPS, International mapping, Scientific applications
- **Accuracy**: High
- **Description**: The standard coordinate system used by GPS and most international mapping services

### GCJ-02 (Mars Coordinate System)
- **Region**: China
- **Usage**: Google Maps China, Amap, Tencent Maps, Chinese mapping services
- **Accuracy**: Medium
- **Description**: Chinese coordinate system with offset from WGS84 for security reasons

### BD-09 (Baidu Coordinate System)
- **Region**: China
- **Usage**: Baidu Maps, Baidu services
- **Accuracy**: Medium
- **Description**: Baidu's proprietary coordinate system, further offset from GCJ-02

## Installation

```bash
npm install gis-plugin
```

## Usage

### Basic Configuration

```typescript
import GisPlugin from 'gis-plugin';

const plugin = new GisPlugin();

// Initialize with hybrid model support and coordinate system configuration
await plugin.initialize({
  modelLoader: {
    useHybrid: true,
    preferCesium: true,
    threejsOptions: {
      castShadow: true,
      receiveShadow: true
    }
  },
  coordinateSystem: {
    input: 'GCJ02',
    output: 'WGS84',
    autoDetect: false,
    transformOptions: {
      precision: 6,
      validateInput: true,
      validateOutput: true
    }
  }
});
```

### Adding 3D Models

```typescript
const entities = [
  {
    id: 'my-building',
    type: 'model',
    position: {
      longitude: 118.7679,
      latitude: 32.0420,
      height: 0
    },
    modelUrl: '/models/building.glb', // or .obj, .stl, .fbx, etc.
    scale: 1.0,
    properties: {
      name: 'My Building',
      description: 'A 3D building model'
    }
  }
];

await plugin.update({ entities });
```

### Coordinate System Transformations

```typescript
// Transform coordinates between systems
const transformed = plugin.transformCoordinates(
  { longitude: 116.4074, latitude: 39.9042 },
  'GCJ02',
  'WGS84'
);

// Detect coordinate system
const detection = plugin.detectCoordinateSystem(
  { longitude: 116.4074, latitude: 39.9042 },
  { source: 'baidu', region: 'china' }
);

// Validate coordinates
const validation = plugin.validateCoordinates(
  { longitude: 116.4074, latitude: 39.9042 },
  'WGS84'
);

// Get coordinate system information
const info = plugin.getCoordinateSystemInfo('GCJ02');
```

### Format Detection and Information

```typescript
// Check if a format is supported
const isSupported = plugin.isFormatSupported('obj'); // true

// Get all supported formats
const formats = plugin.getSupportedFormats();
// ['gltf', 'glb', 'obj', 'stl', 'fbx', ...]

// Get format information
const formatInfo = plugin.getFormatInfo('fbx');
// {
//   extension: 'fbx',
//   name: 'Autodesk FBX',
//   description: 'Autodesk Filmbox format',
//   loader: 'threejs',
//   category: 'animation',
//   features: ['geometry', 'materials', 'animations', 'skeletons', 'cameras', 'lights']
// }
```

## Configuration Options

### Model Loader Configuration

```typescript
{
  modelLoader: {
    useHybrid: true,           // Enable hybrid loading
    preferCesium: true,        // Prefer Cesium for supported formats
    threejsOptions: {
      castShadow: false,       // Enable shadow casting
      receiveShadow: false,    // Enable shadow receiving
      // Additional Three.js material options
    }
  }
}
```

### Coordinate System Configuration

```typescript
{
  coordinateSystem: {
    input: 'GCJ02',            // Input coordinate system
    output: 'WGS84',           // Output coordinate system for rendering
    autoDetect: false,         // Automatically detect input coordinate system
    transformOptions: {
      precision: 6,           // Decimal places for output coordinates
      validateInput: true,    // Validate input coordinates
      validateOutput: true    // Validate output coordinates
    }
  }
}
```

### Entity Configuration

```typescript
{
  id: 'unique-id',
  type: 'model',
  position: {
    longitude: number,
    latitude: number,
    height: number
  },
  modelUrl: 'path/to/model.ext',
  scale: number,              // Optional scaling
  rotation: {                 // Optional rotation
    x: number,
    y: number,
    z: number
  },
  properties: {               // Custom properties
    name: string,
    description: string,
    // ... any custom data
  }
}
```

### Area Masking (Show Only Specified Area)

The plugin supports masking to show only a specified area on the map. This is useful for focusing on a specific region or hiding areas outside a boundary.

**Two Main Masking Types:**
1. **Clip Masking** (`type: 'clip'`) - Uses clipping polygons to hide areas outside the polygon (default, works in all Cesium versions)
2. **Inverse Polygon Masking** (`type: 'inverse'`) - Renders an inverse polygon overlay that tints everything outside the specified polygon (similar to CZML background mapping)

#### Configuration-Based Masking

```typescript
const config = {
  initialView: {
    longitude: 108.94234,
    latitude: 34.26101,
    height: 1500
  },
  masking: {
    enabled: true,
    polygon: [
      { longitude: 108.9398, latitude: 34.3416 },
      { longitude: 108.9498, latitude: 34.3416 },
      { longitude: 108.9498, latitude: 34.3516 },
      { longitude: 108.9398, latitude: 34.3516 }
    ],
    inverse: true,        // Mask outside (show only inside) - default: true
    edgeColor: "#ffffff", // Edge color of the clipping boundary
    edgeWidth: 1.0        // Edge width in pixels
  },
  entities: [...]
};

await plugin.render(container, null, config);
```

#### Programmatic Masking

You can also control masking programmatically using the plugin's public methods:

```typescript
// Apply masking
plugin.applyMasking({
  enabled: true,
  polygon: [
    { longitude: 108.9398, latitude: 34.3416 },
    { longitude: 108.9498, latitude: 34.3416 },
    { longitude: 108.9498, latitude: 34.3516 },
    { longitude: 108.9398, latitude: 34.3516 }
  ],
  inverse: true,
  edgeColor: "#ffffff",
  edgeWidth: 1.0
});

// Update masking
plugin.updateMasking({
  enabled: true,
  polygon: [
    // New polygon coordinates
  ]
});

// Remove masking
plugin.removeMasking();

// Get current masking configuration
const maskingConfig = plugin.getMaskingConfig();
```

#### Masking Options

- **enabled**: Boolean to enable/disable masking
- **polygon**: Array of coordinate points defining the visible area (minimum 3 points)
- **type**: Masking type (default: `'clip'`)
  - `clip` (default): Uses Cesium clipping polygons to hide everything outside the polygon. Works in all Cesium versions. Use `inverse` to control which area is visible.
  - `inverse`: Creates an inverse polygon overlay (outer boundary minus inner polygon) that tints everything outside the specified polygon. Similar to CZML "background mapping" effect. Requires `backgroundColor` and `backgroundAlpha`.
- **inverse**: Boolean (only used with `type: 'clip'`) - `true` masks outside (shows only inside), `false` masks inside (shows only outside)
- **edgeColor**: CSS color string for the edge outline (default: "#ffffff")
- **edgeWidth**: Number for edge width in pixels (default: 1.0)
- **backgroundColor**: CSS color string for overlay color (used with `type: 'inverse'`, default: "#000000")
- **backgroundAlpha**: Number 0-1 for overlay opacity (used with `type: 'inverse'`, default: 0.4)
- **outerBoundary**: Optional array of coordinates for custom outer boundary (only used with `type: 'inverse'`, defaults to world-sized boundary)
- **cameraConstraints** *(inverse only)*: Object to fine-tune zoom and camera movement restrictions.
  - `minZoomScale`: Relative scale for minimum zoom distance (default `0.1`)
  - `maxZoomScale`: Relative scale for maximum zoom distance (default `25`)
  - `movementScale`: Shrinks the allowed movement rectangle (default `1.7`)

#### Coordinate System Support

Masking supports all coordinate systems (WGS84, GCJ02, BD09):

```typescript
masking: {
  enabled: true,
  polygon: [
    { longitude: 108.9398, latitude: 34.3416, coordinateSystem: 'WGS84' },
    { longitude: 108.9498, latitude: 34.3416, coordinateSystem: 'GCJ02' },
    // ... more points
  ]
}
```

#### CZML Masking Type (Inverse Polygon Overlay)

When you need a CZML-style “background mapping” effect, set `type: 'inverse'`. The plugin automatically generates a world-sized outer polygon with your target area as the inner hole (or you can supply `outerBoundary` to limit the extent). Everything outside the polygon is tinted using `backgroundColor`/`backgroundAlpha`, while the interior stays clear.

```typescript
masking: {
  enabled: true,
  type: 'inverse',
  polygon: [
    { longitude: -115.0, latitude: 37.0 },
    { longitude: -115.0, latitude: 32.0 },
    { longitude: -107.0, latitude: 33.0 },
    { longitude: -102.0, latitude: 31.0 },
    { longitude: -102.0, latitude: 35.0 }
  ],
  backgroundColor: '#000000',
  backgroundAlpha: 0.45,
  edgeColor: '#ff00ff',
  edgeWidth: 2,
  // Optional custom outer boundary (otherwise a global boundary is used)
  outerBoundary: [
    { longitude: -180, latitude: 85 },
    { longitude: -180, latitude: -85 },
    { longitude: 180, latitude: -85 },
    { longitude: 180, latitude: 85 }
  ],
  cameraConstraints: {
    minZoomScale: 0.05, // Zoom in tighter than default
    maxZoomScale: 15,   // Prevent zooming out too far
    movementScale: 2    // Keep the mask hole centered
  }
}
```

This mirrors composing a CZML polygon with a massive outer ring and a hole—without forcing you to maintain the CZML yourself.

## Architecture

### Hybrid Loading Strategy

1. **Format Detection**: Automatically detects model format from file extension
2. **Loader Selection**: Routes to Cesium for native formats, Three.js for others
3. **Model Processing**: 
   - Cesium formats: Direct loading with Cesium's ModelGraphics
   - Three.js formats: Load with Three.js, convert to Cesium primitive
4. **Fallback Handling**: Shows marker if model loading fails

### Performance Considerations

- **Cesium Native**: Best performance for glTF/GLB formats
- **Three.js Integration**: Slightly higher overhead but supports more formats
- **Memory Management**: Automatic cleanup of Three.js resources
- **Lazy Loading**: Models loaded on demand

## Examples

### Basic Model Loading

```typescript
const config = {
  initialView: {
    longitude: 118.7679,
    latitude: 32.0420,
    height: 1000
  },
  entities: [
    {
      id: 'building-1',
      type: 'model',
      position: { longitude: 118.7679, latitude: 32.0420, height: 0 },
      modelUrl: '/models/building.glb',
      scale: 1.0
    }
  ]
};

await plugin.render(container, null, config);
```

### Multiple Format Support

```typescript
const entities = [
  {
    id: 'glb-model',
    type: 'model',
    position: { longitude: 118.7679, latitude: 32.0420, height: 0 },
    modelUrl: '/models/building.glb'  // Cesium native
  },
  {
    id: 'obj-model',
    type: 'model',
    position: { longitude: 118.7680, latitude: 32.0421, height: 0 },
    modelUrl: '/models/object.obj'    // Three.js loader
  },
  {
    id: 'fbx-model',
    type: 'model',
    position: { longitude: 118.7681, latitude: 32.0422, height: 0 },
    modelUrl: '/models/animated.fbx'  // Three.js loader
  }
];
```

### Coordinate System Examples

```typescript
// Chinese cities with GCJ-02 coordinates
const chineseCities = [
  {
    id: 'beijing',
    type: 'point',
    position: { longitude: 116.4134, latitude: 39.9102, height: 0 }, // GCJ-02
    properties: { name: 'Beijing', coordinateSystem: 'GCJ02' }
  },
  {
    id: 'shanghai',
    type: 'point',
    position: { longitude: 121.4737, latitude: 31.2304, height: 0 }, // GCJ-02
    properties: { name: 'Shanghai', coordinateSystem: 'GCJ02' }
  }
];

// Global cities with WGS84 coordinates
const globalCities = [
  {
    id: 'london',
    type: 'point',
    position: { longitude: -0.1276, latitude: 51.5074, height: 0 }, // WGS84
    properties: { name: 'London', coordinateSystem: 'WGS84' }
  },
  {
    id: 'new-york',
    type: 'point',
    position: { longitude: -74.0060, latitude: 40.7128, height: 0 }, // WGS84
    properties: { name: 'New York', coordinateSystem: 'WGS84' }
  }
];
```

### CZML Data Sources

CZML (Cesium Language) is a JSON schema for describing time-dynamic graphical scenes. The plugin provides comprehensive CZML support with automatic clock configuration:

```typescript
import GisPlugin from 'gis-plugin';

const plugin = new GisPlugin();

await plugin.render(container, null, {
  accessToken: 'your-cesium-ion-access-token',
  options: {
    dataSources: [
      {
        id: 'satellite-track',
        type: 'czml',
        url: 'https://example.com/path/to/satellite.czml',
        name: 'Satellite Track',
        show: true,
        options: {
          configureClock: true,      // Automatically configure viewer clock
          startClock: false,         // Don't start animation automatically
          clockMultiplier: 1.0,      // Normal speed
          loop: true,                // Loop the animation
        }
      },
      {
        id: 'aircraft-path',
        type: 'czml',
        url: 'https://example.com/path/to/aircraft.czml',
        name: 'Aircraft Path',
        show: true,
        options: {
          configureClock: true,
          startClock: true,          // Start animation automatically
          clockMultiplier: 2.0,      // 2x speed
          loop: false,
          clockRange: {
            start: '2024-01-01T00:00:00Z',
            stop: '2024-01-01T12:00:00Z',
            current: '2024-01-01T00:00:00Z'
          }
        }
      }
    ]
  }
});
```

#### CZML Features

- **Automatic Clock Configuration**: Automatically configures the viewer's clock based on CZML clock settings
- **Time Range Detection**: Infers time ranges from entity availability if not specified in clock packet
- **Custom Clock Settings**: Override clock settings with custom time ranges and multipliers
- **Update Support**: Update CZML data sources dynamically without reloading
- **Reload Support**: Reload CZML data sources from URL
- **Clock Information**: Query clock information and time ranges from loaded CZML data

#### CZML Utilities

```typescript
import { CesiumDataSourcesUtils } from 'gis-plugin/utils';

// Load CZML with clock configuration
const dataSource = await CesiumDataSourcesUtils.loadCZML(config, viewer);

// Get clock information
const clockInfo = CesiumDataSourcesUtils.getCZMLClockInfo(dataSource);

// Get time range from entities
const timeRange = CesiumDataSourcesUtils.getCZMLTimeRange(dataSource);

// Update CZML data
await CesiumDataSourcesUtils.updateCZML(dataSource, newData);

// Reload from URL
await CesiumDataSourcesUtils.reloadCZML(dataSource, url);
```

For more examples, see:
- `examples/czml-example.ts` and `examples/czml-example.json` - Basic CZML usage
- `examples/czml-3d-tiles-example.ts` and `examples/czml-3d-tiles-example.json` - CZML with 3D Tiles integration
- `examples/czml-tileset-reference-example.ts` and `examples/czml-tileset-reference-example.json` - CZML with embedded tileset references
- `examples/czml-billboard-label-example.ts` and `examples/czml-billboard-label-example.json` - CZML with billboards and labels
- `examples/czml-box-example.ts` and `examples/czml-box-example.json` - CZML solid boxes and outlines
- `examples/czml-rectangle-colors-example.ts` and `examples/czml-rectangle-colors-example.json` - CZML rectangles with RGBA/RGBAF colors
- `examples/czml-cylinder-cone-example.ts` and `examples/czml-cylinder-cone-example.json` - CZML cylinders and cones
- `examples/czml-corridor-example.ts` and `examples/czml-corridor-example.json` - CZML corridors with corner types and extrusions
- `examples/czml-custom-properties-example.ts` and `examples/czml-custom-properties-example.json` - CZML custom properties driving geometry
- `examples/czml-model-tracked-example.ts` and `examples/czml-model-tracked-example.json` - CZML glTF model with tracked entity
- `examples/czml-model-articulations-example.ts` and `examples/czml-model-articulations-example.json` - CZML glTF model with articulations
- `examples/czml-model-inline-gltf-example.ts` and `examples/czml-model-inline-gltf-example.json` - CZML inline glTF data URL
- `examples/czml-path-example.ts` and `examples/czml-path-example.json` - CZML path with sampled positions
- `examples/czml-point-example.ts` and `examples/czml-point-example.json` - CZML point with outline
- `examples/czml-polygons-example.ts` and `examples/czml-polygons-example.json` - CZML polygons (materials, holes, extrusions)
- `examples/czml-dynamic-polygon-example.ts` and `examples/czml-dynamic-polygon-example.json` - CZML polygons referencing dynamic positions/holes
- `examples/czml-polygon-intervals-example.ts` and `examples/czml-polygon-intervals-example.json` - CZML polygons with interval availability
- `examples/czml-polyline-example.ts` and `examples/czml-polyline-example.json` - CZML polylines with various materials
- `examples/czml-polyline-volume-example.ts` and `examples/czml-polyline-volume-example.json` - CZML polyline volumes
- `examples/czml-position-formats-example.ts` and `examples/czml-position-formats-example.json` - CZML points with cartographic/cartesian formats
- `examples/czml-rectangle-example.ts` and `examples/czml-rectangle-example.json` - CZML rectangles (solid, stripes, image, extrusion)
- `examples/czml-reference-properties-example.ts` and `examples/czml-reference-properties-example.json` - CZML reference properties (positions/colors)
- `examples/czml-ellipsoid-example.ts` and `examples/czml-ellipsoid-example.json` - CZML spheres/ellipsoids
- `examples/czml-wall-example.ts` and `examples/czml-wall-example.json` - CZML walls
- `examples/czml-zindex-example.ts` and `examples/czml-zindex-example.json` - CZML zIndex ordering
- `examples/czml-multipart-example.ts` - CZML multi-part streaming via `CzmlDataSource.process`

### CZML with 3D Tiles

CZML can be used together with 3D Tiles to visualize time-dynamic entities over 3D terrain and buildings. This is particularly useful for satellite tracking, aircraft paths, and other animated geospatial data.

```typescript
const config = {
  accessToken: 'your-cesium-ion-access-token',
  options: {
    // Load 3D Tiles for buildings/terrain
    tilesets: [
      {
        id: 'buildings',
        url: 'https://tile.googleapis.com/v1/3dtiles/root.json?key=YOUR_KEY',
        options: {
          maximumScreenSpaceError: 16,
          show: true,
        }
      }
    ],
    // Load CZML for time-dynamic entities
    dataSources: [
      {
        id: 'satellite-track',
        type: 'czml',
        url: 'https://example.com/path/to/satellite.czml',
        name: 'Satellite Track',
        show: true,
        options: {
          configureClock: true,
          startClock: true,
          loop: true,
        }
      }
    ]
  }
};
```

The plugin automatically handles the integration:
- 3D Tiles are loaded first to provide the base scene
- CZML data sources are loaded and synchronized with the clock
- Time-dynamic entities are displayed over the 3D scene
- Clock configuration from CZML applies to the entire viewer

### CZML with Embedded 3D Tiles References

CZML packets can directly reference 3D Tiles using the `tileset` property. When Cesium loads such CZML, it automatically handles the 3D Tiles reference:

```typescript
const czml = [
  {
    id: 'document',
    version: '1.0',
  },
  {
    id: 'BatchedColors',
    name: 'BatchedColors',
    tileset: {
      uri: '../../SampleData/Cesium3DTiles/Batched/BatchedColors/tileset.json',
    },
  },
];

const config = {
  accessToken: 'your-cesium-ion-access-token',
  options: {
    dataSources: [
      {
        type: 'czml',
        data: czml,
        show: true,
        options: {
          configureClock: true,
          startClock: false,
        }
      }
    ]
  }
};
```

Cesium automatically loads the 3D Tiles referenced in the CZML. You can also extract tileset references programmatically:

```typescript
import { CesiumDataSourcesUtils } from 'gis-plugin/utils';

// Extract tileset references from CZML
const tilesetRefs = CesiumDataSourcesUtils.extractTilesetReferencesFromCZML(czmlData);

// Check if CZML has tileset references
const hasTilesets = CesiumDataSourcesUtils.hasTilesetReferences(czmlData);
```

### CZML with Billboards and Labels

CZML supports billboards (2D images that always face the camera) and labels (text annotations) for marking locations:

```typescript
const czml = [
  {
    id: 'document',
    name: 'Basic CZML billboard and label',
    version: '1.0',
  },
  {
    id: 'some-unique-id',
    name: 'AGI',
    billboard: {
      image: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9h...',
      scale: 1.5,
    },
    label: {
      fillColor: { rgba: [255, 255, 255, 255] },
      font: '12pt Lucida Console',
      horizontalOrigin: 'LEFT',
      pixelOffset: { cartesian2: [8, 0] },
      style: 'FILL',
      text: 'AGI',
      showBackground: true,
      backgroundColor: { rgba: [112, 89, 57, 200] },
    },
    position: {
      cartesian: [1216361.4096947117, -4736253.175342511, 4081267.4865667094],
    },
  },
];

const config = {
  accessToken: 'your-cesium-ion-access-token',
  options: {
    dataSources: [
      {
        type: 'czml',
        data: czml,
        show: true,
      }
    ]
  }
};
```

Billboards and labels support extensive styling options including:
- **Billboards**: Scale, rotation, color, distance-based scaling, translucency
- **Labels**: Font, color, outline, background, positioning, distance-based effects

See the [Cesium Sandcastle example](https://sandcastle.cesium.com/?id=czml-3d-tiles) for more details on CZML and 3D Tiles integration.

### CZML Box Geometries

CZML also supports analytical geometries such as `box`, `ellipsoid`, and `polygon`. Box geometries can use solid colors, outlines, transparency, and can be combined with labels or billboards:

```typescript
const czml = [
  { id: 'document', name: 'box', version: '1.0' },
  {
    id: 'shape1',
    name: 'Blue box',
    position: { cartographicDegrees: [-114.0, 40.0, 300000.0] },
    box: {
      dimensions: { cartesian: [400000.0, 300000.0, 500000.0] },
      material: {
        solidColor: { color: { rgba: [0, 0, 255, 255] } }
      }
    }
  },
  {
    id: 'shape2',
    name: 'Red box with outline',
    position: { cartographicDegrees: [-107.0, 40.0, 300000.0] },
    box: {
      dimensions: { cartesian: [400000.0, 300000.0, 500000.0] },
      material: {
        solidColor: { color: { rgba: [255, 0, 0, 128] } }
      },
      outline: true,
      outlineColor: { rgba: [0, 0, 0, 255] }
    }
  }
];

await plugin.render(container, null, {
  accessToken: 'your-cesium-ion-access-token',
  options: {
    dataSources: [
      { type: 'czml', data: czml, show: true }
    ]
  }
});
```

Use `fill`, `outline`, `outlineColor`, and Cesium color properties to customize the appearance. See the [Cesium Sandcastle example](https://sandcastle.cesium.com/?id=czml-3d-tiles) for more CZML samples.

### CZML Rectangle Colors

Rectangle geometries can use both standard RGBA arrays (0-255) and normalized RGBAF arrays (0-1 floats). Outlines require `height` to be set (even 0) to disable ground clamping.

```typescript
const czml = [
  { id: 'document', name: 'CZML Colors', version: '1.0' },
  {
    id: 'rgba',
    name: 'Rectangle with outline using RGBA Colors',
    rectangle: {
      coordinates: { wsenDegrees: [-120, 40, -110, 50] },
      material: { solidColor: { color: { rgba: [255, 0, 0, 100] } } },
      height: 0,
      outline: true,
      outlineColor: { rgba: [0, 0, 0, 255] }
    }
  },
  {
    id: 'rgbaf',
    name: 'Rectangle using RGBAF Colors',
    rectangle: {
      coordinates: { wsenDegrees: [-100, 40, -90, 50] },
      material: { solidColor: { color: { rgbaf: [1, 0, 0, 0.39] } } },
      height: 0,
      outline: true,
      outlineColor: { rgba: [0, 0, 0, 255] }
    }
  }
];
```

The plugin renders both color formats. Combine rectangles with time intervals, extruded heights, or per-entity styling as needed.

### CZML Cylinders and Cones

Cylinder packets support `topRadius` and `bottomRadius`, so cones are just cylinders with `topRadius: 0`. Outlines are supported with standard `outline`/`outlineColor` flags.

```typescript
const czml = [
  {
    id: 'shape1',
    name: 'Green cylinder with outline',
    position: { cartographicDegrees: [-100.0, 40.0, 200000.0] },
    cylinder: {
      length: 400000.0,
      topRadius: 200000.0,
      bottomRadius: 200000.0,
      material: { solidColor: { color: { rgba: [0, 255, 0, 128] } } },
      outline: true,
      outlineColor: { rgba: [0, 0, 0, 255] }
    }
  },
  {
    id: 'shape2',
    name: 'Red cone',
    position: { cartographicDegrees: [-105.0, 40.0, 200000.0] },
    cylinder: {
      length: 400000.0,
      topRadius: 0,
      bottomRadius: 200000.0,
      material: { solidColor: { color: { rgba: [255, 0, 0, 255] } } }
    }
  }
];
```

These geometries can be combined with time intervals, distance display conditions, per-entity translucency, etc.

### CZML Corridors

Corridors support corner types (`ROUNDED`, `MITERED`, `BEVELED`), outlines, extrusions, and height offsets. Outlines require `height` to be set.

```typescript
const czml = [
  {
    id: 'greenCorridor',
    corridor: {
      positions: { cartographicDegrees: [-90, 40, 0, -95, 40, 0, -95, 35, 0] },
      height: 100000,
      width: 200000,
      cornerType: 'MITERED',
      material: { solidColor: { color: { rgba: [0, 255, 0, 255] } } },
      outline: true,
      outlineColor: { rgba: [0, 0, 0, 255] }
    }
  }
];
```

Set `extrudedHeight` to create volumetric corridors.

### CZML Custom Properties and Dynamic Extrusion

Custom properties can be attached to CZML entities and used to drive graphical attributes. Use the helper `CesiumDataSourcesUtils.bindCustomPropertyToPolygonExtrusion` to link a property (interval or sampled) to a polygon’s `extrudedHeight` with scaling.

```typescript
const dataSource = await Cesium.CzmlDataSource.load(czml);
viewer.dataSources.add(dataSource);

CesiumDataSourcesUtils.bindCustomPropertyToPolygonExtrusion({
  dataSource,
  targetEntityId: 'colorado',
  sourceEntityId: 'custom_property_object',
  propertyPath: 'population_intervals',
  scaleFactor: 1 / 50
});
```

Switching between interval/sampled data just calls the helper again with a different `propertyPath`. This mirrors the Sandcastle toolbar behavior.

### CZML Models and Tracked Entities

Set `options.trackedEntityId` in the plugin config to automatically track a CZML entity after it loads. This mirrors `viewer.trackedEntity` from the Cesium API.

```typescript
const config = {
  accessToken: 'your-cesium-ion-access-token',
  options: {
    shouldAnimate: true,
    trackedEntityId: 'aircraft model',
    dataSources: [
      {
        type: 'czml',
        data: [
          { id: 'document', name: 'CZML Model', version: '1.0' },
          {
            id: 'aircraft model',
            position: { cartographicDegrees: [-77, 37, 10000] },
            model: {
              gltf: '../../SampleData/models/CesiumAir/Cesium_Air.glb',
              scale: 2.0,
              minimumPixelSize: 128
            }
          }
        ]
      }
    ]
  }
};
```

When the data source finishes loading, the plugin finds the entity and sets `viewer.trackedEntity` automatically.

### CZML Model Articulations

Cesium glTF models can expose named articulations (e.g., “Fairing Open”). Provide time-varying values via CZML `model.articulations` arrays; the plugin simply passes them through to Cesium.

```typescript
const modelPacket = {
  id: 'test model',
  position: { cartographicDegrees: [-77, 37, 10000] },
  model: {
    gltf: 'https://cesium.com/public/SandcastleSampleData/launchvehicle.glb',
    runAnimations: false,
    articulations: {
      'Fairing Open': {
        epoch: '2019-06-01T16:00:00Z',
        number: [0, 0, 600, 120]
      },
      'Fairing Separate': {
        epoch: '2019-06-01T16:00:00Z',
        number: [0, 0, 400, -50]
      }
    }
  }
};
```

Use clock intervals to keep articulations in sync with the scene timeline.

### CZML Inline glTF Data URLs

You can embed an entire glTF asset as a base64 data URL inside a CZML packet—useful for tiny procedural models or demos with no extra hosting. Just JSON-stringify the glTF, base64 encode it, and assign to `model.gltf`.

```typescript
const encoded = btoa(JSON.stringify(gltfJson));
const dataUrl = `data:application/json;charset=utf-8;base64,${encoded}`;

const packet = {
  id: 'cube',
  model: {
    gltf: dataUrl,
    scale: 2,
    minimumPixelSize: 128,
  }
};
```

Larger assets should remain external URLs to avoid bloated CZML, but inline data works for lightweight geometry.

### CZML Paths (Sampled Flight Data)

Paths visualize position samples over time and can include billboard icons, lead/trail durations, and custom materials.

```typescript
const packet = {
  id: 'path',
  availability: '2012-08-04T10:00:00Z/2012-08-04T15:00:00Z',
  position: {
    epoch: '2012-08-04T10:00:00Z',
    cartographicDegrees: [0, -122.93797, 39.50935, 1776, 10, -122.93822, 39.50918, 1773, ...]
  },
  path: {
    material: {
      polylineOutline: {
        color: { rgba: [255, 0, 255, 255] },
        outlineColor: { rgba: [0, 255, 255, 255] },
        outlineWidth: 5
      }
    },
    width: 8,
    leadTime: 10,
    trailTime: 1000
  }
};
```

Set `trackedEntityId` to follow the path in real time; lead/trail settings control how much of the path is shown ahead/behind the current time.

### CZML Points

Points are useful for simple markers and support color, outline, pixel size, and height reference options.

```typescript
const packet = {
  id: 'point 1',
  position: { cartographicDegrees: [-111, 40, 0] },
  point: {
    color: { rgba: [255, 255, 255, 255] },
    outlineColor: { rgba: [255, 0, 0, 255] },
    outlineWidth: 4,
    pixelSize: 20
  }
};
```

Points work alongside billboards or labels when you want crisp, resolution-independent markers.

### CZML Polygons

Polygons support solid colors, checkerboard/fabric materials, per-position heights, extrusions, open/closed tops, and nested holes.

```typescript
const packet = {
  id: 'bluePolygonWithHoles',
  polygon: {
    positions: { cartographicDegrees: [-82.0, 40.8, 0, -83.0, 36.5, 0, -76.0, 35.6, 0, -73.5, 43.6, 0] },
    holes: {
      cartographicDegrees: [
        [-81.0, 40.0, 0, -81.0, 38.2, 0, -79.0, 38.2, 0, -78.0, 40.8, 0]
      ]
    },
    material: { solidColor: { color: { rgba: [0, 0, 255, 255] } } },
    extrudedHeight: 0,
    perPositionHeight: true
  }
};
```

Combining `perPositionHeight` with `extrudedHeight` lets you model roofs, footprints, or volumetric regions; checkerboard materials work for zoning overlays.

### CZML Polygon References and Dynamic Holes

Polygons can reference other entities’ `position` properties, letting you reuse sampled positions or link to time-varying points. Holes can likewise reference other entities, so both outer boundaries and inner rings can move independently.

```typescript
const packet = {
  id: 'dynamicPolygon',
  polygon: {
    positions: { references: ['v1#position', 'v2#position', 'v3#position'] },
    perPositionHeight: true,
    material: {
      solidColor: {
        color: [
          { interval: '2012-08-04T16:00:00Z/2012-08-04T16:25:00Z', rgbaf: [1, 0, 1, 1] },
          { interval: '2012-08-04T16:30:00Z/2012-08-04T17:00:00Z', rgbaf: [0, 1, 1, 1] }
        ]
      }
    }
  }
};
```

Define helper entities (`v1`, `v2`, etc.) with their own sampled positions—Cesium interpolates them and updates the polygon or holes automatically.

### CZML Polygon Intervals & Availability

Polygons can swap between different position sets (or holes) using interval arrays, and you can gate entire polygons with `availability`.

```typescript
const packet = {
  id: 'dynamicPolygon',
  availability: '2012-08-04T16:00:00Z/2012-08-04T17:00:00Z',
  polygon: {
    positions: [
      { interval: '...16:00...16:20...', cartographicDegrees: [...] },
      { interval: '...16:20...16:40...', cartographicDegrees: [...] }
    ],
    holes: [
      { interval: '...16:00...16:20...', cartographicDegrees: [[...]] }
    ],
    material: {
      solidColor: {
        color: [
          { interval: '...16:00...16:30...', rgbaf: [1, 0, 1, 1] },
          { interval: '...16:30...17:00...', rgbaf: [0, 1, 1, 1] }
        ]
      }
    }
  }
};
```

You can also assign `availability` to static polygons (e.g., California/Pennsylvania) to show/hide them during specific time windows.

### CZML Polylines

Polyline packets support multiple material types and options:

- `solidColor` with `clampToGround`
- `polylineGlow`
- `polylineOutline`
- `polylineArrow`
- `polylineDash`

```typescript
const packet = {
  id: 'blueLine',
  polyline: {
    positions: { cartographicDegrees: [-75, 37, 0, -125, 37, 0] },
    material: {
      polylineGlow: {
        color: { rgba: [100, 149, 237, 255] },
        glowPower: 0.2,
        taperPower: 0.5,
      },
    },
    width: 10,
  },
};
```

Use `clampToGround`, `arcType`, and different materials to match the Cesium polyline sample.

### CZML Polyline Volumes

Polyline volumes extrude a 2D shape along a path, including custom shapes, outlines, and corner types.

```typescript
const packet = {
  id: 'blueStar',
  polylineVolume: {
    positions: { cartographicDegrees: [-95, 32, 0, -95, 36, 100000, -99, 36, 200000] },
    shape: { cartesian2: [70000, 0, 45048, 21694, /* ... */] },
    cornerType: 'MITERED',
    material: { solidColor: { color: { rgba: [0, 0, 255, 255] } } }
  }
};
```

Shapes are specified as Cartesian2 loops (meters). Corner types can be `ROUNDED`, `MITERED`, or `BEVELED`, and you can enable solid color outlines just like in the Cesium sample.

### CZML Position Formats

Position packets can be specified in several coordinate systems:

- `cartographicDegrees`: `[longitude, latitude, height]` in degrees/meters
- `cartographicRadians`: `[longitude, latitude, height]` in radians/meters
- `cartesian`: `[x, y, z]` ECEF coordinates in meters

```typescript
const packet = {
  id: 'point3',
  position: { cartographicRadians: [Math.PI, (3 * Math.PI) / 4, 150000] },
  point: {
    color: { rgba: [10, 200, 10, 255] },
    outlineColor: { rgba: [200, 0, 200, 255] },
    pixelSize: { number: 10 }
  }
};
```

Use the format that matches your data source; CZML also supports `cartographicDegrees`, `cartographicRadians`, and `cartesianVelocity`.

### CZML Reference Properties

Reference strings (`entityId#propertyPath`) let you reuse values from other entities. You can reference positions, colors, label fields, etc.

```typescript
const packets = [
  { id: 'position-reference', position: { cartographicDegrees: [-110, 50, 0] } },
  {
    id: 'fillColor-reference',
    position: { reference: 'position-reference#position' },
    label: { outlineColor: { rgba: [150, 0, 150, 255] } }
  },
  {
    id: 'polygon',
    polygon: {
      material: {
        solidColor: { color: { reference: 'fillColor-reference#label.outlineColor' } }
      }
    }
  }
];
```

This mirrors the Cesium “Reference Properties” Sandcastle example and works anywhere a CZML property can accept a reference.

### CZML Ellipsoids & Spheres

Ellipsoid packets define a center position plus `radii` (cartesian meters). You can toggle fill, outlines, and adjust `slicePartitions`/`stackPartitions`.

```typescript
const packet = {
  id: 'redSphere',
  position: { cartographicDegrees: [-107, 40, 300000] },
  ellipsoid: {
    radii: { cartesian: [300000, 300000, 300000] },
    material: { solidColor: { color: { rgba: [255, 0, 0, 100] } } },
    outline: true,
    outlineColor: { rgbaf: [0, 0, 0, 1] }
  }
};
```

Unequal radii produce ellipsoids; use outlines only (`fill: false`) for wireframe globes.

### CZML Walls

Walls connect a series of positions (with alternating heights if desired). Just supply the position array in the same `[lon, lat, height]` pattern as polylines.

```typescript
const packet = {
  id: 'wall',
  wall: {
    positions: {
      cartographicDegrees: [
        -115, 50, 1500000,
        -112.5, 50, 500000,
        -110, 50, 1500000
      ]
    },
    material: {
      solidColor: { color: { rgba: [255, 0, 0, 150] } }
    }
  }
};
```

Walls drape vertically between samples; mix high/low heights to create a ribbon-like effect.

### CZML zIndex Layering

Some ground primitives (ellipse, corridor, polygon, rectangle) support `zIndex` to control draw order when `clampToGround`/height is similar.

```typescript
const packet = {
  id: 'shape4',
  rectangle: {
    coordinates: { wsenDegrees: [-105, 40, -95, 50] },
    zIndex: 2,
    material: {
      stripe: {
        orientation: 'VERTICAL',
        evenColor: { rgba: [255, 255, 0, 255] },
        oddColor: { rgba: [255, 0, 255, 255] },
        repeat: 5
      }
    }
  }
};
```

Higher `zIndex` renders on top; use it to layer overlapping 2D shapes.

### CZML Multi-Part Streams

Use a single `CzmlDataSource` and call `process(urlOrData)` to append additional packets as they become available. Track current clock time to decide when to preload the next chunk.

```typescript
const parts = [
  { url: 'MultipartVehicle_part1.czml', range: [0, 1500], requested: false },
  { url: 'MultipartVehicle_part2.czml', range: [1500, 3000], requested: false }
];

async function processPart(ds: Cesium.CzmlDataSource, part: typeof parts[number]) {
  part.requested = true;
  await ds.process(part.url);
}
```

In the sample (`examples/czml-multipart-example.ts`), we monitor `viewer.clock.onTick`, preload future segments, and expose custom properties (like `fuel_remaining`) from the stitched entity.

### CZML Rectangles

Rectangles support solid fills, stripes, image materials, height/extrusion, outlines, and rotation.

```typescript
const packet = {
  id: 'stripeRectangle',
  rectangle: {
    coordinates: { wsenDegrees: [-105, 40, -95, 50] },
    material: {
      stripe: {
        orientation: 'VERTICAL',
        evenColor: { rgba: [0, 255, 0, 255] },
        oddColor: { rgba: [0, 0, 255, 255] },
        repeat: 5
      }
    }
  }
};
```

Use `height`/`extrudedHeight` for walls, `rotation` for angled outlines, and image materials for overlays.

## Error Handling

The plugin includes comprehensive error handling:

- **Format Not Supported**: Shows warning and fallback marker
- **Load Failure**: Displays error marker with details
- **Network Issues**: Retries with exponential backoff
- **Memory Issues**: Automatic cleanup and resource management
- **Coordinate Validation**: Validates input coordinates and provides warnings
- **Transformation Errors**: Handles coordinate transformation failures gracefully
- **System Detection**: Provides fallback detection when automatic detection fails
- **CZML Errors**: Comprehensive error handling for CZML loading and updates

## Browser Compatibility

- **Modern Browsers**: Full support for all features
- **WebGL Required**: Both Cesium and Three.js require WebGL
- **ES6+ Support**: Uses modern JavaScript features

## Dependencies

- **CesiumJS**: ^1.107.0 (geospatial rendering)
- **Three.js**: ^0.158.0 (3D model loading)
- **Vue.js**: ^3.0.0 (component framework)
- **Coordinate Transformation**: Built-in utilities for WGS84, GCJ-02, BD-09

## License

MIT License - see LICENSE file for details.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Add tests for new functionality
4. Submit a pull request

## Support

For issues and questions:
- Create an issue on GitHub
- Check the documentation
- Review the examples

## Changelog

### v1.2.0
- Added comprehensive CZML (Cesium Language) support
- Automatic clock configuration for time-based animations
- CZML-specific utilities for time management and updates
- Support for custom clock ranges and multipliers
- Enhanced data source loading with viewer integration

### v1.1.0
- Added coordinate system transformation support (WGS84, GCJ-02, BD-09)
- Automatic coordinate system detection
- High-precision coordinate transformations
- Comprehensive coordinate validation
- Enhanced error handling for coordinate operations

### v1.0.0
- Initial release with hybrid model support
- Support for 20+ 3D model formats
- CesiumJS + Three.js integration
- Comprehensive error handling
- Performance optimizations
