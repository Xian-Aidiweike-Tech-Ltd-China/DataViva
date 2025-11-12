# GLTF Keyframe Animation Support

## Overview

The `gis-plugin` now fully supports **automatic GLTF keyframe animation extraction and playback**, matching the capabilities demonstrated in the [Three.js keyframes animation example](https://github.com/mrdoob/three.js/blob/master/examples/webgl_animation_keyframes.html).

## ✅ Fully Supported Features

### 1. **Automatic Animation Extraction**
When loading GLTF/GLB models, animations are automatically extracted from `gltf.animations`:

```json
{
  "entities": [{
    "id": "littlest-tokyo",
    "type": "model",
    "position": { "longitude": 108.94234, "latitude": 34.26101, "height": 0 },
    "modelUrl": "models/gltf/LittlestTokyo.glb",
    "modelTypeSettings": {
      "animation": {
        "enabled": true,
        "loop": true,
        "speed": 1.0
      }
    }
  }]
}
```

### 2. **Automatic Animation Playback**
- Animations are automatically played when `animation.enabled: true` (default)
- First animation (`gltf.animations[0]`) is played by default
- AnimationMixer is automatically created and tracked
- Animations update every frame in the render loop

### 3. **Animation Configuration**
Control animation behavior via `modelTypeSettings.animation`:

```json
{
  "modelTypeSettings": {
    "animation": {
      "enabled": true,      // Enable/disable animations (default: true)
      "loop": true,         // Loop animations (default: true)
      "speed": 1.0,         // Animation speed multiplier (default: 1.0)
      "startTime": 0        // Start time offset in seconds (default: 0)
    }
  }
}
```

### 4. **Multiple Animations Support**
Models with multiple animations are supported. The first animation is played by default, but you can control which animation to play via the `clipIndex` parameter (future enhancement).

## Implementation Details

### Animation Extraction Flow

1. **Model Loading** (`HybridModelLoader.loadWithLoader()`):
   - GLTFLoader returns `{ scene: THREE.Scene, animations: AnimationClip[] }`
   - Animations are extracted from `result.animations`
   - Stored in `ModelLoadResult.animations`

2. **Model Addition** (`CesiumThreeJSIntegrator.addModel()`):
   - Receives `animations` array from `ModelLoadResult`
   - Creates `THREE.AnimationMixer` for the model
   - Creates `THREE.AnimationAction` from the first clip
   - Configures loop, timeScale, and plays the animation
   - Tracks mixer in `animationMixers` Set

3. **Animation Updates** (`CesiumThreeJSIntegrator.render()`):
   - Calculates `deltaTime` using `performance.now()`
   - Updates all animation mixers: `mixer.update(deltaTime)`
   - Runs every frame in the render loop

### Code Flow

```typescript
// 1. Load model (HybridModelLoader)
const modelResult = await modelLoader.loadModel(url);
// modelResult.animations contains extracted AnimationClip[]

// 2. Add model with animations (CesiumThreeJSIntegrator)
threeJSIntegrator.addModel(id, {
  model: modelResult.model,
  animations: modelResult.animations,  // ← Pass animations
  animationConfig: {
    enabled: true,
    loop: true,
    timeScale: 1.0,
    clipIndex: 0  // Play first animation
  }
});

// 3. Animation updates automatically in render loop
// mixer.update(deltaTime) is called every frame
```

## Comparison with Three.js Example

| Feature | Three.js Example | gis-plugin |
|---------|------------------|------------|
| GLTF Loading | ✅ GLTFLoader | ✅ HybridModelLoader |
| Animation Extraction | ✅ Manual `gltf.animations[0]` | ✅ Automatic from `result.animations` |
| AnimationMixer | ✅ Manual creation | ✅ Automatic creation |
| Animation Playback | ✅ Manual `action.play()` | ✅ Automatic when enabled |
| Animation Updates | ✅ Manual `mixer.update(delta)` | ✅ Automatic in render loop |
| Loop Control | ✅ Manual `action.setLoop()` | ✅ Via `animation.loop` config |
| Time Scale | ✅ Manual `action.timeScale` | ✅ Via `animation.speed` config |

## Example: Replicating the Three.js Example

The following JSON configuration replicates the behavior of the [Three.js keyframes animation example](https://github.com/mrdoob/three.js/blob/master/examples/webgl_animation_keyframes.html):

```json
{
  "entities": [{
    "id": "littlest-tokyo",
    "type": "model",
    "position": { "longitude": 139.6917, "latitude": 35.6895, "height": 0 },
    "modelUrl": "models/gltf/LittlestTokyo.glb",
    "scale": 0.01,
    "modelTypeSettings": {
      "animation": {
        "enabled": true,
        "loop": true,
        "speed": 1.0
      }
    }
  }]
}
```

**What happens:**
1. Model loads via `HybridModelLoader`
2. Animations are automatically extracted from `gltf.animations`
3. First animation (`gltf.animations[0]`) is automatically played
4. Animation loops continuously
5. Animation updates every frame in the render loop

## Status: ✅ **Fully Supported**

The `gis-plugin` can now replicate the Three.js keyframes animation example using JSON configuration in `demo-dashboard.json`. Animations are automatically extracted, set up, and played without any manual code.

