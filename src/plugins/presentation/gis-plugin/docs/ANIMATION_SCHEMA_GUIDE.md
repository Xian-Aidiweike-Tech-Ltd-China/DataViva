# Animation Schema Guide

## Overview

The GIS plugin schema now supports comprehensive animation settings for both Cesium and Three.js models. This guide explains all available animation configuration options.

## Animation Types

### 1. Cesium Clock-Based Animations

Clock-based animations use the Cesium timeline to control time-varying properties, entity availability, and synchronized animations.

**Configuration:**
```json
{
  "clock": {
    "startTime": "2024-01-01T00:00:00Z",
    "stopTime": "2024-12-31T23:59:59Z",
    "currentTime": "2024-06-15T12:00:00Z",
    "clockRange": "LOOP_STOP",
    "clockStep": "SYSTEM_CLOCK_MULTIPLIER",
    "multiplier": 1.0,
    "shouldAnimate": true
  }
}
```

**Properties:**
- `startTime` (ISO 8601): Timeline start time
- `stopTime` (ISO 8601): Timeline end time
- `currentTime` (ISO 8601): Initial time position
- `clockRange`: `LOOP_STOP` | `CLAMPED` | `UNBOUNDED`
- `clockStep`: `SYSTEM_CLOCK_MULTIPLIER` | `TICK_DEPENDENT`
- `multiplier` (number): Time speed (1.0 = real-time, 2.0 = 2x, 0 = paused)
- `shouldAnimate` (boolean): Auto-animate clock

### 2. Cesium Manual Animations

Manually controlled animations run independently of the Cesium clock, allowing precise control via start/stop/seek operations.

**Configuration:**
```json
{
  "entities": [{
    "id": "animated-model",
    "type": "model",
    "modelUrl": "/models/animated.glb",
    "manualAnimation": {
      "enabled": true,
      "animationName": "WalkCycle",
      "loop": "REPEAT",
      "speedup": 1.0,
      "reverse": false,
      "autoStart": true,
      "updateInterval": 16
    }
  }]
}
```

**Properties:**
- `enabled` (boolean): Enable manual control
- `animationName` (string, optional): Specific animation to control (all if omitted)
- `loop`: `NONE` | `REPEAT` | `MIRRORED_REPEAT`
- `speedup` (number): Playback speed multiplier
- `reverse` (boolean): Play in reverse
- `autoStart` (boolean): Auto-start on load
- `updateInterval` (number, ms): Update frequency (default: 16ms = ~60fps)

### 3. Three.js Animations

Comprehensive animation settings for models loaded via Three.js (FBX, DAE, 3DS, etc.).

**Configuration:**
```json
{
  "entities": [{
    "id": "threejs-model",
    "type": "model",
    "modelUrl": "/models/animated.fbx",
    "modelTypeSettings": {
      "animation": {
        "enabled": true,
        "loop": true,
        "speed": 1.0,
        "startTime": 0,
        "clipIndex": 0,
        "clipName": "Animation1",
        "timeScale": 1.0
      },
      "animations": {
        "enabled": true,
        "loadAll": true,
        "selectedAnimation": "WalkCycle",
        "clipIndex": 0,
        "clipName": "RunCycle",
        "loop": true,
        "speed": 1.5,
        "timeScale": 1.5,
        "startTime": 0,
        "startFrame": 0,
        "endFrame": 100,
        "interpolation": "linear",
        "autoPlay": true,
        "blendMode": "normal",
        "weight": 1.0
      }
    }
  }]
}
```

**Base Animation Properties** (in `modelTypeSettings.animation`):
- `enabled` (boolean): Enable animations
- `loop` (boolean): Loop animations
- `speed` (number): Playback speed multiplier
- `startTime` (number): Start time offset in seconds
- `clipIndex` (number): Animation clip index (0-based)
- `clipName` (string): Animation clip name (overrides clipIndex)
- `timeScale` (number): Time scale (same as speed)

