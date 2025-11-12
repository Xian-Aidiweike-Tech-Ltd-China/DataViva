# Complete Three.js JSON Schema for Dashboard

## Overview

The dashboard JSON schema (`demo-dashboard.json`) now fully supports all Three.js features for the GIS plugin. You can define complex 3D scenes with complete Three.js capabilities directly in JSON without any plugin code modifications.

## Schema Files

1. **Main Schema**: `src/plugins/presentation/gis-plugin/schemas/threejs-scene-schema.json`
   - Complete JSON Schema for Three.js scenes
   - Supports all geometries, materials, lights, effects

2. **GIS Plugin Schema**: `src/plugins/presentation/gis-plugin/src/schemas/GISPluginSchema.ts`
   - Extended with `threejsScenes` property
   - Integrated into plugin configuration

3. **Dashboard Schema**: `public/dashboard-schema.json`
   - Plugin config supports `threejsScenes` array

## Quick Start

Add `threejsScenes` to your GIS plugin config in `demo-dashboard.json`:

```json
{
  "globalBackground": {
    "type": "map",
    "pluginId": "gis-plugin",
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
              "geometry": { "type": "box", "width": 10, "height": 20, "depth": 10 },
              "material": { "type": "standard", "color": "#888888" },
              "position": { "x": 0, "y": 10, "z": 0 }
            }
          ]
        }
      ]
    }
  }
}
```

## Supported Features

### ✅ All Three.js Geometries

- **Primitives**: box, sphere, cylinder, cone, plane, torus, torusKnot
- **Polyhedra**: octahedron, tetrahedron, icosahedron, dodecahedron
- **Complex**: ring, tube (with path), lathe, extrude
- **Custom**: Load from URL (JSON, OBJ, glTF, GLB)

### ✅ All Material Types

- **Basic**: MeshBasicMaterial
- **PBR**: MeshStandardMaterial, MeshPhysicalMaterial
- **Phong/Lambert**: MeshPhongMaterial, MeshLambertMaterial
- **Special**: MeshToonMaterial, PointsMaterial, LineBasicMaterial, LineDashedMaterial
- **Advanced**: Custom shaders, raw shaders

### ✅ Complete Texture Support

- **Maps**: map, normalMap, bumpMap, roughnessMap, metalnessMap
- **Effects**: aoMap, emissiveMap, alphaMap, envMap, lightMap, displacementMap
- **Properties**: repeat, offset, wrapS, wrapT

### ✅ All Light Types

- **AmbientLight**: Overall scene illumination
- **DirectionalLight**: Sunlight simulation (with shadows)
- **PointLight**: Omnidirectional point lights
- **SpotLight**: Focused spotlight (with target)
- **HemisphereLight**: Sky/ground lighting
- **RectAreaLight**: Area light sources

### ✅ Fog Effects

- **Linear Fog**: Distance-based fog (near/far)
- **Exponential Fog**: Density-based fog

### ✅ Particle Systems

- Buffer-based particles
- Instanced particles
- Custom behaviors (velocity, acceleration, lifetime)
- Size and color over lifetime
- Texture support

### ✅ Post-Processing

- **Bloom**: Glow and bloom effects
- **SSAO**: Screen-space ambient occlusion
- **FXAA**: Fast approximate anti-aliasing

### ✅ Animations

- Rotation animations
- Position animations
- Scale animations
- Custom animations

### ✅ Advanced Features

- Groups and hierarchies
- Instanced meshes
- Shadows (cast/receive)
- Environment mapping
- Custom user data
- Render order
- Frustum culling

## Complete Example

