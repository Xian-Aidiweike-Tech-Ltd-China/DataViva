# Cesium.js Animation Support in GIS Plugin

## Overview

The `gis-plugin` provides **partial support** for Cesium.js animations via JSON configuration in `demo-dashboard.json`. Some animation features are fully supported, while others require programmatic implementation or schema extensions.

## ✅ Currently Supported Animations (via JSON)

### 1. **Clock Configuration** ✅
Configure the Cesium clock for time-based animations:

```json
{
  "plugins": [{
    "pluginId": "gis-plugin",
    "id": "gis-map",
    "config": {
      "clock": {
        "startTime": "2024-01-01T00:00:00Z",
        "stopTime": "2024-01-02T00:00:00Z",
        "currentTime": "2024-01-01T12:00:00Z",
        "clockRange": "LOOP_STOP",
        "clockStep": "SYSTEM_CLOCK_MULTIPLIER",
        "multiplier": 1.0,
        "shouldAnimate": true
      }
    }
  }]
}
```

**Supported Properties:**
- `startTime` - Animation start time (ISO 8601 string)
- `stopTime` - Animation end time (ISO 8601 string)
- `currentTime` - Current time position
- `clockRange` - `LOOP_STOP`, `CLAMPED`, `UNBOUNDED`
- `clockStep` - `SYSTEM_CLOCK_MULTIPLIER`, `TICK_DEPENDENT`
- `multiplier` - Time speed multiplier (1.0 = real-time)
- `shouldAnimate` - Enable/disable animation

### 2. **Entity Availability (Time-Based Visibility)** ✅
Control when entities are visible based on time intervals:

```json
{
  "entities": [{
    "id": "animated-entity",
    "type": "model",
    "position": { "longitude": 108.94234, "latitude": 34.26101, "height": 0 },
    "availability": {
      "start": "2024-01-01T00:00:00Z",
      "stop": "2024-01-01T23:59:59Z"
    },
    "modelUrl": "path/to/model.glb"
  }]
}
```

**Supported Properties:**
- `start` - Entity becomes visible at this time
- `stop` - Entity becomes hidden at this time

### 3. **Model Animations** ✅
Control built-in animations for 3D models (glTF, FBX, etc.):

```json
{
  "entities": [{
    "id": "animated-model",
    "type": "model",
    "position": { "longitude": 108.94234, "latitude": 34.26101, "height": 0 },
    "modelUrl": "path/to/animated-model.glb",
    "modelTypeSettings": {
      "animation": {
        "enabled": true,
        "loop": true,
        "speed": 1.0,
        "startTime": 0
      }
    }
  }]
}
```

**Supported Properties:**
- `enabled` - Enable/disable model animations
- `loop` - Loop animations
- `speed` - Animation playback speed (1.0 = normal)
- `startTime` - Start time offset in seconds

**Supported Formats:**
- glTF/GLB (built-in animations)
- FBX (skeleton animations)
- COLLADA (DAE)
- 3DS
- AWD
- BVH (motion capture)
- MD2 (Quake 2)
- PMD/PMX (MikuMikuDance)

### 4. **Three.js Scene Animations** ✅
Animate Three.js objects in custom scenes:

```json
{
  "threejsScenes": [{
    "id": "animated-scene",
    "position": { "longitude": 108.94234, "latitude": 34.26101, "height": 0 },
    "objects": [{
      "type": "mesh",
      "geometry": { "type": "box", "width": 10, "height": 10, "depth": 10 },
      "animation": {
        "type": "rotation",
        "axis": "y",
        "speed": 1.0,
        "enabled": true
      }
    }]
  }]
}
```

**Supported Animation Types:**
- `rotation` - Rotate around axis (x, y, z)
- `position` - Animate position
- `scale` - Animate scale
- `custom` - Custom keyframe animations

## ⚠️ Partially Supported (Utilities Exist, Not in JSON Schema)

The following animation features have **utility functions** implemented but are **NOT yet exposed in the JSON schema**:

### 1. **Sampled Properties** ⚠️
Time-varying positions, rotations, scales, and colors:

