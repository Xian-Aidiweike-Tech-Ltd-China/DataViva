# Four-Layer Architecture with Complete Flow Relationships

## Overview

This document provides a comprehensive view of the DataViva platform's four-layer architecture, including all flow relationships: data flow, event flow, control flow, service calls, plugin registration, and lifecycle management.

## Four-Layer Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    Layer 1: Presentation Layer                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐                 │
│  │ ECharts      │  │ GIS          │  │ Table        │                 │
│  │ Plugin       │  │ Plugin       │  │ Plugin       │                 │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘                 │
│         │                  │                  │                         │
│         └──────────────────┼──────────────────┘                         │
│                            │                                             │
│         ┌──────────────────▼──────────────────┐                        │
│         │   Plugin Communication (Events)      │                        │
│         └──────────────────┬──────────────────┘                        │
└────────────────────────────┼────────────────────────────────────────────┘
                             │ Data Flow (Prepared UnifiedDataSet)
                             │ Event Flow (data:updated, interaction:*)
                             │ Control Flow (render, update, destroy)
                             ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                 Layer 2: Data Preparation Layer                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐                 │
│  │ Cleaning     │  │ Transform   │  │ Aggregation  │                 │
│  │ Plugin       │  │ Plugin      │  │ Plugin       │                 │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘                 │
│         │                  │                  │                         │
│         └──────────────────┼──────────────────┘                         │
│                            │                                             │
│         ┌──────────────────▼──────────────────┐                        │
│         │   DataPreparationPipeline           │                        │
│         │   (Sequential Execution)             │                        │
│         └──────────────────┬──────────────────┘                        │
└────────────────────────────┼────────────────────────────────────────────┘
                             │ Data Flow (UnifiedDataSet)
                             │ Service Calls (prepareData)
                             │ Control Flow (pipeline.execute)
                             ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                      Layer 3: Core Layer (Kernel)                       │
│  ┌──────────────────────────────────────────────────────────────┐      │
│  │  DataPreparationManager                                      │      │
│  │  - prepareData()                                             │      │
│  │  - addPlugin()                                                │      │
│  └──────────────────────────────────────────────────────────────┘      │
│  ┌──────────────────────────────────────────────────────────────┐      │
│  │  DataSourceManager                                            │      │
│  │  - fetchData()                                                │      │
│  │  - getDataSourceInstance()                                    │      │
│  └──────────────────────────────────────────────────────────────┘      │
│  ┌──────────────────────────────────────────────────────────────┐      │
│  │  DataTransformer                                              │      │
│  │  - toUnifiedFormat()                                          │      │
│  │  - validateData()                                             │      │
│  └──────────────────────────────────────────────────────────────┘      │
│  ┌──────────────────────────────────────────────────────────────┐      │
│  │  RenderEngine                                                 │      │
│  │  - render()                                                   │      │
│  │  - update()                                                   │      │
│  │  - destroy()                                                  │      │
│  └──────────────────────────────────────────────────────────────┘      │
│  ┌──────────────────────────────────────────────────────────────┐      │
│  │  EventBus                                                     │      │
│  │  - emitTyped()                                                │      │
│  │  - onTyped()                                                  │      │
│  │  - offTyped()                                                 │      │
│  └──────────────────────────────────────────────────────────────┘      │
│  ┌──────────────────────────────────────────────────────────────┐      │
│  │  PluginSystem                                                 │      │
│  │  - register()                                                 │      │
│  │  - getPlugin()                                                │      │
│  │  - loadPlugin()                                               │      │
│  └──────────────────────────────────────────────────────────────┘      │
└────────────────────────────┼────────────────────────────────────────────┘
                             │ Data Flow (Raw Data → UnifiedDataSet)
                             │ Event Flow (All events pass through)
                             │ Service Calls (All service invocations)
                             │ Control Flow (Orchestration)
                             ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    Layer 4: Data Source Layer                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐                 │
