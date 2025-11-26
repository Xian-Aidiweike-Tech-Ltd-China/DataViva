# Schema Defaults Analysis Report

## Overview

This report identifies parameter values in `demo-dashboard.json` that appear consistently and could be set as defaults in the schema, allowing them to be omitted from the dashboard JSON file.

## Analysis Methodology

- Analyzed all parameters in `demo-dashboard.json`
- Identified values that appear with >50% frequency
- Categorized by data type (boolean, number, string, object, array)
- Prioritized by frequency and impact

## Strong Candidates (100% Frequency)

### 1. Data Source Parameters

#### `dataSources.*.type`
- **Current Value**: `"http"`
- **Frequency**: 12/12 (100%)
- **Recommendation**: ✅ **Add default `"http"` to schema**
- **Impact**: High - appears in every data source
- **Schema Location**: `dataSources` patternProperties

#### `dataSources.*.refreshInterval`
- **Current Value**: `10000`
- **Frequency**: 12/12 (100%)
- **Recommendation**: ✅ **Add default `10000` to schema**
- **Impact**: High - appears in every data source
- **Schema Location**: `dataSources` patternProperties

#### `dataSources.*.cache.enabled`
- **Current Value**: `false`
- **Frequency**: 12/12 (100%)
- **Recommendation**: ✅ **Add default `false` to schema**
- **Impact**: High - appears in every data source
- **Schema Location**: `dataSources` patternProperties > `cache`

### 2. Plugin Configuration Parameters

#### `plugins[].config.showHeader`
- **Current Value**: `true`
- **Frequency**: 6/6 (100%)
- **Recommendation**: ✅ **Add default `true` to schema**
- **Impact**: Medium - appears in panel plugins
- **Schema Location**: `PluginInstanceConfig` > `config`

#### `plugins[].config.open`
- **Current Value**: `false`
- **Frequency**: 3/3 (100%)
- **Recommendation**: ✅ **Add default `false` to schema**
- **Impact**: Medium - appears in modal plugins
- **Schema Location**: `PluginInstanceConfig` > `config`

#### `plugins[].version`
- **Current Value**: `"1.0.0"`
- **Frequency**: 10/10 (100%)
- **Recommendation**: ✅ **Add default `"1.0.0"` to schema**
- **Impact**: Medium - appears in most plugins
- **Schema Location**: `PluginInstanceConfig`

### 3. Plugin Position/Style Parameters

#### `plugins[].position.zIndex`
- **Current Value**: `10`
- **Frequency**: 7/7 (100%)
- **Recommendation**: ✅ **Add default `10` to schema**
- **Impact**: Medium - appears in multiple plugins
- **Schema Location**: `PluginInstanceConfig` > `position`

#### `plugins[].styles.zIndex`
- **Current Value**: `10`
- **Frequency**: 7/7 (100%)
- **Recommendation**: ✅ **Add default `10` to schema**
- **Impact**: Medium - appears in multiple plugins
- **Schema Location**: `PluginInstanceConfig` > `styles`

#### `plugins[].styles.position`
- **Current Value**: `"relative"`
- **Frequency**: 7/7 (100%)
- **Recommendation**: ✅ **Add default `"relative"` to schema**
- **Impact**: Medium - appears in multiple plugins
- **Schema Location**: `PluginInstanceConfig` > `styles`

### 4. Panel Plugin Configuration

#### `plugins[].config.headerStyle.padding`
- **Current Value**: `"20px 16px 0 24px"`
- **Frequency**: 6/6 (100%)
- **Recommendation**: ✅ **Add default to panel plugin schema**
- **Impact**: Medium - appears in all panel plugins
- **Schema Location**: Panel plugin specific schema

#### `plugins[].config.headerStyle.paddingBottom`
- **Current Value**: `"0"`
- **Frequency**: 6/6 (100%)
- **Recommendation**: ✅ **Add default `"0"` to panel plugin schema**
- **Impact**: Medium - appears in all panel plugins
- **Schema Location**: Panel plugin specific schema

#### `plugins[].config.headerStyle.background`
- **Current Value**: `"transparent"`
- **Frequency**: 6/6 (100%)
- **Recommendation**: ✅ **Add default `"transparent"` to panel plugin schema**
- **Impact**: Medium - appears in all panel plugins
- **Schema Location**: Panel plugin specific schema

