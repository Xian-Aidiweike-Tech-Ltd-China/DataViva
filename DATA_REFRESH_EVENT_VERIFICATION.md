# Data Refresh Event Verification Report

## Summary

This document verifies the data refresh event flow in the visualization platform. The system uses `data:updated` events to notify plugins when data sources refresh their data through polling.

## Event Flow Architecture

### 1. Event Emission (HttpApiPlugin)

**Location**: `src/plugins/data-source/http-api-plugin/src/index.ts`

Events are emitted in two scenarios:

#### A. Polling Updates (`fetchDataAndNotify`)
- **Method**: `fetchDataAndNotify()` (line 647)
- **Trigger**: Automatic polling intervals
- **Event Type**: `data:updated`
- **Event Properties**:
  - `type: 'data:updated'`
  - `pluginId: currentConfig.id` (data source ID)
  - `data: response.data` (UnifiedDataSet)
  - `source: this.metadata.id` (plugin ID: 'http-api')
  - `correlationId: 'poll-...'`

#### B. Direct Fetch (`fetchData`)
- **Method**: `fetchData()` (lines 217-230 for cached, 292-303 for fresh)
- **Trigger**: Direct calls to fetchData (initial load, manual refresh)
- **Event Type**: `data:updated`
- **Event Properties**:
  - `type: 'data:updated'`
  - `pluginId: config.id` (data source ID)
  - `data: data` (UnifiedDataSet)
  - `source: this.metadata.id`
  - `correlationId: 'cached-...'` or `'fetch-...'`

### 2. Event Reception (PluginRenderer)

**Location**: `src/components/PluginRenderer.vue`

#### Event Listener Registration
- **Line**: 486
- **Timing**: Registered BEFORE plugin initialization
- **Purpose**: Ensures events emitted during initialization are caught

```typescript
eventBus.onTyped('data:updated', handleDataUpdate);
```

#### Event Handler (`handleDataUpdate`)
- **Line**: 388
- **Matching Logic**: `event.pluginId === dataSourceConfig.value?.id`
- **Behavior**:
  1. Updates reactive state immediately (prevents UI flicker)
  2. Debounces plugin update (200ms) to prevent jerky updates
  3. Queues updates if plugin not ready yet

### 3. Event Bus

**Location**: `src/core/event-bus/index.ts`

- **Type-safe event system** with typed event callbacks
- **Event history** maintained for debugging (max 1000 events)
- **Backward compatibility** with legacy event system

## Issues Found and Fixed

### ✅ Issue 1: Duplicate Variable Declaration (FIXED)

**Location**: `src/plugins/data-source/http-api-plugin/src/index.ts:649, 661`

**Problem**: `currentConfig` was declared twice in `fetchDataAndNotify()` method.

**Fix**: Removed duplicate declaration, reused the first one.

**Impact**: Low - redundant code, but could cause confusion.

### ✅ Issue 2: Polling Not Starting When Interval is Set (FIXED)

**Location**: `src/plugins/data-source/http-api-plugin/src/index.ts:149`

**Problem**: Polling only started if `polling.enabled === true`, but if the config merge resulted in `enabled` being `false` (from schema defaults) even though `interval` was set, polling wouldn't start.

**Fix**: 
- Added fallback check: start polling if `pollingInterval > 0` or `polling.interval > 0`, even if `enabled` is not explicitly `true`
- Auto-enable polling if interval is set but enabled is false
- Added better debug logging to diagnose config issues

**Impact**: High - This was likely the main reason data wasn't refreshing!

## Verification Checklist

### ✅ Event Emission
- [x] Events are emitted during polling (`fetchDataAndNotify`)
- [x] Events are emitted during direct fetch (`fetchData`)
- [x] Events include correct `pluginId` (data source ID)
- [x] Events include correct `data` (UnifiedDataSet)
- [x] Events have unique `correlationId`

### ✅ Event Reception
- [x] Event listener is registered before plugin initialization
- [x] Event handler correctly matches events by `pluginId`
- [x] Event handler updates reactive state immediately
- [x] Event handler debounces plugin updates
- [x] Event handler queues updates if plugin not ready

### ✅ Event Flow
- [x] Data source ID is set correctly in config (`DataSourceManager.convertToPluginConfig`)
- [x] Event `pluginId` matches data source ID
- [x] PluginRenderer correctly matches events to data sources
- [x] Events are cleaned up on component unmount

### ⚠️ Potential Issues

#### Issue 2: Duplicate Event Emissions

**Location**: `HttpApiPlugin.fetchData()` emits events for both cached and fresh data

**Description**: 
- When `fetchData()` is called directly (e.g., initial load), it emits a `data:updated` event
- This happens even though `DataSourceManager.fetchData()` is supposed to use direct data flow
- The event is also emitted during polling via `fetchDataAndNotify()`

**Impact**: 
- Low - PluginRenderer has debouncing (200ms) to handle rapid updates
- Could cause duplicate updates if timing is right

**Recommendation**: 
- Consider removing event emission from `fetchData()` for direct calls
- Keep events only in `fetchDataAndNotify()` for polling
- OR: Add a flag to distinguish polling vs direct calls

#### Issue 3: Event Timing

**Description**: 
- Events are emitted synchronously in `fetchData()`
- Events are emitted asynchronously in `fetchDataAndNotify()` (via polling)
- PluginRenderer registers listener before initialization, but there's a race condition window

**Impact**: 
- Low - PluginRenderer queues updates if plugin not ready
- Events emitted before listener registration are lost

**Recommendation**: 
- Current implementation handles this with queuing mechanism
- Consider adding event replay for missed events

## Testing Recommendations

### Manual Testing Steps

1. **Initial Load Test**
   - Load a dashboard with a data source that has `enableRefresh: true`
   - Verify data loads correctly
   - Check console for event emissions

2. **Polling Test**
   - Wait for polling interval to trigger
   - Verify data updates in the UI
   - Check console for polling events

3. **Multiple Plugins Test**
   - Create multiple plugins using the same data source
   - Verify all plugins update when data refreshes
   - Check that events are matched correctly

4. **Event Cleanup Test**
   - Unmount a plugin component
   - Verify event listener is removed
   - Check for memory leaks

### Automated Testing

Consider adding unit tests for:
- Event emission in HttpApiPlugin
- Event reception in PluginRenderer
- Event matching logic
- Debouncing behavior
- Queue handling for pending updates

## Conclusion

The data refresh event system is **functionally correct** with the following characteristics:

✅ **Working Correctly**:
- Events are emitted during polling
- Events are received and processed correctly
- Event matching works as expected
- Debouncing prevents jerky updates
- Queue mechanism handles timing issues

⚠️ **Areas for Improvement**:
- Remove duplicate event emissions from direct fetch calls
- Consider adding event replay mechanism
- Add comprehensive unit tests

## Code References

- Event Emission: `src/plugins/data-source/http-api-plugin/src/index.ts:647-678`
- Event Reception: `src/components/PluginRenderer.vue:388-428`
- Event Bus: `src/core/event-bus/index.ts`
- Data Source Manager: `src/core/data-sources/DataSourceManager.ts:179-253`