│  │ HTTP API     │  │ Static Data  │  │ Database     │                 │
│  │ Plugin       │  │ Plugin       │  │ Plugin       │                 │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘                 │
│         │                  │                  │                         │
│         └──────────────────┼──────────────────┘                         │
│                            │                                             │
│         ┌──────────────────▼──────────────────┐                        │
│         │   Data Source Instances              │                        │
│         │   (Polling, Caching, Updates)        │                        │
│         └──────────────────┬──────────────────┘                        │
└────────────────────────────┼────────────────────────────────────────────┘
                             │
                             ▼
                    External Data Sources
                    (APIs, Databases, Files)
```

## Flow Relationships

### 1. Data Flow (数据流)

Data flows through the system in a unidirectional pipeline:

```
External Source
    ↓ (Raw Data)
Data Source Plugin
    ↓ (Raw Data)
DataSourceManager.fetchData()
    ↓ (Raw Data)
DataTransformer.toUnifiedFormat()
    ↓ (UnifiedDataSet)
DataPreparationManager.prepareData()
    ↓ (UnifiedDataSet)
DataPreparationPipeline.execute()
    ↓ (UnifiedDataSet - Prepared)
Plugin Adapter (e.g., EChartsAdapter)
    ↓ (Presentation-Specific Format)
Presentation Plugin.render()
    ↓ (Rendered UI)
User
```

#### Detailed Data Flow Steps

**Step 1: Data Source Fetch**
```typescript
// Layer 4 → Layer 3
const rawData = await httpApiPlugin.fetchData(config);
// Returns: Raw JSON/CSV/XML data
```

**Step 2: Data Transformation**
```typescript
// Layer 3: Core Transformation
const unifiedData = await DataTransformer.toUnifiedFormat(
  rawData,
  'json',
  { dataId: 'chart-1', dataName: 'Chart Data' }
);
// Returns: UnifiedDataSet
```

**Step 3: Data Preparation**
```typescript
// Layer 3 → Layer 2
const { dataPreparationManager } = await import('@/core/data-preparation/DataPreparationManager');
const preparedData = await dataPreparationManager.prepareData(unifiedData);
// Returns: UnifiedDataSet (cleaned, transformed, validated)
```

**Step 4: Data Adaptation**
```typescript
// Layer 1: Plugin-specific adaptation
import { EChartsAdapterRegistry } from '@/plugins/presentation/echarts-plugin/src/adapters';
const adapter = EChartsAdapterRegistry.getAdapterForFormat('bar');
const chartOptions = adapter.adapt(preparedData, 'bar', config.dataFormat);
// Returns: ECharts-specific format
```

**Step 5: Presentation**
```typescript
// Layer 1: Rendering
await echartsPlugin.render(container, chartOptions, config);
// Result: Rendered chart in DOM
```

### 2. Event Flow (事件流)

Events flow bidirectionally through the EventBus, enabling decoupled communication:

```
┌─────────────────────────────────────────────────────────────┐
│                    EventBus (Core Layer)                    │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Event Types:                                         │  │
│  │  - data:updated                                       │  │
│  │  - data:requested                                     │  │
│  │  - data:error                                         │  │
│  │  - plugin:loaded                                      │  │
│  │  - plugin:error                                       │  │
│  │  - plugin:interaction                                 │  │
│  │  - plugin:resize                                      │  │
│  │  - dashboard:page-changed                             │  │
│  │  - dashboard:config-updated                            │  │
│  │  - system:error                                       │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
         ▲                    │                    ▲
         │                    │                    │
    ┌────┴────┐          ┌────┴────┐          ┌────┴────┐
    │ Layer 1 │          │ Layer 2 │          │ Layer 4 │
    │(Pres.)  │          │(Prep.)  │          │(Source) │
    └─────────┘          └─────────┘          └─────────┘
```

#### Event Flow Patterns

**Pattern 1: Data Update Event (Polling)**
```
Data Source Plugin (Layer 4)
    ↓ emitTyped('data:updated', { data, pluginId })
EventBus (Layer 3)
    ↓ distribute to subscribers
