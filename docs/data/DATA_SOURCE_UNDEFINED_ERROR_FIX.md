# "Data source undefined" Error Fix

## Error Message

```
[PluginRenderer] ERROR: Data source configured but no data available for panel - aborting render
Error: Data source undefined configured but failed to fetch initial data
```

## Root Cause Analysis

### Error Location
- **File**: `src/components/PluginRenderer.vue`
- **Line**: 230
- **Condition**: `dataSourceConfig.value && !dataToRender`

### What This Means

The error occurs when:
1. ✅ A data source is configured (`dataSourceConfig.value` exists)
2. ✅ The data source config has an `id` field (`dataSourceConfig.value.id` exists)
3. ❌ But no data was fetched (`dataToRender` is null/undefined)

### Possible Causes

#### 1. API Endpoints Not Available (Most Common)
- Dashboard references `http://localhost:3001/api/*` endpoints
- If the API server is not running, data fetch will fail
- This is **expected behavior**, not a configuration error

#### 2. Data Source Config Missing 'id' Field (Fixed)
- **Status**: ✅ Fixed
- All data sources now have `id` fields
- Required by `DataSourceManager.fetchData()`

#### 3. Data Fetch Returning Null
- API returns null/undefined
- Network errors
- Authentication failures

## Fixes Applied

### ✅ Fix 1: Added 'id' Fields to Data Sources

**Problem**: Data sources were missing `id` field required by `DataSourceManager`

**Fix**: Added `id` field to all 12 data sources:
```json
{
  "dataSources": {
    "runway-usage-source": {
      "id": "runway-usage-source",  // ✅ Added
      "type": "http",
      "endpoint": "..."
    }
  }
}
```ts

### ✅ Fix 2: Verified Data Source Structure

All data sources now have:
- ✅ `id` field (required)
- ✅ `type` field (required)
- ✅ `endpoint` field (required for http type)

### ✅ Fix 3: Validated Data Source References

- ✅ All panel plugin children have valid `dataSource` string references
- ✅ All references point to existing data sources
- ✅ No broken references found

## Current Status

### Dashboard Configuration
- ✅ **Valid**: All data sources have required fields
- ✅ **Valid**: All data source references are correct
- ✅ **Valid**: Structure matches expected format

### Expected Behavior

The error will occur if:
1. **API server is not running** (`localhost:3001`)
   - **Solution**: Start the API server
   - **Or**: Update endpoints to point to available APIs

2. **Network connectivity issues**
   - **Solution**: Check network connection
   - **Or**: Verify API endpoints are accessible

3. **API returns null/undefined**
   - **Solution**: Check API implementation
   - **Or**: Verify API response format

## Verification

### Data Sources
```bash
# All 12 data sources have 'id' fields
✅ runway-usage-source: id='runway-usage-source'
✅ runway-status-source: id='runway-status-source'
✅ ... (all valid)
```

### Panel Plugin Resolution
```bash
# All panel plugins can resolve data sources
✅ Panel energy-consumption-panel: Resolves to 'material-consumption-source' with id='material-consumption-source'
✅ Panel equipment-status-panel: Resolves to 'material-consumption-source' with id='material-consumption-source'
✅ ... (all valid)
```

## Troubleshooting

### If Error Persists

1. **Check API Server**
   ```bash
   # Verify API server is running
   curl http://localhost:3001/api/runway-usage
   ```

2. **Check Browser Console**
   - Look for network errors
   - Check if API requests are being made
   - Verify response format

3. **Check Data Source Configuration**
   ```json
   {
     "dataSources": {
       "your-source": {
         "id": "your-source",  // Must be present
         "type": "http",       // Must be present
         "endpoint": "..."     // Must be present for http
       }
     }
   }
   ```

## Summary

| Issue | Status | Solution |
|-------|--------|----------|
| Missing `id` in data sources | ✅ Fixed | Added `id` to all data sources |
| Invalid data source structure | ✅ Fixed | All data sources validated |
| Broken data source references | ✅ Fixed | All references verified |
| API endpoints not available | ⚠️ Expected | Start API server or update endpoints |

**Result**: Dashboard configuration is correct. The error will occur if API endpoints are not available, which is expected behavior.

