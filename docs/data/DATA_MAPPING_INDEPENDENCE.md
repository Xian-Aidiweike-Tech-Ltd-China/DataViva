# Data Structure Independence & Mapping

## ✅ Yes! Data Sources and Plugins are Completely Independent

The platform uses a **two-stage transformation system** that allows:
- **Data sources** to return data in **any structure**
- **Plugins** to receive data in **any format they need**
- **Automatic mapping** between them

## Architecture Overview

```ts
┌─────────────────────────────────────────────────────────────┐
│                    DATA SOURCE LAYER                        │
│  (Any structure: JSON, CSV, API, Database, etc.)            │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│              STAGE 1: Unified Data Protocol                 │
│  Raw Data → UnifiedDataSet (Standardized Format)            │
│                                                              │
│  - Automatic pattern detection                              │
│  - Schema inference                                          │
│  - Data validation                                           │
│  - Quality assessment                                        │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│          STAGE 2: Universal Data Mapping                    │
│  UnifiedDataSet → Plugin-Specific Format                   │
│                                                              │
│  - Automatic field mapping                                  │
│  - Chart-specific formatting                                │
│  - Custom transformations                                    │
│  - Fallback strategies                                      │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                    PLUGIN LAYER                              │
│  (Receives data in the format it needs)                     │
└─────────────────────────────────────────────────────────────┘
```

## Stage 1: Data Source → UnifiedDataSet

### What Data Sources Can Return

**Any structure is supported!** Examples:

```typescript
// Example 1: Simple array
[1, 2, 3, 4, 5]

// Example 2: Array of objects
[
  { name: 'Alice', age: 30, score: 95 },
  { name: 'Bob', age: 25, score: 87 }
]

// Example 3: Nested structure
{
  users: [
    { id: 1, profile: { name: 'Alice', email: 'alice@example.com' } }
  ]
}

// Example 4: Time series
{
  timestamps: [1609459200000, 1609545600000],
  values: [100, 150]
}

// Example 5: Key-value pairs
{
  '2024-01': 1000,
  '2024-02': 1500,
  '2024-03': 2000
}

// Example 6: Complex nested structure
{
  metadata: { source: 'api' },
  results: {
    data: [
      { x: 1, y: 2, series: 'A' },
      { x: 2, y: 4, series: 'B' }
    ]
  }
}
```ts

### Automatic Transformation

The `DataTransformer` automatically converts **any structure** to `UnifiedDataSet`:

```typescript
// In your data source plugin
async fetchData(): Promise<UnifiedDataSet> {
  const rawData = await fetch('/api/data').then(r => r.json());
  
  // Automatic transformation - handles ANY structure!
  return DataTransformer.toUnifiedFormat(
    rawData,  // Can be ANY structure
    'json',   // Format type
    { 
      dataId: 'my-data',
      dataName: 'My Dataset'
    }
  );
}
```ts

### UnifiedDataSet Format

All data sources output this standardized format:

```typescript
interface UnifiedDataSet {
  id: string;
  name: string;
  type: 'time-series' | 'categorical' | 'geospatial' | 'tabular' | 'mixed';
  data: UnifiedDataPoint[];  // Array of data points
  schema: {
    fields: Array<{
      name: string;
      type: 'number' | 'string' | 'boolean' | 'date' | 'object' | 'array';
      required: boolean;
      description?: string;
    }>;
  };
  metadata: {
    source: string;
    lastUpdated: number;
    version: string;
  };
}

interface UnifiedDataPoint {
  id: string;
  timestamp: number;
  value: number | string | object;  // Can contain ANY structure
  metadata?: {
    source: string;
    quality: 'good' | 'warning' | 'error';
  };
}
```ts

**Key Point**: The `value` field in `UnifiedDataPoint` can contain **any structure** - it's not restricted!

## Stage 2: UnifiedDataSet → Plugin Format

### What Plugins Can Receive

**Plugins can receive data in any format they need!** The mapping system handles:

1. **Automatic field mapping** - Detects and maps fields automatically
2. **Custom field mapping** - You specify which fields to use
3. **Transformations** - Apply custom transformations during mapping
4. **Chart-specific formatting** - Formats data for specific chart types

### Automatic Mapping

The `UniversalDataMapper` automatically maps `UnifiedDataSet` to plugin formats:

```typescript
// In your plugin's render method
async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  // data is already in UnifiedDataSet format
  
  // Automatic extraction (handles UnifiedDataSet format)
  const extractedData = this.extractData(data);
  // extractedData is now in the format your plugin needs!
  
  // Use the data directly
  this.renderVisualization(extractedData);
}
```ts

### Custom Field Mapping

You can specify exactly how fields should be mapped. Field paths support both **dot notation** and **array indices**:

```json
{
  "pluginId": "echarts",
  "dataSource": "my-api-source",
  "config": {
    "chartType": "bar",
    "dataFormat": {
      "xField": "date",                    // Simple field: "date"
      "yField": "sales",                    // Simple field: "sales"
      "nameField": "product",               // Simple field: "product"
      "valueField": "materials[0].data"     // Array index: "materials[0].data"
    },
    "dataMapping": [
      {
        "sourceField": "timestamp",
        "targetField": "x",
        "transformation": {
          "type": "date",
          "format": "YYYY-MM-DD"
        }
      },
      {
        "sourceField": "materials[0].data",  // Array index support
        "targetField": "y"
      },
      {
        "sourceField": "user.profile.items[1].name",  // Mixed dot and bracket notation
        "targetField": "seriesName"
      }
    ]
  }
}
```ts

#### Field Path Syntax

Field paths support multiple syntaxes:

