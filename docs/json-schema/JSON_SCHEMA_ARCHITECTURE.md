# JSON Schema Architecture for Data Presentation

## 🚀 Quick Links

- 📖 **[Quick Start Guide](./JSON_SCHEMA_QUICK_START.md)** - Start here! Progressive examples from simple to complex
- 📚 **[Common Patterns](./JSON_SCHEMA_COMMON_PATTERNS.md)** - Ready-to-use configuration templates
- 🎨 **[Full Customization Guide](../dashboard/DASHBOARD_JSON_CUSTOMIZATION.md)** - Complete customization options

---

## Overview

This document describes how JSON schemas are used to define data source
structures, enabling intelligent data transformation and validation in the
DataViva platform. The schema system supports diverse presentation modalities
including visual (charts, GIS, 3D models), audio, and other innovative ways of
presenting data.

## Why JSON Schema is Essential

### 1\. Data Structure Definition

- **Type Safety**: Ensures data matches expected structure
- **Validation**: Prevents runtime errors from malformed data
- **Documentation**: Self-documenting data contracts
- **Transformation**: Enables intelligent data mapping

### 2\. Presentation Layer Benefits

- **Automatic Field Detection**: Knows which fields to use for different
  presentation types (x/y axes for charts, audio parameters for sonification,
  3D coordinates for models)
- **Data Quality Validation**: Ensures data meets presentation requirements
  (visual, audio, interactive)
- **Error Prevention**: Catches data issues before presentation
- **Performance**: Optimized transformations based on known structure

## Architecture Components

### Split File Structure

The platform supports a split file structure for better organization. Data sources are typically defined in a separate `dataSources.json` file and referenced from the main `manifest.json`:

**Benefits of Split Structure:**
- **Better Organization**: Separate concerns (data sources, pages, themes)
- **Reusability**: Data sources can be shared across multiple pages
- **Maintainability**: Easier to update data source configurations
- **Version Control**: Better diff tracking for individual components

**manifest.json** structure: This file serves as the entry point for split-mode dashboards, referencing all component files.

**Field Descriptions**:
- `$schema` (string): Reference to the JSON schema file for validation
- `version` (string): Dashboard schema version, `"2.0.0"` indicates version 2.0
- `mode` (string): Dashboard mode, `"split"` indicates files are split into separate JSON files
- `files` (object): Object mapping component types to their file paths
  - `metadata` (string): Path to metadata file containing dashboard title, description, author, etc.
  - `dataSources` (string): Path to data sources configuration file
  - `theme` (array): Array of theme file paths, loaded in order
  - `pages` (array): Array of page configuration file paths

```json
{
  "$schema": "../dashboard-schema.json",
  "version": "2.0.0",
  "mode": "split",
  "files": {
    "metadata": "metadata.json",
    "dataSources": "dataSources.json",
    "theme": [
      "/themes/factory-dark/theme-tokens.json",
      "/themes/factory-dark/theme-common-styles.json"
    ],
    "pages": [
      "pages/overview.json",
      "pages/overview-2.json"
    ]
  }
}
```

### 1\. Data Source Schema

```typescript
interface DataSource {
  id: string;
  type: 'http' | 'static';
  endpoint?: string;                    // Legacy: single endpoint URL (string)
  endpoints?: Record<string, string>;   // Modern: multiple endpoints (object with string values)
  enableRefresh?: boolean;
  refreshInterval?: number;
  dataSchema: DataSourceSchema;
  dataMapping?: DataMapping;
  validation?: ValidationRules;
}

interface DataSourceSchema {
  type: 'object' | 'array';
  description?: string;
  required?: boolean | string[];
  properties?: Record<string, FieldSchema>;  // For object type
  items?: FieldSchema | ItemsSchema;         // For array type
}

interface FieldSchema {
  name?: string;
  type: 'string' | 'number' | 'boolean' | 'date' | 'object' | 'array';
  description?: string;
  required?: boolean;
  constraints?: {
    min?: number;
    max?: number;
    minLength?: number;
    maxLength?: number;
    pattern?: string;
    enum?: any[];
  };
  items?: FieldSchema | ItemsSchema;         // For array fields
  properties?: Record<string, FieldSchema>;  // For object fields
}

interface ItemsSchema {
  name?: string;
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';
  properties?: Record<string, FieldSchema>;
  items?: FieldSchema | ItemsSchema;
  constraints?: {
    minLength?: number;
    maxLength?: number;
  };
}

interface DataMapping {
  xField?: string;
  yField?: string;
  nameField?: string;
  valueField?: string;
  coordinateFields?: string[];
}

interface ValidationRules {
  minDataPoints?: number;
  maxDataPoints?: number;
  requiredFields?: string[];
}
```
### 2\. Data Source Definition

