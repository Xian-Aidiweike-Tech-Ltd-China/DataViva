# Cesium-Three.js Integration

This document describes how the GIS plugin integrates Cesium and Three.js, following the official Cesium blog approach: [Integrating Cesium with Three.js](https://cesium.com/blog/2017/10/23/integrating-cesium-with-threejs/)

## Overview

The plugin implements a hybrid approach that combines:
- **CesiumJS** for planet-scale rendering, GIS features, and native 3D model support (glTF/GLB)
- **Three.js** for extended 3D model format support and complex geometry rendering

## Integration Architecture

### 1. Render Loop Synchronization

Following the Cesium blog approach, the plugin:
- **Disables Cesium's default render loop** (`useDefaultRenderLoop: false`)
- **Implements a synchronized render loop** that calls both `cesium.viewer.render()` and Three.js rendering
- Ensures both renderers are synchronized in the same animation frame

```typescript
// Disable default render loop
const cesiumOptions = {
  ...options,
  useDefaultRenderLoop: false
};

// Synchronized render loop
const loop = () => {
  viewer.value.render(); // Render Cesium
  // Three.js rendering happens here if needed
  animationFrameId = requestAnimationFrame(loop);
};
```

### 2. Camera Synchronization

The plugin includes `CesiumThreeJSIntegrator` which implements proper camera synchronization:

```typescript
// Clone Cesium camera to Three.js camera using view matrices
three.camera.matrixWorld.set(
  civm[0], civm[4], civm[8], civm[12],
  civm[1], civm[5], civm[9], civm[13],
  civm[2], civm[6], civm[10], civm[14],
  civm[3], civm[7], civm[11], civm[15]
);
```

This ensures Three.js objects appear at the same location as Cesium entities.

### 3. Coordinate Transformation

The integration uses **ENU (East-North-Up)** coordinate transformation for proper object orientation:

```typescript
// Use direction from bottom left to top left as up-vector
const bottomLeft = cartToVec(Cesium.Cartesian3.fromDegrees(minWGS84[0], minWGS84[1]));
const topLeft = cartToVec(Cesium.Cartesian3.fromDegrees(minWGS84[0], maxWGS84[1]));
const latDir = new THREE.Vector3().subVectors(bottomLeft, topLeft).normalize();

// Configure entity position and orientation
mesh.position.copy(center);
mesh.lookAt(centerHigh);
mesh.up.copy(latDir);
```

### 4. Coordinate System Differences

**Three.js**: Z-up coordinate system
**Cesium**: Y-up coordinate system

The plugin handles this by:
- Rotating Three.js models by `Math.PI / 2` around X-axis
- Using proper up-vectors for orientation
- Converting positions between coordinate systems

## Implementation Comparison

### Current Implementation vs. Blog Approach

| Feature | Cesium Blog Approach | Plugin Implementation | Status |
|---------|---------------------|----------------------|--------|
| Disable default render loop | ✅ | ✅ | ✅ Implemented |
| Synchronized render loop | ✅ | ✅ | ✅ Implemented |
| Camera matrix cloning | ✅ | ✅ | ✅ Implemented (CesiumThreeJSIntegrator) |
| ENU coordinate transformation | ✅ | ✅ | ✅ Implemented (CesiumThreeJSIntegrator) |
| Three.js renderer with alpha | ✅ | ✅ | ✅ Implemented |
| Pointer events handling | ✅ | ⚠️ | ⚠️ Partial (billboard approach) |
| Proper 3D model positioning | ✅ | ⚠️ | ⚠️ Simplified (billboard fallback) |

### Advantages of Current Implementation

1. **Hybrid Model Loading**: Automatically routes models to appropriate loader (Cesium for glTF/GLB, Three.js for others)
2. **Fallback Strategy**: Uses billboard approach for complex models when full 3D conversion isn't feasible
3. **Geometry Renderer**: Separate renderer for geometric shapes (circles, ellipses, etc.)
4. **Material Support**: Full support for Cesium material types through Three.js conversion
5. **Configuration-Based**: Configurable via JSON schema without code changes

### Areas for Enhancement

1. **Full 3D Model Integration**: Currently uses billboard approach for Three.js models - could be enhanced with proper geometry conversion
2. **Real-time Three.js Scene**: Currently Three.js objects are converted to Cesium entities - could add real-time Three.js scene layer
3. **Advanced Coordinate Transformation**: Could implement more sophisticated ENU/NED transformations for better accuracy

## Usage

### Basic Integration

```typescript
import { CesiumThreeJSIntegrator } from './utils/CesiumThreeJSIntegrator';

const integrator = new CesiumThreeJSIntegrator(cesium, {
  cesiumContainer: cesiumContainerElement,
  syncCamera: true,
  useDefaultRenderLoop: false
});

await integrator.initialize();

// Add Three.js object with geographic bounds
const threeObject = {
  mesh: threeJSMesh,
  minWGS84: [115.23, 39.55],
  maxWGS84: [116.23, 41.55],
  center: [115.73, 40.55, 0]
};

integrator.addThreeJSObject(threeObject);
```

### Model Loading

```typescript
// Models are automatically routed to appropriate loader
const modelResult = await modelLoader.loadModel(url, {
  scale: 1.0,
  position: { x: 0, y: 0, z: 0 }
});

// For Three.js models, convert to Cesium entity
if (!modelLoader.isCesiumFormat(modelResult.format)) {
  const entity = modelLoader.createCesiumPrimitiveFromThreeJS(
    modelResult.model,
    cesium,
    { longitude: 108.94, latitude: 34.26, height: 0 }
  );
}
```

## References

- [Cesium Blog: Integrating Cesium with Three.js](https://cesium.com/blog/2017/10/23/integrating-cesium-with-threejs/)
- [Cesium Sandcastle Examples](https://sandcastle.cesium.com/)
- [Three.js Documentation](https://threejs.org/docs/)

