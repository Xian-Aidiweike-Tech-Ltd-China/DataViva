# CZML Support Documentation

## Overview

The GIS plugin now includes comprehensive support for CZML (Cesium Language), a JSON schema for describing time-dynamic graphical scenes. This enables visualization of time-varying data such as satellite tracks, aircraft paths, and other animated geospatial entities.

## Features

### 1. Enhanced CZML Loading
- Load CZML from URL or inline data
- Support for both array and single object CZML data
- Automatic error handling and validation
- Configurable data source options

### 2. Automatic Clock Configuration
- Automatically configures viewer clock based on CZML clock settings
- Infers time ranges from entity availability if not specified
- Supports custom clock ranges and multipliers
- Configurable loop behavior

### 3. Time Management Utilities
- `getCZMLClockInfo()` - Get clock information from loaded CZML
- `getCZMLTimeRange()` - Extract time range from entities
- `updateCZML()` - Update CZML data dynamically
- `reloadCZML()` - Reload CZML from URL

### 4. Configuration Options

#### CZMLOptions Interface
```typescript
interface CZMLOptions {
  configureClock?: boolean;      // Auto-configure viewer clock (default: true)
  startClock?: boolean;          // Start animation automatically (default: false)
  clockMultiplier?: number;      // Animation speed multiplier (default: 1.0)
  loop?: boolean;                // Loop animation (default: false)
  clockRange?: {                 // Custom clock range
    start?: string | Date;
    stop?: string | Date;
    current?: string | Date;
  };
}
```

## Usage Examples

### Basic CZML from URL
```typescript
const config: DataSourceConfig = {
  type: 'czml',
  id: 'satellite-track',
  url: 'https://example.com/path/to/satellite.czml',
  name: 'Satellite Track',
  show: true,
  options: {
    configureClock: true,
    startClock: false,
    clockMultiplier: 1.0,
    loop: true,
  } as CZMLOptions,
};
```

### CZML with Custom Clock Range
```typescript
const config: DataSourceConfig = {
  type: 'czml',
  id: 'aircraft-path',
  url: 'https://example.com/path/to/aircraft.czml',
  name: 'Aircraft Path',
  show: true,
  options: {
    configureClock: true,
    startClock: true,
    clockMultiplier: 2.0,  // 2x speed
    loop: false,
    clockRange: {
      start: '2024-01-01T00:00:00Z',
      stop: '2024-01-01T12:00:00Z',
      current: '2024-01-01T00:00:00Z',
    },
  } as CZMLOptions,
};
```

### Inline CZML Data
```typescript
const inlineCZMLData = [
  {
    id: 'document',
    name: 'CZML Example',
    version: '1.0',
    clock: {
      interval: '2024-01-01T00:00:00Z/2024-01-01T12:00:00Z',
      currentTime: '2024-01-01T00:00:00Z',
      multiplier: 1.0,
    },
  },
  {
    id: 'satellite',
    name: 'Satellite',
    availability: '2024-01-01T00:00:00Z/2024-01-01T12:00:00Z',
    position: {
      epoch: '2024-01-01T00:00:00Z',
      cartographicDegrees: [
        0, -100, 0, 0,
        3600, -90, 0, 100000,
        7200, -80, 0, 200000,
      ],
    },
    point: {
      pixelSize: 10,
      color: { rgba: [255, 255, 0, 255] },
    },
  },
];

const config: DataSourceConfig = {
  type: 'czml',
  id: 'inline-czml',
  data: inlineCZMLData,
  show: true,
  options: {
    configureClock: true,
    startClock: true,
    loop: true,
  } as CZMLOptions,
};
```

## API Reference

### CesiumDataSourcesUtils.loadCZML()
Loads a CZML data source with enhanced options.

```typescript
static async loadCZML(
  config: DataSourceConfig,
  viewer?: Cesium.Viewer
): Promise<Cesium.CzmlDataSource>
```

