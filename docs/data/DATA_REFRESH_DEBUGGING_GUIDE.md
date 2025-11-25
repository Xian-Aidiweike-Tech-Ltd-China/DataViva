# Data Refresh Debugging Guide

## Overview
This guide helps diagnose why data refresh events are not updating charts and cards.

## Debugging Steps

### 1. Check if Polling is Starting

Look for these console messages when the dashboard loads:

```
[http-api] 🔍 Polling config check for [dataSourceId]: {...}
[http-api] ✅ Auto-enabled polling for [dataSourceId] (interval: 10000ms)
[http-api] 🚀 Starting polling for [dataSourceId] (endpoint: default, interval: 10000ms)
[http-api] ✅ Polling timer started for [dataSourceId]
```

**If you DON'T see these messages:**
- Polling is not starting
- Check if `enableRefresh: true` is set in the data source config
- Check if `refreshInterval` is set and > 0
- Check the polling config in the console log output

### 2. Check if Events are Being Emitted

After the refresh interval, look for:

```
[http-api] ⏰ Polling triggered for [dataSourceId] (endpoint: default)
[http-api] ✅ Polling fetch successful for [dataSourceId] (endpoint: default)
```

**If you DON'T see these messages:**
- Polling is not triggering
- Check if the interval timer is running
- Check for errors in the fetch request

### 3. Check if Events are Being Received

Look for:

```
[PluginRenderer] 📥 Received data:updated event for plugin [pluginId]: {
  eventPluginId: "...",
  dataSourceConfigId: "...",
  matches: true/false,
  hasData: true/false,
  pluginInstanceReady: true/false
}
```

**If you DON'T see this message:**
- Events are not being received
- Check if event listener is registered (should happen during component mount)
- Check if event bus is working

**If `matches: false`:**
- Event `pluginId` doesn't match `dataSourceConfigId`
- This is the most common issue!
- Check that the data source ID in the event matches the data source ID in the plugin config

### 4. Check if Plugin Update is Being Called

Look for:

```
[PluginRenderer] ✅ Event matches data source for [pluginId], processing update...
[PluginRenderer] 🔄 Updating plugin [pluginId] with new data...
[PluginRenderer] updatePluginData called for [pluginId]: {...}
[PluginRenderer] Calling renderEngine.update for [pluginId]...
[PluginRenderer] ✅ renderEngine.update completed for [pluginId]
```

**If you DON'T see these messages:**
- Event matched but update wasn't triggered
- Check if `pluginInstance` is ready
- Check if context exists

### 5. Check if Plugin's update() Method is Called

For ECharts plugins, look for:
```
[echarts] update() called: { hasChart: true, hasData: true, ... }
```

For Card plugins, look for:
```
[card] update() called: { hasApp: true, hasReactiveState: true, ... }
```

**If you DON'T see these messages:**
- `renderEngine.update()` is not calling the plugin's `update()` method
- Check if the plugin instance is correctly registered in render engine

## Common Issues and Solutions

### Issue 1: Event pluginId Mismatch

**Symptoms:**
- Events are emitted but `matches: false` in console
- `eventPluginId` doesn't match `dataSourceConfigId`

**Solution:**
- Verify the data source ID in the dashboard config matches the ID used in the plugin's data source config
- Check that `DataSourceManager.convertToPluginConfig()` is setting `pluginConfig.id = config.id` correctly

### Issue 2: Polling Not Starting

**Symptoms:**
- No polling initialization messages
- No polling trigger messages

**Solution:**
- Ensure `enableRefresh: true` is set in data source config
- Ensure `refreshInterval` is set and > 0
- Check the polling config in the console log

### Issue 3: Plugin Instance Not Ready

**Symptoms:**
- `pluginInstanceReady: false` in event log
- Update is queued but never processed

**Solution:**
- Check if plugin initialization completed successfully
- Check for errors during plugin render
- Verify `processPendingDataUpdates()` is called after initialization

### Issue 4: Context Not Found

**Symptoms:**
- `Context not found for [pluginId]` warning
- Update is skipped

**Solution:**
- Check if plugin was rendered successfully
- Verify `enginePluginId` is correct
- Check if render engine context exists

### Issue 5: Data Not Changing

**Symptoms:**
- All events and updates are working
- But UI doesn't change

**Solution:**
- Check if the API is actually returning different data
- Verify the plugin's `update()` method is processing the data correctly
- Check if data transformation is working correctly

## Quick Diagnostic Checklist

Run through this checklist in order:

- [ ] Polling starts (see step 1)
- [ ] Events are emitted (see step 2)
- [ ] Events are received (see step 3)
- [ ] Events match data source ID (`matches: true`)
- [ ] Plugin update is called (see step 4)
- [ ] Plugin's update() method is called (see step 5)
- [ ] Data actually changes in the API response

## Enabling More Detailed Logging

If you need even more detail, you can temporarily add logging to:

1. `src/core/event-bus/index.ts` - `emitTyped()` method
2. `src/core/render-engine/index.ts` - `update()` method
3. `src/plugins/data-source/http-api-plugin/src/index.ts` - `fetchDataAndNotify()` method

## Next Steps

Once you identify where the flow breaks, check the corresponding code section:

- **Polling not starting**: Check `HttpApiPlugin.initialize()`
- **Events not emitted**: Check `HttpApiPlugin.fetchDataAndNotify()`
- **Events not received**: Check `PluginRenderer.onMounted()` event listener registration
- **Events don't match**: Check data source ID configuration
- **Update not called**: Check `PluginRenderer.handleDataUpdate()`
- **Plugin update not working**: Check plugin's `update()` method implementation

