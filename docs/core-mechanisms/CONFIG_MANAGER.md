# ConfigManager — full code walkthrough

> Canonical file: `src/plugins/presentation/helpers/ConfigManager.ts`

`ConfigManager` centralises every configuration rule that presentation plugins rely on: it injects data-source defaults, overlays style objects without clobbering nested keys, and exposes the shared `shouldPreserveConfig` guard that powers data-only update paths. Because all helpers are **static**, plugins can call them directly without instantiating anything.

This document follows the file **top-to-bottom**, quoting each block and explaining why it exists.

---

## 0. File header

```typescript
// src/plugins/presentation/helpers/ConfigManager.ts:1:8
/**
 * Config Manager
 * ...
 */

export class ConfigManager {
```ts

- The helpers live inside a single exported class for namespacing, not state. Everything is static so there is no risk of shared mutable config.

---

## 1. `mergeWithDataSourceDefaults`

```typescript
// src/plugins/presentation/helpers/ConfigManager.ts:13:60
static mergeWithDataSourceDefaults(pluginConfig: any): any {
  const merged = { ...pluginConfig };
  const dataSourceConfig = pluginConfig.dataSource || pluginConfig.dataSourceConfig;
  if (dataSourceConfig && typeof dataSourceConfig === 'object') {
    const dataSourceMapping = dataSourceConfig.dataMapping;
    if (dataSourceMapping && !merged.dataFormat) {
      merged.dataFormat = {
        xField: dataSourceMapping.xField,
        yField: dataSourceMapping.yField,
        nameField: dataSourceMapping.nameField,
        valueField: dataSourceMapping.valueField,
      };
    }
    if (dataSourceMapping && merged.dataFormat) {
      merged.dataFormat = {
        ...merged.dataFormat,
        xField: merged.dataFormat.xField || dataSourceMapping.xField,
        yField: merged.dataFormat.yField || dataSourceMapping.yField,
        nameField: merged.dataFormat.nameField || dataSourceMapping.nameField,
        valueField: merged.dataFormat.valueField || dataSourceMapping.valueField,
      };
    }
    if (dataSourceMapping) {
      Object.keys(dataSourceMapping).forEach(key => {
        if (key !== 'xField' && key !== 'yField' && key !== 'nameField' && key !== 'valueField') {
          if (!merged.dataFormat) {
            merged.dataFormat = {};
          }
          if (!(key in merged.dataFormat)) {
            merged.dataFormat[key] = dataSourceMapping[key];
          }
        }
      });
    }
  }
  return merged;
}
```ts

- Begins with a shallow clone so the caller’s object isn’t mutated (important for Vue reactivity).
- Accepts both `dataSource` and `dataSourceConfig` because older dashboards used different property names.
- If the data source defined a `dataMapping` but the plugin instance didn’t supply `dataFormat`, we bootstrap one so downstream components always have the canonical field names.
- When the instance overrides only part of `dataFormat`, the `||` expressions pull the missing values from the data source mapping.
- The final loop copies *any* extra mapping keys (custom dimensions, grouped fields) into `dataFormat`, ensuring nothing is lost just because it wasn’t one of the four core fields.

**Result:** Regardless of how sparse the dashboard config is, presentation plugins receive a fully-populated `dataFormat` object.

---

## 2. `mergeStyles`

```typescript
// src/plugins/presentation/helpers/ConfigManager.ts:66:80
static mergeStyles(existingStyles: Record<string, any>, newStyles: Record<string, any>): Record<string, any> {
  if (!newStyles || Object.keys(newStyles).length === 0) {
    return existingStyles || {};
  }
  if (!existingStyles || Object.keys(existingStyles).length === 0) {
    return { ...newStyles };
  }
  return {
    ...existingStyles,
    ...newStyles
  };
}
```

- Handles the simple “overlay” scenario and always returns a *brand-new* object (critical for Vue change detection).
- Early returns guard against `undefined` inputs so we never spread `undefined`.
- The merge is intentionally shallow—complex style handling happens inside `mergeConfigWithStylePreservation`, which decides which keys deserve deep merges and which should be replaced.

