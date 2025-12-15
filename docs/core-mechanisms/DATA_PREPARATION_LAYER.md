# Data Preparation Layer

## Overview

The Data Preparation Layer is a new architectural layer in the DataViva platform that handles data preprocessing, cleaning, transformation, aggregation, and validation before data reaches presentation plugins. This layer provides a clean separation of concerns and enables complex data preparation workflows.

## Architecture

```
┌─────────────────────────────────────────┐
│     Presentation Layer (Plugins)        │
│  ECharts | GIS | Table | Panel | ...   │
└──────────────────┬──────────────────────┘
                    │
┌──────────────────▼──────────────────────┐
│      Data Preparation Layer (NEW)        │
│  Cleaning | Transformation |            │
│  Aggregation | Validation | Caching      │
└──────────────────┬──────────────────────┘
                    │
┌──────────────────▼──────────────────────┐
│         Core Layer (Kernel)              │
│  Plugin System | Event Bus | Render     │
│  API Gateway | Communication            │
└──────────────────┬──────────────────────┘
                    │
┌──────────────────▼──────────────────────┐
│      Data Source Layer (Plugins)        │
│  HTTP API | Static Data | Database      │
└─────────────────────────────────────────┘
```

## Components

### 1. Base Classes

#### BaseDataPreparationPlugin

Base class for all data preparation plugins.

```typescript
import { BaseDataPreparationPlugin } from '@/core/data-preparation';

class MyPreparationPlugin extends BaseDataPreparationPlugin {
  readonly metadata = {
    id: 'my-plugin',
    name: 'My Preparation Plugin',
    version: '1.0.0',
    description: 'Description',
    category: 'cleaning' // or 'transformation', 'aggregation', 'validation', 'caching'
  };
  
  async prepare(data: UnifiedDataSet, config?: DataPreparationConfig): Promise<DataPreparationResult> {
    // Implementation
  }
}
```

### 2. Built-in Plugins

**NOTE**: All data preparation plugins have been moved from the Core layer to the Plugin layer (`src/plugins/data-preparation/`) for better plugin encapsulation and architecture compliance. They are automatically discovered and registered by the `DataPreparationRegistry`.

#### DataCleaningPlugin

Handles data cleaning operations:
- Missing value handling (drop, fill, interpolate)
- Outlier detection and removal (IQR, Z-score)
- Duplicate removal
- Data normalization (min-max, z-score, decimal-scaling)

```typescript
// NOTE: Plugins have been moved to the plugin layer
import DataCleaningPlugin from '@/plugins/data-preparation/cleaning-plugin/src/index';

const cleaningPlugin = new DataCleaningPlugin();
const result = await cleaningPlugin.prepare(data, {
  missingValueStrategy: 'fill',
  fillValue: 0,
  detectOutliers: true,
  outlierMethod: 'iqr',
  removeDuplicates: true,
  normalize: true,
  normalizationMethod: 'min-max'
});
```

#### DataTransformationPlugin

Handles data transformation:
- Type conversions
- Unit conversions (temperature, length, weight)
- Format conversions (date, number, currency)
- Expression evaluation (JSONata)

```typescript
// NOTE: Plugins have been moved to the plugin layer
import DataTransformationPlugin from '@/plugins/data-preparation/transformation-plugin/src/index';

const transformationPlugin = new DataTransformationPlugin();
const result = await transformationPlugin.prepare(data, {
  transformations: [
    {
      field: 'temperature',
      type: 'fahrenheit-to-celsius'
    },
    {
      field: 'price',
      type: 'currency-format',
      config: { currency: 'USD', locale: 'en-US' }
    }
  ],
  expression: '$sum(items.price * items.quantity)',
  expressionLanguage: 'jsonata'
});
```

#### DataAggregationPlugin

Handles data aggregation:
- Time series aggregation
- Group by aggregation
- Window functions (rolling mean, sum, min, max, std)

```typescript
// NOTE: Plugins have been moved to the plugin layer
import DataAggregationPlugin from '@/plugins/data-preparation/aggregation-plugin/src/index';

const aggregationPlugin = new DataAggregationPlugin();
const result = await aggregationPlugin.prepare(data, {
  timeSeries: {
    timeField: 'timestamp',
    interval: 'hour',
    method: 'avg',
    valueField: 'value'
  },
  groupBy: ['category'],
  aggregations: [
    { field: 'sales', type: 'sum', as: 'total_sales' },
    { field: 'sales', type: 'avg', as: 'avg_sales' }
  ],
  window: {
    size: 7,
    function: 'rolling-mean',
    field: 'value',
    as: 'rolling_avg'
  }
});
```

#### DataValidationPlugin