**Parameters:**
- `config`: CZML data source configuration
- `viewer`: Optional Cesium viewer for clock configuration

**Returns:** Promise resolving to the loaded CZML data source

### CesiumDataSourcesUtils.configureViewerClockForCZML()
Configures the viewer's clock based on CZML data source clock settings.

```typescript
static configureViewerClockForCZML(
  viewer: Cesium.Viewer,
  dataSource: Cesium.CzmlDataSource,
  options: {
    startClock?: boolean;
    clockMultiplier?: number;
    loop?: boolean;
    clockRange?: {
      start?: string | Date;
      stop?: string | Date;
      current?: string | Date;
    };
  }
): void
```

### CesiumDataSourcesUtils.updateCZML()
Updates CZML data source with new data.

```typescript
static async updateCZML(
  dataSource: Cesium.CzmlDataSource,
  data: any
): Promise<void>
```

### CesiumDataSourcesUtils.reloadCZML()
Reloads CZML data source from URL.

```typescript
static async reloadCZML(
  dataSource: Cesium.CzmlDataSource,
  url: string
): Promise<Cesium.CzmlDataSource>
```

### CesiumDataSourcesUtils.getCZMLClockInfo()
Gets clock information from CZML data source.

```typescript
static getCZMLClockInfo(
  dataSource: Cesium.CzmlDataSource
): {
  start?: Cesium.JulianDate;
  stop?: Cesium.JulianDate;
  current?: Cesium.JulianDate;
  multiplier?: number;
} | null
```

### CesiumDataSourcesUtils.getCZMLTimeRange()
Gets time range from CZML entities.

```typescript
static getCZMLTimeRange(
  dataSource: Cesium.CzmlDataSource
): {
  start: Cesium.JulianDate;
  stop: Cesium.JulianDate;
} | null
```

### CesiumDataSourcesUtils.extractTilesetReferencesFromCZML()
Extracts 3D Tiles references from CZML data. CZML packets can contain tileset references using the tileset property.

```typescript
static extractTilesetReferencesFromCZML(
  czmlData: any
): Array<{
  id: string;
  name?: string;
  uri: string;
}>
```

### CesiumDataSourcesUtils.hasTilesetReferences()
Checks if CZML data contains tileset references.

```typescript
static hasTilesetReferences(
  czmlData: any
): boolean
```

### CesiumDataSourcesUtils.zoomToCZMLEntity()
Zooms to a specific entity in a CZML data source. Useful for zooming to tileset entities after loading.

```typescript
static async zoomToCZMLEntity(
  viewer: Cesium.Viewer,
  dataSource: Cesium.CzmlDataSource,
  entityId: string,
  duration?: number
): Promise<void>
```

### CesiumDataSourcesUtils.bindCustomPropertyToPolygonExtrusion()
Bind a custom property (interval or sampled) to a polygon's extruded height with optional scaling.

```typescript
static bindCustomPropertyToPolygonExtrusion({
  dataSource,
  targetEntityId,
  sourceEntityId,
  propertyPath,
  scaleFactor,
  fallbackValue,
}: {
  dataSource: Cesium.DataSource;
  targetEntityId: string;
  sourceEntityId: string;
  propertyPath: string | string[];
  scaleFactor?: number;
  fallbackValue?: number;
}): void
```

### CesiumDataSourcesUtils.switchExtrudedHeightProperty()
Convenience helper to switch between different property paths (calls `bindCustomPropertyToPolygonExtrusion` internally).

```typescript
static switchExtrudedHeightProperty(options: {
  dataSource: Cesium.DataSource;
  targetEntityId: string;
  sourceEntityId: string;
  propertyPath: string | string[];
  scaleFactor?: number;
  fallbackValue?: number;
}): void
```

## Schema Updates

The JSON schema has been updated to include CZML-specific configuration options in the `DataSourceConfig.options` property. The schema supports:

