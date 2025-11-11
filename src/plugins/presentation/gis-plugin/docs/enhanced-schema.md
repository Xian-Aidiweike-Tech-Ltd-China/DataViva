# Enhanced JSON Schema for GIS Plugin

## Overview

The GIS Plugin now includes a comprehensive JSON Schema that provides:

- **Type Safety**: Full TypeScript support with proper type definitions
- **Validation**: Comprehensive validation rules for all configuration options
- **Documentation**: Self-documenting schema with descriptions and examples
- **IDE Support**: IntelliSense and autocomplete in modern IDEs
- **Coordinate System Support**: Explicit coordinate system specification for all positions

## Schema Features

### 1. Coordinate System Specification

Every coordinate can now specify its coordinate system:

```json
{
  "longitude": 116.4074,
  "latitude": 39.9042,
  "height": 0,
  "coordinateSystem": "GCJ02",
  "accuracy": 5,
  "source": "amap"
}
```

**Supported Coordinate Systems:**
- `WGS84`: World Geodetic System 1984 (GPS coordinates)
- `GCJ02`: Mars coordinate system (Chinese mapping services)
- `BD09`: Baidu coordinate system (Baidu Maps)

### 2. Enhanced Entity Properties

Entities now support comprehensive properties:

```json
{
  "id": "unique-id",
  "type": "point|polyline|polygon|model",
  "position": { /* coordinate object */ },
  "positions": [ /* array of coordinates */ ],
  "properties": {
    "name": "Display Name",
    "description": "Description",
    "coordinateSystem": "WGS84",
    "accuracy": 5,
    "source": "gps",
    "category": "city",
    "status": "active",
    "metadata": { /* custom data */ }
  },
  "style": {
    "color": "#ff0000",
    "opacity": 0.8,
    "size": 20,
    "material": {
      "color": "#cccccc",
      "metallic": 0.2,
      "roughness": 0.8
    }
  },
  "visibility": {
    "show": true,
    "distanceDisplayCondition": {
      "near": 0,
      "far": 100000
    }
  },
  "interactions": {
    "clickable": true,
    "hoverable": true,
    "selectable": true
  }
}
```

### 3. Global Configuration

The schema supports comprehensive global configuration:

```json
{
  "initialView": {
    "longitude": 116.4074,
    "latitude": 39.9042,
    "height": 10000,
    "coordinateSystem": "GCJ02"
  },
  "coordinateSystem": {
    "input": "GCJ02",
    "output": "WGS84",
    "autoDetect": false,
    "transformOptions": {
      "precision": 6,
      "validateInput": true,
      "validateOutput": true
    }
  },
  "modelLoader": {
    "useHybrid": true,
    "preferCesium": true,
    "threejsOptions": {
      "castShadow": true,
      "receiveShadow": true
    }
  }
}
```

## Validation Rules

### Coordinate Validation

- **Longitude**: Must be between -180 and 180 degrees
- **Latitude**: Must be between -90 and 90 degrees
- **Height**: Must be a positive number (if specified)
- **Coordinate System**: Must be one of: WGS84, GCJ02, BD09

### Entity Validation

- **ID**: Required and must be unique
- **Type**: Must be one of: point, polyline, polygon, model
- **Position**: Required for point and model entities
- **Positions**: Required for polyline (≥2 points) and polygon (≥3 points) entities
- **Model URL**: Required for model entities

### Configuration Validation

- **Input/Output Systems**: Should be different when autoDetect is false
- **Precision**: Must be between 0 and 10 decimal places
- **Scale**: Must be a positive number

## Usage Examples

### Basic Point Entity

```json
{
  "id": "beijing-point",
  "type": "point",
  "position": {
    "longitude": 116.4074,
    "latitude": 39.9042,
    "coordinateSystem": "WGS84",
    "accuracy": 5,
    "source": "gps"
  },
  "properties": {
    "name": "Beijing",
    "coordinateSystem": "WGS84",
    "accuracy": 5,
    "source": "gps"
  }
}
```

