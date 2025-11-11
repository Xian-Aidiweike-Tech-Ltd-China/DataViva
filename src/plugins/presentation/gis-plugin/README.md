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
- **inverse**: Boolean - `true` masks outside (shows only inside), `false` masks inside (shows only outside)
- **edgeColor**: CSS color string for the clipping edge (default: "#ffffff")
- **edgeWidth**: Number for edge width in pixels (default: 1.0)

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

## Error Handling

The plugin includes comprehensive error handling:

- **Format Not Supported**: Shows warning and fallback marker
- **Load Failure**: Displays error marker with details
- **Network Issues**: Retries with exponential backoff
- **Memory Issues**: Automatic cleanup and resource management
- **Coordinate Validation**: Validates input coordinates and provides warnings
- **Transformation Errors**: Handles coordinate transformation failures gracefully
- **System Detection**: Provides fallback detection when automatic detection fails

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
