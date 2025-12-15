# ECharts Plugin Data Flow and Transformation

This document describes how data flows from data sources to ECharts visualization, including format detection, transformation, and rendering.

## Overview

The ECharts plugin receives data in various formats and transforms it into ECharts chart options for rendering. The transformation process uses a sophisticated pattern detection and mapping system to automatically handle different data structures.

## Data Flow Architecture

```
Data Source (HTTP API, etc.)
    ↓
DataSourceManager.fetchData()
    ↓
UnifiedDataSet Format
    ↓
Panel Plugin / PluginRenderer
    ↓
ECharts Plugin (render/update)
    ↓
Format Detection
    ↓
Data Adapter (EChartsAdapter)
    ↓
Pattern Detection (DataPatternDetector)
    ↓
Mapping Strategy (ChartMappingStrategies)
    ↓
ECharts Chart Options
    ↓
ECharts.setOption()
    ↓
Rendered Chart
```

## Entry Points

### 1. Initial Render
- **Method**: `render(container, data, config)`
- **When**: Plugin is first rendered
- **Data**: Can be UnifiedDataSet or raw format

### 2. Data Update
- **Method**: `update(data, config)`
- **When**: Data changes (polling, events)
- **Data**: Updated UnifiedDataSet or raw format

## UnifiedDataSet Format Detection

The plugin checks if incoming data matches the UnifiedDataSet structure:

**Required Fields:**
- `id`: string (unique identifier)
- `name`: string (dataset name)
- `type`: string (data type)
- `data`: UnifiedDataPoint[] (array of data points)
- `schema`: object (data schema with fields)
- `metadata`: object (source, timestamp, version)

**Detection Logic:**
- Checks for `data` array
- Verifies `schema` exists
- Verifies `metadata` exists
- Verifies `id` is a string

## Transformation Process

### Step 1: Get Data Adapter
- Retrieves appropriate adapter from `EChartsAdapterRegistry` (within the plugin)
- Uses chart type (bar, line, pie, etc.) to select adapter
- Default: `EChartsAdapter` for standard chart types

### Step 2: Pattern Detection
The `DataPatternDetector` analyzes the data structure and identifies patterns:

**Pattern Types:**
1. **PAIRED_ARRAYS**: `{x: [...], y: [...]}` - Simple time series
2. **MULTI_SERIES**: `{x: [...], series: [{name, data: [...]}]}` - Multiple data series
3. **KEY_VALUE_OBJECT**: `{key1: value1, key2: value2}` - Pie chart data
4. **OBJECT_ARRAY**: `[{field1: val1, field2: val2}]` - Table/funnel data
5. **COORDINATE_ARRAY**: `[[x1, y1], [x2, y2]]` - Scatter plot data

### Step 3: Mapping Strategy Selection
Based on detected pattern and chart type, selects appropriate mapping strategy:

- `direct_array_pairing` - For paired arrays
- `multi_series_extraction` - For multi-series data
- `object_to_name_value_pairs` - For pie charts
- `direct_object_array` - For tables/funnels
- `direct_coordinate_array` - For scatter plots

### Step 4: Data Transformation
The selected strategy transforms UnifiedDataSet to ECharts options:

**Example: Multi-Series Line Chart**

**Input (UnifiedDataSet):**
```json
{
  "id": "chart-1",
  "data": [{
    "value": {
      "dates": ["2.02", "2.03", "2.04"],
      "materials": [
        {"name": "物料1", "data": [131, 127, 118]},
        {"name": "物料2", "data": [269, 190, 241]}
      ]
    }
  }]
}
```

**Output (ECharts Options):**
```json
{
  "xAxis": {
    "type": "category",
    "data": ["2.02", "2.03", "2.04"]
  },
  "yAxis": {
    "type": "value"
  },
  "series": [
    {"name": "物料1", "type": "line", "data": [131, 127, 118]},
    {"name": "物料2", "type": "line", "data": [269, 190, 241]}
  ]
}
```

### Step 5: Options Merging
- Merges transformed data options with user configuration
- Preserves user settings (title, grid, legend, etc.)
- User config takes priority over adapter defaults