1. **Dot Notation**: `"temperature.value"` - Access nested object properties
2. **Array Indices**: `"materials[0].data"` - Access array elements by index
3. **Mixed Syntax**: `"user.profile.items[1].name"` - Combine both

**Examples:**
- `"temperature.value"` → Accesses `data.temperature.value`
- `"materials[0].data"` → Accesses `data.materials[0].data`
- `"materials[0].data[2]"` → Accesses `data.materials[0].data[2]`
- `"user.profile.items[1].name"` → Accesses `data.user.profile.items[1].name`

### Pattern Detection

The system automatically detects data patterns and selects the best mapping strategy:

- **Time Series**: Detects timestamp fields and maps to time-based charts
- **Key-Value**: Detects key-value pairs and maps to pie/bar charts
- **Coordinate**: Detects x/y coordinates and maps to scatter/line charts
- **Hierarchical**: Detects nested structures and maps to tree/sunburst charts
- **Tabular**: Detects table-like structures and maps to table visualizations

## Complete Example

### Data Source Returns Complex Structure

```typescript
// Data source returns this complex structure
{
  "api": {
    "version": "1.0",
    "response": {
      "items": [
        {
          "timestamp": "2024-01-01T00:00:00Z",
          "metrics": {
            "sales": 1000,
            "profit": 200,
            "region": "North"
          }
        },
        {
          "timestamp": "2024-01-02T00:00:00Z",
          "metrics": {
            "sales": 1500,
            "profit": 300,
            "region": "South"
          }
        }
      ]
    }
  }
}
```

### Automatic Transformation to UnifiedDataSet

```typescript
// Automatically transformed to:
{
  id: "api-data",
  name: "API Data",
  type: "time-series",
  data: [
    {
      id: "point-1",
      timestamp: 1704067200000,
      value: {
        timestamp: "2024-01-01T00:00:00Z",
        sales: 1000,
        profit: 200,
        region: "North"
      }
    },
    {
      id: "point-2",
      timestamp: 1704153600000,
      value: {
        timestamp: "2024-01-02T00:00:00Z",
        sales: 1500,
        profit: 300,
        region: "South"
      }
    }
  ],
  schema: {
    fields: [
      { name: "timestamp", type: "date", required: true },
      { name: "sales", type: "number", required: true },
      { name: "profit", type: "number", required: true },
      { name: "region", type: "string", required: true }
    ]
  },
  metadata: {
    source: "api",
    lastUpdated: 1704153600000,
    version: "1.0"
  }
}
```

### Plugin Configuration for Mapping

```json
{
  "pluginId": "echarts",
  "dataSource": "api-source",
  "config": {
    "chartType": "line",
    "dataFormat": {
      "xField": "timestamp",
      "yField": "sales",
      "nameField": "region"
    }
  }
}
```

### Automatic Mapping to Plugin Format

```typescript
// Automatically mapped to ECharts format:
{
  xAxis: {
    type: 'category',
    data: ['2024-01-01', '2024-01-02']
  },
  series: [
    {
      name: 'North',
      type: 'line',
      data: [1000, null]
    },
    {
      name: 'South',
      type: 'line',
      data: [null, 1500]
    }
  ]
}
```

## Key Benefits

### ✅ Complete Independence

- **Data sources** don't need to know what format plugins need
- **Plugins** don't need to know what structure data sources return
- **No coupling** between data sources and plugins

### ✅ Automatic Mapping

- **Pattern detection** automatically identifies data structure
- **Field mapping** automatically maps fields to chart axes
- **Format conversion** automatically converts to plugin format

### ✅ Flexible Configuration

- **Custom field mapping** via `dataFormat` configuration
- **Custom transformations** via `dataMapping` configuration
- **Override defaults** when automatic mapping isn't sufficient

### ✅ Fallback Strategies

- **Multiple mapping strategies** for different data patterns
- **Automatic fallback** if primary strategy fails
- **Error handling** with helpful suggestions

## Configuration Options

### Data Source Configuration

```json
{
  "id": "my-data-source",
  "type": "data-source",
  "pluginId": "http-api-plugin",
  "config": {
    "url": "https://api.example.com/data",
    "method": "GET",
    "dataMapping": {
      "xField": "timestamp",              // Simple field mapping
      "yField": "value",                  // Simple field mapping
      "coordinateFields": ["x", "y"],     // Array of field paths
      "customMappings": [                 // Advanced custom mappings
        {
          "sourceField": "materials[0].data",
          "targetField": "primaryData",
          "transformation": {
            "type": "scale",
            "config": { "factor": 1.5 }
          }
        }
      ]
    }
  }
}
```

### Plugin Configuration

```json
{
  "id": "my-chart",
  "type": "chart",
  "pluginId": "echarts",
  "dataSource": "my-data-source",
  "config": {
    "chartType": "bar",
    "dataFormat": {
      "xField": "date",       // Override data source mapping
      "yField": "sales",       // Override data source mapping
      "nameField": "product"   // Additional field mapping
    },
    "dataMapping": [
      {
        "sourceField": "timestamp",
        "targetField": "x",
        "transformation": {
          "type": "date",
          "format": "YYYY-MM-DD"
        }
      }
    ]
  }
}
```

## Summary

✅ **Data sources** can return data in **any structure**  
✅ **Plugins** can receive data in **any format they need**  
✅ **Automatic mapping** handles the transformation  
✅ **Custom configuration** allows fine-tuning  
✅ **Complete independence** between sources and plugins  

The system is designed to be **completely flexible** - you can connect any data source to any plugin, and the mapping system will handle the transformation automatically!