PluginRenderer (Layer 1)
    ↓ onTyped('data:updated', handler)
Presentation Plugin (Layer 1)
    ↓ update(data)
```

**Pattern 2: User Interaction Event**
```
User Interaction
    ↓ click/hover/select
Presentation Plugin (Layer 1)
    ↓ handleInteraction('click', elementId, data)
EventBus (Layer 3)
    ↓ emitTyped('plugin:interaction', event)
Other Plugins (Layer 1)
    ↓ onTyped('plugin:interaction', handler)
```

**Pattern 3: Plugin Communication**
```
Plugin A (Layer 1)
    ↓ requestFromPlugin('plugin-b', 'getData', params)
Plugin Communication System (Layer 3)
    ↓ route request
Plugin B (Layer 1)
    ↓ handle request, return response
Plugin A (Layer 1)
    ↓ receive response
```

### 3. Control Flow (控制流)

Control flow manages the execution order and lifecycle:

```
Dashboard Load
    ↓
┌─────────────────────────────────────────────────────────┐
│ 1. Plugin Registration (Core Layer)                    │
│    - Auto-discover plugins from plugin-list.ts         │
│    - Register in PluginRegistry                        │
│    - Initialize plugin instances                        │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 2. Data Source Initialization (Layer 4)                 │
│    - DataSourceManager.getDataSourceInstance()          │
│    - Plugin.initialize(config)                          │
│    - Setup polling if configured                        │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 3. Data Preparation Setup (Layer 2)                     │
│    - DataPreparationRegistry.enableAutoDiscovery()      │
│    - Register preparation plugins                        │
│    - Configure pipeline                                  │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 4. Presentation Plugin Initialization (Layer 1)         │
│    - RenderEngine.render(pluginId, container, ...)      │
│    - Plugin.initialize(config)                          │
│    - Setup event listeners                               │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 5. Data Fetching Cycle                                   │
│    - DataSourceManager.fetchData()                       │
│    - DataTransformer.toUnifiedFormat()                   │
│    - DataPreparationManager.prepareData()                │
│    - Plugin.render(data)                                 │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 6. Runtime Updates                                       │
│    - Polling triggers data:updated events               │
│    - User interactions trigger plugin:interaction       │
│    - Config changes trigger plugin.update()              │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 7. Cleanup                                               │
│    - Plugin.destroy()                                    │
│    - Unregister event listeners                         │
│    - Cleanup resources                                   │
└─────────────────────────────────────────────────────────┘
```

### 4. Service Call Relationships (服务调用关系)

#### Layer 3 (Core) Services

**DataPreparationManager**
```typescript
// Called by: DataSourceManager (Layer 3)
// Calls: DataPreparationPipeline, DataPreparationRegistry
// Provides: prepareData() service to Layer 2 plugins
```

**DataSourceManager**
```typescript
// Called by: PluginRenderer, Dashboard components
// Calls: DataTransformer, DataPreparationManager
// Provides: fetchData() service to Layer 4 plugins
```

**RenderEngine**
```typescript
// Called by: PluginRenderer
// Calls: Plugin instances (Layer 1)
// Provides: render(), update(), destroy() lifecycle management
```

**EventBus**
```typescript
// Called by: All layers
// Provides: emitTyped(), onTyped(), offTyped() event services
```

**PluginSystem**
```typescript
// Called by: PluginLoader, Dashboard
// Calls: Plugin instances (all layers)
// Provides: register(), getPlugin(), loadPlugin() services
```

#### Cross-Layer Service Calls

```
Layer 1 (Presentation)
    ↓ calls
Layer 3 (Core Services)
    ↓ calls
Layer 2 (Data Preparation) or Layer 4 (Data Source)
    ↓ returns
Layer 3 (Core Services)
    ↓ returns
Layer 1 (Presentation)
```

### 5. Plugin Registration Flow (插件注册流程)

```
Application Start
    ↓
