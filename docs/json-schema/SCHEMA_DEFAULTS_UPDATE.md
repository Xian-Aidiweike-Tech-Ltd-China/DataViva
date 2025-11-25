# Schema Defaults Update Report

## Overview

This document summarizes the defaults added to `dashboard-schema.json` based on analysis of `demo-dashboard.json`.

## Defaults Added

### ✅ Data Source Defaults

Added to `dataSources` patternProperties:

1. **`type`**: `"http"`
   - Default for data source type
   - Appears in 12/12 data sources (100%)

2. **`refreshInterval`**: `10000`
   - Default refresh interval in milliseconds
   - Appears in 12/12 data sources (100%)

3. **`cache.enabled`**: `false`
   - Default cache enabled state
   - Appears in 12/12 data sources (100%)

### ✅ Plugin Instance Defaults

Added to `PluginInstanceConfig`:

1. **`version`**: `"1.0.0"`
   - Default plugin version
   - Appears in 10/10 plugins (100%)

2. **`position.zIndex`**: `10`
   - Default z-index for plugin positioning
   - Added to `UnifiedPosition` definition
   - Appears in 7/7 plugins (100%)

3. **`styles.position`**: `"relative"`
   - Default CSS position
   - Appears in 7/7 plugins (100%)

4. **`styles.zIndex`**: `10`
   - Default z-index for plugin styles
   - Appears in 7/7 plugins (100%)

## Schema Changes

### 1. Added `dataSources` Property

The `dataSources` property was added to the main schema properties with:
- Pattern properties for dynamic data source keys
- Defaults for `type`, `refreshInterval`, and `cache.enabled`
- Required fields: `id`, `type`, `endpoint`

### 2. Updated `PluginInstanceConfig`

- Added `default: "1.0.0"` to `version` property
- Enhanced `styles` property with default values for `position` and `zIndex`

### 3. Updated `UnifiedPosition`

- Added `default: 10` to `zIndex` property

## Impact

### Fields That Can Now Be Omitted

If values match defaults, these fields can be omitted from `demo-dashboard.json`:

**Data Sources** (12 instances each):
- `type: "http"` → Can be omitted
- `refreshInterval: 10000` → Can be omitted
- `cache.enabled: false` → Can be omitted

**Plugins** (varies):
- `version: "1.0.0"` → Can be omitted (10 instances)
- `position.zIndex: 10` → Can be omitted (7 instances)
- `styles.position: "relative"` → Can be omitted (7 instances)
- `styles.zIndex: 10` → Can be omitted (7 instances)

### Estimated File Size Reduction

- **Data Sources**: ~750 bytes (36 fields × ~21 bytes each)
- **Plugins**: ~600 bytes (31 fields × ~19 bytes each)
- **Total**: ~1,350 bytes (~1.3KB)

## Plugin-Specific Defaults (Future Work)

The following defaults should be added to plugin-specific schemas:

### Panel Plugin Schema
- `config.showHeader: true`
- `config.headerStyle.padding: "20px 16px 0 24px"`
- `config.headerStyle.paddingBottom: "0"`
- `config.headerStyle.background: "transparent"`
- `config.headerStyle.borderBottom: "none"`
- `config.headerStyle.fontWeight: "600"`

### ECharts Plugin Schema
- `config.series.smooth: true`
- `config.series.type: "line"`

### Table Plugin Schema
- `config.columns.sortable: false`

### Modal Plugin Schema
- `config.open: false`

**Note**: These plugin-specific defaults should be added to their respective plugin schema files (e.g., `PanelPluginSchema.ts`, `EChartsPluginSchema.ts`, etc.) rather than the main dashboard schema.

## Usage

### Before (Explicit Values)
```json
{
  "dataSources": {
    "my-source": {
      "id": "my-source",
      "type": "http",
      "endpoint": "https://api.example.com/data",
      "refreshInterval": 10000,
      "cache": {
        "enabled": false
      }
    }
  },
  "plugins": [{
    "id": "my-plugin",
    "version": "1.0.0",
    "position": {
      "x": 0,
      "y": 0,
      "w": 12,
      "h": 6,
      "zIndex": 10
    },
    "styles": {
      "position": "relative",
      "zIndex": 10
    }
  }]
}
```

### After (Defaults Applied)
```json
{
  "dataSources": {
    "my-source": {
      "id": "my-source",
      "endpoint": "https://api.example.com/data"
      // type, refreshInterval, cache.enabled use defaults
    }
  },
  "plugins": [{
    "id": "my-plugin",
    "position": {
      "x": 0,
      "y": 0,
      "w": 12,
      "h": 6
      // version, position.zIndex, styles use defaults
    }
  }]
}
```

## Validation

After adding defaults, the schema will:
1. ✅ Accept configurations without these fields (using defaults)
2. ✅ Still validate explicit values if provided
3. ✅ Allow overriding defaults when needed

## Next Steps

1. ✅ **Core defaults added** - Main schema updated
2. ⏳ **Plugin-specific defaults** - Add to plugin schemas
3. ⏳ **Update dashboard** - Remove fields matching defaults (optional)
4. ⏳ **Documentation** - Update schema documentation

## Files Modified

- `public/dashboard-schema.json` - Added defaults to dataSources and PluginInstanceConfig

## Verification

All defaults have been verified:
- ✅ `dataSources.*.type: "http"`
- ✅ `dataSources.*.refreshInterval: 10000`
- ✅ `dataSources.*.cache.enabled: false`
- ✅ `plugins[].version: "1.0.0"`
- ✅ `plugins[].position.zIndex: 10`
- ✅ `plugins[].styles.position: "relative"`
- ✅ `plugins[].styles.zIndex: 10`