**dataSources.json** (actual data source definitions):
```json
{
  "runway-usage-source": {
    "id": "runway-usage-source",
    "type": "http",
    "endpoint": "http://http://192.168.40.32:3001/api/runway-usage",
    "enableRefresh": true,
    "refreshInterval": 10000,
    "dataSchema": {
      "type": "object",
      "properties": {
        "time": {
          "type": "array",
          "description": "Time period labels (hours)",
          "required": true,
          "items": {
            "type": "string",
            "constraints": {
              "pattern": "^\\d{1,2}:\\d{2}$"
            }
          }
        },
        "flightCount": {
          "type": "array",
          "description": "Flight count per time period",
          "required": true,
          "items": {
            "type": "number",
            "constraints": {
              "min": 0,
              "max": 200
            }
          }
        }
      },
      "required": ["time", "flightCount"]
    },
    "dataMapping": {
      "xField": "time",
      "yField": "flightCount"
    },
    "validation": {
      "minDataPoints": 1,
      "maxDataPoints": 100,
      "requiredFields": ["time", "flightCount"]
    }
  }
}
```

**Multiple Endpoints Configuration (Object Format)**:
```json
{
  "multi-endpoint-source": {
    "id": "multi-endpoint-source",
    "type": "http",
    "endpoints": {
      "default": "http://http://192.168.40.32:3001/api/data",
      "users": "http://http://192.168.40.32:3001/api/users",
      "metrics": "http://http://192.168.40.32:3001/api/metrics"
    },
    "enableRefresh": true,
    "refreshInterval": 10000,
    "dataSchema": {
      "type": "object",
      "properties": {
        "data": {
          "type": "array",
          "items": { "type": "object" }
        }
      }
    }
  }
}
```

**Note on Endpoint Types**:
- The `endpoint` field is a **string type** for a single endpoint (legacy format)
- The `endpoints` field is an **object type** where keys are endpoint names and values are endpoint URL strings, for multiple endpoints (modern format)
- If both `endpoint` and `endpoints` are provided, `endpoint` is automatically mapped to `endpoints.default`
- For HTTP data sources, at least one of `endpoint` or `endpoints` must be provided

### 3\. Plugin Configuration

Plugins reference data sources by ID and can specify additional configuration. This example shows how a plugin references a data source and accesses nested data using field paths.

**Field Descriptions**:
- `id` (string): Unique identifier for this plugin instance
- `pluginId` (string): Plugin type identifier, `"echarts"` for ECharts visualization plugin
- `dataSource` (string): Reference to a data source ID defined in `dataSources.json`
- `config` (object): Plugin-specific configuration
  - `chartType` (string): Type of chart to render, `"line"` for line chart
  - `xAxis` (object): X-axis configuration
    - `type` (string): Axis type, `"category"` for categorical data
    - `dataField` (string): Field path to use for x-axis data from the data source
  - `yAxis` (object): Y-axis configuration
    - `type` (string): Axis type, `"value"` for numeric values
  - `series` (array): Array of data series to display
    - `name` (string): Display name for this series
    - `type` (string): Series type, `"line"` for line series
    - `dataField` (string): Field path to access nested data, `"materials[0].data"` accesses the first material's data array

```json
{
  "id": "material-line-chart",
  "pluginId": "echarts",
  "dataSource": "material-consumption-source",
  "config": {
    "chartType": "line",
    "xAxis": {
      "type": "category",
      "dataField": "dates"
    },
    "yAxis": {
      "type": "value"
    },
    "series": [
      {
        "name": "物料1",
        "type": "line",
        "dataField": "materials[0].data"
      }
    ]
  }
}
```

The plugin automatically uses the schema from the referenced data source for validation and data mapping.
## Data Flow with Schema Validation

### 1\. Data Source Layer

```typescript
// API returns: {"dates":["2.03","2.04"],"waterConsumption":[2.1,2.3]}
// Schema validates structure matches expected format
const validation = DataSourceSchemaValidator.validate(apiData, dataSchema);
```
### 2\. Core Transformation Layer

```typescript
// DataTransformer uses schema for type-safe conversion
const unifiedData = DataTransformer.toUnifiedFormat(apiData, 'http', {
  schema: dataSchema,
  validation: true
});
```
### 3\. Data Adapter Layer

```typescript
// Presentation adapters use schema for intelligent field detection
// Works for visual (charts), audio, 3D models, GIS, etc.
const adapter = DataAdapterRegistry.getAdapterForFormat('bar');
const presentationOptions = adapter.adapt(unifiedData, 'bar', {
  schema: dataSchema,
  xField: 'dates',
  yField: 'waterConsumption'
});
```
### 4\. Presentation Layer

