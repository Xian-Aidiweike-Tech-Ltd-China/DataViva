# Data Refresh Testing Instructions

## Services Running

- **Mock API**: http://localhost:3001 (provides test data endpoints)
- **Vite Dev Server**: http://localhost:3002 (main application)
- **Browser**: Should open automatically to http://localhost:3002

## Testing Data Refresh

### 1. Open Browser Console
- Press F12 or right-click → Inspect → Console tab
- Keep the console open to see debug logs

### 2. Check Initial Load
Look for these messages when the page loads:

```
[http-api] 🔍 Polling config check for [dataSourceId]: {...}
[http-api] ✅ Auto-enabled polling for [dataSourceId] (interval: 10000ms)
[http-api] 🚀 Starting polling for [dataSourceId] (endpoint: default, interval: 10000ms)
[http-api] ✅ Polling timer started for [dataSourceId]
```

### 3. Wait for Refresh Interval
- Check your dashboard config for `refreshInterval` (usually 10000ms = 10 seconds)
- After the interval, you should see:

```
[http-api] ⏰ Polling triggered for [dataSourceId] (endpoint: default)
[http-api] ✅ Polling fetch successful for [dataSourceId]
[http-api] 📤 Emitting data:updated event for data source [dataSourceId]
[http-api] ✅ Event emitted successfully for [dataSourceId]
```

### 4. Check Event Reception
Look for:

```
[PluginRenderer] 📥 Received data:updated event for plugin [pluginId]: {
  eventPluginId: "...",
  dataSourceConfigId: "...",
  matches: true/false,
  ...
}
```

**⚠️ IMPORTANT**: If `matches: false`, the event won't update the plugin. Check that:
- `eventPluginId` matches `dataSourceConfigId`
- The data source ID in the dashboard config matches the ID used in events

### 5. Check Plugin Updates
Look for:

```
[PluginRenderer] ✅ Event matches data source for [pluginId]
[PluginRenderer] 🔄 Updating plugin [pluginId] with new data...
[PluginRenderer] updatePluginData called for [pluginId]
[PluginRenderer] Calling renderEngine.update for [pluginId]...
[echarts] update() called: {...}
[PluginRenderer] ✅ renderEngine.update completed for [pluginId]
```

### 6. Verify UI Updates
- Charts should update with new data
- Cards should show updated values
- No full page refresh should occur

## Common Issues

### Issue: No Polling Messages
**Solution**: Check that `enableRefresh: true` and `refreshInterval > 0` in data source config

### Issue: Events Emitted But Not Received
**Solution**: 
- Check if event listener is registered (should happen on component mount)
- Verify event bus is working
- Check for JavaScript errors

### Issue: Events Received But `matches: false`
**Solution**: 
- Verify data source ID in dashboard config matches the ID in events
- Check `eventPluginId` vs `dataSourceConfigId` in console logs

### Issue: Plugin Update Not Called
**Solution**:
- Check if `pluginInstance` is ready
- Verify `enginePluginId` is correct
- Check if context exists in render engine

### Issue: Plugin update() Called But UI Doesn't Change
**Solution**:
- Check if API is returning different data
- Verify data transformation is working
- Check plugin's update() method implementation

## Debugging Commands

Check server logs:
```bash
tail -f /tmp/dev-all.log | grep -E "Polling|Event|update"
```

Check mock-api logs:
```bash
tail -f /tmp/mock-api.log
```

## Next Steps

If data refresh is still not working:
1. Share the console logs (especially the event matching logs)
2. Check the browser Network tab to see if API calls are being made
3. Verify the data source configuration in the dashboard JSON