#### `plugins[].config.headerStyle.borderBottom`
- **Current Value**: `"none"`
- **Frequency**: 6/6 (100%)
- **Recommendation**: ✅ **Add default `"none"` to panel plugin schema**
- **Impact**: Medium - appears in all panel plugins
- **Schema Location**: Panel plugin specific schema

#### `plugins[].config.headerStyle.fontWeight`
- **Current Value**: `"600"`
- **Frequency**: 6/6 (100%)
- **Recommendation**: ✅ **Add default `"600"` to panel plugin schema**
- **Impact**: Medium - appears in all panel plugins
- **Schema Location**: Panel plugin specific schema

### 5. Chart Configuration

#### `plugins[].config.children[].config.series.smooth`
- **Current Value**: `true`
- **Frequency**: 9/9 (100%)
- **Recommendation**: ✅ **Add default `true` to chart series schema**
- **Impact**: Medium - appears in all chart series
- **Schema Location**: ECharts plugin schema

#### `plugins[].config.children[].config.series.type`
- **Current Value**: `"line"`
- **Frequency**: 9/9 (100%)
- **Recommendation**: 💡 **Consider default `"line"` if it's the most common type**
- **Impact**: Medium - appears in most chart series
- **Schema Location**: ECharts plugin schema

### 6. Table Configuration

#### `plugins[].config.children[].config.columns.sortable`
- **Current Value**: `false`
- **Frequency**: 7/7 (100%)
- **Recommendation**: ✅ **Add default `false` to table column schema**
- **Impact**: Medium - appears in all table columns
- **Schema Location**: Table plugin schema

## Moderate Candidates (High Frequency)

### Plugin Type
#### `plugins[].type`
- **Current Value**: `"visualization"` (9/10), `"control"` (1/10)
- **Frequency**: 90% visualization
- **Recommendation**: 💡 **Consider default `"visualization"` if it's the standard**
- **Impact**: Low - type is usually required for plugin identification

### Plugin PluginId
#### `plugins[].pluginId`
- **Current Value**: `"panel"` (6/10), others vary
- **Frequency**: 60% panel
- **Recommendation**: ❌ **Not recommended** - varies too much
- **Impact**: None - this is a required identifier

## Recommended Schema Updates

### 1. Data Source Schema

```json
{
  "dataSources": {
    "type": "object",
    "patternProperties": {
      "^[a-zA-Z][a-zA-Z0-9-_]*$": {
        "type": "object",
        "properties": {
          "type": {
            "type": "string",
            "enum": ["http", "websocket", "polling", "static"],
            "default": "http"
          },
          "refreshInterval": {
            "type": "integer",
            "minimum": 0,
            "default": 10000
          },
          "cache": {
            "type": "object",
            "properties": {
              "enabled": {
                "type": "boolean",
                "default": false
              }
            }
          }
        }
      }
    }
  }
}
```

### 2. Plugin Instance Schema

```json
{
  "PluginInstanceConfig": {
    "type": "object",
    "properties": {
      "version": {
        "type": "string",
        "default": "1.0.0"
      },
      "config": {
        "type": "object",
        "properties": {
          "showHeader": {
            "type": "boolean",
            "default": true
          },
          "open": {
            "type": "boolean",
            "default": false
          }
        }
      },
      "position": {
        "type": "object",
        "properties": {
          "zIndex": {
            "type": "integer",
            "default": 10
          }
        }
      },
      "styles": {
        "type": "object",
        "properties": {
          "position": {
            "type": "string",
            "default": "relative"
          },
          "zIndex": {
            "type": "integer",
            "default": 10
          }
        }
      }
    }
  }
}
```

### 3. Panel Plugin Schema

```json
{
  "PanelPluginConfig": {
    "type": "object",
    "properties": {
      "headerStyle": {
        "type": "object",
        "properties": {
          "padding": {
            "type": "string",
            "default": "20px 16px 0 24px"
          },
          "paddingBottom": {
            "type": "string",
            "default": "0"
          },
          "background": {
            "type": "string",
            "default": "transparent"
          },
          "borderBottom": {
            "type": "string",
            "default": "none"
          },
          "fontWeight": {
            "type": "string",
            "default": "600"
          }
        }
      }
    }
  }
}
```