```typescript
// Presentation plugins validate data before presenting
// Works for visual, audio, 3D models, GIS, and other modalities
if (adapter.validateData(data, schema)) {
  // For visual presentations (charts, tables, GIS)
  chart.setOption(presentationOptions);
  // For audio presentations
  // audioPlugin.present(audioOptions);
  // For 3D model presentations
  // model3dPlugin.render(modelOptions);
} else {
  showError('Data validation failed');
}
```
## Schema Types and Examples

### 1\. Time Series Data (Object with Arrays)

This schema defines time series data where the x-axis (times) and y-axis (temperatures) are separate arrays within an object structure.

**Field Descriptions**:
- `type` (string): Root schema type, `"object"` indicates this is an object structure
- `properties` (object): Object containing field definitions
  - `times` (object): Field definition for time array
    - `name` (string): Field name identifier
    - `type` (string): Field type, `"array"` for array values
    - `description` (string): Human-readable description of the field purpose
    - `required` (boolean): Whether this field must be present in the data
    - `items` (object): Schema definition for array items
      - `name` (string): Item name identifier
      - `type` (string): Item data type, `"string"` for string values
  - `temperatures` (object): Field definition for temperature array
    - `name` (string): Field name identifier
    - `type` (string): Field type, `"array"` for array values
    - `description` (string): Human-readable description of the field purpose
    - `required` (boolean): Whether this field must be present in the data
    - `items` (object): Schema definition for array items
      - `name` (string): Item name identifier
      - `type` (string): Item data type, `"number"` for numeric values
      - `constraints` (object): Validation constraints for numeric values
        - `min` (number): Minimum allowed value (-50)
        - `max` (number): Maximum allowed value (100)
- `required` (array): List of field names that must be present at the root level

```json
{
  "type": "object",
  "properties": {
    "times": {
      "name": "times",
      "type": "array",
      "description": "Time labels for x-axis",
      "required": true,
      "items": {
        "name": "time",
        "type": "string"
      }
    },
    "temperatures": {
      "name": "temperatures",
      "type": "array",
      "description": "Temperature values for y-axis",
      "required": true,
      "items": {
        "name": "temperature",
        "type": "number",
        "constraints": {
          "min": -50,
          "max": 100
        }
      }
    }
  },
  "required": ["times", "temperatures"]
}
```
### 2\. Status/Metric Data (Object with Named Fields)

This schema defines status or metric data where each field represents a named category with a numeric value. Useful for pie charts, status indicators, or metric cards.

**Field Descriptions**:
- `type` (string): Root schema type, `"object"` indicates this is an object structure
- `properties` (object): Object containing field definitions
  - `online` (object): Field definition for online status count
    - `name` (string): Field name identifier
    - `type` (string): Field data type, `"number"` for numeric values
    - `description` (string): Human-readable description of what this field represents
    - `required` (boolean): Whether this field must be present in the data
    - `constraints` (object): Validation constraints
      - `min` (number): Minimum allowed value (0, meaning no negative values)
  - `offline` (object): Field definition for offline status count
    - `name` (string): Field name identifier
    - `type` (string): Field data type, `"number"` for numeric values
    - `description` (string): Human-readable description of what this field represents
    - `required` (boolean): Whether this field must be present in the data
    - `constraints` (object): Validation constraints
      - `min` (number): Minimum allowed value (0)
  - `fault` (object): Field definition for fault status count
    - `name` (string): Field name identifier
    - `type` (string): Field data type, `"number"` for numeric values
    - `description` (string): Human-readable description of what this field represents
    - `required` (boolean): Whether this field must be present in the data
    - `constraints` (object): Validation constraints
      - `min` (number): Minimum allowed value (0)
- `required` (array): List of field names that must be present at the root level

```json
{
  "type": "object",
  "properties": {
    "online": {
      "name": "online",
      "type": "number",
      "description": "Number of active runways",
      "required": true,
      "constraints": {
        "min": 0
      }
    },
    "offline": {
      "name": "offline",
      "type": "number",
      "description": "Number of closed runways",
      "required": true,
      "constraints": {
        "min": 0
      }
    },
    "fault": {
      "name": "fault",
      "type": "number",
      "description": "Number of faulty equipment",
      "required": true,
      "constraints": {
        "min": 0
      }
    }
  },
  "required": ["online", "offline", "fault"]
}
```

**Data Mapping** for this type:
- `dataMapping` (object): Configuration for mapping data to presentation format
  - `nameField` (string): Field name to use for category/name labels in charts
  - `valueField` (string): Field name to use for numeric values in charts

```json
{
  "dataMapping": {
    "nameField": "status",
    "valueField": "count"
  }
}
```
### 3\. Array of Objects (Table/List Data)

This schema defines data as an array of objects, where each object represents a row or record. Perfect for tables, lists, or any tabular data presentation.

