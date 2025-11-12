# Additive Animation Blending Support

## Overview

The `gis-plugin` now fully supports **additive animation blending** and **crossfading** for Three.js skeletal animations, matching the capabilities demonstrated in the [Three.js additive animation example](https://github.com/mrdoob/three.js/blob/master/examples/webgl_animation_skinning_additive_blending.html).

## ✅ Fully Supported Features

### 1. **Additive Blending**
Clips can be marked as additive, allowing them to blend on top of base animations:

```json
{
  "animation": {
    "clips": [
      {
        "name": "idle",
        "blendMode": "NormalBlendMode",
        "weight": 1.0
      },
      {
        "name": "sneak_pose",
        "blendMode": "AdditiveBlendMode",
        "weight": 0.0
      }
    ]
  }
}
```

**Alternative syntax:**
```json
{
  "name": "sneak_pose",
  "additive": true,
  "weight": 0.0
}
```

### 2. **Crossfading**
Smooth transitions between animations:

```json
{
  "animation": {
    "clips": [
      { "name": "idle" },
      { "name": "walk" },
      { "name": "run" }
    ],
    "crossFade": {
      "from": "idle",
      "to": "walk",
      "duration": 0.35,
      "warp": true
    }
  }
}
```

### 3. **Fade In/Out**
Individual clips can fade in or out:

```json
{
  "animation": {
    "clips": [
      {
        "name": "sad_pose",
        "additive": true,
        "weight": 0.0,
        "fadeIn": {
          "duration": 0.5
        }
      }
    ]
  }
}
```

### 4. **Runtime Control API**
Control animations programmatically at runtime:

```typescript
import {
  setAnimationWeight,
  crossFadeAnimation,
  fadeInAnimation,
  fadeOutAnimation,
  setAnimationTimeScale,
  setMixerTimeScale,
  getAnimationClipNames
} from '@plugins/presentation/gis-plugin/utils/threejs';

// Get the Three.js object (from CesiumThreeJSIntegrator)
const object = integrator.getModel('model-id');

// Set weight of an additive animation
setAnimationWeight(object, 'sneak_pose', 0.5);

// Crossfade between animations
crossFadeAnimation(object, 'idle', 'walk', 0.35, true);

// Fade in/out
fadeInAnimation(object, 'sad_pose', 0.5);
fadeOutAnimation(object, 'sad_pose', 0.5);

// Control time scale
setAnimationTimeScale(object, 'walk', 1.5); // 1.5x speed
setMixerTimeScale(object, 0.5); // Slow down all animations

// Get available clip names
const clipNames = getAnimationClipNames(object);
```

## Example: Replicating the Three.js Example

The following JSON configuration replicates the behavior of the [Three.js additive animation example](https://github.com/mrdoob/three.js/blob/master/examples/webgl_animation_skinning_additive_blending.html):

```json
{
  "threejsScenes": [{
    "id": "animated-character",
    "position": { "longitude": 108.94234, "latitude": 34.26101, "height": 0 },
    "objects": [{
      "type": "mesh",
      "geometry": {
        "type": "gltf",
        "url": "models/gltf/Xbot.glb"
      },
      "animation": {
        "clips": [
          {
            "name": "idle",
            "blendMode": "NormalBlendMode",
            "weight": 1.0,
            "loop": true
          },
          {
            "name": "walk",
            "blendMode": "NormalBlendMode",
            "weight": 0.0,
            "loop": true
          },
          {
            "name": "run",
            "blendMode": "NormalBlendMode",
            "weight": 0.0,
            "loop": true
          },
          {
            "name": "sneak_pose",
            "blendMode": "AdditiveBlendMode",
            "weight": 0.0,
            "loop": true
          },
          {
            "name": "sad_pose",
            "blendMode": "AdditiveBlendMode",
            "weight": 0.0,
            "loop": true
          },
          {
            "name": "agree",
            "blendMode": "AdditiveBlendMode",
            "weight": 0.0,
            "loop": true
          },
          {
            "name": "headShake",
            "blendMode": "AdditiveBlendMode",
            "weight": 0.0,
            "loop": true
          }
        ],
        "timeScale": 1.0
      }
    }]
  }]
}
```

## Implementation Details

### Additive Blending
- Uses `THREE.AnimationUtils.makeClipAdditive()` when `blendMode: "AdditiveBlendMode"` or `additive: true`
- Additive clips default to `weight: 0`
- Base clips default to `weight: 1`

### Crossfading
- Uses `action.crossFadeTo(endAction, duration, warp)`
- Supports time warping (synchronizes animation speeds)
- Can be configured in JSON or called at runtime

### Weight Management
- Initial weights set during animation setup
- Runtime weight changes via `setAnimationWeight()`
- Effective weights automatically updated by AnimationMixer

### Time Scale
- Per-clip time scale: `clipData.timeScale`
- Global mixer time scale: `animationConfig.timeScale`
- Runtime control via `setAnimationTimeScale()` and `setMixerTimeScale()`

## Comparison with Three.js Example

| Feature | Three.js Example | gis-plugin |
|---------|------------------|------------|
| GLTF Model Loading | ✅ GLTFLoader | ✅ HybridModelLoader |
| Skeletal Animation | ✅ Automatic | ✅ Automatic (via GLTF) |
| AnimationMixer | ✅ Manual | ✅ Automatic |
| Base Actions | ✅ Manual setup | ✅ JSON config |
| Additive Actions | ✅ `makeClipAdditive()` | ✅ `blendMode: "AdditiveBlendMode"` |
| Crossfading | ✅ `crossFadeTo()` | ✅ JSON + Runtime API |
| Weight Control | ✅ Manual | ✅ JSON + Runtime API |
| Time Scale | ✅ Manual | ✅ JSON + Runtime API |

## Status: ✅ **Fully Supported**

The `gis-plugin` can now replicate the Three.js additive animation blending example using JSON configuration in `demo-dashboard.json`.