### Step 6: Chart Rendering
- Cleans options (removes undefined values)
- Sets chart option using `chart.setOption()`
- Enables animations for smooth transitions

## Fallback Mechanisms

If data is not in UnifiedDataSet format, the plugin uses fallback processing:

1. **UnifiedDataPoint Array**: Wraps in UnifiedDataSet structure
2. **Plain Array**: Extracts values and processes
3. **Direct ECharts Format**: Uses data as-is if already in ECharts format
4. **Legacy Format**: Handles older data formats

## Update Flow

When data updates (polling, events):

1. Receives updated data in `update()` method
2. Checks format (UnifiedDataSet or raw)
3. Transforms using same adapter process
4. Merges with existing chart options (preserves config)
5. Applies smooth animations

## Key Components

| Component | Location | Responsibility |
|-----------|----------|----------------|
| **EChartsPlugin** | `src/plugins/presentation/echarts-plugin/src/index.ts` | Main plugin, receives data, renders chart |
| **EChartsAdapter** | `src/plugins/presentation/echarts-plugin/src/adapters/EChartsAdapter.ts` | Transforms UnifiedDataSet to ECharts options |
| **DataPatternDetector** | `src/plugins/presentation/echarts-plugin/src/adapters/DataPatternDetector.ts` | Detects data patterns |
| **ChartMappingStrategies** | `src/plugins/presentation/echarts-plugin/src/adapters/ChartMappingStrategies.ts` | Applies mapping strategies |
| **UniversalDataMapper** | `src/plugins/presentation/echarts-plugin/src/adapters/UniversalDataMapper.ts` | Universal data mapping engine |
| **EChartsAdapterRegistry** | `src/plugins/presentation/echarts-plugin/src/adapters/index.ts` | Manages ECharts-specific data adapters |

> **Note**: ECharts-specific data adapters have been moved from the core layer to the ECharts plugin for better plugin encapsulation and architecture compliance. The core layer now only provides generic interfaces (`IDataAdapter`, `BaseDataAdapter`) that can be used by any plugin.

## Common Data Patterns

### Pattern 1: Paired Arrays (Simple Time Series)
```json
{
  "dates": ["2.03", "2.04", "2.05"],
  "values": [100, 150, 200]
}
```
**Result**: Single series line/bar chart

### Pattern 2: Multi-Series (Complex Time Series)
```json
{
  "dates": ["2.02", "2.03", "2.04"],
  "materials": [
    {"name": "物料1", "data": [131, 127, 118]},
    {"name": "物料2", "data": [269, 190, 241]}
  ]
}
```
**Result**: Multiple series line/bar chart with legend

### Pattern 3: Key-Value Object (Pie Chart)
```json
{
  "online": 123,
  "offline": 67,
  "fault": 18
}
```
**Result**: Pie chart with name-value pairs

## Troubleshooting

### Issue: Data not displaying
**Check:**
1. Is data in UnifiedDataSet format? (check for `id`, `data`, `schema`, `metadata`)
2. Is pattern correctly detected? (check console logs)
3. Are field names correct? (dates, materials, etc.)
4. Is chart type matching data pattern?

### Issue: Multi-series not working
**Check:**
1. Does data have array of objects with `name` and `data` properties?
2. Is xField correctly identified? (should contain "date", "time", or "label")
3. Is seriesField correctly identified? (should be array of objects)

### Issue: Wrong chart type
**Check:**
1. Is `chartType` in config correct?
2. Does data pattern match chart type?
3. Are mapping strategies available for this combination?

## Related Documentation

- [Chart Mapping System](./CHART_MAPPING_SYSTEM.md) - Detailed mapping strategies
- [Universal Data Mapping](./UNIVERSAL_DATA_MAPPING.md) - Universal mapping system
- [Data Flow Architecture](../architecture/DATA_FLOW_ARCHITECTURE.md) - Overall data flow
- [HTTP API to ECharts Flow](./HTTP_API_TO_ECHARTS_DATA_FLOW.md) - Complete flow from API to chart











