# 3D Model Format Support

## Overview

The GIS plugin supports a range of 3D model formats through a hybrid loading system:
- **Cesium native formats**: Loaded directly by CesiumJS (2 formats)
- **Three.js formats**: Loaded via Three.js and integrated with Cesium (5 formats)

**Total Supported Formats**: 7 formats

**Note**: Additional formats may be supported in future versions as Three.js loaders become more consistently available across versions.

## Supported Formats

### Cesium Native Formats (2 formats)
- ✅ **glTF** (`.gltf`) - GL Transmission Format (JSON)
- ✅ **GLB** (`.glb`) - GL Transmission Format (Binary)

### Three.js Supported Formats (5 formats)
All formats below are loaded via Three.js and rendered using the `CesiumThreeJSIntegrator`:

- ✅ **OBJ** (`.obj`) - Wavefront OBJ format with MTL material support
- ✅ **STL** (`.stl`) - Stereolithography format (3D printing)
- ✅ **FBX** (`.fbx`) - Autodesk Filmbox format (animations)
- ✅ **COLLADA** (`.dae`) - COLLAborative Design Activity
- ✅ **PLY** (`.ply`) - Polygon File Format

### Unsupported Formats (18 formats)
These formats are listed in the registry but require community loaders, are not consistently available across Three.js versions, or need conversion:

- ❌ **Alembic** (`.abc`) - Alembic format (used in VFX/animation, no Three.js loader available)
- ❌ **USD** (`.usd`, `.usdc`, `.usda`, `.usdz`) - Universal Scene Description (Pixar format, no Three.js or Cesium loader available)
- ❌ **3DS** (`.3ds`) - Autodesk 3D Studio format (loader not consistently available)
- ❌ **AWD** (`.awd`) - Away3D format (requires community loader)
- ❌ **BVH** (`.bvh`) - Biovision Hierarchy (loader not consistently available)
- ❌ **G-Code** (`.gcode`) - 3D printing instructions (not a 3D model format)
- ❌ **MD2** (`.md2`) - Quake 2 model format (loader not consistently available)
- ❌ **PDB** (`.pdb`) - Protein Data Bank format (loader not consistently available)
- ❌ **PMD** (`.pmd`) - MikuMikuDance format (requires community loader)
- ❌ **PMX** (`.pmx`) - MikuMikuDance extended format (requires community loader)
- ❌ **PRWM** (`.prwm`) - Progressive Web Mesh format (loader not consistently available)
- ❌ **SEA3D** (`.sea`) - SEA3D format (requires community loader)
- ❌ **VRML** (`.wrl`) - Virtual Reality Modeling Language (loader not consistently available)
- ❌ **X3D** (`.x3d`) - Extensible 3D Graphics (loader not consistently available)
- ❌ **IFC** (`.ifc`) - Industry Foundation Classes (BIM) (requires specialized loader)

**Note**: For unsupported formats, please convert to glTF/GLB using tools like Blender or use a supported format.

## Format Detection

The loader automatically detects the format from the file extension:

```typescript
const format = modelLoader.detectFormat('model.obj'); // Returns 'obj'
```

## Loading Models

### Basic Usage

```typescript
const result = await modelLoader.loadModel('model.obj', {
  scale: 1.0,
  rotation: { x: 0, y: 0, z: 0 }
});

if (result.success) {
  // Model loaded successfully
  const model = result.model;
  const boundingBox = result.boundingBox;
  const center = result.center;
} else {
  // Handle error
  console.error(result.error);
}
```

### Format-Specific Features

#### OBJ Files
- Automatically loads MTL material files if available
- Falls back to OBJ without materials if MTL is not found

#### GLTF/GLB Files
- Supports DRACO compression
- Loaded natively by Cesium for optimal performance

#### FBX Files
- Supports animations, skeletons, cameras, and lights
- Full scene graph support

## Integration with Cesium

All Three.js-loaded models are integrated with Cesium using the `CesiumThreeJSIntegrator`:
- Camera synchronization
- ENU coordinate transformation
- Real-time rendering overlay
- Proper positioning on the globe

## Performance Considerations

1. **glTF/GLB**: Recommended for web applications (best performance)
2. **OBJ**: Good for simple models, but larger file sizes
3. **FBX**: Best for animated models, but larger file sizes
4. **STL**: Good for 3D printing models, but no materials

## Recommendations

- **Web applications**: Use glTF/GLB
- **3D printing**: Use STL
- **Animations**: Use FBX or glTF
- **Simple models**: Use OBJ
- **Point clouds**: Use PLY

## Error Handling

The loader provides detailed error messages:

```typescript
const result = await modelLoader.loadModel('unsupported.ifc');
if (!result.success) {
  console.error(result.error);
  // Error: Format ifc is not yet supported. 
  // Supported formats: gltf, glb, obj, stl, fbx, dae, ply, 3ds, bvh, md2, pdb, prwm, wrl, x3d. 
  // Please convert to glTF/GLB or use a supported format.
}
```

## Testing

To verify format support:

```typescript
const supportedFormats = modelLoader.getSupportedFormats();
console.log('Supported formats:', supportedFormats);
// ['gltf', 'glb', 'obj', 'stl', 'fbx', 'dae', 'ply']

const isSupported = modelLoader.isThreeJSFormat('obj'); // true
const isCesium = modelLoader.isCesiumFormat('glb'); // true
```