### Model Entity with Transformations

```json
{
  "id": "building-model",
  "type": "model",
  "position": {
    "longitude": 116.4074,
    "latitude": 39.9042,
    "height": 0,
    "coordinateSystem": "GCJ02"
  },
  "modelUrl": "/models/building.glb",
  "scale": 1.5,
  "rotation": {
    "x": 0,
    "y": 90,
    "z": 0
  },
  "properties": {
    "name": "Building Model",
    "coordinateSystem": "GCJ02"
  }
}
```

### Polyline with Multiple Coordinate Systems

```json
{
  "id": "mixed-route",
  "type": "polyline",
  "positions": [
    {
      "longitude": 116.4074,
      "latitude": 39.9042,
      "coordinateSystem": "GCJ02",
      "source": "amap"
    },
    {
      "longitude": 121.4737,
      "latitude": 31.2304,
      "coordinateSystem": "WGS84",
      "source": "gps"
    }
  ],
  "properties": {
    "name": "Mixed Coordinate Route",
    "description": "Route with mixed coordinate systems"
  }
}
```

## Benefits

### 1. **Type Safety**
- Full TypeScript support
- Compile-time error detection
- IntelliSense and autocomplete

### 2. **Validation**
- Runtime validation of all configuration
- Clear error messages
- Prevention of invalid configurations

### 3. **Documentation**
- Self-documenting schema
- Inline descriptions and examples
- Clear property definitions

### 4. **IDE Support**
- JSON Schema validation in VS Code
- Autocomplete and suggestions
- Error highlighting

### 5. **Consistency**
- Standardized data structure
- Consistent property naming
- Uniform validation rules

## Integration

### Using the Schema

```typescript
import { GIS_PLUGIN_SCHEMA, validateGISConfig } from './GISPluginSchema';

// Validate configuration
const result = validateGISConfig(config);
if (!result.valid) {
  console.error('Configuration errors:', result.errors);
}

// Get schema for external tools
const schema = GIS_PLUGIN_SCHEMA;
```

### Plugin Integration

```typescript
const plugin = new GisPlugin();

// Validate before initialization
const validation = plugin.validateConfiguration(config);
if (validation.valid) {
  await plugin.initialize(config);
} else {
  console.error('Invalid configuration:', validation.errors);
}

// Get schema
const schema = plugin.getSchema();
```

## Migration Guide

### From Basic Schema

If you're migrating from the basic schema, update your configuration:

**Before:**
```json
{
  "entities": [
    {
      "id": "point1",
      "type": "point",
      "position": {
        "longitude": 116.4074,
        "latitude": 39.9042
      }
    }
  ]
}
```

**After:**
```json
{
  "entities": [
    {
      "id": "point1",
      "type": "point",
      "position": {
        "longitude": 116.4074,
        "latitude": 39.9042,
        "coordinateSystem": "WGS84",
        "accuracy": 5,
        "source": "gps"
      },
      "properties": {
        "name": "Point 1",
        "coordinateSystem": "WGS84"
      }
    }
  ]
}
```

## Best Practices

1. **Always specify coordinate systems** for positions
2. **Include accuracy information** when available
3. **Use descriptive names** for entities
4. **Validate configurations** before deployment
5. **Use consistent coordinate systems** within datasets
6. **Include source information** for traceability

## Troubleshooting

### Common Validation Errors

1. **Invalid longitude/latitude**: Check coordinate ranges
2. **Missing required properties**: Ensure all required fields are present
3. **Invalid coordinate system**: Use only WGS84, GCJ02, or BD09
4. **Insufficient positions**: Polylines need ≥2 points, polygons need ≥3 points

### Debug Tips

1. Use the validation function to check configurations
2. Check the schema definitions for property requirements
3. Use IDE JSON Schema validation for real-time feedback
4. Test with minimal configurations first

This enhanced schema provides a robust foundation for GIS plugin configuration with comprehensive validation, type safety, and excellent developer experience.
