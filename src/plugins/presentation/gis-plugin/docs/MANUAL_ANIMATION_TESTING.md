# Manual Animation Feature Testing Guide

## Overview

The manually controlled animation feature allows you to control Cesium model animations independently of the Cesium clock/timeline. This is useful when you want precise control over animation playback, such as:

- Starting/stopping animations on user interaction
- Controlling animation speed independently
- Seeking to specific animation frames
- Running animations when the Cesium clock is paused

## Test Files Created

1. **Example Configuration**: `examples/manual-animation-example.json`
2. **Unit Tests**: `tests/manual-animation.test.ts`
3. **Integration**: Integrated into `CesiumMap.vue`

## Manual Testing Steps

### 1. Basic Configuration Test

Create a dashboard configuration with a model that has animations:

```json
{
  "plugins": [{
    "pluginId": "gis-plugin",
    "id": "test-map",
    "config": {
      "initialView": {
        "longitude": 108.94234,
        "latitude": 34.26101,
        "height": 1000
      },
      "clock": {
        "shouldAnimate": false
      },
      "entities": [{
        "id": "animated-model",
        "type": "model",
        "position": {
          "longitude": 108.94234,
          "latitude": 34.26101,
          "height": 0
        },
        "modelUrl": "/models/animated-model.glb",
        "manualAnimation": {
          "enabled": true,
          "autoStart": true,
          "loop": "REPEAT",
          "speedup": 1.0
        }
      }]
    }
  }]
}
```

### 2. Test Animation Control via Console

After the model loads, you can control animations programmatically:

```javascript
// Get the animation controller
import { CesiumManualAnimationUtils } from '@/plugins/presentation/gis-plugin/src/utils';

// Start animation
const controller = CesiumManualAnimationUtils.getAnimationController('animated-model', 'Animation1');
controller?.start();

// Pause animation
controller?.pause();

// Resume animation
controller?.resume();

// Seek to 2.5 seconds
controller?.seek(2.5);

// Set playback speed to 2x
controller?.setSpeed(2.0);

// Stop animation
controller?.stop();
```

### 3. Test Multiple Animations

```json
{
  "manualAnimation": {
    "enabled": true,
    "autoStart": true,
    "loop": "REPEAT"
  }
}
```

This will control all animations in the model. To control a specific animation:

```json
{
  "manualAnimation": {
    "enabled": true,
    "animationName": "WalkCycle",
    "autoStart": true
  }
}
```

### 4. Test Different Loop Modes

- `"NONE"` - Play once and stop
- `"REPEAT"` - Loop continuously
- `"MIRRORED_REPEAT"` - Ping-pong (forward then backward)

### 5. Test Animation Speed

```json
{
  "manualAnimation": {
    "enabled": true,
    "speedup": 2.0,
    "autoStart": true
  }
}
```

This will play the animation at 2x speed.

### 6. Test Reverse Playback

```json
{
  "manualAnimation": {
    "enabled": true,
    "reverse": true,
    "autoStart": true
  }
}
```

### 7. Test Without Auto-Start

```json
{
  "manualAnimation": {
    "enabled": true,
    "autoStart": false
  }
}
```

Then start manually:

```javascript
CesiumManualAnimationUtils.startAllAnimations('animated-model');
```

## Expected Behavior

1. **Animation runs independently of clock**: Even when `clock.shouldAnimate` is `false`, animations controlled manually will still play.

2. **Console logs**: When manual animation is set up successfully, you should see:
   ```
   [CesiumMap] Manual animation controllers created for animated-model: 1
   ```

3. **Animation updates**: The animation should update smoothly at the configured `updateInterval` (default: 16ms for ~60fps).

4. **Cleanup**: When the component unmounts, all animation controllers are automatically cleaned up.

## Troubleshooting

### Animation not starting
- Check that `manualAnimation.enabled` is `true`
- Verify the model has animations (check console for animation names)
- Ensure the model has finished loading (check `readyPromise`)

### Animation name not found
- List available animations: Check the model's `animations` property
- Use `undefined` or omit `animationName` to control all animations

### Animation not updating
- Check that `updateInterval` is set (default: 16ms)
- Verify the update loop is running (check browser console for errors)

### Performance issues
- Increase `updateInterval` to reduce update frequency (e.g., 33ms for ~30fps)
- Only enable manual animation for models that need it

## Integration with Existing Features

The manual animation feature works alongside:
- ✅ Clock-based animations (when clock is running)
- ✅ Entity availability (time-based visibility)
- ✅ Model transformations (position, rotation, scale)
- ✅ Other Cesium features

## Example Use Cases

1. **Interactive Animation Control**: Let users play/pause animations via UI buttons
2. **Synchronized Animations**: Control multiple models' animations together
3. **Animation Preview**: Seek through animation frames for preview/editing
4. **Performance Optimization**: Disable clock animations but keep specific model animations running

## Files Modified

- `src/utils/CesiumManualAnimationUtils.ts` - Core utility class
- `src/components/CesiumMap.vue` - Integration with model loading
- `src/utils/index.ts` - Export utilities
- `examples/manual-animation-example.json` - Example configuration
- `tests/manual-animation.test.ts` - Unit tests

