# PluginDataTransformer — full code walkthrough

> Canonical file: `src/plugins/presentation/helpers/PluginDataTransformer.ts`

This helper centralises all dashboard-driven data transformations so presentation plugins can consume normalized payloads. Below we annotate every function so you can trace how `UnifiedDataSet` objects become plugin-ready props.

---

## 1. Types & intent

```typescript
// src/plugins/presentation/helpers/PluginDataTransformer.ts:12:44
import type { UnifiedDataSet } from '@/types/data-protocol';
import { DataExtractor } from './DataExtractor';
import { getNestedValue } from './DataAccessUtils';

export interface PluginDataFormatConfig { ... }
export interface PluginDataMappingConfig { ... }
```

- `PluginDataFormatConfig` provides declarative field names (valueField, nameField, coordinateFields, etc.).
- `PluginDataMappingConfig` enables per-field transformations (scale, format, etc.) through the dashboard JSON.

---

## 2. `transformDataForPlugin` — main entry point

```typescript
// src/plugins/presentation/helpers/PluginDataTransformer.ts:72:134
export function transformDataForPlugin(
  unifiedData: UnifiedDataSet | any,
  config?: { dataFormat?: PluginDataFormatConfig; dataMapping?: PluginDataMappingConfig[]; }
): any {
  if (!unifiedData) {
    return {};
  }
  let extractedData = DataExtractor.extract(unifiedData);
  ...
  if (extractedData && typeof extractedData === 'object' && !Array.isArray(extractedData) && 'data' in extractedData && Array.isArray(extractedData.data)) {
    extractedData = extractedData.data;
  }
  const isNestedObjectFormat = ...
  if (isNestedObjectFormat) {
    // leave nested but still allow dataFormat to pluck fields
  } else if (Array.isArray(extractedData) && extractedData.length > 0) {
    extractedData = convertArrayToObject(extractedData);
  }
  if (config?.dataFormat) {
    const result = applyDataFormat(extractedData, config.dataFormat);
    if (Object.keys(result).length === 0 && extractedData && typeof extractedData === 'object' && Object.keys(extractedData).length > 0) {
      return extractedData;
    }
    return result;
  }
  if (config?.dataMapping && Array.isArray(config.dataMapping) && config.dataMapping.length > 0) {
    return applyDataMapping(extractedData, config.dataMapping);
  }
  return extractedData;
}
```ts

Key steps:

1. **Extraction** — delegates to `DataExtractor` so both `UnifiedDataSet` and plain objects are supported.
2. **API wrappers** — many APIs return `{ data: [...] }`; this unwraps automatically.
3. **Array-to-object adapter** — `convertArrayToObject` converts metric arrays (common for cards) into keyed objects (e.g., `{ temperature: { value, title } }`).
4. **Nested object detection** — if the payload already matches the nested structure cards/tables expect, we only apply field selection, not reshaping.
5. **Transformation order** — `dataFormat` takes precedence (simple field extraction). If absent, `dataMapping` handles custom transformations. If neither is provided, raw extracted data is returned.

---

## 3. `convertArrayToObject`

```typescript
// src/plugins/presentation/helpers/PluginDataTransformer.ts:136:200
function convertArrayToObject(dataArray: any[]): any {
  const result: any = {};
  const metricKeyMap: Record<string, string> = { '温度': 'temperature', ... };
  for (const item of dataArray) {
    ...
    const metricName = item.metric || item.name || item.label || item.title || item.key;
    if (!metricName) continue;
    const key = metricKeyMap[metricName] || metricName.toLowerCase().replace(/\s+/g, '');
    let value = item.value;
    if (value === undefined) {
      value = item.data || item.count || item.amount || '';
    }
    const title = item.title || item.name || item.label || metricName;
    const subtitle = item.subtitle || item.description || item.unit || item.status || '';
    const icon = item.icon || item.symbol || item.emoji || '';
    result[key] = { value, title, subtitle, icon, ...item };
  }
  return result;
}
```

- Handles multilingual metric names via `metricKeyMap`.
- Preserves the original item (`...item`) for backward compatibility while still exposing normalized `value/title/subtitle/icon`.
- Ensures downstream plugins can refer to data via predictable keys (`temperature`, `humidity`, etc.) regardless of API naming.

---

## 4. `applyDataFormat`

