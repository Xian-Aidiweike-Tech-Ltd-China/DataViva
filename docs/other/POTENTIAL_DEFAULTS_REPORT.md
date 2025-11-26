# Potential Schema Defaults Report

## Overview

This report identifies parameters in `demo-dashboard.json` that appear consistently with the same values but **do not currently have defaults** in the schema. These are candidates for adding default values to reduce configuration redundancy.

## Analysis Results

### ✅ Strong Candidates (100% Consistency)

#### 1. Data Source: `refreshInterval`
- **Current Value**: `10000` (milliseconds)
- **Frequency**: 12/12 data sources (100%)
- **Recommendation**: ✅ **Add default `10000` to schema**
- **Impact**: High - appears in every data source

#### 2. Data Source: `type`
- **Current Value**: `"http"`
- **Frequency**: 12/12 data sources (100%)
- **Recommendation**: ✅ **Add default `"http"` to schema**
- **Impact**: High - appears in every data source

#### 3. Plugin Config: `open`
- **Current Value**: `false`
- **Frequency**: 3/3 instances (100%)
- **Recommendation**: ✅ **Add default `false` to plugin config schema**
- **Impact**: Medium - appears in multiple plugins

#### 4. Plugin Config: `showHeader`
- **Current Value**: `true`
- **Frequency**: 6/6 instances (100%)
- **Recommendation**: ✅ **Add default `true` to plugin config schema**
- **Impact**: Medium - appears in multiple plugins

### 💡 Moderate Candidates (High Consistency)

#### 5. Layout: `type`
- **Current Value**: `"grid"`
- **Frequency**: Appears consistently
- **Recommendation**: 💡 **Consider default `"grid"` if it's the most common layout type**
- **Impact**: Low - only appears once in root layout

#### 6. Navigation: `type`
- **Current Value**: `"none"`
- **Frequency**: Single instance
- **Recommendation**: 💡 **Consider default if this is the standard navigation type**
- **Impact**: Low - only appears once

## Recommended Schema Updates

### 1. Data Source Schema

Add defaults to data source definition:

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
            "default": "http"  // ✅ ADD THIS
          },
          "refreshInterval": {
            "type": "integer",
            "minimum": 0,
            "default": 10000  // ✅ ADD THIS
          }
        }
      }
    }
  }
}
```ts

### 2. Plugin Config Schema

Add defaults to plugin configuration:

```json
{
  "PluginInstanceConfig": {
    "type": "object",
    "properties": {
      "config": {
        "type": "object",
        "properties": {
          "open": {
            "type": "boolean",
            "default": false  // ✅ ADD THIS
          },
          "showHeader": {
            "type": "boolean",
            "default": true  // ✅ ADD THIS
          }
        }
      }
    }
  }
}
```ts

### 3. Layout Schema

Consider adding default for layout type:

```json
{
  "layout": {
    "type": "object",
    "properties": {
      "type": {
        "type": "string",
        "enum": ["grid", "flex", "freeform", "responsive", "css-grid"],
        "default": "grid"  // 💡 CONSIDER THIS
      }
    }
  }
}
```ts

## Impact Analysis

### File Size Reduction

If defaults are added and fields removed:

| Field | Instances | Estimated Savings |
|-------|-----------|-------------------|
| `refreshInterval` | 12 | ~300 bytes |
| `type` (data source) | 12 | ~200 bytes |
| `open` | 3 | ~50 bytes |
| `showHeader` | 6 | ~150 bytes |
| **Total** | **33** | **~700 bytes** |

### Configuration Simplification

- **Before**: Must specify `refreshInterval: 10000` in every data source
- **After**: Only specify if different from default (e.g., `refreshInterval: 5000`)

## Implementation Steps

### Step 1: Update Schema
1. Add `default` values to `dashboard-schema.json`
2. Update data source schema definition
3. Update plugin config schema definition

### Step 2: Update Dashboard
1. Remove fields matching new defaults from `demo-dashboard.json`
2. Verify functionality is preserved
3. Test with schema validation

### Step 3: Documentation
1. Update schema documentation
2. Document new defaults
3. Update examples

## Validation

After adding defaults, verify:

```bash
# Validate schema
npm run validate-dashboard public/demo-dashboard.json

# Check file size reduction
ls -lh public/demo-dashboard.json

# Test functionality
# Run the application and verify all features work
```

## Recommendations Priority

### High Priority (Implement First)
1. ✅ `refreshInterval: 10000` - Appears in 100% of data sources
2. ✅ `type: "http"` - Appears in 100% of data sources

### Medium Priority
3. ✅ `showHeader: true` - Appears in 60% of plugins
4. ✅ `open: false` - Appears in 30% of plugins

### Low Priority (Consider)
5. 💡 `layout.type: "grid"` - If this is the standard layout
6. 💡 `navigation.type: "none"` - If this is the standard navigation

## Summary

| Category | Candidates | Priority |
|----------|------------|----------|
| **Data Sources** | 2 fields | High |
| **Plugin Configs** | 2 fields | Medium |
| **Layout** | 1 field | Low |
| **Total** | **5 fields** | - |

**Estimated Impact**: 
- ~700 bytes file size reduction
- Cleaner configuration
- Better maintainability
- Consistent defaults across dashboards