┌─────────────────────────────────────────────────────────┐
│ 1. Static Plugin Discovery                               │
│    - Import plugin-list.ts files                        │
│    - Collect pluginList and pluginClass                 │
│    - Build plugin registry                              │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 2. Plugin Registration                                  │
│    - PluginRegistry.register(plugin)                     │
│    - Validate plugin manifest                           │
│    - Store in plugin map                                │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 3. Data Preparation Plugin Auto-Discovery               │
│    - DataPreparationRegistry.enableAutoDiscovery()      │
│    - Import from plugin layer                           │
│    - Register preparation plugins                        │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 4. Data Source Type Mapping                              │
│    - DataSourceManager.autoRegisterTypeMappings()       │
│    - Map dataSourceType → pluginId                      │
│    - Enable type-based plugin lookup                    │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 5. Plugin Ready                                          │
│    - All plugins registered                             │
│    - Type mappings configured                           │
│    - Ready for use                                       │
└─────────────────────────────────────────────────────────┘
```

### 6. Lifecycle Management Flow (生命周期管理流程)

#### Plugin Lifecycle States

```
UNINITIALIZED
    ↓ initialize()
INITIALIZING
    ↓ (success)
INITIALIZED
    ↓ render()
RENDERING
    ↓ (success)
RENDERED
    ↓ update() / resize()
UPDATING
    ↓ (success)
RENDERED
    ↓ destroy()
DESTROYING
    ↓ (complete)
DESTROYED
```

#### Lifecycle Flow Diagram

```
┌─────────────────────────────────────────────────────────┐
│ Presentation Plugin Lifecycle                           │
│                                                          │
│  1. initialize(config)                                  │
│     ↓                                                    │
│  2. render(container, data, config)                     │
│     ↓                                                    │
│  3. update(data, config) [on data/config change]       │
│     ↓                                                    │
│  4. resize() [on container resize]                      │
│     ↓                                                    │
│  5. destroy() [on unmount]                              │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│ Data Source Plugin Lifecycle                            │
│                                                          │
│  1. initialize(config)                                  │
│     ↓                                                    │
│  2. fetchData(config) [initial]                         │
│     ↓                                                    │
│  3. startPolling() [if configured]                      │
│     ↓                                                    │
│  4. fetchDataAndNotify() [periodic]                     │
│     ↓                                                    │
│  5. terminate() [on cleanup]                            │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│ Data Preparation Plugin Lifecycle                      │
│                                                          │
│  1. Registered in DataPreparationRegistry              │
│     ↓                                                    │
│  2. Added to DataPreparationPipeline                    │
│     ↓                                                    │
│  3. prepare(data, config) [on pipeline execution]       │
│     ↓                                                    │
│  4. Returns DataPreparationResult                       │
└─────────────────────────────────────────────────────────┘
```

## Complete Flow Example: Bar Chart from HTTP API

### Scenario
Display a bar chart that fetches data from HTTP API, prepares it, and renders it.

### Step-by-Step Flow

```
1. Dashboard Configuration Load
   └─> Dashboard JSON parsed
       └─> Plugin configuration extracted

2. Plugin Registration (Core Layer)
   └─> EChartsPlugin registered
   └─> HttpApiPlugin registered
   └─> DataPreparation plugins registered

3. PluginRenderer Initialization (Layer 1)
   └─> RenderEngine.render('echarts', container, ...)
       └─> EChartsPlugin.initialize(config)

4. Data Source Setup (Layer 4)
   └─> DataSourceManager.getDataSourceInstance(config)
       └─> HttpApiPlugin.initialize(config)
           └─> Setup polling if refreshInterval configured

5. Initial Data Fetch
   └─> DataSourceManager.fetchData(config)
       └─> HttpApiPlugin.fetchData(config)
           └─> fetch('/api/data') [HTTP request]
               └─> Raw JSON response

6. Data Transformation (Layer 3)
   └─> DataTransformer.toUnifiedFormat(rawData, 'json', ...)
       └─> Returns UnifiedDataSet

