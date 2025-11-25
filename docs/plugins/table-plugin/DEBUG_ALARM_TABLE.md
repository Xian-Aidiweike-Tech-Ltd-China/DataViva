# Debugging Alarm Data Table

## Check Browser Console

Open browser DevTools (F12) and look for these logs:

### 1. Data Source Initialization
Look for:
```
[DataSourceManager] Config change detected for alarm-data-source: interval 10000 -> 2000, updating instance
[HttpApiPlugin] Restarting polling with interval: 2000ms
[HttpApiPlugin] Starting polling for alarm-data-source (endpoint: default) with interval: 2000ms
```

### 2. Polling Activity
Every 2 seconds, you should see:
```
[HttpApiPlugin] 🚀 Starting new HTTP request for alarm-data-source
[HttpApiPlugin] Polling error for endpoint default: ...
```
OR
```
[PluginRenderer] ✅ Received data for plugin alarm-table, data source alarm-data-source
```

### 3. Data Updates
Look for:
```
[PluginRenderer] 📡 Calling fetchData for plugin alarm-table, data source alarm-data-source
[PluginRenderer] ✅ Received data for plugin alarm-table, data source alarm-data-source
```

## Check Network Tab

1. Open Network tab in DevTools
2. Filter by "alarm-data"
3. You should see requests to `http://localhost:3001/api/alarm-data` every 2 seconds
4. Check:
   - Status code (should be 200)
   - Response body (should contain array of alarm objects)
   - Response format should match: `[{level, event, status, time}, ...]`

## Common Issues

### Issue 1: API Not Running
**Symptom**: Network requests fail with "Failed to fetch" or CORS errors
**Solution**: Ensure API server is running on `http://localhost:3001`

### Issue 2: Wrong Data Format
**Symptom**: Table shows "No data available" but API returns data
**Check**: API response should be an array:
```json
[
  {"level": "high", "event": "Alert 1", "status": "active", "time": "2024-01-01 10:00:00"},
  {"level": "medium", "event": "Alert 2", "status": "resolved", "time": "2024-01-01 10:01:00"}
]
```

### Issue 3: Polling Not Starting
**Symptom**: No network requests in Network tab
**Check Console**: Look for polling start logs
**Solution**: Check if instance was created correctly

### Issue 4: Wrong Refresh Interval
**Symptom**: Requests happen every 10 seconds instead of 2
**Check**: 
- Console should show "interval: 2000ms"
- Network tab should show requests every 2 seconds

## Quick Test

1. Open browser console
2. Type: `dataSourceManager.getActiveInstances()`
3. Should return: `["http-alarm-data-source"]`
4. Check if polling is active by looking at Network tab

## Expected Behavior

✅ **Working correctly:**
- Network requests every 2 seconds
- Table shows data (if API returns data)
- Console shows polling logs every 2 seconds
- No "No data available" if API returns data

❌ **Not working:**
- No network requests
- Requests every 10 seconds (wrong interval)
- "No data available" when API has data
- Console errors about failed requests