**Utility Available:** `CesiumTimeUtils.createSampledProperty()`
**JSON Schema:** ❌ Not yet supported

**Would Enable:**
- Animated entity positions along a path
- Time-varying rotations
- Animated scales
- Color transitions over time

### 2. **Path Animations** ⚠️
Animate entities along a predefined path:

**Utility Available:** `CesiumTimeUtils.createPath()`
**JSON Schema:** ❌ Not yet supported

**Would Enable:**
- Aircraft flight paths
- Vehicle routes
- Moving objects with trails

### 3. **Velocity Vectors** ⚠️
Show velocity vectors for moving entities:

**Utility Available:** `CesiumTimeUtils.createVelocityVectorProperty()`
**JSON Schema:** ❌ Not yet supported

**Would Enable:**
- Velocity visualization
- Direction indicators
- Speed arrows

### 4. **Velocity Orientation** ⚠️
Orient entities based on movement direction:

**Utility Available:** `CesiumTimeUtils.createVelocityOrientationProperty()`
**JSON Schema:** ❌ Not yet supported

**Would Enable:**
- Aircraft/vehicles facing direction of travel
- Dynamic orientation updates

### 5. **Time-Varying Materials** ⚠️
Animate material properties over time:

**Utility Available:** `CesiumTimeUtils.createTimeVaryingMaterial()`
**JSON Schema:** ❌ Not yet supported

**Would Enable:**
- Color transitions
- Opacity animations
- Material property changes

### 6. **Interval Materials** ⚠️
Change materials at specific time intervals:

**Utility Available:** `CesiumTimeUtils.createIntervalMaterial()`
**JSON Schema:** ❌ Not yet supported

**Would Enable:**
- Material changes at specific times
- State-based material switching

## 🔧 How to Use Advanced Animations (Programmatic)

If you need advanced animations that aren't in the JSON schema, you can use the utilities programmatically:

```typescript
import { CesiumTimeUtils } from '@plugins/presentation/gis-plugin/src/utils/CesiumTimeUtils';
import * as Cesium from 'cesium';

// Create a sampled position property
const positionProperty = CesiumTimeUtils.createSampledProperty('position');

// Add time samples
positionProperty.addSample(
  Cesium.JulianDate.fromIso8601('2024-01-01T00:00:00Z'),
  Cesium.Cartesian3.fromDegrees(108.94234, 34.26101, 0)
);

positionProperty.addSample(
  Cesium.JulianDate.fromIso8601('2024-01-01T01:00:00Z'),
  Cesium.Cartesian3.fromDegrees(109.04234, 34.36101, 1000)
);

// Create entity with animated position
const entity = new Cesium.Entity({
  position: positionProperty,
  model: {
    uri: 'path/to/model.glb'
  }
});

viewer.entities.add(entity);
```

## 📋 Summary

| Feature | JSON Support | Utility Support | Status |
|---------|-------------|-----------------|--------|
| Clock Configuration | ✅ | ✅ | Fully Supported |
| Entity Availability | ✅ | ✅ | Fully Supported |
| Model Animations | ✅ | ✅ | Fully Supported |
| Three.js Animations | ✅ | ✅ | Fully Supported |
| Sampled Properties | ❌ | ✅ | Utility Only |
| Path Animations | ❌ | ✅ | Utility Only |
| Velocity Vectors | ❌ | ✅ | Utility Only |
| Velocity Orientation | ❌ | ✅ | Utility Only |
| Time-Varying Materials | ❌ | ✅ | Utility Only |
| Interval Materials | ❌ | ✅ | Utility Only |

## 🚀 Recommendations

1. **For Basic Animations:** Use the supported JSON features (clock, availability, model animations)
2. **For Advanced Animations:** Use the utility functions programmatically or extend the JSON schema
3. **For Path Animations:** Consider using CZML format, which supports time-varying properties natively

## 📚 Related Documentation

- `CESIUM_FEATURES.md` - Complete feature list
- `COMPLETE_FEATURES_LIST.md` - Detailed feature documentation
- `src/utils/CesiumTimeUtils.ts` - Time utility implementation
- `src/utils/CesiumEntityEnhancementUtils.ts` - Entity enhancement utilities


