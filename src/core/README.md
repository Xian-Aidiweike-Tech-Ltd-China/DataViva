# Plugin Architecture Documentation

This document describes the enhanced plugin architecture that implements the four key principles: **Loose Coupling**, **High Cohesion**, **Centralized Service Management**, and **Unified Data Protocol**.

## Architecture Overview

The plugin system is built around three core components:

1. **Unified Data Protocol** - Standardized data format for all plugins
2. **Typed Event System** - Strongly typed communication between plugins
3. **Data Transformation Pipeline** - Centralized data conversion and validation

## Core Components

### 1. Unified Data Protocol (`src/types/data-protocol.ts`)

All data flowing through the system must conform to the `UnifiedDataSet` interface:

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
      description?: string;
      constraints?: {
        min?: number;
        max?: number;
        pattern?: string;
        enum?: any[];
      };
    }>;
  };
  metadata: {
    source: string;
    lastUpdated: number;
    version: string;
    description?: string;
    tags?: string[];
  };
}
```

### 2. Typed Event System (`src/core/event-bus/`)

The event system provides type-safe communication between plugins:

```typescript
// Listen to typed events
eventBus.onTyped('data:updated', (event) => {
  console.log('Data updated:', event.data);
});

// Emit typed events
eventBus.emitTyped({
  type: 'data:updated',
  timestamp: Date.now(),
  source: 'my-plugin',
  pluginId: 'my-plugin',
  data: unifiedDataSet
});
```

### 3. Data Transformation Pipeline (`src/core/data/`)

Transform any data source into the unified format:

```typescript
// Transform data
const unifiedData = await DataTransformer.toUnifiedFormat(
  rawData, 
  'csv', 
  { dataId: 'my-data', dataName: 'My Dataset' }
);

// Validate data quality
const validation = DataTransformer.validateData(unifiedData);
if (!validation.isValid) {
  console.error('Data validation failed:', validation.errors);
}
```

### 4. Plugin Communication (`src/core/plugin-system/communication.ts`)

Plugins can communicate directly with each other:

```typescript
// Send a request to another plugin
const result = await pluginCommunicator.request(
  'target-plugin-id',
  'getData',
  [parameters],
  { timeout: 5000 }
);

// Broadcast a message
pluginCommunicator.broadcast('data:refresh', payload, {
  scope: 'dashboard',
  priority: 'high'
});

// Subscribe to broadcasts
const unsubscribe = pluginCommunicator.subscribe(
  'data:available',
  (payload) => console.log('Data available:', payload)
);
```

## Plugin Development

### BasePlugin Class

All plugins should extend the `BasePlugin` class, which provides:

- **Data Management**: `setData()`, `getData()`, `transformData()`, `validateData()`
- **Communication**: `requestFromPlugin()`, `broadcastToPlugins()`, `subscribeToBroadcasts()`
- **Event Handling**: `emitTypedEvent()`, `onTypedEvent()`, `offTypedEvent()`
- **Error Handling**: `handleError()`, `handleInteraction()`, `handleResize()`
- **Utilities**: `debounce()`, `throttle()`, `deepClone()`, `deepEqual()`

### Example Plugin

```typescript
export class MyPlugin extends BasePlugin {
  readonly metadata: PluginMetadata = {
    id: 'my-plugin',
    name: 'My Plugin',
    version: '1.0.0',
    type: 'visualization',
    description: 'Example plugin'
  };

  async initialize(config?: any): Promise<void> {
    // Set up event listeners
    this.onTypedEvent('data:updated', (event) => {
      this.handleDataUpdate(event.data);
    });
  }

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    // Transform data to unified format
    const unifiedData = await this.transformData(data, 'api');
    
    // Validate data
    const validation = this.validateData(unifiedData);
    if (!validation.isValid) {
      this.handleError(new Error('Invalid data'));
      return;
    }

    // Set data and emit event
    this.setData(unifiedData);
    
    // Render UI
    container.innerHTML = `<div>Data points: ${unifiedData.data.length}</div>`;
  }

  async update(data: any, config?: any): Promise<void> {
    if (data) {
      const unifiedData = await this.transformData(data, 'api');
      this.setData(unifiedData);
    }
  }

  async destroy(): Promise<void> {
    // Clean up resources
  }
}
```

## Built-in Data Transformations

The system includes several built-in transformations:

- **CSV**: `csvTransformation` - Converts CSV strings to unified format
- **JSON**: `jsonTransformation` - Converts JSON data to unified format
- **Time Series**: `timeSeriesTransformation` - Handles time series data
- **Geospatial**: `geospatialTransformation` - Handles geographic data

## Event Types

The system defines several typed events:

- **Data Events**: `data:updated`, `data:requested`, `data:error`
- **Plugin Events**: `plugin:loaded`, `plugin:unloaded`, `plugin:error`
- **UI Events**: `plugin:resize`, `plugin:interaction`
- **Dashboard Events**: `dashboard:page-changed`, `dashboard:config-updated`
- **System Events**: `system:error`, `system:warning`

## Best Practices

### 1. Loose Coupling
- Use the event bus for communication, not direct dependencies
- Implement well-defined interfaces
- Avoid tight coupling between plugins

### 2. High Cohesion
- Each plugin should have a single, well-defined responsibility
- Keep related functionality together
- Avoid god objects

### 3. Centralized Service Management
- Use the core platform for service discovery
- Let the platform manage plugin lifecycles
- Use centralized configuration

### 4. Unified Data Protocol
- Always transform data to unified format
- Validate data quality
- Use consistent data schemas

## Migration Guide

To migrate existing plugins to the new architecture:

1. **Extend BasePlugin**: Replace your base class with `BasePlugin`
2. **Use Typed Events**: Replace string-based events with typed events
3. **Transform Data**: Use `transformData()` for all data processing
4. **Validate Data**: Use `validateData()` to ensure data quality
5. **Use Communication**: Replace direct calls with `requestFromPlugin()`

## Troubleshooting

### Common Issues

1. **Data Validation Errors**: Check that your data conforms to the unified format
2. **Event Not Firing**: Ensure you're using the correct event type and listener
3. **Plugin Communication Timeout**: Check that the target plugin is loaded and responding
4. **Memory Leaks**: Always clean up event listeners in the `destroy()` method

### Debugging

Use the event history to debug communication issues:

```typescript
const history = eventBus.getEventHistory({
  pluginId: 'my-plugin',
  timestampRange: { start: Date.now() - 60000, end: Date.now() }
});
console.log('Recent events:', history);
```

## Performance Considerations

- Use `debounce()` and `throttle()` for frequent operations
- Clean up event listeners to prevent memory leaks
- Use data validation sparingly for large datasets
- Consider using `broadcastToPlugins()` for one-to-many communication

## Security Considerations

- Validate all incoming data
- Sanitize user inputs
- Use correlation IDs for request tracking
- Implement proper error handling

This architecture ensures that your visualization platform is maintainable, scalable, and follows industry best practices for plugin systems.
