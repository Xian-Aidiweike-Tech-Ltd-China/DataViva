# Universal Data Mapping System

## Overview

The Universal Data Mapping System is a comprehensive solution that can handle **any data structure** from data sources and intelligently map it to visualization-specific formats. This system eliminates the need for manual data transformation and provides automatic, intelligent mapping for any data format.

## Key Features

### 🎯 **Universal Compatibility**
- Handles any data structure from any data source
- No need to modify core code when adding new data sources
- Automatic pattern detection and mapping

### 🧠 **Intelligent Analysis**
- Advanced pattern detection (time series, key-value, coordinate, hierarchical, graph)
- Field name analysis and automatic mapping suggestions
- Data quality assessment and warnings

### 🔄 **Flexible Mapping Strategies**
- Multiple mapping strategies for different data patterns
- Fallback mechanisms for unknown data structures
- Custom transformation support

### 📊 **Chart Type Support**
- Supports all chart types: bar, line, pie, scatter, area, funnel, table, gauge, KPI
- Automatic chart type recommendations based on data analysis
- Intelligent field mapping for each chart type

## Architecture

```
Data Source → UnifiedDataSet → Universal Data Mapper → Visualization Format
     ↓              ↓                    ↓                    ↓
Any Structure → Pattern Detection → Mapping Strategy → Chart-Specific Format
```

## Components

### 1. UniversalDataMapper
The core mapping engine that handles any data structure.

```typescript
import { UniversalDataMapper } from '@/core/data-adapters/UniversalDataMapper';

const result = UniversalDataMapper.mapData(unifiedData, {
  chartType: 'bar',
  dataFormat: {
    xField: 'date',
    yField: 'value'
  },
  dataMapping: [
    { sourceField: 'timestamp', targetField: 'x' },
    { sourceField: 'amount', targetField: 'y' }
  ]
});
```

### 2. EnhancedPatternDetector
Advanced pattern detection with comprehensive analysis.

```typescript
import { EnhancedPatternDetector } from '@/core/data-adapters/EnhancedPatternDetector';

const analysis = EnhancedPatternDetector.detect(unifiedData);
console.log(analysis.analysis.recommendedCharts); // ['bar', 'line', 'area']
console.log(analysis.analysis.dataComplexity); // 'moderate'
```

### 3. DataStructureAnalyzer
Deep analysis of data structures and intelligent mapping suggestions.

```typescript
import { DataStructureAnalyzer } from '@/core/data-adapters/DataStructureAnalyzer';

const analysis = DataStructureAnalyzer.analyze(unifiedData);
console.log(analysis.mappings); // Automatic field mappings
console.log(analysis.recommendations.chartTypes); // Recommended chart types
```

## Supported Data Patterns

### 1. Paired Arrays
```json
{
  "dates": ["2024-01-01", "2024-01-02", "2024-01-03"],
  "values": [100, 150, 200]
}
```ts
**Maps to**: Bar, Line, Area charts

### 2. Multi-Series Data
```json
{
  "dates": ["2024-01-01", "2024-01-02"],
  "series": [
    {"name": "Series A", "data": [100, 150]},
    {"name": "Series B", "data": [200, 250]}
  ]
}
```ts
**Maps to**: Multi-series Line, Bar charts

### 3. Key-Value Objects
```json
{
  "online": 123,
  "offline": 67,
  "fault": 18
}
```ts
**Maps to**: Pie, Donut, Bar charts

### 4. Object Arrays
```json
[
  {"name": "Product A", "value": 100, "category": "Electronics"},
  {"name": "Product B", "value": 150, "category": "Clothing"}
]
```ts
**Maps to**: Table, Funnel, Pie, Bar, Line, Scatter charts

### 5. Coordinate Arrays
```json
[
  [1, 91], [2, 82], [3, 87], [4, 95]
]
```ts
**Maps to**: Scatter, Bubble, Line charts

### 6. Hierarchical Data
```json
{
  "region": "North America",
  "countries": [
    {
      "name": "USA",
      "states": [
        {"name": "California", "population": 39538223},
        {"name": "Texas", "population": 29145505}
      ]
    }
  ]
}
```ts
**Maps to**: Treemap, Sunburst, Sankey charts

### 7. Graph Data
```json
{
  "nodes": [
    {"id": "A", "name": "Node A"},
    {"id": "B", "name": "Node B"}
  ],
  "edges": [
    {"source": "A", "target": "B", "weight": 5}
  ]
}
```ts
**Maps to**: Graph, Network charts

## Usage Examples

### Basic Usage
```typescript
// The system automatically detects patterns and maps data
const result = UniversalDataMapper.mapData(unifiedData, {
  chartType: 'bar'
});
```