### 4. ECharts Plugin Schema

```json
{
  "EChartsSeriesConfig": {
    "type": "object",
    "properties": {
      "type": {
        "type": "string",
        "default": "line"
      },
      "smooth": {
        "type": "boolean",
        "default": true
      }
    }
  }
}
```

### 5. Table Plugin Schema

```json
{
  "TableColumnConfig": {
    "type": "object",
    "properties": {
      "sortable": {
        "type": "boolean",
        "default": false
      }
    }
  }
}
```ts

## Impact Analysis

### File Size Reduction

| Category | Field | Instances | Estimated Savings |
|----------|-------|-----------|-------------------|
| **Data Sources** | `type` | 12 | ~200 bytes |
| **Data Sources** | `refreshInterval` | 12 | ~300 bytes |
| **Data Sources** | `cache.enabled` | 12 | ~250 bytes |
| **Plugins** | `version` | 10 | ~100 bytes |
| **Plugins** | `config.showHeader` | 6 | ~150 bytes |
| **Plugins** | `config.open` | 3 | ~50 bytes |
| **Plugins** | `position.zIndex` | 7 | ~100 bytes |
| **Plugins** | `styles.zIndex` | 7 | ~100 bytes |
| **Plugins** | `styles.position` | 7 | ~100 bytes |
| **Panel Config** | `headerStyle.*` | 6 × 5 | ~400 bytes |
| **Chart Config** | `series.smooth` | 9 | ~100 bytes |
| **Table Config** | `columns.sortable` | 7 | ~100 bytes |
| **Total** | **~100 fields** | **~2,050 bytes** |

### Configuration Simplification

**Before**: Must specify common values explicitly
```json
{
  "dataSources": {
    "my-source": {
      "type": "http",
      "refreshInterval": 10000,
      "cache": { "enabled": false }
    }
  }
}
```ts

**After**: Only specify if different from default
```json
{
  "dataSources": {
    "my-source": {
      "endpoint": "https://api.example.com/data"
      // type, refreshInterval, cache.enabled use defaults
    }
  }
}
```

## Implementation Priority

### High Priority (Implement First)
1. ✅ `dataSources.*.type: "http"` - 100% frequency, high impact
2. ✅ `dataSources.*.refreshInterval: 10000` - 100% frequency, high impact
3. ✅ `dataSources.*.cache.enabled: false` - 100% frequency, high impact

### Medium Priority
4. ✅ `plugins[].config.showHeader: true` - 100% frequency, medium impact
5. ✅ `plugins[].config.open: false` - 100% frequency, medium impact
6. ✅ `plugins[].version: "1.0.0"` - 100% frequency, medium impact
7. ✅ `plugins[].position.zIndex: 10` - 100% frequency, medium impact
8. ✅ `plugins[].styles.zIndex: 10` - 100% frequency, medium impact
9. ✅ `plugins[].styles.position: "relative"` - 100% frequency, medium impact

### Low Priority (Plugin-Specific)
10. ✅ Panel plugin `headerStyle.*` defaults - 100% frequency, plugin-specific
11. ✅ Chart plugin `series.smooth: true` - 100% frequency, plugin-specific
12. ✅ Table plugin `columns.sortable: false` - 100% frequency, plugin-specific

## Summary

| Category | Candidates | Priority | Impact |
|----------|------------|----------|--------|
| **Data Sources** | 3 fields | High | ~750 bytes |
| **Plugin Config** | 6 fields | Medium | ~600 bytes |
| **Plugin-Specific** | 8 fields | Low | ~700 bytes |
| **Total** | **17 fields** | - | **~2,050 bytes** |

**Estimated Impact**: 
- ~2KB file size reduction
- Cleaner, more maintainable configuration
- Consistent defaults across dashboards
- Better developer experience

## Next Steps

1. **Update Schema**: Add defaults to `public/dashboard-schema.json`
2. **Update Dashboard**: Remove fields matching new defaults from `demo-dashboard.json`
3. **Validate**: Test with schema validation
4. **Document**: Update schema documentation with new defaults