Handles data validation:
- Schema validation
- Business rules validation
- Data quality assessment

```typescript
// NOTE: Plugins have been moved to the plugin layer
import DataValidationPlugin from '@/plugins/data-preparation/validation-plugin/src/index';

const validationPlugin = new DataValidationPlugin();
const result = await validationPlugin.prepare(data, {
  schema: {
    fields: [
      { name: 'id', type: 'string', required: true },
      { name: 'value', type: 'number', required: true, constraints: { min: 0, max: 100 } }
    ]
  },
  businessRules: [
    {
      name: 'positive-value',
      field: 'value',
      rule: 'range',
      config: { min: 0 }
    }
  ],
  removeInvalid: false,
  markInvalid: true,
  calculateQuality: true
});
```

#### DataCachePlugin

Handles intelligent data caching:
- Memory caching
- Cache TTL management
- Cache invalidation strategies

```typescript
// NOTE: Plugins have been moved to the plugin layer
import DataCachePlugin from '@/plugins/data-preparation/caching-plugin/src/index';

const cachePlugin = new DataCachePlugin();
const result = await cachePlugin.prepare(data, {
  strategy: 'memory',
  ttl: 5 * 60 * 1000, // 5 minutes
  maxSize: 100,
  invalidation: 'time-based'
});
```

### 3. Data Preparation Pipeline

The pipeline orchestrates multiple preparation plugins in sequence.

```typescript
import { DataPreparationPipeline } from '@/core/data-preparation';
// NOTE: Plugins have been moved to the plugin layer
import DataCleaningPlugin from '@/plugins/data-preparation/cleaning-plugin/src/index';
import DataTransformationPlugin from '@/plugins/data-preparation/transformation-plugin/src/index';
import DataAggregationPlugin from '@/plugins/data-preparation/aggregation-plugin/src/index';

const pipeline = new DataPreparationPipeline({
  stopOnError: false,
  continueOnError: true,
  validateBetweenSteps: true
});

pipeline
  .addPlugin(new DataCleaningPlugin(), { priority: 10 })
  .addPlugin(new DataTransformationPlugin(), { priority: 20 })
  .addPlugin(new DataAggregationPlugin(), { priority: 30 });

const result = await pipeline.execute(data);
```

### 4. Data Preparation Manager

The manager provides a high-level interface for data preparation.

```typescript
import { dataPreparationManager } from '@/core/data-preparation';

// Initialize with configuration
await dataPreparationManager.initialize();

// Prepare data (automatically uses configured pipeline)
const preparedData = await dataPreparationManager.prepareData(data);

// Get available plugins
const plugins = dataPreparationManager.getAvailablePlugins();

// Get plugins by category
const cleaningPlugins = dataPreparationManager.getPluginsByCategory('cleaning');
```

## Integration with Data Flow

The data preparation layer is automatically integrated into the data flow:

```
Data Source → Unified Format → Data Preparation → Presentation
```

The `DataSourceManager` automatically applies data preparation after converting data to unified format:

```typescript
// In DataSourceManager.fetchData()
const unifiedData = DataTransformer.toUnifiedFormat(rawData, ...);
const preparedData = await dataPreparationManager.prepareData(unifiedData);
return preparedData;
```

## Configuration

### Global Configuration

Configure the data preparation manager in your application:

```typescript
import { DataPreparationManager } from '@/core/data-preparation';

const manager = DataPreparationManager.getInstance({
  enabled: true,
  autoRegisterBuiltIn: true,
  plugins: ['data-cache', 'data-cleaning', 'data-transformation'],
  pluginConfigs: {
    'data-cache': {
      ttl: 10 * 60 * 1000, // 10 minutes
      maxSize: 200
    },
    'data-cleaning': {
      missingValueStrategy: 'fill',
      fillValue: 0
    }
  }
});
```

### Dashboard-Level Configuration

Configure data preparation per dashboard:

```json
{
  "dataPreparation": {
    "enabled": true,
    "plugins": [
      {
        "id": "data-cleaning",
        "config": {
          "missingValueStrategy": "drop",
          "detectOutliers": true
        }
      },
      {
        "id": "data-aggregation",
        "config": {
          "timeSeries": {
            "timeField": "timestamp",
            "interval": "hour",
            "method": "avg"
          }
        }
      }
    ]
  }
}
```

## Creating Custom Plugins

### Example: Custom Cleaning Plugin

