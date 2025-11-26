# Data Flow Diagnostic Report

**Issue:** No data appears on charts and tables when dashboard opens

**Date:** $(date)

---

## Data Flow Analysis

### 1. Initial Data Fetching ✅

**Location:** `src/components/PluginRenderer.vue` (lines 361-415)

**Flow:**
1. ✅ Data source config is resolved
2. ✅ `dataSourceManager.fetchData()` is called (line 379)
3. ✅ Data is stored in `dataSourceData.value` (line 392)
4. ✅ Event listener is registered (line 399)

**Potential Issue:** The data is fetched and stored, but there might be a timing issue where `initializePlugin()` is called before `dataSourceData.value` is properly set.

### 2. Data Source Event Emission ⚠️

**Location:** `src/plugins/data-source/http-api-plugin/src/index.ts` (lines 494-523)

**Flow:**
1. ✅ Events are emitted during polling operations
2. ✅ Events include `pluginId` matching data source config ID
3. ⚠️ **ISSUE FOUND**: Events are only emitted during polling, NOT during initial fetch

**Problem:** The initial `fetchData()` call does NOT emit a `data:updated` event. Events are only emitted during polling intervals.

### 3. Plugin Data Reception ⚠️

**Location:** `src/components/PluginRenderer.vue` (lines 186-211)

**Flow:**
1. ✅ `initializePlugin()` determines `dataToRender` from `dataSourceData.value`
2. ✅ Data is passed to `renderEngine.render()`
3. ⚠️ **POTENTIAL ISSUE**: If `dataSourceData.value` is undefined/null at render time, no data is passed

**Problem:** There might be a race condition where `initializePlugin()` is called before `dataSourceData.value` is set, even though the fetch happens first.

---

## Root Cause Analysis

### Issue #1: Initial Data Not Passed to Plugin

**Problem:**
- Data is fetched and stored in `dataSourceData.value` (line 392)
- But `initializePlugin()` uses `dataSourceData.value` which might be undefined due to Vue reactivity timing
- The code tries to use `fetchedInitialData` from closure (line 442-444), but `initializePlugin()` doesn't use it

**Evidence:**
```typescript
// Line 196: Uses reactive ref
const dataToRender = dataSourceConfig.value ? dataSourceData.value : props.dataBinding;

// Line 442-444: Sets reactive ref but initializePlugin() already called
if (fetchedInitialData && dataSourceConfig.value) {
  dataSourceData.value = fetchedInitialData;
}
```ts

**Fix Needed:** Pass `fetchedInitialData` directly to `initializePlugin()` instead of relying on reactive ref.

### Issue #2: No Event Emission on Initial Fetch

**Problem:**
- `HttpApiPlugin.fetchDataAndNotify()` only emits events during polling
- Initial fetch via `DataSourceManager.fetchData()` does NOT emit events
- This means if a plugin listens to events, it won't receive initial data

**Evidence:**
- `DataSourceManager.fetchData()` returns data directly (line 283) - no event emission
- `HttpApiPlugin.fetchDataAndNotify()` emits events (line 508) - but only called during polling

**Fix Needed:** Either:
1. Emit event after initial fetch, OR
2. Ensure initial data is passed directly (current approach, but needs fixing)

---

## Recommended Fixes

### Fix #1: Pass Initial Data Directly to Plugin

**File:** `src/components/PluginRenderer.vue`

**Change:**
```typescript
// Current (line 196):
const dataToRender = dataSourceConfig.value ? dataSourceData.value : props.dataBinding;

// Fixed:
const dataToRender = (() => {
  // Use fetchedInitialData from closure if available (most reliable)
  if (fetchedInitialData && dataSourceConfig.value) {
    return fetchedInitialData;
  }
  // Fall back to reactive ref
  return dataSourceConfig.value ? dataSourceData.value : props.dataBinding;
})();
```ts

### Fix #2: Ensure Data is Available Before Plugin Initialization

**File:** `src/components/PluginRenderer.vue`

**Change:**
```typescript
// After data fetch (line 394), ensure data is set before initializePlugin
if (fetchedInitialData && dataSourceConfig.value) {
  dataSourceData.value = fetchedInitialData;
  // Small delay to ensure reactivity has updated
  await new Promise(resolve => setTimeout(resolve, 0));
}

// Then call initializePlugin
await initializePlugin();
```ts

### Fix #3: Add Debug Logging

**File:** `src/components/PluginRenderer.vue`

**Add:**
```typescript
// In initializePlugin, before render:
console.log(`[PluginRenderer] Rendering ${props.pluginId} with data:`, {
  hasDataSource: !!dataSourceConfig.value,
  dataSourceId: dataSourceConfig.value?.id,
  dataAvailable: !!dataToRender,
  dataType: dataToRender ? typeof dataToRender : 'undefined',
  dataKeys: dataToRender && typeof dataToRender === 'object' ? Object.keys(dataToRender) : []
});
```

---

## Testing Checklist

- [ ] Verify data is fetched successfully (check console logs)
- [ ] Verify `dataSourceData.value` is set after fetch
- [ ] Verify `dataToRender` has data when `initializePlugin()` is called
- [ ] Verify plugin receives data in `render()` method
- [ ] Verify plugin processes data correctly
- [ ] Check browser console for errors
- [ ] Check network tab for API calls

---

## Next Steps

1. Implement Fix #1 (pass initial data directly)
2. Add debug logging to trace data flow
3. Test with a simple dashboard
4. Verify data appears in charts/tables
5. Check event emission for polling updates