- `configureClock`: Boolean to enable/disable automatic clock configuration
- `startClock`: Boolean to start animation automatically
- `clockMultiplier`: Number for animation speed
- `loop`: Boolean for looping animation
- `clockRange`: Object with start, stop, and current time properties

## Integration

CZML data sources are automatically integrated with the plugin's data source loading system. When a CZML data source is configured in the plugin options, it will be loaded and the viewer's clock will be configured automatically (if enabled).

The viewer instance is passed to the `loadDataSource` method to enable clock configuration for CZML data sources.

## Testing

Comprehensive unit tests have been added in `tests/czml.test.ts` covering:

- Loading CZML from URL and inline data
- Clock configuration with various options
- Time range detection from entities
- Update and reload functionality
- Error handling

## CZML with 3D Tiles Integration

CZML can be seamlessly integrated with 3D Tiles to visualize time-dynamic entities over 3D terrain and buildings. This is particularly useful for:

- **Satellite Tracking**: Display satellite orbits over 3D terrain
- **Aircraft Paths**: Show aircraft routes over buildings and terrain
- **Vehicle Tracking**: Visualize moving vehicles in urban environments
- **Time-based Analysis**: Analyze temporal patterns in 3D space

### Example: Satellite Track over Buildings

```typescript
const config = {
  accessToken: 'your-cesium-ion-access-token',
  options: {
    // 3D Tiles for buildings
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
    // CZML for satellite track
    dataSources: [
      {
        id: 'satellite',
        type: 'czml',
        url: 'https://example.com/satellite.czml',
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

The plugin automatically:
1. Loads 3D Tiles first to establish the base scene
2. Loads CZML data sources and configures the clock
3. Synchronizes time-dynamic entities with the viewer clock
4. Displays entities over the 3D scene

### Example: CZML with Embedded 3D Tiles References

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

const config: DataSourceConfig = {
  type: 'czml',
  data: czml,
  show: true,
  options: {
    configureClock: true,
    startClock: false,
  } as CZMLOptions,
};
```

Cesium automatically:
1. Loads the CZML data source
2. Detects the tileset reference in the CZML packet
3. Loads the 3D Tiles from the referenced URI
4. Displays both in the scene

You can extract tileset references from CZML data:

```typescript
import { CesiumDataSourcesUtils } from 'gis-plugin/utils';

// Extract tileset references
const tilesetRefs = CesiumDataSourcesUtils.extractTilesetReferencesFromCZML(czmlData);
// Returns: [{ id: 'BatchedColors', name: 'BatchedColors', uri: '...' }]

// Check if CZML has tileset references
const hasTilesets = CesiumDataSourcesUtils.hasTilesetReferences(czmlData);
```

### Example: Aircraft with 3D Model

CZML can include 3D models (glTF/GLB) that move along paths:

```json
{
  "id": "aircraft",
  "position": {
    "epoch": "2024-01-01T00:00:00Z",
    "cartographicDegrees": [0, -75.59777, 40.03883, 10000, ...]
  },
  "model": {
    "gltf": "https://example.com/models/aircraft.glb",
    "scale": 1.0,
    "minimumPixelSize": 64
  },
  "orientation": {
    "velocityReference": "#position"
  },
  "path": {
    "resolution": 120,
    "material": {
      "polylineOutline": {
        "color": { "rgba": [255, 255, 0, 255] }
      }
    }
  }
}
```