**Field Descriptions**:
- `type` (string): Root schema type, `"array"` indicates this is an array structure
- `description` (string): Human-readable description of the overall data structure
- `required` (boolean): Whether this data structure must be present
- `items` (object): Schema definition for array items
  - `name` (string): Item name identifier
  - `type` (string): Item type, `"object"` indicates each array element is an object
  - `properties` (object): Object containing field definitions for each item
    - `level` (object): Field definition for alarm level
      - `name` (string): Field name identifier
      - `type` (string): Field data type, `"string"` for string values
    - `event` (object): Field definition for alarm event name
      - `name` (string): Field name identifier
      - `type` (string): Field data type, `"string"` for string values
    - `status` (object): Field definition for alarm status
      - `name` (string): Field name identifier
      - `type` (string): Field data type, `"string"` for string values
    - `time` (object): Field definition for alarm time
      - `name` (string): Field name identifier
      - `type` (string): Field data type, `"string"` for string values

```json
{
  "type": "array",
  "description": "Alarm data as object array",
  "required": true,
  "items": {
    "name": "alarm",
    "type": "object",
    "properties": {
      "level": {
        "name": "level",
        "type": "string"
      },
      "event": {
        "name": "event",
        "type": "string"
      },
      "status": {
        "name": "status",
        "type": "string"
      },
      "time": {
        "name": "time",
        "type": "string"
      }
    }
  }
}
```

**Data Mapping** for array of objects:
- `dataMapping` (object): Configuration for mapping data to presentation format
  - `nameField` (string): Field name from each object to use for category/name labels
  - `valueField` (string): Field name from each object to use for values

```json
{
  "dataMapping": {
    "nameField": "event",
    "valueField": "level"
  }
}
```
### 4\. Nested Object Structure (Card/Metric Data)

This schema defines nested object structures where each top-level property contains a complete metric object with title, value, icon, and subtitle. Ideal for card-based presentations or metric dashboards.

**Field Descriptions**:
- `type` (string): Root schema type, `"object"` indicates this is an object structure
- `description` (string): Human-readable description of the overall data structure
- `required` (boolean): Whether this data structure must be present
- `properties` (object): Object containing field definitions
  - `temperature` (object): Field definition for temperature metric
    - `type` (string): Field type, `"object"` indicates this is a nested object
    - `properties` (object): Nested object containing metric fields
      - `title` (object): Field definition for metric title
        - `type` (string): Field data type, `"string"` for string values
      - `value` (object): Field definition for metric value
        - `type` (string): Field data type, `"string"` for string values (can be numeric as string)
      - `icon` (object): Field definition for metric icon identifier
        - `type` (string): Field data type, `"string"` for icon name/URL
      - `subtitle` (object): Field definition for metric subtitle/description
        - `type` (string): Field data type, `"string"` for string values
  - `noise` (object): Field definition for noise metric (same structure as temperature)
  - `dust` (object): Field definition for dust metric (same structure as temperature)

```json
{
  "type": "object",
  "description": "Environmental metrics data as nested object structure",
  "required": true,
  "properties": {
    "temperature": {
      "type": "object",
      "properties": {
        "title": {"type": "string"},
        "value": {"type": "string"},
        "icon": {"type": "string"},
        "subtitle": {"type": "string"}
      }
    },
    "noise": {
      "type": "object",
      "properties": {
        "title": {"type": "string"},
        "value": {"type": "string"},
        "icon": {"type": "string"},
        "subtitle": {"type": "string"}
      }
    },
    "dust": {
      "type": "object",
      "properties": {
        "title": {"type": "string"},
        "value": {"type": "string"},
        "icon": {"type": "string"},
        "subtitle": {"type": "string"}
      }
    }
  }
}
```

### 5\. Multi-Series Chart Data (Nested Arrays)

This schema defines multi-series chart data where the x-axis is a single array (dates) and the y-axis is an array of objects, each containing a series name and its data array. Perfect for line charts, bar charts, or area charts with multiple series.

**Field Descriptions**:
- `type` (string): Root schema type, `"object"` indicates this is an object structure
- `properties` (object): Object containing field definitions
  - `dates` (object): Field definition for date array (x-axis)
    - `type` (string): Field type, `"array"` for array values
    - `description` (string): Human-readable description of the field purpose
    - `required` (boolean): Whether this field must be present in the data
    - `items` (object): Schema definition for array items
      - `name` (string): Item name identifier
      - `type` (string): Item data type, `"string"` for string values
  - `materials` (object): Field definition for materials array (y-axis series)
    - `name` (string): Field name identifier
    - `type` (string): Field type, `"array"` for array values
    - `description` (string): Human-readable description of the field purpose
    - `required` (boolean): Whether this field must be present in the data
    - `items` (object): Schema definition for array items (each item is a material series)
      - `name` (string): Item name identifier
      - `type` (string): Item type, `"object"` indicates each array element is an object
      - `properties` (object): Object containing field definitions for each material
        - `name` (object): Field definition for material name
          - `name` (string): Field name identifier
          - `type` (string): Field data type, `"string"` for string values
        - `data` (object): Field definition for material data array
          - `name` (string): Field name identifier
          - `type` (string): Field type, `"array"` for array values
          - `items` (object): Schema definition for data array items
            - `name` (string): Item name identifier
            - `type` (string): Item data type, `"number"` for numeric values
