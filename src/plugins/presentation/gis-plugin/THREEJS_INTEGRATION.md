# Three.js Integration with Cesium

## Overview

This implementation provides real-time rendering of 3D models in formats that Cesium doesn't natively support (OBJ, STL, FBX, etc.) using Three.js with proper camera synchronization. It supports **multiple independent 3D scenes** at different geographic locations, each with its own lighting, fog, and effects configuration.

## Implementation Details

### Architecture

The integration uses the `CesiumThreeJSIntegrator` class which:

1. **Creates multiple Three.js scenes** overlaid on the Cesium canvas
2. **Synchronizes cameras** between Cesium and Three.js every frame
3. **Positions models** using proper ENU (East-North-Up) coordinate transformation
4. **Renders in real-time** with the Cesium scene
5. **Manages independent scenes** with custom lighting, fog, and effects

### Key Components

#### 1. CesiumThreeJSIntegrator (`src/utils/CesiumThreeJSIntegrator.ts`)

Main integration class that manages:
- Multiple Three.js scenes (default scene + custom scenes)
- Three.js camera and renderer
- Camera synchronization loop
- Model positioning and orientation
- Canvas overlay setup
- Scene management (create, update, remove scenes)
- Per-scene lighting and fog configuration

#### 2. Coordinate Transformation