### With Explicit Field Mapping
```typescript
const result = UniversalDataMapper.mapData(unifiedData, {
  chartType: 'line',
  dataFormat: {
    xField: 'timestamp',
    yField: 'temperature'
  }
});
```

### With Custom Transformations
```typescript
const result = UniversalDataMapper.mapData(unifiedData, {
  chartType: 'pie',
  dataMapping: [
    {
      sourceField: 'status',
      targetField: 'name',
      transformation: {
        type: 'custom',
        config: { capitalize: true }
      }
    },
    {
      sourceField: 'count',
      targetField: 'value'
    }
  ]
});
```ts

## Integration with Existing System

### ECharts Adapter Integration
The ECharts adapter now uses the universal mapping system as a fallback:

```typescript
// 1. Try pattern-based mapping
const patternResult = ChartMappingStrategies.mapData(unifiedData, chartType, options);

// 2. If that fails, try universal mapping
if (!patternResult.series) {
  const universalResult = UniversalDataMapper.mapData(unifiedData, options);
}

// 3. If that fails, use legacy methods
if (!universalResult.series) {
  // Legacy mapping methods
}
```ts

### Data Source Integration
Data sources can now return any structure:

```typescript
// Any of these structures will work automatically
const data1 = { x: [1,2,3], y: [10,20,30] };           // Paired arrays
const data2 = [{name: "A", value: 100}];               // Object array
const data3 = [[1,10], [2,20], [3,30]];               // Coordinate array
const data4 = { online: 100, offline: 50 };           // Key-value object
const data5 = { series: [{name: "A", data: [1,2,3]}] }; // Multi-series
```ts

## Benefits

### For Developers
- **No Core Changes**: Add new data sources without modifying core code
- **Automatic Mapping**: Data is automatically mapped to appropriate chart formats
- **Intelligent Fallbacks**: System tries multiple mapping strategies
- **Rich Analysis**: Get detailed insights about data structure and quality

### For Users
- **Any Data Format**: Works with any data structure from any source
- **Automatic Visualization**: Data is automatically visualized appropriately
- **Quality Warnings**: Get warnings about data quality issues
- **Smart Suggestions**: Receive suggestions for better data formatting

### For the Platform
- **Scalability**: Easily handle new data sources and chart types
- **Maintainability**: Centralized mapping logic
- **Extensibility**: Easy to add new mapping strategies
- **Robustness**: Multiple fallback mechanisms ensure data is always visualized

## Configuration

### Dashboard Configuration
```json
{
  "dataSources": {
    "my-source": {
      "type": "http",
      "endpoint": "/api/data",
      "dataSchema": {
        "type": "object",
        "description": "Any data structure will work"
      }
    }
  },
  "plugins": [
    {
      "id": "my-chart",
      "pluginId": "echarts",
      "dataSource": "my-source",
      "config": {
        "chartType": "bar"
        // No need to specify dataFormat - it's detected automatically
      }
    }
  ]
}
```

### Advanced Configuration
```json
{
  "config": {
    "chartType": "line",
    "dataFormat": {
      "xField": "timestamp",
      "yField": "value"
    },
    "dataMapping": [
      {
        "sourceField": "created_at",
        "targetField": "x",
        "transformation": {
          "type": "date",
          "config": { "format": "YYYY-MM-DD" }
        }
      }
    ],
    "validation": {
      "requiredFields": ["timestamp", "value"],
      "minDataPoints": 1
    }
  }
}
```ts

## Error Handling

The system provides comprehensive error handling:

```typescript
const result = UniversalDataMapper.mapData(unifiedData, options);

if (result.metadata.dataQuality === 'poor') {
  console.warn('Data quality issues:', result.metadata.warnings);
  console.log('Suggestions:', result.metadata.suggestions);
}
```

## Performance

- **Efficient Pattern Detection**: O(n) complexity for most operations
- **Caching**: Pattern detection results are cached
- **Lazy Loading**: Mapping strategies are loaded on demand
- **Memory Efficient**: Minimal memory overhead

## Future Enhancements

- **Machine Learning**: Use ML to improve pattern detection
- **Custom Patterns**: Allow users to define custom data patterns
- **Real-time Analysis**: Analyze data patterns in real-time
- **Visual Mapping Editor**: GUI for configuring data mappings
- **Performance Optimization**: Further optimize for large datasets

## Conclusion

The Universal Data Mapping System provides a robust, scalable solution for handling any data structure from any data source. It eliminates the need for manual data transformation and provides intelligent, automatic mapping to visualization formats. This makes the platform truly universal and ready for any data source without requiring core code changes.
