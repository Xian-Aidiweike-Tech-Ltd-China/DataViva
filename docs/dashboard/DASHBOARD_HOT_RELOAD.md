# Dashboard Hot Reload

## Overview

The dashboard system now supports **hot reload** for JSON configuration files. When you edit dashboard JSON files, the application automatically detects changes and reloads the dashboard without requiring a manual page refresh.

## Features

✅ **Automatic Change Detection** - Monitors dashboard files for changes  
✅ **ETag Support** - Uses HTTP ETag headers when available (most efficient)  
✅ **Last-Modified Support** - Falls back to Last-Modified headers  
✅ **Content Hash Fallback** - Uses content hashing when headers aren't available  
✅ **Split File Support** - Monitors all files in split dashboard mode  
✅ **Debouncing** - Prevents rapid reloads when multiple files change  
✅ **Production Ready** - Works in both development and production modes (enabled by default)  

## How It Works

### Change Detection Methods

The hot reloader uses three methods to detect changes (in order of preference):

1. **ETag Headers** (Most Efficient)
   - Uses HTTP `ETag` response headers
   - Server must support ETag headers
   - No need to download file content

2. **Last-Modified Headers**
   - Uses HTTP `Last-Modified` response headers
   - Compares modification timestamps
   - No need to download file content

3. **Content Hash** (Fallback)
   - Downloads file content and computes hash
   - Works even if server doesn't send ETag/Last-Modified
   - Uses SHA-256 hash (truncated to 16 chars for performance)

### Polling Interval

- **Default**: Checks every 2 seconds
- **Configurable**: Via `DashboardHotReloader` constructor
- **Debounce**: 500ms delay before reloading after change detected

## Configuration

### Automatic (Default)

Hot reload is **enabled by default** in both development and production modes:

```typescript
// src/utils/dashboard-hot-reload.ts
export const dashboardHotReloader = new DashboardHotReloader({
  enabled: import.meta.env.VITE_DASHBOARD_HOT_RELOAD !== 'false', // Enabled by default
  interval: parseInt(import.meta.env.VITE_DASHBOARD_HOT_RELOAD_INTERVAL || '2000', 10),
  debounceMs: parseInt(import.meta.env.VITE_DASHBOARD_HOT_RELOAD_DEBOUNCE || '500', 10),
  useETag: true, // Use ETag headers when available
});
```ts

**Environment Variables:**
- `VITE_DASHBOARD_HOT_RELOAD` - Set to `"false"` to disable hot reload (default: enabled)
- `VITE_DASHBOARD_HOT_RELOAD_INTERVAL` - Polling interval in milliseconds (default: `2000`)
- `VITE_DASHBOARD_HOT_RELOAD_DEBOUNCE` - Debounce time in milliseconds (default: `500`)

### Manual Configuration

You can customize the hot reloader:

```typescript
import { DashboardHotReloader } from '@/utils/dashboard-hot-reload';

const customReloader = new DashboardHotReloader({
  enabled: true,
  interval: 1000, // Check every 1 second
  debounceMs: 300, // Wait 300ms before reloading
  useETag: true,
});
```ts

## Usage

### Automatic (Default)

Hot reload is automatically started when the dashboard loads:

```typescript
// src/App.vue
await loadDemoDashboard(); // Hot reload starts automatically
```

### Manual Control

```typescript
import { dashboardHotReloader } from '@/utils/dashboard-hot-reload';

// Start watching
dashboardHotReloader.startWatching(
  '/demo-dashboard-split/',
  'split',
  (dashboard) => {
    // Reload callback
    dashboardStore.setDashboard(dashboard);
  }
);

// Stop watching
dashboardHotReloader.stopWatching();
```ts

## Supported Modes

### Single File Mode

Watches a single JSON file:
- Monitors: `demo-dashboard.json`
- Change detection: ETag, Last-Modified, or content hash

### Split File Mode

Watches all files in the split dashboard:
- Monitors: `manifest.json` + all referenced files
- Files watched:
  - `manifest.json`
  - `metadata.json`
  - `dataSources.json`
  - `theme.json`
  - `navigation.json`
  - `globalBackground.json`
  - `header.json`
  - `layout.json`
  - `errorHandling.json`
  - `pages/*.json` (all page files)

## Console Output

When hot reload is active, you'll see console messages:

