# JSON Configuration for Complex Three.js Scenes

## Overview

You can define complex Three.js scenes directly in JSON configuration files (like `demo-dashboard.json`) without modifying the plugin code. This guide shows you how.

## How It Works

1. **Define your scene in JSON** - Use the JSON schema below
2. **Use the utility function** - Import and use `buildSceneFromJSON()` to convert JSON to Three.js objects
3. **Add to plugin** - The utility uses the existing plugin API to add scenes

## JSON Schema

### Scene Definition

```json
{
  "id": "unique-scene-id",
  "position": {
    "longitude": 116.4074,
    "latitude": 39.9042,
    "height": 0
  },
  "lighting": {
    "ambientLight": {
      "color": "#ffffff",
      "intensity": 0.6
    },
    "directionalLights": [
      {
        "color": "#ffffff",
        "intensity": 0.8,
        "position": { "x": 1, "y": 1, "z": 1 }
      }
    ],
    "pointLights": [
      {
        "color": "#ffeeaa",
        "intensity": 1.5,
        "position": { "x": 0, "y": 10, "z": 0 },
        "distance": 50
      }
    ],
    "spotLights": [
      {
        "color": "#ffffff",
        "intensity": 2.0,
        "position": { "x": 0, "y": 20, "z": 0 },
        "target": { "x": 0, "y": 0, "z": 0 },
        "angle": 0.785
      }
    ]
  },
  "fog": {
    "type": "linear",
    "color": "#cccccc",
    "near": 100,
    "far": 1000
  },
  "objects": [
    {
      "type": "box",
      "position": { "x": 0, "y": 15, "z": 0 },
      "rotation": { "x": 0, "y": 0, "z": 0 },
      "scale": 1.0,
      "geometry": {
        "width": 20,
        "height": 30,
        "depth": 15
      },
      "material": {
        "type": "standard",
        "color": "#888888",
        "opacity": 1.0,
        "roughness": 0.7,
        "metalness": 0.1,
        "emissive": "#000000",
        "emissiveIntensity": 0
      }
    }
  ]
}
```

## Supported Object Types

### Box
```json
{
  "type": "box",
  "geometry": {
    "width": 10,
    "height": 20,
    "depth": 10
  }
}
```

### Sphere
```json
{
  "type": "sphere",
  "geometry": {
    "radius": 5,
    "segments": 32
  }
}
```

### Cylinder
```json
{
  "type": "cylinder",
  "geometry": {
    "radiusTop": 2,
    "radiusBottom": 2,
    "height": 10,
    "segments": 32
  }
}
```

### Cone
```json
{
  "type": "cone",
  "geometry": {
    "radius": 3,
    "height": 10,
    "segments": 32
  }
}
```

### Plane
```json
{
  "type": "plane",
  "geometry": {
    "width": 50,
    "height": 50
  }
}
```

### Torus
```json
{
  "type": "torus",
  "geometry": {
    "radius": 5,
    "tube": 1,
    "radialSegments": 16,
    "tubularSegments": 100
  }
}
```

### TorusKnot
```json
{
  "type": "torusKnot",
  "geometry": {
    "radius": 5,
    "tube": 1,
    "radialSegments": 16,
    "tubularSegments": 100,
    "p": 2,
    "q": 3
  }
}
```

### Group (Container for multiple objects)
```json
{
  "type": "group",
  "position": { "x": 0, "y": 0, "z": 0 },
  "children": [
    {
      "type": "box",
      "position": { "x": 0, "y": 1, "z": 0 },
      "geometry": { "width": 2, "height": 2, "depth": 2 },
      "material": { "color": "#ff0000" }
    },
    {
      "type": "sphere",
      "position": { "x": 0, "y": 3, "z": 0 },
      "geometry": { "radius": 1 },
      "material": { "color": "#00ff00" }
    }
  ]
}
```

## Material Types

### Standard (PBR)
```json
{
  "material": {
    "type": "standard",
    "color": "#888888",
    "roughness": 0.7,
    "metalness": 0.1,
    "emissive": "#000000",
    "emissiveIntensity": 0
  }
}
```

### Basic
```json
{
  "material": {
    "type": "basic",
    "color": "#ff0000",
    "opacity": 1.0,
    "transparent": false
  }
}
```

### Lambert
```json
{
  "material": {
    "type": "lambert",
    "color": "#00ff00",
    "emissive": "#000000",
    "emissiveIntensity": 0
  }
}
```

### Phong
```json
{
  "material": {
    "type": "phong",
    "color": "#0000ff",
    "emissive": "#000000",
    "emissiveIntensity": 0
  }
}
```

## Usage Example

### In Your Code

```typescript
import { buildSceneFromJSON } from './utils/json-to-threejs-scene';
import type { CesiumThreeJSIntegrator } from './utils/CesiumThreeJSIntegrator';

// Get the integrator instance (from your plugin)
const integrator: CesiumThreeJSIntegrator = /* get from plugin */;

// Load your JSON scene definition
const sceneJSON = {
  id: "my-city-scene",
  position: {
    longitude: 116.4074,
    latitude: 39.9042,
    height: 0
  },
  lighting: {
    ambientLight: { color: "#ffffff", intensity: 0.6 }
  },
  objects: [
    {
      type: "box",
      position: { x: 0, y: 10, z: 0 },
      geometry: { width: 20, height: 20, depth: 20 },
      material: { type: "standard", color: "#888888" }
    }
  ]
};

// Build and add the scene
const sceneId = buildSceneFromJSON(integrator, sceneJSON);
```

### In demo-dashboard.json

You can include scene definitions in your dashboard JSON:

```json
{
  "plugins": {
    "gis-plugin": {
      "options": {
        "threejsScenes": [
          {
            "id": "city-scene",
            "position": {
              "longitude": 116.4074,
              "latitude": 39.9042,
              "height": 0
            },
            "lighting": {
              "ambientLight": {
                "color": "#ffffff",
                "intensity": 0.6
              }
            },
            "objects": [
              {
                "type": "box",
                "position": { "x": 0, "y": 15, "z": 0 },
                "geometry": {
                  "width": 20,
                  "height": 30,
                  "depth": 15
                },
                "material": {
                  "type": "standard",
                  "color": "#888888"
                }
              }
            ]
          }
        ]
      }
    }
  }
}
```

Then in your plugin initialization code:

```typescript
// In your plugin render/update method
if (config.options?.threejsScenes && threeJSIntegrator) {
  const { buildScenesFromJSON } = await import('./utils/json-to-threejs-scene');
  buildScenesFromJSON(threeJSIntegrator, config.options.threejsScenes);
}
```

## Complete Example

See `examples/complex-scene-json-example.json` for a complete example with:
- Multiple buildings
- Trees (using groups)
- Ground plane
- Custom lighting
- Fog effects

## Notes

- **No Plugin Changes Required**: This utility works with the existing plugin API
- **Coordinates**: All object positions are relative to the scene's geographic position
- **Performance**: Use groups to organize related objects
- **Materials**: Standard materials support PBR (Physically Based Rendering)
- **Colors**: Can use hex strings (`"#ff0000"`) or numeric values (`16711680`)

## Limitations

- Currently supports basic Three.js geometries (box, sphere, cylinder, etc.)
- Custom geometries require loading from model files
- Animations need to be handled separately
- Particle systems need custom implementation

## Future Enhancements

Possible additions without plugin changes:
- Support for loading custom geometries from URLs
- Animation keyframes in JSON
- Particle system definitions
- Texture mapping from URLs