7. Data Preparation (Layer 2)
   └─> DataPreparationManager.prepareData(unifiedData)
       └─> DataPreparationPipeline.execute(unifiedData)
           ├─> DataCleaningPlugin.prepare(data) [if enabled]
           ├─> DataTransformationPlugin.prepare(data) [if enabled]
           ├─> DataAggregationPlugin.prepare(data) [if enabled]
           └─> DataValidationPlugin.prepare(data) [if enabled]
       └─> Returns prepared UnifiedDataSet

8. Data Adaptation (Layer 1)
   └─> EChartsAdapter.adapt(preparedData, 'bar', config.dataFormat)
       └─> Returns ECharts chart options

9. Rendering (Layer 1)
   └─> EChartsPlugin.render(container, chartOptions, config)
       └─> echartsInstance.setOption(chartOptions)
           └─> Chart rendered in DOM

10. Event Listener Setup
    └─> PluginRenderer sets up event listeners
        └─> eventBus.onTyped('data:updated', handleDataUpdate)

11. Polling Cycle (if configured)
    └─> HttpApiPlugin.fetchDataAndNotify() [periodic]
        └─> fetch('/api/data')
            └─> DataTransformer.toUnifiedFormat()
                └─> eventBus.emitTyped('data:updated', { data, pluginId })
                    └─> PluginRenderer.handleDataUpdate()
                        └─> EChartsPlugin.update(newData)
                            └─> Chart updated

12. User Interaction
    └─> User clicks chart element
        └─> EChartsPlugin.handleInteraction('click', elementId, data)
            └─> eventBus.emitTyped('plugin:interaction', event)
                └─> Other plugins receive interaction event
```

## Flow Summary Tables

### Data Flow Summary

| From Layer | To Layer | Data Type | Service/Method | Direction |
|------------|----------|-----------|----------------|-----------|
| Layer 4 | Layer 3 | Raw Data | `DataSourceManager.fetchData()` | ↓ |
| Layer 3 | Layer 3 | UnifiedDataSet | `DataTransformer.toUnifiedFormat()` | → |
| Layer 3 | Layer 2 | UnifiedDataSet | `DataPreparationManager.prepareData()` | ↓ |
| Layer 2 | Layer 3 | UnifiedDataSet | `DataPreparationPipeline.execute()` | ↑ |
| Layer 3 | Layer 1 | UnifiedDataSet | `RenderEngine.render()` | ↑ |
| Layer 1 | Layer 1 | Presentation Format | Plugin-specific adapter | → |
| Layer 1 | User | Rendered UI | DOM rendering | ↑ |

### Event Flow Summary

| Event Type | Emitter Layer | Receiver Layer | Purpose |
|------------|---------------|----------------|---------|
| `data:updated` | Layer 4 | Layer 1 | Notify data refresh |
| `data:requested` | Layer 1 | Layer 4 | Request data |
| `data:error` | Layer 4 | Layer 1 | Report data errors |
| `plugin:loaded` | Layer 3 | All | Plugin registration |
| `plugin:error` | All | Layer 3 | Error reporting |
| `plugin:interaction` | Layer 1 | Layer 1 | User interactions |
| `plugin:resize` | Layer 1 | Layer 1 | Container resize |
| `dashboard:page-changed` | Layer 3 | All | Page navigation |
| `dashboard:config-updated` | Layer 3 | All | Config changes |
| `system:error` | All | Layer 3 | System errors |

### Service Call Summary

| Service | Layer | Called By | Calls |
|---------|-------|-----------|-------|
| `DataSourceManager` | 3 | Layer 1, Components | Layer 4, `DataTransformer`, `DataPreparationManager` |
| `DataPreparationManager` | 3 | `DataSourceManager` | Layer 2, `DataPreparationPipeline` |
| `DataPreparationPipeline` | 3 | `DataPreparationManager` | Layer 2 plugins |
| `RenderEngine` | 3 | `PluginRenderer` | Layer 1 plugins |
| `EventBus` | 3 | All layers | None (event distribution) |
| `PluginSystem` | 3 | All layers | All layer plugins |
| `DataTransformer` | 3 | `DataSourceManager` | None (pure transformation) |

## Communication Patterns

### 1. Direct Service Calls (同步服务调用)

**Use Case**: Initial data loading, explicit operations
```typescript
// Layer 1 → Layer 3 → Layer 4
const data = await dataSourceManager.fetchData(config);
const prepared = await dataPreparationManager.prepareData(data);
await renderEngine.render(pluginId, container, prepared);
```

### 2. Event-Based Communication (事件通信)

**Use Case**: Asynchronous updates, cross-plugin communication
```typescript
// Layer 4 emits event
eventBus.emitTyped({
  type: 'data:updated',
  pluginId: 'data-source-1',
  data: unifiedData
});

