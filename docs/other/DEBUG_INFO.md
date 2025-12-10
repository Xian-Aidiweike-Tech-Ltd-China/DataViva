# Table Plugin Loading - Debug Information Guide

## Overview
Comprehensive debugging has been added to track the table plugin loading process. This document explains what to look for in the browser console.

## Debug Log Sequence

When the table plugin loads, you should see console logs in this order:

### 1. Plugin Store Level
```
🔍 [PluginStore] Starting loadPlugin for: table
🔍 [PluginStore] Looking for plugin metadata: table
✅ [PluginStore] Found plugin metadata: {...}
🔍 [PluginStore] Loading plugin class for: table
📦 [PluginStore] Plugin class result: function {...}
🔍 [PluginStore] Creating plugin instance for: table
📦 [PluginStore] Plugin instance created: object {...}
🔍 [PluginStore] Registering plugin in registry: table
📋 [PluginStore] Plugin metadata for registration: {...}
📦 [PluginStore] Plugin registration result: true
✅ [PluginStore] Plugin table loaded and registered successfully
```

### 2. Plugin Loader Level
```
🔍 [PluginLoader] Loading plugin: table
📋 [PluginLoader] Static imports available: ['echarts', 'table', 'panel', 'gis-plugin']
✅ [PluginLoader] Plugin table found in static imports
📦 [PluginLoader] Static plugin class: function {...}
```

### 3. Plugin Registry Level
```
🔍 [PluginRegistry] Starting registration for: table
📋 [PluginRegistry] Manifest: {...}
🔍 [PluginRegistry] Validating manifest for: table
📦 [PluginRegistry] Validation result: {isValid: true, errors: []}
🔍 [PluginRegistry] Creating plugin instance for: table
📦 [PluginRegistry] Plugin instance created: object {...}
✅ [PluginRegistry] Plugin registered: Table Plugin v1.0.0
```

### 4. Plugin Renderer Level
```
🔍 [PluginRenderer] Getting plugin config for: table
📋 [PluginRenderer] Plugin config: {...}
🔍 [PluginRenderer] Loading plugin class for: table
📦 [PluginRenderer] Plugin class result: function {...}
[PluginRenderer] Created fresh instance of table
[PluginRenderer] Initializing plugin context for: table
[table] Initializing with config: {...}
TablePlugin initialized
[PluginRenderer] Rendering plugin: table
Table rendered successfully
[PluginRenderer] Plugin rendered successfully: table
```

### 5. Table Plugin Specific Level
```
🔧 [TablePlugin] Constructor called for table plugin
🔧 [TablePlugin] Starting initialization with config: {...}
📋 [TablePlugin] Merged config: {...}
🔍 [TablePlugin] Validating configuration...
📦 [TablePlugin] Validation result: {isValid: true, errors: []}
🔍 [TablePlugin] Processing columns...
📦 [TablePlugin] Processed columns: [...]
✅ [TablePlugin] TablePlugin initialized successfully
🔧 [TablePlugin] Starting render with container: <div>...</div>
📋 [TablePlugin] Render data: [...]
📋 [TablePlugin] Render config: {...}
📦 [TablePlugin] Updated config: {...}
🔍 [TablePlugin] Setting data: [...]
🔍 [TablePlugin] Setting container dimensions...
🔍 [TablePlugin] Processing data...
📋 [TablePlugin] Input data from config: [...]
🔍 [TablePlugin] Generating row keys...
📦 [TablePlugin] Data with row keys: [...]
🔍 [TablePlugin] Applying filters...
📦 [TablePlugin] No filters, using original data
🔍 [TablePlugin] Applying sorting...
📦 [TablePlugin] No sorting, using filtered data
🔍 [TablePlugin] Applying pagination...
📦 [TablePlugin] No pagination, using sorted data
✅ [TablePlugin] Data processing completed, final data: [...]
📦 [TablePlugin] Processed data: [...]
🔍 [TablePlugin] Generating table HTML...
🔍 [TablePlugin] generateTableHTML called
📋 [TablePlugin] Columns: [...]
📋 [TablePlugin] Data: [...]
📋 [TablePlugin] Styles: {...}
🔍 [TablePlugin] Adding column headers...
🔍 [TablePlugin] Adding data rows...
📦 [TablePlugin] Generated HTML with X columns and Y rows
📦 [TablePlugin] Generated HTML length: 1234
📦 [TablePlugin] HTML inserted into container
🔍 [TablePlugin] Attaching event listeners...
✅ [TablePlugin] Table event listeners attached
✅ [TablePlugin] Table rendered successfully
```

## What to Look For

### If the plugin is found but fails to load:
- Look for ❌ [PluginStore] or ❌ [PluginLoader] messages
- Check the error message that follows
- Look for validation errors from PluginRegistry

### If the plugin is not found:
- Check: `📋 [PluginStore] Available plugins: [...]`
- Check: `📋 [PluginLoader] Static imports available: [...]`
- Verify 'table' is in both lists

### If validation fails:
- Look for: `❌ [PluginRegistry] Invalid plugin manifest:`
- Check the validation errors that follow
- Compare with required fields: id, name, version, type, category, entry, capabilities, platformVersion

### If rendering fails:
- Look for errors after "TablePlugin initialized"
- Check for errors in the render method
- Look for "Failed to render table" messages

## Next Steps

1. **Open browser console** (F12 in most browsers)
2. **Refresh the page** (Ctrl+R or Cmd+R)
3. **Copy ALL console output** related to the table plugin
4. **Share the output** so we can identify the exact failure point

## Expected Behavior

If everything works correctly, you should see:
- All ✅ checkmarks
- No ❌ error symbols
- "Table rendered successfully" message
- A table visible on the page

## Common Issues

1. **Missing platformVersion**: Fixed - all plugins now have platformVersion: '1.0.0'
2. **Wrong plugin ID**: Fixed - plugin ID is 'table' in all places
3. **Invalid manifest**: Fixed - all required fields added
4. **Import errors**: Fixed - static imports are correct

## Files Modified with Debug Logging

1. `src/stores/plugin.ts` - Plugin store loading logic
2. `src/core/plugin-system/plugin-loader.ts` - Plugin class loading
3. `src/core/plugin-system/registry.ts` - Plugin registration and validation
4. `src/components/PluginRenderer.vue` - Plugin rendering

## Remove Debug Logging

Once the issue is resolved, we can remove the debug logging by searching for:
- `console.log` statements with emoji (🔍, ✅, ❌, 📦, 📋)
- Replace with minimal logging or remove entirely

