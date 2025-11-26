# Chart-Type-Specific Data Mapping System

## Overview

Yes, we should definitely process mapping differently for different types of charts! This document explains the sophisticated data mapping system that automatically detects data patterns and applies the appropriate mapping strategy for each chart type.

## Why Different Mapping Strategies?

Different chart types have unique data requirements:

- **Bar/Line Charts**: Need paired arrays (x-axis categories + y-axis values)
- **Pie Charts**: Need name-value pairs from object data
- **Multi-Series Charts**: Need complex nested structures with multiple data series
- **Scatter Plots**: Need coordinate arrays [[x,y], [x,y]]
- **Tables**: Need arrays of objects
- **Gauges**: Need single values

## Data Patterns Detected

### 1. Paired Arrays Pattern
```json
{
  "dates": ["2.03", "2.04", "2.05"],
  "waterConsumption": [1.9, 2.3, 2.1]
}
```ts
**Best for**: Bar, Line, Area charts  
**Mapping**: Direct array pairing

### 2. Multi-Series Pattern
```json
{
  "dates": ["2.02", "2.03", "2.04"],
  "materials": [
    {"name": "物料1", "data": [131, 127, 118]},
    {"name": "物料2", "data": [269, 190, 241]}
  ]
}
```ts
**Best for**: Line charts with multiple series  
**Mapping**: Extract multiple series from nested structure

### 3. Key-Value Object Pattern
```json
{
  "online": 123,
  "offline": 67,
  "fault": 18
}
```ts
**Best for**: Pie, Donut charts  
**Mapping**: Object to name-value pairs

### 4. Object Array Pattern
```json
[
  {"metric": "噪声", "value": "30 dB"},
  {"metric": "温度", "value": "25°C"}
]
```ts
**Best for**: Table, List charts  
**Mapping**: Direct object array

### 5. Coordinate Array Pattern
```json
[
  [1, 91], [2, 82], [3, 87]
]
```ts
**Best for**: Scatter, Bubble charts  
**Mapping**: Direct coordinate pairs

## How It Works

### 1. Automatic Pattern Detection
```typescript
import { DataPatternDetector } from '@/core/data-adapters/DataPatternDetector';

const detection = DataPatternDetector.detect(unifiedData);
console.log(detection.pattern); // DataPattern.PAIRED_ARRAYS
console.log(detection.confidence); // 0.9
console.log(detection.metadata); // { xField: 'dates', yField: 'waterConsumption' }
```

### 2. Intelligent Mapping Strategy Selection
```typescript
import { ChartMappingStrategies } from '@/core/data-adapters/ChartMappingStrategies';

const result = ChartMappingStrategies.mapData(unifiedData, 'bar', options);
// Automatically uses 'direct_array_pairing' strategy for paired arrays
```

### 3. Configuration Recommendations
```typescript
import { ChartConfigHelper } from '@/core/data-adapters/ChartConfigHelper';

const recommendations = ChartConfigHelper.generateConfig(unifiedData, 'line');
// Returns optimal configuration for the detected data pattern
```

## Usage Examples

### Energy Consumption Chart (Paired Arrays)
```json
{
  "dataSource": "energy-consumption-source",
  "config": {
    "chartType": "bar",
    "dataFormat": {
      "type": "unified",
      "xField": "dates",
      "yField": "waterConsumption"
    }
  }
}
```

### Equipment Status Chart (Key-Value Object)
```json
{
  "dataSource": "equipment-status-source", 
  "config": {
    "chartType": "pie",
    "dataMapping": [
      {
        "sourceField": "online",
        "targetField": "status",
        "transformation": {
          "type": "format",
          "config": { "name": "在线", "color": "#48bb78" }
        }
      }
    ]
  }
}
```

### Material Consumption Chart (Multi-Series)
```json
{
  "dataSource": "material-consumption-source",
  "config": {
    "chartType": "line",
    "dataFormat": {
      "type": "unified",
      "xField": "dates",
      "seriesField": "materials"
    }
  }
}
```ts

## Benefits

### 1. **Automatic Optimization**
- Detects data patterns automatically
- Applies optimal mapping strategy
- No manual configuration needed for common patterns

### 2. **Type Safety**
- Validates configurations against data patterns
- Provides helpful error messages
- Suggests optimal chart types

### 3. **Extensibility**
- Easy to add new data patterns
- Simple to create new mapping strategies
- Supports custom transformations

### 4. **Performance**
- Efficient pattern detection
- Cached mapping strategies
- Minimal overhead

### 5. **Developer Experience**
- Clear error messages
- Configuration recommendations
- Comprehensive documentation

## Configuration Validation

The system validates configurations and provides helpful feedback:

```typescript
const validation = ChartConfigHelper.validateConfig(config, unifiedData);
if (!validation.isValid) {
  console.error('Configuration errors:', validation.errors);
}
if (validation.warnings.length > 0) {
  console.warn('Configuration warnings:', validation.warnings);
}
```

## Fallback Strategy

If pattern-based mapping fails, the system falls back to legacy methods:

1. **Pattern Detection Fails** → Use manual field detection
2. **Mapping Strategy Fails** → Use legacy chart-specific adapters
3. **All Methods Fail** → Return empty chart with error message

## Future Enhancements

### 1. **Machine Learning Integration**
- Learn from user preferences
- Optimize mapping strategies
- Predict optimal chart types

### 2. **Advanced Pattern Detection**
- Detect temporal patterns
- Identify seasonal trends
- Recognize data quality issues

### 3. **Custom Pattern Support**
- User-defined patterns
- Domain-specific mappings
- Custom transformation functions

## Conclusion

The chart-type-specific data mapping system provides:

- **Intelligent**: Automatically detects data patterns
- **Flexible**: Supports multiple mapping strategies
- **Robust**: Includes fallback mechanisms
- **Extensible**: Easy to add new patterns and strategies
- **User-Friendly**: Provides clear configuration guidance

This system ensures that each chart type gets the data in the format it expects, while maintaining flexibility for custom configurations and edge cases.