### Example: Billboards and Labels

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
```

**Billboard Features:**
- 2D images that always face the camera
- Support for base64 encoded images or URLs
- Scale, rotation, and color customization
- Distance-based scaling and translucency
- Height reference options

**Label Features:**
- Text annotations with custom fonts
- Fill and outline colors
- Background with padding
- Positioning and alignment options
- Distance-based scaling and translucency

### Example: Box Geometries

```typescript
const czml = [
  { id: 'document', name: 'box', version: '1.0' },
  {
    id: 'shape1',
    name: 'Blue box',
    position: { cartographicDegrees: [-114.0, 40.0, 300000.0] },
    box: {
      dimensions: { cartesian: [400000.0, 300000.0, 500000.0] },
      material: { solidColor: { color: { rgba: [0, 0, 255, 255] } } }
    }
  },
  {
    id: 'shape2',
    name: 'Red box with outline',
    position: { cartographicDegrees: [-107.0, 40.0, 300000.0] },
    box: {
      dimensions: { cartesian: [400000.0, 300000.0, 500000.0] },
      material: { solidColor: { color: { rgba: [255, 0, 0, 128] } } },
      outline: true,
      outlineColor: { rgba: [0, 0, 0, 255] }
    }
  }
];
```

**Box Features:**
- Axis-aligned boxes defined by width/height/depth
- Solid colors using `solidColor` materials (supports transparency)
- Toggle fill vs. outline with `fill`/`outline` flags
- Custom outline colors and widths
- Combine with labels, billboards, or time-dynamic availability

### Example: Rectangle Colors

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

**Rectangle Features:**
- `solidColor` materials accept `rgba` (0-255) or `rgbaf` (0-1 floats)
- Set `height` (even 0) to allow outlines when clamped to terrain
- Combine with extruded heights or per-entity availability
- Outline color/thickness matches Cesium rectangle styling

### Example: Cylinders and Cones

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

**Cylinder Features:**
- Defined with `length`, `topRadius`, and `bottomRadius`
- Cones are cylinders with `topRadius: 0`
- Supports `solidColor`, image, or procedurally generated materials
- Outline/outlineColor for edge emphasis
- Works with `distanceDisplayCondition`, `translucencyByDistance`, etc.

### Example: Corridors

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

**Corridor Features:**
- `cornerType` supports `ROUNDED`, `MITERED`, `BEVELED`
- Outlines require `height`
- `extrudedHeight` creates volumetric corridors
- Materials can be solid colors, images, or fabric materials

### Example: Custom Properties Driving Extrusions

```typescript
CesiumDataSourcesUtils.bindCustomPropertyToPolygonExtrusion({
  dataSource,
  targetEntityId: 'colorado',
  sourceEntityId: 'custom_property_object',
  propertyPath: 'population_sampled',
  scaleFactor: 1 / 50
});
```

**Custom Property Features:**
- Works with interval or sampled properties
- Automatically wraps properties in a `CallbackProperty`
- Supports scaling/normalizing large values
- Useful for population, KPI, or any time-varying metrics

### Example: Models and Tracked Entities

```typescript
const config = {
  options: {
    trackedEntityId: 'aircraft model',
    shouldAnimate: true,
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

Set `options.trackedEntityId` to automatically assign `viewer.trackedEntity` once the corresponding CZML entity is added (works for data sources and ad-hoc entities).

### Example: Model Articulations

```typescript
const packet = {
  id: 'test model',
  model: {
    gltf: 'https://cesium.com/public/SandcastleSampleData/launchvehicle.glb',
    runAnimations: false,
    articulations: {
      'Fairing Open': { epoch: '2019-06-01T16:00:00Z', number: [0, 0, 600, 120] },
      'Fairing Drop': {
        epoch: '2019-06-01T16:00:00Z',
        interpolationAlgorithm: 'LAGRANGE',
        interpolationDegree: 2,
        number: [0, 0, 80, 0, 100, 0, 120, -1, 600, -120]
      }
    }
  }
};
```

**Articulation Features:**
- Provide articulated part names directly from the glTF
- Use interval or sampled data (with interpolation) to animate parts
- Works alongside `trackedEntityId` for focus on the articulated model

### Example: Inline glTF Data URL

```typescript
const dataUrl = `data:application/json;charset=utf-8;base64,${btoa(JSON.stringify(gltfJson))}`;

const packet = {
  id: 'cube',
  model: {
    gltf: dataUrl,
    scale: 2,
    minimumPixelSize: 128,
  }
};
```

**Inline glTF Features:**
- Great for tiny demo assets or procedurally-generated geometry
- Keeps everything self-contained (no extra hosting)
- Still works with `trackedEntityId`, articulations, etc.
- Use external URLs for large assets to avoid huge CZML blobs

### Example: Paths

```typescript
const packet = {
  id: 'path',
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
    trailTime: 1000,
    resolution: 5
  }
};
```

**Path Features:**
- Supports lead/trail visualization to show future/past segments
- Materials can be solid, outline, or custom polylines
- Works with large sampled position arrays and tracked entities

### Example: Point Markers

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

**Point Features:**
- Pixel-based circles with optional outlines
- Supports height references, distance scaling, translucency, etc.
- Good for simple markers that stay crisp regardless of zoom

### Example: Polygons

```typescript
const packet = {
  id: 'greenPolygon',
  polygon: {
    positions: { cartographicDegrees: [-108, 42, 0, -100, 42, 0, -104, 40, 0] },
    material: { solidColor: { color: { rgba: [0, 255, 0, 255] } } },
    extrudedHeight: 500000,
    closeTop: false,
    closeBottom: false
  }
};
```

**Polygon Features:**
- Multiple material types (solid, checkerboard, image fabric, etc.)
- Per-position heights plus extrusions/holes for advanced geometry
- Options to leave tops/bottoms open for roof or curtain effects
- Outline, classification, and distance display conditions supported

### Example: Polygon References & Dynamic Holes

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

**Reference Features:**
- Reuse time-varying entity positions for polygon vertices or hole rings
- Interpolate positions (e.g., LINEAR/LAGRANGE) to animate polygon boundaries
- Combine with interval materials for color changes over time

### Example: Polygon Intervals & Availability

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

**Interval Features:**
- Swap entire vertex lists or hole definitions over time
- Gate polygons with `availability` windows (show/hide based on time)
- Combine interval materials for color transitions synchronized with the clock

### Example: Polylines

```typescript
const packet = {
  id: 'blueLine',
  polyline: {
    positions: { cartographicDegrees: [-75, 37, 0, -125, 37, 0] },
    material: {
      polylineGlow: {
        color: { rgba: [100, 149, 237, 255] },
        glowPower: 0.2,
        taperPower: 0.5
      }
    },
    width: 10
  }
};
```

**Polyline Features:**
- Materials: solidColor, glow, outline, arrow, dash, fabric
- `clampToGround`, `arcType`, width, lead/trail, distance display conditions
- Works with sampled positions for dynamic routes

### Example: Polyline Volumes

```typescript
const packet = {
  id: 'greenBox',
  polylineVolume: {
    positions: { cartographicDegrees: [-90, 32, 0, -90, 36, 100000, -94, 36, 0] },
    shape: { cartesian2: [-50000, -50000, 50000, -50000, 50000, 50000, -50000, 50000] },
    cornerType: 'BEVELED',
    material: { solidColor: { color: { rgba: [0, 255, 0, 128] } } },
    outline: true,
    outlineColor: { rgba: [0, 0, 0, 255] }
  }
};
```

**Polyline Volume Features:**
- Extrude arbitrary 2D shapes along geographic paths
- Supports `cornerType`, outlines, and solid/glow materials
- Useful for tubes, ribbons, or volumetric corridors

### Example: Position Formats

```typescript
const packets = [
  { position: { cartographicDegrees: [-111, 40, 150000] } },
  { position: { cartesian: [1216469.9, -4736121.7, 4081386.9] } },
  { position: { cartographicRadians: [Math.PI, (3 * Math.PI) / 4, 150000] } }
];
```

**Position Features:**
- Use `cartographicDegrees`, `cartographicRadians`, `cartesian`, or `cartesianVelocity`
- You can mix formats within the same CZML file
- Each format expects meters for height / Cartesian coordinates

### Example: Rectangles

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

**Rectangle Features:**
- Solid, stripe, checkerboard, image, and fabric materials
- `height` and `extrudedHeight` for 3D walls
- `outline`, `outlineWidth`, and `rotation` options

### Example: Reference Properties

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
      material: { solidColor: { color: { reference: 'fillColor-reference#label.outlineColor' } } }
    }
  }
];
```

**Reference Features:**
- Reference any property (positions, colors, label fields, etc.) using `entityId#path`
- Works with sampled/interval properties defined elsewhere in the CZML
- Great for sharing colors or coordinates across entities without duplication

