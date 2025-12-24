# Dashboard JSON Integration for Three.js Scenes

## Overview

The GIS plugin now supports comprehensive Three.js scene definitions directly in `demo-dashboard.json` without any plugin code changes. This allows you to define complex 3D scenes with all Three.js features using JSON configuration.

## Schema Location

The Three.js scene schema is defined in:
- **Schema File**: `src/plugins/presentation/gis-plugin/schemas/threejs-scene-schema.json`
- **Reference in Dashboard**: Add `"$schema": "./schemas/threejs-scene-schema.json"` to your scene definitions

## Integration with Dashboard Schema

The Three.js scenes are integrated into the dashboard JSON through the GIS plugin's `config` object:

```json
{
  "plugins": {
    "gis-plugin": {
      "config": {
        "threejsScenes": [
          {
            "$schema": "./schemas/threejs-scene-schema.json",
            "id": "my-scene",
            "position": {
              "longitude": 116.4074,
              "latitude": 39.9042,
              "height": 0
            },
            "objects": [
              {
                "geometry": {
                  "type": "box",
                  "width": 20,
                  "height": 30,
                  "depth": 15
                },
                "material": {
                  "type": "standard",
                  "color": "#888888"
                },
                "position": { "x": 0, "y": 15, "z": 0 }
              }
            ]
          }
        ]
      }
    }
  }
}
```

## Complete Example in demo-dashboard.json

Here's how to add Three.js scenes to your existing dashboard:

```json
{
  "globalBackground": {
    "type": "map",
    "pluginId": "gis-plugin",
    "version": "1.0.0",
    "config": {
      "title": "Global Factory Map",
      "accessToken": "your-cesium-token",
      "initialView": {
        "longitude": 108.765245,
        "latitude": 34.440440,
        "height": 4000
      },
      "modelLoader": {
        "useHybrid": true,
        "preferCesium": true,
        "useRealTimeRendering": true
      },
      "threejsScenes": [
        {
          "$schema": "./schemas/threejs-scene-schema.json",
          "id": "factory-complex-scene",
          "position": {
            "longitude": 108.756738,
            "latitude": 34.451537,
            "height": 0,
            "coordinateSystem": "GCJ02"
          },
          "lighting": {
            "lights": [
              {
                "type": "ambient",
                "color": "#ffffff",
                "intensity": 0.6
              },
              {
                "type": "directional",
                "color": "#ffffff",
                "intensity": 0.8,
                "position": { "x": 1, "y": 1, "z": 1 },
                "castShadow": false
              },
              {
                "type": "point",
                "color": "#ffeeaa",
                "intensity": 1.5,
                "position": { "x": 0, "y": 10, "z": 0 },
                "distance": 50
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
              "id": "main-building",
              "type": "mesh",
              "geometry": {
                "type": "box",
                "width": 20,
                "height": 30,
                "depth": 15,
                "widthSegments": 1,
                "heightSegments": 1,
                "depthSegments": 1
              },
              "material": {
                "type": "standard",
                "color": "#888888",
                "roughness": 0.7,
                "metalness": 0.1,
                "map": {
                  "url": "/textures/building.jpg",
                  "repeat": { "x": 1, "y": 1 }
                }
              },
              "position": { "x": 0, "y": 15, "z": 0 },
              "rotation": { "x": 0, "y": 0, "z": 0 },
              "scale": 1.0,
              "castShadow": true,
              "receiveShadow": true
            },
            {
              "id": "tree-group",
              "type": "group",
              "position": { "x": 10, "y": 0, "z": 0 },
              "children": [
                {
                  "geometry": {
                    "type": "cylinder",
                    "radiusTop": 0.5,
                    "radiusBottom": 0.5,
                    "height": 3
                  },
                  "material": {
                    "type": "standard",
                    "color": "#8b4513"
                  },
                  "position": { "x": 0, "y": 1.5, "z": 0 }
                },
                {
                  "geometry": {
                    "type": "sphere",
                    "radius": 2,
                    "widthSegments": 16,
                    "heightSegments": 16
                  },
                  "material": {
                    "type": "standard",
                    "color": "#228b22",
                    "roughness": 0.8
                  },
                  "position": { "x": 0, "y": 4, "z": 0 }
                }
              ]
            },
            {
              "id": "ground",
              "type": "mesh",
              "geometry": {
                "type": "plane",
                "width": 50,
                "height": 50
              },
              "material": {
                "type": "standard",
                "color": "#3a5f3a",
                "roughness": 0.9
              },
              "position": { "x": 0, "y": 0, "z": 0 },
              "rotation": { "x": -1.5708, "y": 0, "z": 0 },
              "receiveShadow": true
            }
          ],
          "particleSystems": [
            {
              "enabled": true,
              "count": 50,
              "geometry": {
                "type": "buffer"
              },
              "material": {
                "size": 2,
                "color": "#888888",
                "opacity": 0.6,
                "transparent": true,
                "blending": "AdditiveBlending"
              },
              "behavior": {
                "velocity": { "x": 0, "y": 1, "z": 0 },
                "lifetime": 5
              }
            }
          ],
          "postProcessing": {
            "bloom": {
              "enabled": true,
              "strength": 1.5,
              "radius": 0.4,
              "threshold": 0.85
            },
            "ssao": {
              "enabled": false
            },
            "fxaa": {
              "enabled": true
            }
          },
          "visible": true
        }
      ],
      "entities": [
        {
          "id": "antenna-model",
          "type": "model",
          "position": {
            "longitude": 108.756738,
            "latitude": 34.451537,
            "height": 0
          },
          "modelUrl": "/models/antenna/antenna_simple.obj",
          "scale": 0.05
        }
      ]
    }
  }
}
```

