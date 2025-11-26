# GIS Entity Visibility Control via Button Group Plugin

This document describes how to use the Button Group Plugin to control the visibility of GIS entities (3D models, points, polygons, etc.) through event-based communication.

## Architecture

The implementation follows the **micro-kernel, plugin-first architecture** with **loose coupling**:

- **Button Group Plugin**: Generic control plugin that emits events
- **GIS Plugin**: Visualization plugin that listens to events
- **Communication**: Event-based via `broadcastToPlugins` / `subscribeToBroadcasts`
- **No Direct Dependencies**: Plugins remain independent and reusable

## Supported Events

### 1. Single Entity Toggle
Toggle visibility of a single entity by ID.

**Event**: `gis:entity:toggle`

**Payload**:
```json
{
  "entityId": "antenna-model",
  "visible": true  // Optional: if not provided, toggles current state
}
```ts

### 2. Single Entity Show
Show a single entity by ID.

**Event**: `gis:entity:show`

**Payload**:
```json
{
  "entityId": "antenna-model"
}
```ts

### 3. Single Entity Hide
Hide a single entity by ID.

**Event**: `gis:entity:hide`

**Payload**:
```json
{
  "entityId": "antenna-model"
}
```ts

### 4. Multiple Entities Control
Control multiple entities at once using an array of IDs.

**Event**: `gis:entity:toggle` / `gis:entity:show` / `gis:entity:hide`

**Payload**:
```json
{
  "entityIds": ["antenna-model", "building-model", "tower-model"],
  "visible": true  // For toggle event
}
```ts

### 5. Feature Type Toggle
Control all entities of a specific type (e.g., all models, all points).

**Event**: `gis:feature:toggle`

**Payload**:
```json
{
  "featureType": "model",  // Entity type to match
  "visible": true
}
```ts

## Button Group Configuration Examples

### Example 1: Toggle Single Entity

```json
{
  "id": "toggle-antenna",
  "type": "control",
  "pluginId": "button-group",
  "config": {
    "buttons": [
      {
        "id": "btn-toggle-antenna",
        "label": "Toggle Antenna",
        "action": "event",
        "eventName": "gis:entity:toggle",
        "eventData": {
          "entityId": "antenna-model",
          "visible": true
        }
      }
    ]
  }
}
```ts

### Example 2: Show/Hide Multiple Entities

```json
{
  "id": "model-controls",
  "type": "control",
  "pluginId": "button-group",
  "config": {
    "buttons": [
      {
        "id": "btn-show-models",
        "label": "Show All Models",
        "action": "event",
        "eventName": "gis:entity:show",
        "eventData": {
          "entityIds": ["antenna-model", "building-model", "tower-model"]
        }
      },
      {
        "id": "btn-hide-models",
        "label": "Hide All Models",
        "action": "event",
        "eventName": "gis:entity:hide",
        "eventData": {
          "entityIds": ["antenna-model", "building-model", "tower-model"]
        }
      }
    ]
  }
}
```ts

### Example 3: Toggle Feature Type

```json
{
  "id": "feature-controls",
  "type": "control",
  "pluginId": "button-group",
  "config": {
    "buttons": [
      {
        "id": "btn-toggle-models",
        "label": "Toggle All Models",
        "action": "event",
        "eventName": "gis:feature:toggle",
        "eventData": {
          "featureType": "model",
          "visible": true
        }
      },
      {
        "id": "btn-toggle-points",
        "label": "Toggle All Points",
        "action": "event",
        "eventName": "gis:feature:toggle",
        "eventData": {
          "featureType": "point",
          "visible": false
        }
      }
    ]
  }
}
```ts

### Example 4: Complete Dashboard with GIS and Controls

```json
{
  "pages": [
    {
      "id": "map-page",
      "components": [
        {
          "id": "gis-map",
          "type": "visualization",
          "pluginId": "gis-plugin",
          "config": {
            "initialView": {
              "longitude": 108.751997,
              "latitude": 34.452882,
              "height": 1000
            },
            "entities": [
              {
                "id": "antenna-model",
                "type": "model",
                "url": "/models/antenna.obj",
                "position": {
                  "longitude": 108.751997,
                  "latitude": 34.452882,
                  "height": 0
                },
                "scale": 0.5
              }
            ]
          }
        },
        {
          "id": "entity-controls",
          "type": "control",
          "pluginId": "button-group",
          "config": {
            "layout": {
              "type": "horizontal",
              "gap": "8px"
            },
            "buttons": [
              {
                "id": "show-antenna",
                "label": "Show Antenna",
                "action": "event",
                "eventName": "gis:entity:show",
                "eventData": {
                  "entityId": "antenna-model"
                },
                "buttonStyle": {
                  "type": "primary"
                }
              },
              {
                "id": "hide-antenna",
                "label": "Hide Antenna",
                "action": "event",
                "eventName": "gis:entity:hide",
                "eventData": {
                  "entityId": "antenna-model"
                },
                "buttonStyle": {
                  "type": "default"
                }
              }
            ]
          }
        }
      ]
    }
  ]
}
```ts

## How It Works

1. **Button Click**: User clicks a button in the Button Group Plugin
2. **Event Emission**: Button Group Plugin emits an event via `broadcastToPlugins()` with the `eventData` merged into the payload
3. **Event Reception**: GIS Plugin receives the event via `subscribeToBroadcasts()`
4. **Entity Update**: GIS Plugin updates the visibility of the target entity/entities
5. **Visual Update**: Cesium viewer reflects the visibility change immediately

## Feature Type Matching

When using `gis:feature:toggle`, the GIS plugin matches entities by checking:

1. `entity.properties.entityType.getValue()`
2. `entity.properties.featureType.getValue()`
3. `entity.properties.type.getValue()`
4. `entity.id.includes(featureType)` (fallback)

To ensure feature type matching works correctly, set the appropriate property when creating entities:

```typescript
// In GIS plugin entity creation
entity.properties = new Cesium.CallbackProperty(() => ({
  entityType: 'model',
  featureType: 'model',
  type: 'model'
}), false);
```

## Benefits

- ✅ **Loose Coupling**: Plugins remain independent
- ✅ **Reusability**: Button Group can control any plugin that listens to events
- ✅ **Flexibility**: Multiple control plugins can interact with GIS
- ✅ **Maintainability**: Changes to one plugin don't affect the other
- ✅ **Third-Party Development**: Developers can create custom control plugins

## Architecture Compliance

This implementation follows the platform's architecture principles:

- ✅ **Micro-kernel, plugin-first**: Plugins are independent modules
- ✅ **Three-layer architecture**: Core, Presentation, Data Source layers
- ✅ **Event-based communication**: No direct dependencies
- ✅ **Separation of concerns**: Control logic separate from visualization
- ✅ **Plugin consistency**: Follows established plugin patterns