```
[DashboardHotReload] Started watching dashboard: /demo-dashboard-split/ (mode: split)
[DashboardHotReload] Change detected in /demo-dashboard-split/metadata.json (ETag changed)
[DashboardHotReload] Reloading dashboard: /demo-dashboard-split/
[DashboardHotReload] ✅ Dashboard reloaded successfully
[App] Dashboard hot-reloaded
```

## Performance Considerations

### Polling Overhead

- **Default interval**: 2 seconds
- **HEAD requests**: Used when possible (minimal data transfer)
- **Content hashing**: Only used as fallback
- **Debouncing**: Prevents multiple reloads for rapid changes

### Optimization Tips

1. **Use ETag Headers**: Configure your server to send ETag headers for JSON files
2. **Adjust Interval**: Increase interval to reduce polling frequency (e.g., `VITE_DASHBOARD_HOT_RELOAD_INTERVAL=5000`)
3. **Disable if Needed**: Set `VITE_DASHBOARD_HOT_RELOAD=false` to disable hot reload

## Server Configuration

### Recommended: Enable ETag Support

For best performance, configure your server to send ETag headers:

**Vite (Development Server)**
- ETag support is enabled by default
- No configuration needed

**Nginx**
```nginx
location ~ \.json$ {
    etag on;
    expires off;
    add_header Cache-Control "no-cache";
}
```

**Apache**
```apache
<FilesMatch "\.json$">
    FileETag MTime Size
    Header set Cache-Control "no-cache"
</FilesMatch>
```ts

## Troubleshooting

### Hot Reload Not Working

1. **Check Console**: Look for `[DashboardHotReload]` messages
2. **Verify Mode**: Ensure you're in development mode (`import.meta.env.DEV === true`)
3. **Check Network**: Verify files are accessible (no CORS issues)
4. **Server Support**: Ensure server supports HEAD requests or provides ETag/Last-Modified headers

### Too Many Reloads

- **Increase Debounce**: Set `debounceMs` to a higher value (e.g., 1000ms)
- **Increase Interval**: Set `interval` to a higher value (e.g., 5000ms)

### Reloads Not Detecting Changes

- **Check Headers**: Verify server sends ETag or Last-Modified headers
- **Content Hash**: If headers aren't available, content hashing will be used automatically
- **File Permissions**: Ensure files are readable

## Limitations

1. **Browser Only**: Hot reload works in browser environment (not Node.js)
2. **CORS**: Requires CORS headers if files are on different domain
3. **HEAD Requests**: Some servers may not support HEAD requests (falls back to GET)
4. **Network Latency**: Polling interval should account for network latency
5. **Server Configuration**: Requires server to support ETag/Last-Modified headers or content hash comparison

## API Reference

### `DashboardHotReloader`

```typescript
class DashboardHotReloader {
  constructor(config: DashboardHotReloadConfig);
  startWatching(url: string, mode: 'auto' | 'single' | 'split', onReload: (dashboard: DashboardConfig) => void): void;
  stopWatching(): void;
}
```

### `DashboardHotReloadConfig`

```typescript
interface DashboardHotReloadConfig {
  enabled: boolean;
  interval?: number; // Polling interval in ms (default: 2000)
  debounceMs?: number; // Debounce time in ms (default: 500)
  useETag?: boolean; // Use ETag headers (default: true)
}
```

## Examples

### Basic Usage (Automatic)

```typescript
// src/App.vue - Already implemented
await loadDemoDashboard(); // Hot reload starts automatically
```

### Custom Configuration

```typescript
import { DashboardHotReloader } from '@/utils/dashboard-hot-reload';

const reloader = new DashboardHotReloader({
  enabled: true,
  interval: 1000, // Check every second
  debounceMs: 300, // Wait 300ms before reloading
});

reloader.startWatching(
  '/my-dashboard/',
  'split',
  (dashboard) => {
    console.log('Dashboard updated!', dashboard);
  }
);
```

### Disable Hot Reload

```typescript
// Option 1: Disable in constructor
const reloader = new DashboardHotReloader({ enabled: false });

// Option 2: Stop watching
reloader.stopWatching();

// Option 3: Don't pass enableHotReload flag
await loadDemoDashboard(false);
```

## Summary

✅ **Hot reload is now implemented** for dashboard JSON files  
✅ **Enabled by default** - Works in both development and production  
✅ **Supports both modes** - Single file and split files  
✅ **Multiple detection methods** - ETag, Last-Modified, content hash  
✅ **Configurable** - Can be disabled or tuned via environment variables  

The dashboard will automatically reload when you edit any JSON configuration files, making it perfect for automatically generated dashboards!