- `required` (array): List of field names that must be present at the root level

```json
{
  "type": "object",
  "properties": {
    "dates": {
      "type": "array",
      "description": "Date labels for x-axis",
      "required": true,
      "items": {
        "name": "date",
        "type": "string"
      }
    },
    "materials": {
      "name": "materials",
      "type": "array",
      "description": "Material consumption data",
      "required": true,
      "items": {
        "name": "material",
        "type": "object",
        "properties": {
          "name": {
            "name": "name",
            "type": "string"
          },
          "data": {
            "name": "data",
            "type": "array",
            "items": {
              "name": "value",
              "type": "number"
            }
          }
        }
      }
    }
  },
  "required": ["dates", "materials"]
}
```

**Data Mapping** for multi-series:
- `dataMapping` (object): Configuration for mapping data to presentation format
  - `xField` (string): Field name to use for x-axis (category axis)
  - `yField` (string): Field name to use for y-axis (series array)

```json
{
  "dataMapping": {
    "xField": "dates",
    "yField": "materials"
  }
}
```

**Plugin Configuration** to access nested data:
- `series` (array): Array of series configurations
  - `name` (string): Display name for this series
  - `dataField` (string): Field path to access nested data, `"materials[0].data"` accesses the first material's data array using bracket notation

```json
{
  "series": [
    {
      "name": "物料1",
      "dataField": "materials[0].data"
    },
    {
      "name": "物料2",
      "dataField": "materials[1].data"
    }
  ]
}
```

### 6\. Coordinate Array Data (GIS/Scatter Plots)

This schema defines coordinate data as an array of arrays, where each inner array contains exactly two numbers representing x and y coordinates. Used for scatter plots, GIS mapping, or any coordinate-based visualizations.

**Field Descriptions**:
- `type` (string): Root schema type, `"array"` indicates this is an array structure
- `description` (string): Human-readable description of the overall data structure
- `required` (boolean): Whether this data structure must be present
- `items` (object): Schema definition for array items (each item is a coordinate point)
  - `name` (string): Item name identifier
  - `type` (string): Item type, `"array"` indicates each array element is itself an array
  - `items` (object): Schema definition for coordinate array items
    - `name` (string): Item name identifier
    - `type` (string): Item data type, `"number"` for numeric coordinate values
  - `constraints` (object): Validation constraints for the coordinate array
    - `minLength` (number): Minimum array length (2, meaning exactly 2 coordinates)
    - `maxLength` (number): Maximum array length (2, meaning exactly 2 coordinates)

```json
{
  "type": "array",
  "description": "Quality data points as coordinate array",
  "required": true,
  "items": {
    "name": "point",
    "type": "array",
    "items": {
      "name": "coordinate",
      "type": "number"
    },
    "constraints": {
      "minLength": 2,
      "maxLength": 2
    }
  }
}
```

**Data Mapping** for coordinates:
- `dataMapping` (object): Configuration for mapping coordinate data to presentation format
  - `coordinateFields` (array): Array of field names for coordinate axes, `["x", "y"]` maps to x and y coordinates

```json
{
  "dataMapping": {
    "coordinateFields": ["x", "y"]
  }
}
```
## Validation and Error Handling

### 1\. Schema Validation

```typescript
const validation = DataSourceSchemaValidator.validate(data, schema);
if (!validation.isValid) {
  console.error('Schema validation failed:', validation.errors);
  // Handle validation errors
}
```
### 2\. Data Quality Checks

Data quality checks are defined in the `validation` section of the data source. This example shows validation rules that enforce minimum/maximum data points and required fields.

**Field Descriptions**:
- `validation` (object): Data quality validation configuration
  - `minDataPoints` (number): Minimum number of data points required in the dataset (1 means at least one data point)
  - `maxDataPoints` (number): Maximum number of data points allowed in the dataset (100 means no more than 100 data points)
  - `requiredFields` (array): List of field names that must be present in the data, validation fails if any are missing

```json
{
  "validation": {
    "minDataPoints": 1,
    "maxDataPoints": 100,
    "requiredFields": ["time", "flightCount"]
  }
}
```

These rules are enforced during data transformation and can trigger warnings or errors if violated.
### 3\. Fallback Strategies