```typescript
// src/plugins/presentation/helpers/PluginDataTransformer.ts:205:271
function applyDataFormat(data: any, dataFormat: PluginDataFormatConfig): any {
  const result: any = {};
  if (dataFormat.nameField) {
    const nameValue = getNestedValue(data, dataFormat.nameField);
    result.name = nameValue;
    result.title = result.name;
  }
  if (dataFormat.valueField) {
    result.value = getNestedValue(data, dataFormat.valueField);
  }
  ...
  if (dataFormat.coordinateFields && Array.isArray(dataFormat.coordinateFields)) {
    result.coordinates = dataFormat.coordinateFields.map(field => getNestedValue(data, field));
  }
  if (Object.keys(result).length === 0) {
    return data;
  }
  return result;
}
```

- Uses `getNestedValue` so fields like `temperature.value` or `series[0].value` are supported without custom code in each plugin.
- Adds friendly aliases (e.g., `title` mirrors `name`, `xAxis` mirrors `x`) to avoid breaking older components.
- Falls back to returning the original data when the mapping didn’t produce anything (prevents empty cards when `dataFormat` is misconfigured).

---

## 5. `applyDataMapping`

```typescript
// src/plugins/presentation/helpers/PluginDataTransformer.ts:276:309
function applyDataMapping(data: any, dataMapping: PluginDataMappingConfig[]): any {
  const result: any = {};
  for (const mapping of dataMapping) {
    const sourceValue = getNestedValue(data, mapping.sourceField);
    if (sourceValue === undefined) continue;
    let transformedValue = sourceValue;
    if (mapping.transformation) {
      transformedValue = applyTransformation(sourceValue, mapping.transformation.type, mapping.transformation.config);
    }
    setNestedValue(result, mapping.targetField, transformedValue);
  }
  return { ...data, ...result };
}
```

- Supports arbitrary dot-path targets (`stats.top.value`), thanks to the local `setNestedValue`.
- After mapping, merges the transformed fields back on top of the original data so unmapped properties remain accessible.

---

## 6. `applyTransformation`

```typescript
// src/plugins/presentation/helpers/PluginDataTransformer.ts:314:357
function applyTransformation(value: any, type: string, config?: any): any {
  switch (type) {
    case 'direct':
      return value;
    case 'scale':
      if (typeof value === 'number' && config?.factor) {
        return value * config.factor;
      }
      return value;
    case 'format':
      if (config?.format) {
        if (config.format === 'date' && config.dateFormat) {
          return value; // placeholder for actual date formatting
        }
        if (config.format === 'number' && config.numberFormat) {
          return value;
        }
      }
      return value;
    case 'filter':
    case 'aggregate':
    case 'custom':
      return value; // hooks reserved for future implementations
    default:
      return value;
  }
}
```ts

- Currently contains stubs for `filter/aggregate/custom` so dashboards can already describe the desired transformation; implementations can be added without changing the API.
- Scale transformation (multiply) is commonly used for unit conversions (e.g., W → kW).

---

## 7. Local `setNestedValue`

```typescript
// src/plugins/presentation/helpers/PluginDataTransformer.ts:363:378
function setNestedValue(obj: any, path: string, value: any): any {
  if (!obj || !path) return obj;
  const keys = path.split('.');
  const lastKey = keys.pop()!;
  const target = keys.reduce((current, key) => {
    if (current[key] === undefined || current[key] === null) {
      current[key] = {};
    }
    return current[key];
  }, obj);
  target[lastKey] = value;
  return obj;
}
```

- Mirrors the helper from `DataAccessUtils` but scoped locally to avoid circular dependencies. Every transformation path uses it to build nested outputs safely.

---

## 8. Usage checklist

1. **For cards/KPI plugins**: configure `dataFormat` so values/titles land in top-level keys (`value`, `title`, `subtitle`).  
2. **For advanced remapping**: use `dataMapping` with `targetField` set to any nested path and optional transformations.  
3. **When APIs return arrays**: no extra work—`convertArrayToObject` will restructure them automatically.  
4. **Error-proofing**: The transformer always returns *something* (empty object, original data, or transformed data), so plugins can safely destructure without null checks.

With this walkthrough you can now tweak transformation logic confidently or extend it (e.g., implement real date/number formatting inside `applyTransformation`).

