# Data Refresh Fix Summary

## Problem
Data was not refreshing automatically even when `enableRefresh: true` and `refreshInterval` were set in the dashboard configuration.

## Root Cause
The `HttpApiPlugin.initialize()` method only started polling if `polling.enabled === true`. However, due to config merging with schema defaults (which have `polling.enabled: false`), the polling might not start even when a valid `refreshInterval` was configured.

## Solution
Modified `HttpApiPlugin.initialize()` to:

1. **Check for polling interval**: Start polling if `pollingInterval > 0` or `polling.interval > 0`, even if `enabled` is not explicitly `true`
2. **Auto-enable polling**: If an interval is set but `enabled` is false, automatically enable polling
3. **Enhanced logging**: Added detailed debug logging to help diagnose config issues

## Changes Made

### File: `src/plugins/data-source/http-api-plugin/src/index.ts`

**Before:**
```typescript
if (currentConfig.polling?.enabled) {
  await this.startPolling(true);
} else {
  console.log(`Polling not started - polling.enabled is not true`);
}
```

**After:**
```typescript
const shouldStartPolling = currentConfig.polling?.enabled === true || 
                           (currentConfig.pollingInterval && currentConfig.pollingInterval > 0) ||
                           (currentConfig.polling?.interval && currentConfig.polling?.interval > 0);

if (shouldStartPolling) {
  // Auto-enable polling if interval is set but enabled is false
  if (!currentConfig.polling?.enabled && (currentConfig.pollingInterval > 0 || currentConfig.polling?.interval > 0)) {
    const interval = currentConfig.polling?.interval || currentConfig.pollingInterval;
    const updatedConfig = {
      ...currentConfig,
      polling: {
        enabled: true,
        interval: interval
      },
      pollingInterval: interval
    };
    super.setConfig(updatedConfig);
  }
  await this.startPolling(true);
}
```

## Testing
To verify the fix works:

1. **Check console logs**: Look for polling initialization messages:
   - `🔍 Polling config check for [dataSourceId]` - shows the config state
   - `✅ Auto-enabled polling for [dataSourceId]` - confirms auto-enable worked
   - `🚀 Starting polling for [dataSourceId]` - confirms polling started

2. **Verify polling**: After the refresh interval, you should see:
   - `⏰ Polling triggered for [dataSourceId]`
   - `✅ Polling fetch successful for [dataSourceId]`
   - `📥 Received data update event` in PluginRenderer

3. **Check data updates**: The UI should update automatically at the configured interval

## Related Files
- `src/plugins/data-source/http-api-plugin/src/index.ts` - Main fix
- `src/core/data-sources/DataSourceManager.ts` - Config conversion
- `src/plugins/data-source/BaseDataSourcePlugin.ts` - Config merging logic