```typescript
import { BaseDataPreparationPlugin, DataPreparationConfig, DataPreparationResult } from '@/core/data-preparation';
import { UnifiedDataSet } from '@/types/data-protocol';

export class CustomCleaningPlugin extends BaseDataPreparationPlugin {
  readonly metadata = {
    id: 'custom-cleaning',
    name: 'Custom Cleaning Plugin',
    version: '1.0.0',
    description: 'Custom data cleaning logic',
    category: 'cleaning' as const
  };
  
  protected defaultConfig: DataPreparationConfig = {
    enabled: true,
    priority: 15,
    continueOnError: false
  };
  
  async prepare(data: UnifiedDataSet, config?: DataPreparationConfig): Promise<DataPreparationResult> {
    if (!this.isEnabled(config)) {
      return this.createSuccessResult(data);
    }
    
    const startTime = Date.now();
    const processedData = this.cloneDataSet(data);
    
    // Your custom cleaning logic here
    processedData.data = processedData.data.filter(point => {
      // Custom filtering logic
      return true;
    });
    
    return this.createSuccessResult(processedData, {
      processingTime: Date.now() - startTime,
      recordsProcessed: processedData.data.length,
      recordsModified: data.data.length - processedData.data.length
    });
  }
}

// Register the plugin
import { DataPreparationRegistry } from '@/core/data-preparation';
DataPreparationRegistry.register(new CustomCleaningPlugin());
```

## Best Practices

1. **Plugin Priority**: Set appropriate priorities for plugins:
   - Caching: 0 (highest priority)
   - Cleaning: 10-20
   - Transformation: 20-30
   - Aggregation: 30-40
   - Validation: 40-50

2. **Error Handling**: Use `continueOnError` appropriately:
   - Set to `true` for non-critical operations (caching, optional cleaning)
   - Set to `false` for critical operations (validation)

3. **Performance**: 
   - Use caching for frequently accessed data
   - Apply aggregations early to reduce data volume
   - Use window functions sparingly (they're computationally expensive)

4. **Data Quality**: 
   - Always validate data after preparation
   - Calculate quality metrics to monitor data health
   - Mark invalid records instead of removing them when possible

## API Reference

### BaseDataPreparationPlugin

```typescript
abstract class BaseDataPreparationPlugin {
  abstract readonly metadata: PluginMetadata;
  abstract prepare(data: UnifiedDataSet, config?: DataPreparationConfig): Promise<DataPreparationResult>;
  validateConfig(config?: DataPreparationConfig): DataValidationResult;
  getDefaultConfig(): DataPreparationConfig;
}
```

### DataPreparationPipeline

```typescript
class DataPreparationPipeline {
  constructor(config?: PipelineConfig);
  addPlugin(plugin: BaseDataPreparationPlugin, config?: DataPreparationConfig): this;
  removePlugin(pluginId: string): boolean;
  clear(): void;
  execute(data: UnifiedDataSet): Promise<PipelineResult>;
  getInfo(): PipelineInfo;
}
```

### DataPreparationManager

```typescript
class DataPreparationManager {
  static getInstance(config?: DataPreparationManagerConfig): DataPreparationManager;
  initialize(): Promise<void>;
  prepareData(data: UnifiedDataSet): Promise<UnifiedDataSet>;
  addPlugin(plugin: BaseDataPreparationPlugin, config?: any): void;
  removePlugin(pluginId: string): boolean;
  getAvailablePlugins(): BaseDataPreparationPlugin[];
  getPluginsByCategory(category: string): BaseDataPreparationPlugin[];
}
```

## Migration Guide

### From Old Architecture

The old architecture had data transformation scattered across:
- `DataTransformer` in core layer
- Transformation logic in data source plugins
- Validation in presentation plugins

**New approach:**
1. Data transformation is now centralized in the data preparation layer
2. All data preparation happens in one place
3. Easy to add new preparation steps without modifying existing code

### Updating Existing Code

If you have custom data transformation logic:

1. **Create a data preparation plugin**:
```typescript
class MyTransformationPlugin extends BaseDataPreparationPlugin {
  // Move your transformation logic here
}
```

2. **Register the plugin**:
```typescript
DataPreparationRegistry.register(new MyTransformationPlugin());
```

3. **Use in pipeline**:
```typescript
pipeline.addPlugin(new MyTransformationPlugin());
```

## Future Enhancements

- [ ] Web Worker support for heavy computations
- [ ] Streaming data processing for large datasets
- [ ] Machine learning feature engineering plugins
- [ ] Real-time data preparation pipelines
- [ ] Distributed data preparation (for large-scale deployments)

## See Also

- [Data Flow Architecture](./DATA_FLOW_ARCHITECTURE.md)
- [Plugin Development Manual](../plugin-development/PLUGIN_DEVELOPMENT_MANUAL.md)
- [Platform Architecture](../architecture/COMPREHENSIVE_ARCHITECTURE.md)