```typescript
// 1. Try with schema validation
if (adapter.validateData(data, schema)) {
  return adapter.adapt(data, format, { schema });
}

// 2. Fall back to auto-detection
return adapter.adapt(data, format, { autoDetect: true });

// 3. Fall back to legacy conversion
return legacyConverter.convert(data, format);
```ts

## Benefits of Schema-Driven Architecture

### **1. Type Safety**
- **Compile-time validation** of data structures
- **Runtime type checking** prevents errors
- **IntelliSense support** in IDEs

### **2. Performance**
- **Optimized transformations** based on known structure
- **Early validation** prevents unnecessary processing
- **Caching** of validated data structures

### **3. Developer Experience**
- **Self-documenting** data contracts
- **Clear error messages** when validation fails
- **Easy debugging** with structured validation reports

### **4. Maintainability**
- **Centralized schema definitions** for data sources
- **Version control** for schema changes
- **Backward compatibility** through schema evolution

## Migration Strategy

### **1. Legacy Support**
```typescript
// Existing dashboards continue to work
const legacyConfig = loadLegacyDashboard();
const enhancedConfig = SchemaMigration.migrateLegacyConfig(legacyConfig);
```
### 2\. Gradual Adoption

```typescript
// Add schemas incrementally
if (config.dataSchema) {
  // Use enhanced validation
  return enhancedAdapter.adapt(data, format, { schema: config.dataSchema });
} else {
  // Fall back to legacy approach
  return legacyAdapter.adapt(data, format);
}
```
### 3\. Schema Inference

```typescript
// Automatically infer schemas from sample data
const inferredSchema = SchemaInference.inferFromData(sampleData);
const validation = DataSourceSchemaValidator.validate(data, inferredSchema);
```
## Best Practices

### 1\. Schema Design

- **Keep schemas simple** and focused
- **Use descriptive field names** and descriptions
- **Define constraints** for data validation
- **Version your schemas** for compatibility

### 2\. Validation Strategy

- **Validate early** in the data pipeline
- **Provide clear error messages** for validation failures
- **Implement fallback strategies** for robustness
- **Log validation results** for debugging

### 3\. Performance Considerations

- **Cache validated schemas** to avoid repeated validation
- **Use lazy validation** for large datasets
- **Implement incremental validation** for streaming data
- **Profile validation performance** and optimize as needed

## Future Enhancements

### 1\. Advanced Validation

- **Cross-field validation** (e.g., xAxis.length === yAxis.length)
- **Custom validation functions** for complex business rules
- **Real-time validation** for streaming data sources

### 2\. Schema Evolution

- **Backward compatibility** for schema changes
- **Migration tools** for schema updates
- **Version management** for schema definitions

### 3\. Performance Optimizations

- **Schema compilation** for faster validation
- **Parallel validation** for large datasets
- **Incremental validation** for real-time updates

This schema-driven architecture provides a robust foundation for data
presentation (visual, audio, interactive, and other modalities) with type
safety, validation, and intelligent transformation capabilities. The schema
system is modality-agnostic, supporting charts, GIS, 3D models, audio
sonification, and future presentation methods.

---

## Dashboard JSON Schema Components

The dashboard JSON schema consists of multiple components that work together to define a complete dashboard configuration. Each component has its own structure and purpose.

### 1\. Metadata Configuration

**metadata.json**: Contains dashboard metadata such as title, description, author, and tags.

**Field Descriptions**:
- `title` (string, required): Dashboard title (1-100 characters)
- `description` (string, optional): Dashboard description (max 500 characters)
- `createdAt` (string, required): Creation timestamp in ISO 8601 format (e.g., "2024-10-20T00:00:00.000Z")
- `updatedAt` (string, optional): Last update timestamp in ISO 8601 format
- `author` (string, optional): Dashboard author name (max 100 characters)
- `tags` (array, optional): Array of tag strings for categorization (max 10 tags, each max 50 characters, unique items)

```json
{
  "title": "西安国际机场",
  "description": "Xi'an International Airport - Real-time monitoring of runway operations and airport metrics",
  "createdAt": "2024-10-20T00:00:00.000Z",
  "updatedAt": "2024-12-19T00:00:00.000Z",
  "author": "DataViva Team",
  "tags": [
    "airport",
    "runway",
    "aviation",
    "real-time",
    "monitoring",
    "3d",
    "gis"
  ]
}
```

### 2\. Navigation Configuration

**navigation.json**: Defines how users navigate between dashboard pages.