### Example: Ellipsoids & Spheres

```typescript
const packet = {
  id: 'yellowEllipsoid',
  position: { cartographicDegrees: [-100, 40, 300000] },
  ellipsoid: {
    radii: { cartesian: [200000, 200000, 300000] },
    fill: false,
    outline: true,
    outlineColor: { rgba: [255, 255, 0, 255] },
    slicePartitions: 24,
    stackPartitions: 36
  }
};
```

**Ellipsoid Features:**
- Define unequal radii for ellipsoids or equal radii for spheres
- Support fill, outline, slice/stack subdivisions
- Materials accept solid colors, image/fabric materials, etc.

### Example: Walls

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
    material: { solidColor: { color: { rgba: [255, 0, 0, 150] } } }
  }
};
```

**Wall Features:**
- Extrude vertical surfaces between successive samples
- Alternate heights to get ribbon effects
- Supports solidColor, image, or other materials

### Example: zIndex Layering

```typescript
const packet = {
  id: 'shape1',
  ellipse: {
    semiMajorAxis: 300000,
    semiMinorAxis: 300000,
    zIndex: 3,
    material: { solidColor: { color: { rgba: [0, 0, 255, 255] } } }
  }
};
```

**zIndex Features:**
- Applies to 2D ground shapes (polygon, rectangle, ellipse, corridor)
- Higher zIndex renders above lower ones when overlapping
- Useful for layering clamped geometries with different styles

### Example: CZML Masking (Inverse Background)

Recreate the Sandcastle “CZML zIndex / background mapping” demo without hand-writing CZML by using the GIS plugin's masking configuration:

```typescript
masking: {
  enabled: true,
  type: 'czml',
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
  outerBoundary: [
    { longitude: -180, latitude: 85 },
    { longitude: -180, latitude: -85 },
    { longitude: 180, latitude: -85 },
    { longitude: 180, latitude: 85 }
  ]
}
```

Under the hood the plugin generates a CZML-style inverse polygon: a world-sized outer ring with the supplied polygon as the hole. Everything outside the hole is tinted using `backgroundColor/backgroundAlpha`, giving you the classic “background mapping” effect.

### Example: Multi-Part CZML Streams

```typescript
const dataSource = new Cesium.CzmlDataSource();
viewer.dataSources.add(dataSource);

