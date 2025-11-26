# Data Flow vs Event Flow Separation

## Current Problem

The platform currently mixes direct data flow with event-based flow, causing:

1. **Duplication**: Both `HttpApiPlugin` and `DataSourceManager` emit `data:updated` events
2. **Confusion**: Initial data fetch uses direct calls, but polling uses events
3. **Inefficiency**: Data may be processed twice (once via direct call, once via event)
4. **Race Conditions**: Events may arrive before plugin is ready to handle them

## Proposed Architecture

### 1. Direct Data Flow (Synchronous, Controlled)

**Purpose**: Deterministic, controlled data delivery for initial loads and synchronous operations.

**Use Cases**:
- Initial plugin render with data
- Explicit data fetching (`DataSourceManager.fetchData()`)
- Controlled data updates via `plugin.update(data)`
- Parent-to-child data passing (Panel → Child plugins)

**Characteristics**:
- Synchronous or awaited async calls
- Direct parameter passing
- Deterministic execution order
- No event overhead

**Example**:
```typescript
// Initial render with direct data
const data = await dataSourceManager.fetchData(config);
await renderEngine.render(pluginId, container, data, options);

// Explicit update
await renderEngine.update(pluginId, newData);
```ts

### 2. Event Flow (Asynchronous, Decoupled)

**Purpose**: Asynchronous notifications, cross-plugin communication, and audit/logging.

**Use Cases**:
- Polling-based data updates (automatic refreshes)
- Cross-plugin data synchronization (one plugin's data update affects others)
- Audit logging and monitoring
- Real-time data streams
- Decoupled notifications (don't know who needs the data)

**Characteristics**:
- Fire-and-forget pattern
- Multiple potential subscribers
- Asynchronous delivery
- Can include metadata (timestamp, source, correlationId)

**Example**:
```typescript
// Data source plugin emits event after polling
eventBus.emitTyped({
  type: 'data:updated',
  pluginId: 'energy-consumption-source',
  data: unifiedData,
  timestamp: Date.now()
});

// Multiple plugins can listen
eventBus.onTyped('data:updated', (event) => {
  if (event.pluginId === myDataSourceId) {
    updatePlugin(event.data);
  }
});
```ts

## Implementation Strategy

### Phase 1: Clean Up Duplication

1. **Remove event emission from `DataSourceManager.fetchData()`**
   - This method should only return data directly
   - Events should only come from polling/subscription mechanisms

2. **Keep events only in polling/async operations**
   - `HttpApiPlugin` emits events during polling intervals
   - Events represent "something changed, interested parties should know"

### Phase 2: Clear Separation

```
┌─────────────────────────────────────────────────────────────┐
│                    INITIAL RENDER                           │
│                                                             │
│  DataSourceManager.fetchData()                             │
│           ↓                                                 │
│  Returns UnifiedDataSet directly                           │
│           ↓                                                 │
│  PluginRenderer passes to renderEngine.render(data)        │
│           ↓                                                 │
│  Plugin receives data via render(container, data, config)  │
│                                                             │
│  ✅ Direct, synchronous, deterministic                      │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                    POLLING UPDATES                          │
│                                                             │
│  HttpApiPlugin polling interval                            │
│           ↓                                                 │
│  fetchDataAndNotify()                                      │
│           ↓                                                 │
│  eventBus.emitTyped('data:updated')                        │
│           ↓                                                 │
│  PluginRenderer.handleDataUpdate(event)                    │
│           ↓                                                 │
│  renderEngine.update(pluginId, event.data)                 │
│                                                             │
│  ✅ Event-driven, asynchronous, decoupled                  │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                    CROSS-PLUGIN                             │
│                                                             │
│  Plugin A emits 'plugin:interaction'                       │
│           ↓                                                 │
│  eventBus broadcasts event                                 │
│           ↓                                                 │
│  Plugin B receives event                                   │
│           ↓                                                 │
│  Plugin B reacts to interaction                            │
│                                                             │
│  ✅ Event-driven, decoupled, extensible                    │
└─────────────────────────────────────────────────────────────┘
```

### Phase 3: Guidelines

**When to use Direct Data Flow:**
- ✅ Initial plugin render
- ✅ Explicit data fetch operations
- ✅ Parent-child data passing
- ✅ Synchronous operations
- ✅ When you need return values/errors

**When to use Event Flow:**
- ✅ Automatic polling updates
- ✅ Cross-plugin communication
- ✅ Real-time data streams
- ✅ Audit logging
- ✅ When recipients are unknown or multiple
- ✅ When you need metadata (timestamps, correlation IDs)

## Migration Plan

### Step 1: Remove Duplicate Event Emission

**Before** (in `DataSourceManager.fetchData()`):
```typescript
async fetchData(config: DataSourceConfig, query?: any): Promise<UnifiedDataSet> {
  const unifiedData = await instance.fetchData(query);
  // ... transform data ...
  
  // ❌ REMOVE THIS - causes duplication
  eventBus.emitTyped({
    type: 'data:updated',
    pluginId: config.id,
    data: unifiedData
  });
  
  return unifiedData;
}
```ts

**After**:
```typescript
async fetchData(config: DataSourceConfig, query?: any): Promise<UnifiedDataSet> {
  const unifiedData = await instance.fetchData(query);
  // ... transform data ...
  
  // ✅ Only return data, no event emission
  return unifiedData;
}
```ts

### Step 2: Keep Events in Polling Only

**HttpApiPlugin** should continue emitting events during polling:
```typescript
// ✅ This is correct - polling is async notification
private async fetchDataAndNotify(endpointKey: string, config?: any): Promise<void> {
  const response = await this.fetchData({ endpoint: endpointKey });
  if (response.data && !response.errors) {
    // Notify subscribers via callbacks (direct)
    this.notifySubscribers(response.data);
    
    // Emit event for PluginRenderer (event-based)
    eventBus.emitTyped({
      type: 'data:updated',
      pluginId: config.id,
      data: response.data
    });
  }
}
```ts

### Step 3: Update Documentation

- Document when to use direct flow vs event flow
- Provide clear examples
- Update architecture diagrams

## Benefits

1. **Clear Intent**: Developers know when to use which mechanism
2. **No Duplication**: Data processed once, events emitted once
3. **Better Performance**: Direct flow avoids event overhead for initial loads
4. **Easier Debugging**: Clear data flow path for each use case
5. **Type Safety**: Direct calls have stronger typing than events

## Example: Complete Flow

```typescript
// INITIAL RENDER (Direct Flow)
onMounted(async () => {
  // 1. Fetch data directly
  const data = await dataSourceManager.fetchData(dataSourceConfig);
  
  // 2. Pass directly to render
  await renderEngine.render(pluginId, container, data, options);
  
  // 3. After plugin is ready, subscribe to polling updates
  eventBus.onTyped('data:updated', handleDataUpdate);
});

// POLLING UPDATE (Event Flow)
const handleDataUpdate = (event: DataUpdatedEvent) => {
  if (event.pluginId === dataSourceConfig.id) {
    // Update plugin with event data
    renderEngine.update(pluginId, event.data);
  }
};
```