**Field Descriptions**:
- `type` (string, required): Navigation type, one of: `"tabs"`, `"sidebar"`, `"breadcrumb"`, `"dropdown"`, `"none"`, `"buttons"`
- `position` (string or object, required): Navigation position, either a string (`"top"`, `"left"`, `"right"`, `"bottom"`) or a position object
- `defaultPage` (string, required): Default page ID to display when dashboard loads (min 1 character)
- `persistState` (boolean, optional): Whether to persist navigation state across sessions (default: false)
- `animation` (object, optional): Page transition animation configuration
  - `type` (string): Animation type, one of: `"slide"`, `"fade"`, `"zoom"`, `"none"` (default: "slide")
  - `duration` (number): Animation duration in milliseconds (0-5000, default: 300)

```json
{
  "type": "none",
  "position": "top",
  "defaultPage": "overview"
}
```

### 3\. Header Configuration

**header.json**: Configures the dashboard header with title, logo, and navigation elements.

**Field Descriptions**:
- `showTitle` (boolean): Whether to display the dashboard title
- `showDescription` (boolean): Whether to display the dashboard description
- `showLogo` (boolean): Whether to display the logo
- `logo` (object, optional): Logo configuration
  - `src` (string): Logo image source path
  - `alt` (string): Alternative text for the logo
  - `position` (object): Logo positioning configuration
    - `position` (string): CSS position value (e.g., "absolute")
    - `left`, `top`, `right`, `bottom` (string): CSS positioning values
    - `width`, `height` (string): CSS size values
  - `style` (object): Additional CSS styles for the logo
- `position` (object): Header position in the grid layout
  - `gridColumn` (object): Grid column span
    - `start` (number): Starting column (1-based)
    - `end` (number): Ending column (exclusive)
  - `gridRow` (object): Grid row span
    - `start` (number): Starting row (1-based)
    - `end` (number): Ending row (exclusive)
  - `zIndex` (number): CSS z-index value
- `gridColumns` (number): Number of grid columns for header layout
- `gridRows` (number): Number of grid rows for header layout
- `gap` (string): Gap between header elements (CSS value)
- `titlePosition` (string): Title position (e.g., "center", "left", "right")
- `descriptionPosition` (object, optional): Description position in grid
- `children` (array, optional): Child components within the header (e.g., navigation plugins)

```json
{
  "showTitle": true,
  "showDescription": false,
  "showLogo": true,
  "logo": {
    "src": "/logo.png",
    "alt": "DataViva Logo",
    "position": {
      "position": "absolute",
      "left": "16px",
      "top": "50%",
      "height": "100%",
      "width": "auto"
    },
    "style": {
      "height": "40px",
      "maxHeight": "100%",
      "objectFit": "contain",
      "transform": "translateY(-50%)"
    }
  },
  "position": {
    "gridColumn": {
      "start": 1,
      "end": 13
    },
    "gridRow": {
      "start": 1,
      "end": 2
    },
    "zIndex": 20
  },
  "gridColumns": 12,
  "gridRows": 1,
  "gap": "8px",
  "titlePosition": "center"
}
```

### 4\. Layout Configuration

**layout.json**: Defines the global grid layout system for the dashboard.

**Field Descriptions**:
- `type` (string): Layout type, typically `"grid"` for CSS Grid layout
- `grid` (object): Grid configuration
  - `columns` (number): Number of grid columns (e.g., 12 for 12-column grid)
  - `rows` (number or string): Number of grid rows or `"auto"` for automatic rows
  - `gap` (string): Gap between grid items (CSS value, e.g., "12px")
  - `showGrid` (boolean): Whether to show grid lines for debugging (default: false)
  - `gridColor` (string): Color of grid lines when `showGrid` is true (CSS color value)

```json
{
  "type": "grid",
  "grid": {
    "columns": 12,
    "rows": 24,
    "gap": "12px",
    "showGrid": false,
    "gridColor": "rgba(255, 0, 0, 0.50)"
  }
}
```

### 5\. Global Background Configuration

**globalBackground.json**: Configures a global background element, typically a GIS map or 3D scene that spans the entire dashboard.

**Field Descriptions**:
- `type` (string): Background type, typically `"map"` for GIS backgrounds
- `pluginId` (string): Plugin identifier, typically `"gis"` for GIS plugin
- `version` (string): Plugin version
- `config` (object): Plugin-specific configuration
  - `title` (string, optional): Background title
  - `showHeader` (boolean): Whether to show plugin header
  - `initialView` (object): Initial camera/view position
    - `longitude` (number): Longitude coordinate
    - `latitude` (number): Latitude coordinate
    - `height` (number): Camera height in meters
    - `heading` (number): Camera heading in degrees (0-360)
    - `pitch` (number): Camera pitch in degrees (-90 to 90)
    - `roll` (number): Camera roll in degrees
    - `range` (number): Camera range/distance
  - `terrain` (object, optional): Terrain provider configuration
    - `provider` (string): Terrain provider type (e.g., "ellipsoid")
  - `coordinateSystem` (string): Coordinate system identifier (e.g., "GCJ02")
  - `masking` (object, optional): Masking configuration for non-rectangular backgrounds
    - `enabled` (boolean): Whether masking is enabled
    - `type` (string): Mask type (e.g., "inverse")
    - `polygon` (array): Array of coordinate points defining the mask polygon
      - Each point contains `longitude` and `latitude` (numbers)
    - `backgroundColor` (string): Background color for masked areas
    - `backgroundAlpha` (number): Background opacity (0-1)
    - `edgeColor` (string): Edge color for mask boundaries
    - `edgeWidth` (number): Edge width in pixels