## Supported Features

### 1. All Three.js Geometries

- **BoxGeometry**: `box`
- **SphereGeometry**: `sphere`
- **CylinderGeometry**: `cylinder`
- **ConeGeometry**: `cone`
- **PlaneGeometry**: `plane`
- **TorusGeometry**: `torus`
- **TorusKnotGeometry**: `torusKnot`
- **RingGeometry**: `ring`
- **OctahedronGeometry**: `octahedron`
- **TetrahedronGeometry**: `tetrahedron`
- **IcosahedronGeometry**: `icosahedron`
- **DodecahedronGeometry**: `dodecahedron`
- **TubeGeometry**: `tube` (with path)
- **LatheGeometry**: `lathe` (with 2D points)
- **ExtrudeGeometry**: `extrude` (with 2D shape)
- **CustomGeometry**: Load from URL (`custom`)

### 2. All Material Types

- **MeshBasicMaterial**: `basic`
- **MeshStandardMaterial**: `standard` (PBR)
- **MeshPhongMaterial**: `phong`
- **MeshLambertMaterial**: `lambert`
- **MeshPhysicalMaterial**: `physical` (advanced PBR)
- **MeshToonMaterial**: `toon`
- **PointsMaterial**: `points`
- **LineBasicMaterial**: `lineBasic`
- **LineDashedMaterial**: `lineDashed`
- And more...

### 3. Texture Support

All material maps are supported:
- `map` - Diffuse/Albedo texture
- `normalMap` - Normal mapping
- `bumpMap` - Bump mapping
- `roughnessMap` - Roughness map
- `metalnessMap` - Metalness map
- `aoMap` - Ambient occlusion
- `emissiveMap` - Emissive texture
- `alphaMap` - Alpha/transparency
- `envMap` - Environment mapping
- `lightMap` - Light mapping
- `displacementMap` - Displacement

### 4. Lighting Types

- **AmbientLight**: `ambient`
- **DirectionalLight**: `directional` (with shadow support)
- **PointLight**: `point`
- **SpotLight**: `spot`
- **HemisphereLight**: `hemisphere`
- **RectAreaLight**: `rectArea`

### 5. Fog Effects

- **Linear Fog**: `linear` (with near/far)
- **Exponential Fog**: `exponential` (with density)

### 6. Particle Systems

- Buffer-based particles
- Instanced particles
- Custom behaviors (velocity, acceleration, lifetime)
- Size and color over lifetime
- Texture support

### 7. Post-Processing

- **Bloom**: Glow effects
- **SSAO**: Screen-space ambient occlusion
- **FXAA**: Fast approximate anti-aliasing

### 8. Animations

- Rotation animations
- Position animations
- Scale animations
- Custom animations

## Usage in Code

The plugin automatically processes `threejsScenes` from the config:

```typescript
// In your plugin initialization
if (config.threejsScenes && Array.isArray(config.threejsScenes)) {
  const { buildScenesFromJSON } = await import('./utils/json-to-threejs-scene');
  
  // Get the integrator instance
  const integrator = /* get from plugin */;
  
  // Build all scenes
  buildScenesFromJSON(integrator, config.threejsScenes);
}
```

## Schema Validation

The schema supports full JSON Schema validation:

```json
{
  "$schema": "./schemas/threejs-scene-schema.json",
  "id": "validated-scene",
  "position": {
    "longitude": 116.4074,
    "latitude": 39.9042,
    "height": 0
  },
  "objects": []
}
```

## Best Practices

1. **Use Groups**: Organize related objects in groups
2. **Reuse Materials**: Define materials once, reference multiple times
3. **Optimize Geometry**: Use appropriate segment counts
4. **Limit Lights**: Keep light count reasonable (< 10 per scene)
5. **Use Instancing**: For repeated objects, use instanced meshes
6. **Coordinate System**: Specify coordinate system for accurate positioning

## Examples

See:
- `examples/complex-scene-json-example.json` - Complete scene examples
- `schemas/threejs-scene-schema.json` - Full schema definition
- `docs/JSON_SCENE_CONFIGURATION.md` - Detailed configuration guide

## Integration Checklist

- [x] JSON Schema created
- [x] Dashboard schema integration
- [x] GIS plugin schema extension
- [x] Utility functions for JSON-to-Three.js conversion
- [x] Documentation
- [x] Examples

All features are ready to use in `demo-dashboard.json`!