---

## 3. `mergeConfigWithStylePreservation`

```typescript
// src/plugins/presentation/helpers/ConfigManager.ts:90:130
static mergeConfigWithStylePreservation(
  baseConfig: any,
  newConfig: any,
  styleKeys: string[] = ['cardStyle', 'titleStyle', 'subtitleStyle', 'valueStyle', 'iconStyle', 'descriptionStyle', 'containerStyle', 'buttonStyle']
): any {
  const panelSpecificKeys = ['title', 'showHeader', 'headerStyle', 'contentStyle', 'layout', 'children', 'background', 'cardStyle', 'icon', 'subtitle'];
  const merged = { ...newConfig };
  Object.keys(baseConfig).forEach(key => {
    if (!panelSpecificKeys.includes(key)) {
      if (merged[key] === undefined) {
        merged[key] = baseConfig[key];
      }
    }
  });
  styleKeys.forEach(key => {
    if (panelSpecificKeys.includes(key)) {
      if (newConfig[key]) {
        merged[key] = newConfig[key];
      }
      return;
    }
    if (newConfig[key] || baseConfig[key]) {
      merged[key] = this.mergeStyles(baseConfig[key] || {}, newConfig[key] || {});
    }
  });
  return merged;
}
```ts

- `panelSpecificKeys` embeds the business rule directly: titles, headers, layout metadata, and card-level styling should **never** trickle in from theme/parent configs.
- The merge starts from `newConfig` (instance config) because dashboard JSON must win. We only copy `baseConfig` values for keys the instance left undefined.
- Style keys not flagged as panel-specific go through `mergeStyles`, so nested color/typography settings accumulate instead of getting replaced wholesale.
- Panel-specific style keys (e.g., `cardStyle`) skip the merge entirely and keep only the instance-provided value—preventing subtle “why did my child inherit the parent header?” bugs.

---

## 4. `shouldPreserveConfig`

```typescript
// src/plugins/presentation/helpers/ConfigManager.ts:136:138
static shouldPreserveConfig(config?: any): boolean {
  return !config || Object.keys(config).length === 0;
}
```

- Treats `undefined`, `null`, or `{}` as signals that the caller is performing a **data-only** update. Presentation plugins call this before running expensive merge logic.
- Powers the render-strategy optimisation: the standard strategy now passes `undefined` in data-only paths, and plugins skip theme merges entirely because this helper returns `true`.

---

## Relationships across the platform

| Consumer | Usage |
|----------|-------|
| `BasePresentationPlugin.mergeConfig()` | Wraps instance configs with `mergeWithDataSourceDefaults`, then handles theme merging. |
| `BasePresentationPlugin.mergeConfigWithStyles()` | Thin delegate to `mergeConfigWithStylePreservation` so child plugins inherit only the pieces they expect. |
| `BaseDataSourcePlugin.shouldPreserveConfig()` | Reuses the same guard to distinguish config pushes from data pushes on the data-source side. |
| Panel/Table/Card plugins | Depend on the style-preservation logic to keep theme defaults and dashboard overrides in sync. |

---

## Practical checklist

1. **Pull data-source defaults first.** Before touching theme styles, always call `mergeWithDataSourceDefaults(config)`.
2. **Deep-merge style objects intentionally.** Use `mergeConfigWithStylePreservation` (optionally with custom `styleKeys`) when you need to overlay parent/theme styles with child overrides.
3. **Skip work during polls.** Guard `updateConfig` via `shouldPreserveConfig` so frequent data refreshes don’t pay the cost of config merging.
4. **When extending ConfigManager**, maintain the priority order: data-source defaults < theme/common styles < instance config. Any new helper should keep that mental model intact.

Armed with this walkthrough, you can now tweak the merge behaviour or add new helpers while understanding exactly how each piece influences the plugin ecosystem.