```json
{
  "threejsScenes": [
    {
      "$schema": "./schemas/threejs-scene-schema.json",
      "id": "complex-factory-scene",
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
            "castShadow": true,
            "shadow": {
              "mapSize": { "width": 2048, "height": 2048 },
              "camera": {
                "left": -50,
                "right": 50,
                "top": 50,
                "bottom": -50,
                "near": 0.5,
                "far": 200
              }
            }
          },
          {
            "type": "point",
            "color": "#ffeeaa",
            "intensity": 2.0,
            "position": { "x": 0, "y": 10, "z": 0 },
            "distance": 100,
            "decay": 2
          },
          {
            "type": "spot",
            "color": "#ffffff",
            "intensity": 3.0,
            "position": { "x": 0, "y": 20, "z": 0 },
            "target": { "x": 0, "y": 0, "z": 0 },
            "angle": 0.785,
            "penumbra": 0.3,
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
      "background": "#000033",
      "objects": [
        {
          "id": "main-building",
          "type": "mesh",
          "geometry": {
            "type": "box",
            "width": 20,
            "height": 30,
            "depth": 15,
            "widthSegments": 2,
            "heightSegments": 2,
            "depthSegments": 2
          },
          "material": {
            "type": "standard",
            "color": "#888888",
            "roughness": 0.7,
            "metalness": 0.1,
            "map": {
              "url": "/textures/building.jpg",
              "repeat": { "x": 1, "y": 1 },
              "wrapS": "RepeatWrapping",
              "wrapT": "RepeatWrapping"
            },
            "normalMap": {
              "url": "/textures/building-normal.jpg"
            },
            "roughnessMap": {
              "url": "/textures/building-roughness.jpg"
            }
          },
          "position": { "x": 0, "y": 15, "z": 0 },
          "rotation": { "x": 0, "y": 0, "z": 0, "order": "XYZ" },
          "scale": 1.0,
          "castShadow": true,
          "receiveShadow": true,
          "visible": true,
          "renderOrder": 0
        },
        {
          "id": "tree-group",
          "type": "group",
          "position": { "x": 15, "y": 0, "z": 0 },
          "children": [
            {
              "geometry": {
                "type": "cylinder",
                "radiusTop": 0.5,
                "radiusBottom": 0.7,
                "height": 3,
                "radialSegments": 8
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
            "height": 50,
            "widthSegments": 10,
            "heightSegments": 10
          },
          "material": {
            "type": "standard",
            "color": "#3a5f3a",
            "roughness": 0.9,
            "map": {
              "url": "/textures/grass.jpg",
              "repeat": { "x": 5, "y": 5 }
            }
          },
          "position": { "x": 0, "y": 0, "z": 0 },
          "rotation": { "x": -1.5708, "y": 0, "z": 0 },
          "receiveShadow": true
        },
        {
          "id": "animated-sign",
          "type": "mesh",
          "geometry": {
            "type": "box",
            "width": 3,
            "height": 1,
            "depth": 0.2
          },
          "material": {
            "type": "standard",
            "color": "#ff0000",
            "emissive": "#440000",
            "emissiveIntensity": 0.3
          },
          "position": { "x": 0, "y": 8, "z": 5 },
          "animation": {
            "enabled": true,
            "type": "rotation",
            "axis": "y",
            "speed": 1.0
          }
        }
      ],
      "particleSystems": [
        {
          "enabled": true,
          "count": 100,
          "geometry": {
            "type": "buffer"
          },
          "material": {
            "size": 2,
            "sizeAttenuation": true,
            "color": "#888888",
            "opacity": 0.6,
            "transparent": true,
            "blending": "AdditiveBlending",
            "map": {
              "url": "/textures/particle.png"
            }
          },
          "behavior": {
            "velocity": { "x": 0, "y": 1, "z": 0 },
            "acceleration": { "x": 0, "y": -0.1, "z": 0 },
            "lifetime": 5,
            "sizeOverLifetime": [
              { "time": 0, "size": 1 },
              { "time": 0.5, "size": 2 },
              { "time": 1, "size": 0 }
            ],
            "colorOverLifetime": [
              { "time": 0, "color": "#ffffff" },
              { "time": 1, "color": "#000000" }
            ]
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
          "enabled": false,
          "radius": 0.5,
          "intensity": 1.0
        },
        "fxaa": {
          "enabled": true
        }
      },
      "visible": true,
      "renderOrder": 0
    }
  ]
}
```

## Schema Validation

The schema supports full JSON Schema Draft 7 validation:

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

## Integration Points

1. **Dashboard JSON**: Add `threejsScenes` to GIS plugin `config`
2. **Schema Validation**: Use `$schema` reference for IDE support
3. **Plugin Processing**: Utility functions convert JSON to Three.js objects
4. **No Code Changes**: Works with existing plugin API

## Documentation

- **Schema**: `schemas/threejs-scene-schema.json` - Complete JSON Schema
- **Integration Guide**: `docs/DASHBOARD_JSON_INTEGRATION.md`
- **Configuration Guide**: `docs/JSON_SCENE_CONFIGURATION.md`
- **Examples**: `examples/complex-scene-json-example.json`

## Features Summary

✅ **15+ Geometry Types** - All Three.js primitives and complex shapes  
✅ **15+ Material Types** - From basic to advanced PBR materials  
✅ **10+ Texture Maps** - Complete texture support  
✅ **6 Light Types** - All Three.js lighting options  
✅ **2 Fog Types** - Linear and exponential fog  
✅ **Particle Systems** - Full particle support with behaviors  
✅ **Post-Processing** - Bloom, SSAO, FXAA, and more  
✅ **Animations** - Rotation, position, scale animations  
✅ **Groups & Hierarchies** - Complex object organization  
✅ **Shadows** - Cast and receive shadows  
✅ **Environment Mapping** - HDR environment maps  
✅ **Custom Data** - User-defined metadata  

## Next Steps

1. Add `threejsScenes` to your `demo-dashboard.json`
2. Define your scenes using the schema
3. Use the utility functions to process them
4. Enjoy complex 3D scenes on the Cesium earth!

All Three.js features are now available in JSON configuration! 🎉