// Layer 1 listens
eventBus.onTyped('data:updated', (event) => {
  if (event.pluginId === myDataSourceId) {
    updatePlugin(event.data);
  }
});
```

### 3. Plugin-to-Plugin Communication (插件间通信)

**Use Case**: Direct plugin interaction
```typescript
// Layer 1 → Layer 1 (via Core)
const result = await this.requestFromPlugin(
  'target-plugin-id',
  'getData',
  [params]
);
```

### 4. Broadcast/Subscribe (广播/订阅)

**Use Case**: One-to-many notifications
```typescript
// Publisher (Layer 1)
this.broadcastToPlugins('data-refresh', payload, {
  scope: 'dashboard'
});

// Subscribers (Layer 1)
this.subscribeToBroadcasts('data-refresh', (payload) => {
  // Handle refresh
});
```

## Error Handling Flow

```
Error Occurs
    ↓
┌─────────────────────────────────────────────────────────┐
│ 1. Error Detection                                      │
│    - Try-catch blocks                                   │
│    - Promise rejection handlers                         │
│    - Error boundaries                                   │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 2. Error Reporting                                      │
│    - eventBus.emitTyped('plugin:error', { ... })       │
│    - eventBus.emitTyped('system:error', { ... })       │
│    - Console logging                                    │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 3. Error Recovery                                       │
│    - Fallback to cached data                            │
│    - Retry with exponential backoff                     │
│    - Show error UI                                      │
│    - Continue with degraded functionality               │
└─────────────────────────────────────────────────────────┘
```

## Performance Optimization Flows

### Caching Flow

```
Data Request
    ↓
┌─────────────────────────────────────────────────────────┐
│ Check Cache (DataCachePlugin - Layer 2)                │
│    - Memory cache lookup                               │
│    - TTL validation                                     │
└─────────────────────────────────────────────────────────┘
    ↓ (cache miss)
┌─────────────────────────────────────────────────────────┐
│ Fetch Data                                              │
│    - DataSourceManager.fetchData()                     │
│    - DataPreparationManager.prepareData()               │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ Store in Cache                                          │
│    - DataCachePlugin.cache(data)                       │
└─────────────────────────────────────────────────────────┘
```

### Debouncing Flow

```
Multiple Update Requests
    ↓
┌─────────────────────────────────────────────────────────┐
│ Debounce Queue (RenderEngine - Layer 3)                │
│    - Collect updates within time window                │
│    - Merge update requests                              │
└─────────────────────────────────────────────────────────┘
    ↓ (after debounce period)
┌─────────────────────────────────────────────────────────┐
│ Execute Single Update                                  │
│    - Plugin.update(mergedData)                         │
└─────────────────────────────────────────────────────────┘
```

## Summary

The four-layer architecture provides:

1. **Clear Separation**: Each layer has distinct responsibilities
2. **Unidirectional Data Flow**: Data flows from Layer 4 → Layer 3 → Layer 2 → Layer 1
3. **Bidirectional Event Flow**: Events flow through EventBus enabling decoupled communication
4. **Centralized Control**: Core Layer orchestrates all operations
5. **Service Abstraction**: Layers interact through well-defined service interfaces
6. **Plugin Independence**: Plugins can be developed independently without modifying core

This architecture ensures scalability, maintainability, and extensibility while providing clear flow relationships for debugging and understanding the system.
