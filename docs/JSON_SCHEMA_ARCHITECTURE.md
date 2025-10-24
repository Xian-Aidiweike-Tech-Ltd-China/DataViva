# JSON Schema Architecture for Data Visualization

## Overview

This document describes how JSON schemas are used to define data source structures, enabling intelligent data transformation and validation in the visualization platform.

## Why JSON Schema is Essential

### **1. Data Structure Definition**
- **Type Safety**: Ensures data matches expected structure
- **Validation**: Prevents runtime errors from malformed data
- **Documentation**: Self-documenting data contracts
- **Transformation**: Enables intelligent data mapping

### **2. Visualization Layer Benefits**
- **Automatic Field Detection**: Knows which fields to use for x/y axes
- **Data Quality Validation**: Ensures data meets visualization requirements
- **Error Prevention**: Catches data issues before rendering
- **Performance**: Optimized transformations based on known structure

## Architecture Components

### **1. Data Source Schema**

```typescript
interface DataSourceSchema {
  type: 'object' | 'array';
  properties?: Record<string, DataSourceFieldSchema>;
  required?: string[];
  additionalProperties?: boolean;
}

interface DataSourceFieldSchema {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'date' | 'object' | 'array';
  description?: string;
  required?: boolean;
  constraints?: {
    min?: number;
    max?: number;
    pattern?: string;
    enum?: any[];
  };
}
```

### **2. Enhanced Dashboard Configuration**

```json
{
  "dataSources": {
    "energy-consumption-source": {
      "id": "energy-consumption-source",
      "type": "http",
      "endpoint": "http://localhost:3001/api/energy-consumption",
      "dataSchema": {
        "type": "object",
        "properties": {
          "dates": {
            "name": "dates",
            "type": "array",
            "items": { "name": "date", "type": "string" }
          },
          "waterConsumption": {
            "name": "waterConsumption",
            "type": "array",
            "items": { "name": "consumption", "type": "number" }
          }
        },
        "required": ["dates", "waterConsumption"]
      },
      "dataMapping": {
        "xField": "dates",
        "yField": "waterConsumption"
      }
    }
  }
}
```

### **3. Visualization Configuration**

```json
{
  "config": {
    "chartType": "bar",
    "dataFormat": {
      "type": "unified",
      "xField": "dates",
      "yField": "waterConsumption"
    },
    "validation": {
      "expectedSchema": {
        "type": "object",
        "properties": {
          "dates": { "type": "array", "items": { "type": "string" } },
          "waterConsumption": { "type": "array", "items": { "type": "number" } }
        }
      }
    }
  }
}
```

## Data Flow with Schema Validation

### **1. Data Source Layer**
```typescript
// API returns: {"dates":["2.03","2.04"],"waterConsumption":[2.1,2.3]}
// Schema validates structure matches expected format
const validation = DataSourceSchemaValidator.validate(apiData, dataSchema);
```

### **2. Core Transformation Layer**
```typescript
// DataTransformer uses schema for type-safe conversion
const unifiedData = DataTransformer.toUnifiedFormat(apiData, 'http', {
  schema: dataSchema,
  validation: true
});
```

### **3. Data Adapter Layer**
```typescript
// EChartsAdapter uses schema for intelligent field detection
const adapter = DataAdapterRegistry.getAdapterForFormat('bar');
const chartOptions = adapter.adapt(unifiedData, 'bar', {
  schema: dataSchema,
  xField: 'dates',
  yField: 'waterConsumption'
});
```

### **4. Visualization Layer**
```typescript
// ECharts plugin validates data before rendering
if (adapter.validateData(data, schema)) {
  chart.setOption(chartOptions);
} else {
  showError('Data validation failed');
}
```

## Schema Types and Examples