**Advanced Animation Properties** (in `modelTypeSettings.animations`):
- `enabled` (boolean): Enable animations
- `loadAll` (boolean): Load all animations
- `selectedAnimation` (string): Specific animation to load
- `clipIndex` (number): Clip index to play
- `clipName` (string): Clip name to play
- `loop` (boolean): Loop mode
- `speed` (number): Playback speed
- `timeScale` (number): Time scale
- `startTime` (number): Start time offset
- `startFrame` (number): Start frame (for frame-based animations)
- `endFrame` (number): End frame (for frame-based animations)
- `interpolation`: `linear` | `smooth` | `step`
- `autoPlay` (boolean): Auto-play on load
- `blendMode`: `normal` | `additive` | `multiply`
- `weight` (number, 0-1): Animation weight for blending

### 4. Path Animations

Animate entities along a path over time.

**Configuration:**
```json
{
  "entities": [{
    "id": "moving-entity",
    "type": "model",
    "path": {
      "enabled": true,
      "positions": [
        { "longitude": 108.94, "latitude": 34.26, "height": 0 },
        { "longitude": 108.95, "latitude": 34.27, "height": 100 }
      ],
      "times": [
        "2024-01-01T00:00:00Z",
        "2024-01-01T01:00:00Z"
      ],
      "showPath": true,
      "pathStyle": {
        "width": 2,
        "color": "#ffff00",
        "resolution": 120
      },
      "velocityOrientation": true
    }
  }]
}
```

### 5. Time-Varying Properties

Properties that change over time (position, rotation, scale, material).

**Configuration:**
```json
{
  "entities": [{
    "id": "time-varying-entity",
    "sampledPosition": {
      "type": "sampled",
      "samples": [
        {
          "time": "2024-01-01T00:00:00Z",
          "longitude": 108.94,
          "latitude": 34.26,
          "height": 0
        }
      ],
      "interpolationAlgorithm": "LINEAR"
    },
    "timeVaryingMaterial": {
      "type": "sampled",
      "property": "color",
      "samples": [
        {
          "time": "2024-01-01T00:00:00Z",
          "value": "#ff0000"
        }
      ]
    }
  }]
}
```

### 6. Entity Availability

Time-based visibility control.

**Configuration:**
```json
{
  "entities": [{
    "id": "time-visible-entity",
    "availability": {
      "start": "2024-01-01T00:00:00Z",
      "stop": "2024-12-31T23:59:59Z"
    }
  }]
}
```

## Model Format Support

### Cesium Native Formats (GLTF/GLB)
- Use `manualAnimation` for manual control
- Use `clock` for time-based animations
- Animations are controlled via Cesium's ModelAnimationCollection

### Three.js Formats (FBX, DAE, 3DS, etc.)
- Use `modelTypeSettings.animation` for basic settings
- Use `modelTypeSettings.animations` for advanced settings
- Supports all Three.js AnimationMixer features

## Complete Example

```json
{
  "config": {
    "clock": {
      "startTime": "2024-01-01T00:00:00Z",
      "stopTime": "2024-12-31T23:59:59Z",
      "multiplier": 1.0,
      "shouldAnimate": true
    },
    "entities": [
      {
        "id": "cesium-animated",
        "type": "model",
        "modelUrl": "/models/cesium-model.glb",
        "manualAnimation": {
          "enabled": true,
          "loop": "REPEAT",
          "autoStart": true
        }
      },
      {
        "id": "threejs-animated",
        "type": "model",
        "modelUrl": "/models/threejs-model.fbx",
        "modelTypeSettings": {
          "animations": {
            "enabled": true,
            "loadAll": true,
            "clipName": "WalkCycle",
            "loop": true,
            "speed": 1.5,
            "autoPlay": true
          }
        }
      },
      {
        "id": "path-animated",
        "type": "model",
        "path": {
          "enabled": true,
          "positions": [...],
          "times": [...]
        }
      }
    ]
  }
}
```

## Best Practices

1. **Use manual animations** when you need precise control independent of the timeline
2. **Use clock-based animations** for synchronized, time-based animations
3. **Use Three.js animations** for complex animation blending and advanced features
4. **Combine animation types** - manual animations can run even when clock is paused
5. **Optimize update intervals** - lower values = smoother but more CPU intensive

## API Control

All animations can be controlled programmatically:

```typescript
// Cesium manual animations
import { CesiumManualAnimationUtils } from '@/plugins/presentation/gis-plugin/src/utils';

const controller = CesiumManualAnimationUtils.getAnimationController('model-id', 'Animation1');
controller?.start();
controller?.pause();
controller?.seek(2.5);
controller?.setSpeed(2.0);
```