Following the approach from [Cesium Blog](https://cesium.com/blog/2017/10/23/integrating-cesium-with-threejs/):

**Step 1: Convert Cartographic to World Coordinates**
```typescript
const modelWorldPosition = Cesium.Cartesian3.fromDegrees(
  longitude, latitude, height
);
```

**Step 2: Create ENU Reference Frame**
```typescript
const enuFrame = Cesium.Transforms.eastNorthUpToFixedFrame(modelWorldPosition);
```

**Step 3: Position Model**
- Extract position from world coordinates
- Apply ENU orientation matrix
- Transform local model coordinates to geocentric space

#### 3. Camera Synchronization

Every frame, the Three.js camera is synchronized with Cesium's camera:

```typescript
// Get Cesium's view matrix
const cvm = viewer.camera.viewMatrix;

// Apply to Three.js camera (transpose for row-major)
threeCamera.matrixWorld.set(
  cvm[0], cvm[4], cvm[8], cvm[12],
  cvm[1], cvm[5], cvm[9], cvm[13],
  cvm[2], cvm[6], cvm[10], cvm[14],
  cvm[3], cvm[7], cvm[11], cvm[15]
);

// Invert to get view-to-world transformation
threeCamera.matrixWorldInverse.copy(threeCamera.matrixWorld).invert();
```

### Usage

#### Configuration

Enable real-time Three.js rendering in the plugin configuration:

```json
{
  "modelLoader": {
    "useHybrid": true,
    "useRealTimeRendering": true,  // Enable real-time Three.js rendering
    "threejsOptions": {
      "castShadow": true,
      "receiveShadow": true
    }
  }
}
```

#### Model Loading

Models are automatically loaded and rendered using Three.js if:
- Format is not natively supported by Cesium (OBJ, STL, FBX, etc.)
- `useRealTimeRendering` is enabled (default: true)

#### Model Configuration

```json
{
  "id": "antenna-model",
  "type": "model",
  "position": {
    "longitude": 108.756738,
    "latitude": 34.451537,
    "height": 0
  },
  "modelUrl": "/models/antenna/antenna_simple.obj",
  "scale": 0.1,
  "rotation": {
    "x": 0,
    "y": 0,
    "z": 0
  }
}
```

#### Multiple 3D Scenes

You can create multiple independent 3D scenes at different geographic locations, each with its own lighting and effects:

```typescript
// Create a scene with custom lighting
const sceneId = threeJSIntegrator.createScene({
  id: 'beijing-scene',
  position: { longitude: 116.4074, latitude: 39.9042, height: 0 },
  lighting: {
    ambientLight: { color: 0xffffff, intensity: 0.6 },
    directionalLights: [{
      color: 0xffffff,
      intensity: 0.8,
      position: { x: 1, y: 1, z: 1 }
    }],
    pointLights: [{
      color: 0xffaa00,
      intensity: 1.0,
      position: { x: 0, y: 10, z: 0 },
      distance: 100
    }]
  },
  fog: {
    type: 'linear',
    color: 0xcccccc,
    near: 50,
    far: 500
  }
});

// Add models to the scene
threeJSIntegrator.addModel('building-1', {
  model: buildingModel,
  position: { longitude: 116.4074, latitude: 39.9042, height: 0 },
  sceneId: 'beijing-scene' // Assign to specific scene
});

// Create another scene with different lighting
threeJSIntegrator.createScene({
  id: 'shanghai-scene',
  position: { longitude: 121.4737, latitude: 31.2304, height: 0 },
  lighting: {
    ambientLight: { color: 0xffffff, intensity: 0.4 },
    spotLights: [{
      color: 0xffffff,
      intensity: 1.5,
      position: { x: 0, y: 20, z: 0 },
      target: { x: 0, y: 0, z: 0 },
      angle: Math.PI / 4,
      penumbra: 0.2
    }]
  },
  fog: {
    type: 'exponential',
    color: 0xffffff,
    density: 0.0005
  }
});
```

#### Scene Management

```typescript
// Get all scene IDs
const sceneIds = threeJSIntegrator.getSceneIds();

// Get a specific scene
const scene = threeJSIntegrator.getSceneById('beijing-scene');

// Update scene configuration
threeJSIntegrator.updateScene('beijing-scene', {
  visible: false, // Hide the scene
  fog: {
    type: 'exponential',
    density: 0.001
  }
});

// Remove a scene (removes all models in it)
threeJSIntegrator.removeScene('beijing-scene');
```

### Features

✅ **Real-time Rendering**: Models render in real-time with camera synchronization  
✅ **Proper Positioning**: Uses ENU transformation for accurate geospatial positioning  
✅ **Camera Sync**: Three.js camera synchronized with Cesium camera every frame  
✅ **Canvas Overlay**: Three.js canvas overlaid on Cesium with proper z-index  
✅ **Performance**: Efficient rendering with proper cleanup  
✅ **Fallback**: Falls back to billboard approach if real-time rendering fails  
✅ **Multiple Scenes**: Create independent 3D scenes at different geographic locations  
✅ **Custom Lighting**: Per-scene ambient, directional, point, and spot lights  
✅ **Fog Effects**: Linear, exponential, and exponential-squared fog per scene  
✅ **Scene Management**: Create, update, and remove scenes dynamically  

### Technical Details

#### Coordinate System Mapping

- **Three.js**: X=East, Y=Up, Z=North (right-handed)
- **ENU**: X=East, Y=North, Z=Up (right-handed)
- **Mapping**: `(x, y, z)` → `(x, z, y)`

#### Canvas Setup

The Three.js canvas is:
- Absolutely positioned over the Cesium canvas
- Set to `pointer-events: none` so Cesium handles interactions
- Synchronized in size with the container
- Rendered with transparent background

#### Performance Considerations

- Camera synchronization happens every frame
- Models are properly disposed when removed
- Render loop is automatically managed
- Canvas resize is handled efficiently

### References

- [Cesium Blog: Integrating Cesium with Three.js](https://cesium.com/blog/2017/10/23/integrating-cesium-with-threejs/)
- [Yuanbao Discussion on Coordinate Transformation](https://yuanbao.tencent.com/bot/app/share/chat/QtFahkDsN5gF)

### Implementation Status

✅ **ENU Coordinate Transformation** - Implemented  
✅ **Camera Synchronization** - Implemented  
✅ **Real-time Rendering** - Implemented  
✅ **Canvas Overlay** - Implemented  
✅ **Model Positioning** - Implemented  
✅ **Cleanup and Disposal** - Implemented  
✅ **Multiple Scenes Support** - Implemented  
✅ **Per-Scene Lighting** - Implemented  
✅ **Per-Scene Fog Effects** - Implemented  
✅ **Scene Management API** - Implemented  

---

*Implementation completed following best practices from Cesium documentation and community resources.*