```json
{
  "type": "map",
  "pluginId": "gis",
  "version": "1.0.0",
  "config": {
    "title": "Global Factory Map",
    "showHeader": false,
    "initialView": {
      "longitude": 108.765245,
      "latitude": 34.44044,
      "height": 4000,
      "heading": 0,
      "pitch": -45,
      "roll": 0,
      "range": 0
    },
    "terrain": {
      "provider": "ellipsoid"
    },
    "coordinateSystem": "GCJ02"
  }
}
```

### 6\. Error Handling Configuration

**errorHandling.json**: Defines how the dashboard handles errors and fallback strategies.

**Field Descriptions**:
- `onPluginError` (string): Error handling strategy, one of: `"fallback"`, `"hide"`, `"show"`, `"retry"`
- `fallbackPlugins` (object, optional): Mapping of plugin IDs to fallback plugin IDs when errors occur
  - Keys are plugin IDs (e.g., `"echarts"`)
  - Values are fallback plugin IDs (e.g., `"table"`)
- `retryAttempts` (number, optional): Number of retry attempts before giving up (default: 0)

```json
{
  "onPluginError": "fallback",
  "fallbackPlugins": {
    "echarts": "table",
    "gis": "panel"
  },
  "retryAttempts": 3
}
```

### 7\. Theme Configuration

**theme files**: Theme configuration can be split across multiple files or defined in a single file. Common theme files include:

- `theme-tokens.json`: Color tokens, typography, spacing values
- `theme-common-styles.json`: Common CSS styles and utilities
- `theme-backgrounds.json`: Background patterns and gradients

**Field Descriptions** (for theme tokens):
- `variables` (object): CSS variable definitions
  - Keys are variable names (e.g., `"primaryColor"`, `"backgroundColor"`)
  - Values are CSS values (strings)
- `tokens` (object): Design tokens organized by category
  - `colors` (object): Color palette definitions
  - `typography` (object): Font and text style definitions
  - `spacing` (object): Spacing scale definitions
  - `shadows` (object): Shadow definitions
  - `borders` (object): Border style definitions

### 8\. Page Configuration

**pages/[page-name].json**: Each page file defines a single dashboard page with its layout and plugins.

**Field Descriptions**:
- `id` (string, required): Unique page identifier
- `title` (string, optional): Page title
- `description` (string, optional): Page description
- `icon` (string, optional): Page icon (emoji or icon identifier)
- `order` (number, optional): Display order for navigation
- `layout` (object, optional): Page-specific layout configuration
  - `type` (string): Layout type (e.g., `"grid"`)
  - `columns` (number): Number of grid columns
  - `rows` (number or string): Number of grid rows or `"auto"`
  - `gap` (string): Gap between grid items
- `plugins` (array, required): Array of plugin instances on this page
  - Each plugin object contains:
    - `id` (string): Unique plugin instance identifier
    - `type` (string): Plugin type category (`"visualization"`, `"control"`, etc.)
    - `pluginId` (string): Plugin type identifier (e.g., `"echarts"`, `"gis"`, `"panel"`)
    - `dataSource` (string, optional): Reference to a data source ID
    - `position` (object): Plugin position in grid layout
      - `gridColumn` (object): Column span (`start`, `end`)
      - `gridRow` (object): Row span (`start`, `end`)
    - `styles` (object, optional): Custom CSS styles
    - `config` (object): Plugin-specific configuration

```json
{
  "id": "overview-2",
  "title": "跑道运营监控 (副本)",
  "description": "Runway operations monitoring and airport metrics (Copy)",
  "icon": "📊",
  "order": 2,
  "plugins": [
    {
      "id": "gis-view-switcher-2",
      "type": "control",
      "pluginId": "button-group",
      "position": {
        "gridColumn": {
          "start": 5,
          "end": 9
        },
        "gridRow": {
          "start": 3,
          "end": 4
        }
      },
      "config": {
        "buttons": [
          {
            "id": "view-initial-position-2",
            "label": "返回初始位置",
            "icon": "🏠",
            "action": "event",
            "eventName": "gis:camera:lookAt"
          }
        ]
      }
    }
  ]
}
```

