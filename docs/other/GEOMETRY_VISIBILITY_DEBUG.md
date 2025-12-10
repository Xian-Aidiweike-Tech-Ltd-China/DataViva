# Geometry Visibility Issues - Debug Guide

## Issue
Geometries (entities) are not visible in the GIS plugin when using `globalBackground`.

## Root Causes Identified

### 1. ✅ **Masking Enabled** (FIXED)
- **Problem**: Masking was enabled with `inverse: true`, which could hide entities
- **Fix**: Disabled masking by setting `"enabled": false`
- **Location**: `globalBackground.config.masking.enabled`

### 2. **Entity Configuration Location**
Entities are correctly defined in:
- `globalBackground.config.entities` ✅

The plugin should receive them via:
- `DashboardViewer` → `PluginRenderer` → `RenderEngine` → `GisPlugin.render()` → `mergedConfig.entities` → `CesiumMap.vue`

### 3. **Entity Visibility Settings**
All entities have:
- `visibility.show: true` ✅
- Proper coordinates within camera view ✅
- Valid materials and colors ✅

## Entities in Dashboard

1. **factory-area-2d** (polygon)
   - Coordinates: 108.932633 - 108.952633°E, 34.251083 - 34.271083°N
   - Color: `#00ff00` (green)
   - Opacity: 0.7

2. **warehouse-3d** (polygon, extruded)
   - Coordinates: 108.937633 - 108.947633°E, 34.256083 - 34.266083°N
   - Color: `#ff6600` (orange)
   - Extruded height: 50m

3. **safety-zone-circle** (circle)
   - Position: 108.942633°E, 34.261083°N
   - Radius: 500m
   - Color: `#ff0000` (red)

## Camera View Settings
- **Longitude**: 108.942633°E
- **Latitude**: 34.261083°N
- **Height**: 2000m
- **Pitch**: -45°
- **Range**: 2000m

✅ Camera view covers the entity area correctly.

## Debugging Steps

### Check Browser Console
Look for:
- `[CesiumMap] Failed to create entity:` errors
- `[GisPlugin]` errors
- Any entity-related warnings

### Verify Entities Are Passed
Add console log in `GisPlugin.render()`:
```typescript
console.log('Entities received:', mergedConfig.entities);
```

### Check Entity Creation
Entities should be added to `dataSource.entities` in `CesiumMap.vue` line 571.

### Verify Terrain
With terrain enabled (`cesium-world-terrain`), entities might be below terrain if:
- `heightReference` is not set to `CLAMP_TO_GROUND`
- Entities have `height: 0` but terrain elevation is higher

## Potential Additional Issues

### Height Reference
All entities have `height: 0`. With terrain enabled, they should use:
- `heightReference: CLAMP_TO_GROUND` (automatically applied by our fix)

### Material Color Format
Entities use hex colors (`#00ff00`). Cesium should handle these, but verify in console.

### Coordinate System
All entities use `WGS84` ✅ - matches the camera view.

## Next Steps

1. ✅ Disabled masking
2. Check browser console for errors
3. Verify entities are being created (check `dataSource.entities` count)
4. Check if entities are behind terrain (adjust camera pitch/height)
5. Verify Cesium Ion access token is valid

