# Data Flow Architecture

## Overview

This document describes the data flow architecture in the DataViva platform, including how data moves from sources to visualization plugins and how transformations are handled.

## Architecture Layers

### 1. Data Source Layer
- **Purpose**: Fetch raw data from various sources (HTTP APIs, static data, etc.)
- **Components**: 
  - `HttpApiPlugin` - Fetches data from HTTP endpoints
  - `StaticDataPlugin` - Provides static data
  - Other data source plugins
- **Output**: Raw data in source-specific format

### 2. Core Transformation Layer
- **Purpose**: Convert raw data to unified format
- **Components**:
  - `DataSourceManager` - Manages data sources and coordinates data flow
  - `DataTransformer` - Converts data to `UnifiedDataSet` format
- **Output**: `UnifiedDataSet` format

### 3. Data Preparation Layer
- **Purpose**: Preprocess, clean, transform, aggregate, validate, and cache data
- **Components**:
  - `DataPreparationManager` - Orchestrates data preparation workflows
  - `DataPreparationPipeline` - Executes preparation plugins in sequence
  - `DataPreparationRegistry` - Manages preparation plugin registration
  - **Plugins**:
    - `DataCleaningPlugin` - Handles missing values, outliers, duplicates, normalization
    - `DataTransformationPlugin` - Type/unit/format conversions, expressions
    - `DataAggregationPlugin` - Time series aggregation, group by, window functions
    - `DataValidationPlugin` - Schema validation, business rules, quality metrics
    - `DataCachePlugin` - Intelligent caching strategies
- **Input**: `UnifiedDataSet` format
- **Output**: Prepared `UnifiedDataSet` format

### 4. Data Adapter Layer
- **Purpose**: Convert unified data to visualization-specific formats
- **Core Components** (Generic):
  - `IDataAdapter` - Data adapter interface
  - `BaseDataAdapter` - Base adapter class with common utilities
- **Plugin-Specific Components**:
  - `EChartsAdapterRegistry` - ECharts plugin's adapter registry (in `echarts-plugin/src/adapters/`)
  - `EChartsAdapter` - Converts to ECharts format (in `echarts-plugin/src/adapters/`)
  - Other visualization-specific adapters (each plugin implements its own)
- **Output**: Visualization-specific data format

> **Note**: ECharts-specific adapters have been moved from the core to the ECharts plugin for better plugin encapsulation. Each plugin should implement its own adapters based on the core interfaces.

### 5. Visualization Layer
- **Purpose**: Render data as charts, tables, maps, etc.
- **Components**:
  - `EChartsPlugin` - Renders ECharts visualizations
  - `TablePlugin` - Renders data tables
  - Other visualization plugins
- **Output**: Rendered visualizations

## Data Formats

### Raw Data Format
```typescript
// Example: HTTP API response
{
  "equipment": ["设备A", "设备B", "设备C"],
  "daysRemaining": [8, 5, 2]
}
```

### UnifiedDataSet Format
```typescript
interface UnifiedDataSet {
  id: string;
  name: string;
  type: 'time-series' | 'categorical' | 'geospatial' | 'tabular' | 'mixed';
  data: UnifiedDataPoint[];
  schema: {
    fields: Array<{
      name: string;
      type: 'number' | 'string' | 'boolean' | 'date' | 'object' | 'array';
      required: boolean;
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
  value: any;
  metadata: {
    source: string;
    quality: string;
    tags: string[];
  };
}
```

### ECharts Format
```typescript
// Bar Chart
{
  xAxis: { type: 'category', data: ['设备A', '设备B', '设备C'] },
  yAxis: { type: 'value' },
  series: [{ type: 'bar', data: [8, 5, 2] }]
}

// Pie Chart
{
  series: [{
    type: 'pie',
    data: [
      { name: '设备A', value: 8 },
      { name: '设备B', value: 5 },
      { name: '设备C', value: 2 }
    ]
  }]
}
```

## Data Flow Process

### 1. Data Source Initialization
```typescript
// DataSourceManager fetches data
const unifiedData = await dataSourceManager.fetchData(config);
```

### 2. Data Preparation
```typescript
// DataPreparationManager prepares data
const { dataPreparationManager } = await import('@/core/data-preparation/DataPreparationManager');
const preparedData = await dataPreparationManager.prepareData(unifiedData);
```

### 3. Event Emission
```typescript
// DataSourceManager emits data:updated event
eventBus.emitTyped({
  type: 'data:updated',
  pluginId: config.id,
  data: unifiedData,
  correlationId: generateCorrelationId()
});
```

### 4. Event Reception
```typescript
// PluginRenderer receives event
eventBus.onTyped('data:updated', (event) => {
  if (event.pluginId === dataSourceConfig.value?.id) {
    dataSourceData.value = event.data;
  }
});
```

### 5. Data Transformation
```typescript
// ECharts plugin uses its own adapter registry
import { EChartsAdapterRegistry } from '@/plugins/presentation/echarts-plugin/src/adapters';
const adapter = EChartsAdapterRegistry.getAdapterForFormat('bar');
const chartOptions = adapter.adapt(unifiedData, 'bar', config.dataFormat);
```

### 6. Chart Rendering
```typescript
// ECharts renders the chart
chart.setOption(chartOptions);
```

## Configuration Hints

### Dashboard Configuration
```json
{
  "config": {
    "chartType": "bar",
    "dataFormat": {
      "type": "unified",
      "xField": "equipment",
      "yField": "daysRemaining"
    }
  }
}
```

### Data Format Hints
- `xField`: Field name for x-axis data (categories)
- `yField`: Field name for y-axis data (values)
- `nameField`: Field name for pie chart names
- `valueField`: Field name for pie chart values

## Benefits of This Architecture

### 1. Separation of Concerns
- Data sources focus on fetching
- Core layer handles standardization
- Visualization layer handles rendering
- Adapters handle format conversion

### 2. Flexibility
- Easy to add new data sources
- Easy to add new visualization types
- Easy to add new data adapters
- Backward compatibility maintained

### 3. Performance
- Data transformation only happens when needed
- Caching at appropriate layers
- Event-driven updates

### 4. Maintainability
- Clear data flow
- Type safety with TypeScript
- Comprehensive logging and debugging

## Error Handling

### Fallback Strategy
1. Try data adapter with field hints
2. Fall back to auto-detection
3. Fall back to legacy conversion
4. Show empty chart with warning

### Logging
- Comprehensive debug logging at each layer
- Error tracking with correlation IDs
- Performance monitoring

## Future Enhancements

### 1. More Data Adapters
- D3.js adapter
- Chart.js adapter
- Custom visualization adapters

### 2. Advanced Transformations
- Data aggregation
- Time series processing
- Geospatial transformations

### 3. Performance Optimizations
- Lazy loading
- Data streaming
- Web Workers for heavy transformations

### 4. Real-time Features
- WebSocket data sources
- Live data updates
- Collaborative editing