### **1. Time Series Data**
```json
{
  "type": "object",
  "properties": {
    "timestamp": {
      "name": "timestamp",
      "type": "date",
      "description": "Timestamp for time series data"
    },
    "value": {
      "name": "value",
      "type": "number",
      "description": "Numeric value for the timestamp"
    }
  },
  "required": ["timestamp", "value"]
}
```

### **2. Categorical Data**
```json
{
  "type": "object",
  "properties": {
    "category": {
      "name": "category",
      "type": "string",
      "description": "Category name"
    },
    "count": {
      "name": "count",
      "type": "number",
      "description": "Count for the category"
    }
  },
  "required": ["category", "count"]
}
```

### **3. Chart Data (Arrays)**
```json
{
  "type": "object",
  "properties": {
    "xAxis": {
      "name": "xAxis",
      "type": "array",
      "items": { "name": "xValue", "type": "string" }
    },
    "yAxis": {
      "name": "yAxis",
      "type": "array",
      "items": { "name": "yValue", "type": "number" }
    }
  },
  "required": ["xAxis", "yAxis"]
}
```

### **4. Complex Nested Data**
```json
{
  "type": "object",
  "properties": {
    "metadata": {
      "name": "metadata",
      "type": "object",
      "properties": {
        "source": { "name": "source", "type": "string" },
        "version": { "name": "version", "type": "string" }
      }
    },
    "data": {
      "name": "data",
      "type": "array",
      "items": {
        "name": "item",
        "type": "object",
        "properties": {
          "id": { "name": "id", "type": "string" },
          "value": { "name": "value", "type": "number" }
        }
      }
    }
  },
  "required": ["metadata", "data"]
}
```

## Validation and Error Handling

### **1. Schema Validation**
```typescript
const validation = DataSourceSchemaValidator.validate(data, schema);
if (!validation.isValid) {
  console.error('Schema validation failed:', validation.errors);
  // Handle validation errors
}
```

### **2. Data Quality Checks**
```typescript
const qualityChecks = {
  minDataPoints: 1,
  maxDataPoints: 1000,
  requiredFields: ['xField', 'yField'],
  dataTypes: { xField: 'string', yField: 'number' }
};
```

### **3. Fallback Strategies**
```typescript
// 1. Try with schema validation
if (adapter.validateData(data, schema)) {
  return adapter.adapt(data, format, { schema });
}

// 2. Fall back to auto-detection
return adapter.adapt(data, format, { autoDetect: true });

// 3. Fall back to legacy conversion
return legacyConverter.convert(data, format);
```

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

### **2. Gradual Adoption**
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

### **3. Schema Inference**
```typescript
// Automatically infer schemas from sample data
const inferredSchema = SchemaInference.inferFromData(sampleData);
const validation = DataSourceSchemaValidator.validate(data, inferredSchema);
```

## Best Practices

### **1. Schema Design**
- **Keep schemas simple** and focused
- **Use descriptive field names** and descriptions
- **Define constraints** for data validation
- **Version your schemas** for compatibility

### **2. Validation Strategy**
- **Validate early** in the data pipeline
- **Provide clear error messages** for validation failures
- **Implement fallback strategies** for robustness
- **Log validation results** for debugging

### **3. Performance Considerations**
- **Cache validated schemas** to avoid repeated validation
- **Use lazy validation** for large datasets
- **Implement incremental validation** for streaming data
- **Profile validation performance** and optimize as needed

## Future Enhancements

### **1. Advanced Validation**
- **Cross-field validation** (e.g., xAxis.length === yAxis.length)
- **Custom validation functions** for complex business rules
- **Real-time validation** for streaming data sources

### **2. Schema Evolution**
- **Backward compatibility** for schema changes
- **Migration tools** for schema updates
- **Version management** for schema definitions

### **3. Performance Optimizations**
- **Schema compilation** for faster validation
- **Parallel validation** for large datasets
- **Incremental validation** for real-time updates

This schema-driven architecture provides a robust foundation for data visualization with type safety, validation, and intelligent transformation capabilities.