for (const part of parts) {
  if (!part.requested && shouldLoad(part)) {
    part.requested = true;
    await dataSource.process(part.url);
  }
}
```

**Multi-Part Features:**
- `CzmlDataSource.process` appends packets without resetting the datasource
- Stream segments just-in-time based on `viewer.clock` or user actions
- Ideal for long trajectories split across multiple CZML files

## Examples

See the following example files:
- `examples/czml-example.json` - JSON configuration examples
- `examples/czml-example.ts` - TypeScript usage examples
- `examples/czml-3d-tiles-example.json` - CZML with 3D Tiles integration (JSON)
- `examples/czml-3d-tiles-example.ts` - CZML with 3D Tiles integration (TypeScript)
- `examples/czml-tileset-reference-example.json` - CZML with embedded tileset references (JSON)
- `examples/czml-tileset-reference-example.ts` - CZML with embedded tileset references (TypeScript)
- `examples/czml-billboard-label-example.json` - CZML with billboards and labels (JSON)
- `examples/czml-billboard-label-example.ts` - CZML with billboards and labels (TypeScript)
- `examples/czml-box-example.json` - CZML box geometries (JSON)
- `examples/czml-box-example.ts` - CZML box geometries (TypeScript)
- `examples/czml-rectangle-colors-example.json` - CZML rectangle colors (JSON)
- `examples/czml-rectangle-colors-example.ts` - CZML rectangle colors (TypeScript)
- `examples/czml-cylinder-cone-example.json` - CZML cylinders and cones (JSON)
- `examples/czml-cylinder-cone-example.ts` - CZML cylinders and cones (TypeScript)
- `examples/czml-corridor-example.json` - CZML corridors (JSON)
- `examples/czml-corridor-example.ts` - CZML corridors (TypeScript)
- `examples/czml-custom-properties-example.json` - CZML custom properties (JSON)
- `examples/czml-custom-properties-example.ts` - CZML custom properties (TypeScript)
- `examples/czml-model-tracked-example.json` - CZML glTF model with tracked entity (JSON)
- `examples/czml-model-tracked-example.ts` - CZML glTF model with tracked entity (TypeScript)
- `examples/czml-model-articulations-example.json` - CZML glTF model with articulations (JSON)
- `examples/czml-model-articulations-example.ts` - CZML glTF model with articulations (TypeScript)
- `examples/czml-model-inline-gltf-example.json` - CZML inline glTF data URL (JSON)
- `examples/czml-model-inline-gltf-example.ts` - CZML inline glTF data URL (TypeScript)
- `examples/czml-path-example.json` - CZML path with sampled positions (JSON)
- `examples/czml-path-example.ts` - CZML path with sampled positions (TypeScript)
- `examples/czml-point-example.json` - CZML point markers (JSON)
- `examples/czml-point-example.ts` - CZML point markers (TypeScript)
- `examples/czml-polygons-example.json` - CZML polygons with materials/extrusions (JSON)
- `examples/czml-polygons-example.ts` - CZML polygons with materials/extrusions (TypeScript)
- `examples/czml-dynamic-polygon-example.json` - CZML polygon references (JSON)
- `examples/czml-dynamic-polygon-example.ts` - CZML polygon references (TypeScript)
- `examples/czml-polygon-intervals-example.json` - CZML polygon intervals (JSON)
- `examples/czml-polygon-intervals-example.ts` - CZML polygon intervals (TypeScript)
- `examples/czml-polyline-example.json` - CZML polylines (JSON)
- `examples/czml-polyline-example.ts` - CZML polylines (TypeScript)
- `examples/czml-polyline-volume-example.json` - CZML polyline volumes (JSON)
- `examples/czml-polyline-volume-example.ts` - CZML polyline volumes (TypeScript)
- `examples/czml-position-formats-example.json` - CZML position formats (JSON)
- `examples/czml-position-formats-example.ts` - CZML position formats (TypeScript)
- `examples/czml-rectangle-example.json` - CZML rectangles (JSON)
- `examples/czml-rectangle-example.ts` - CZML rectangles (TypeScript)
- `examples/czml-reference-properties-example.json` - CZML reference properties (JSON)
- `examples/czml-reference-properties-example.ts` - CZML reference properties (TypeScript)
- `examples/czml-ellipsoid-example.json` - CZML ellipsoids/spheres (JSON)
- `examples/czml-ellipsoid-example.ts` - CZML ellipsoids/spheres (TypeScript)
- `examples/czml-wall-example.json` - CZML walls (JSON)
- `examples/czml-wall-example.ts` - CZML walls (TypeScript)
- `examples/czml-zindex-example.json` - CZML zIndex layering (JSON)
- `examples/czml-zindex-example.ts` - CZML zIndex layering (TypeScript)
- `examples/czml-multipart-example.ts` - CZML multi-part streaming

For more information, see the [Cesium Sandcastle example](https://sandcastle.cesium.com/?id=czml-3d-tiles).

## Changelog

### v1.2.0
- Added comprehensive CZML support
- Automatic clock configuration for time-based animations
- CZML-specific utilities for time management and updates
- Support for custom clock ranges and multipliers
- Enhanced data source loading with viewer integration

