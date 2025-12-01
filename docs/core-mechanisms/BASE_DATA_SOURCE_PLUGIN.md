# BaseDataSourcePlugin — full code walkthrough

> Canonical file: `src/plugins/data-source/BaseDataSourcePlugin.ts`

All data-source plugins inherit from this class to get consistent config merging, schema defaulting, and normalization behaviour. This document tracks every method so you can see how configuration flows from dashboard JSON into live plugin instances.

---

## 0. Contents

1. [Imports & purpose](#1-imports--purpose)  
2. [Class responsibilities](#2-class-responsibilities)  
3. [`mergeConfig` pipeline](#3-mergeconfig-pipeline)  
4. [`extractSchemaDefaults`](#4-extractschemadefaults)  
5. [`normalizeConfig`](#5-normalizeconfig)  
6. [`mergeConfigWithPreservation`](#6-mergeconfigwithpreservation)  
7. [`shouldPreserveConfig`](#7-shouldpreserveconfig)  
8. [`setConfig` override](#8-setconfig-override)  
9. [Extension checklist](#9-extension-checklist)

---

## 1. Imports & purpose

```typescript
// src/plugins/data-source/BaseDataSourcePlugin.ts:1:17
import { BasePlugin } from '../base/BasePlugin';
import { ConfigManager } from '../presentation/helpers/ConfigManager';

/**
 * Base class for all data source plugins
 * ...
 */
```ts

- Extends `BasePlugin` so all data-source plugins share the same lifecycle + event surface as presentation plugins.
- Pulls in `ConfigManager` only for lightweight helpers (`shouldPreserveConfig`); the rest of the logic is defined locally because data-source config needs schema awareness.

---

## 2. Class responsibilities

```typescript
// src/plugins/data-source/BaseDataSourcePlugin.ts:18:61
export abstract class BaseDataSourcePlugin extends BasePlugin {
  protected mergeConfig(config?: any): any {
    ...
    const defaults = this.extractSchemaDefaults();
    const merged = { ...defaults, ...config };
    const nestedKeys = ['polling', 'cache', 'retry', 'authentication', 'headers', 'endpoints'];
    nestedKeys.forEach(...);
    return this.normalizeConfig(merged);
  }
}
```ts

- The base class exists solely to normalize/merge config. Actual transport logic (HTTP requests, polling, etc.) belongs to concrete subclasses.
- `mergeConfig` is protected so concrete plugins can call it manually (e.g., when supporting async setter logic).

---

## 3. `mergeConfig` pipeline

> Lines 34‑61 in the source.

1. **Input sanitisation**  
   Ensures `config` is always an object, avoiding `undefined` spreads.

2. **Schema defaults**  
   `extractSchemaDefaults()` walks the plugin’s `metadata.configSchema` and builds an object of default values. This guarantees that schema-defined defaults survive even if the dashboard author omits them.

3. **Shallow overlay**  
   `{ ...defaults, ...config }` gives instance-level values top priority.

4. **Nested deep merge**  
   `nestedKeys` ensures composites like `cache`, `retry`, and `endpoints` keep their shape. Without this, providing `{ cache: { ttl: 60000 } }` would inadvertently drop `cache.enabled`.

5. **Normalization pass**  
   Delegated to `normalizeConfig` so subclasses can reuse the canonical “pollingInterval ↔ polling.interval” syncing.

---

## 4. `extractSchemaDefaults`

```typescript
// src/plugins/data-source/BaseDataSourcePlugin.ts:71:93
protected extractSchemaDefaults(): any {
  const defaults: any = {};
  const schema = this.metadata.configSchema;
  ...
  Object.keys(properties).forEach(key => {
    const prop = properties[key];
    if (prop && typeof prop === 'object' && 'default' in prop) {
      defaults[key] = prop.default;
    }
  });
  return defaults;
}
```

- Works for any JSON-schema-like structure with a `properties` dictionary.
- Ignores nested schema features (arrays, patternProperties) by design—the goal is to capture simple scalar defaults (numbers, booleans, nested objects).
- If a plugin lacks `configSchema`, the method returns `{}` and `mergeConfig` just mirrors the passed config.

---

## 5. `normalizeConfig`

```typescript
// src/plugins/data-source/BaseDataSourcePlugin.ts:108:139
protected normalizeConfig(config: any): any {
  const normalized = { ...config };
  if (normalized.pollingInterval !== undefined && !normalized.polling) {
    normalized.polling = { enabled: true, interval: normalized.pollingInterval };
  } else if (normalized.polling?.interval !== undefined) {
    normalized.pollingInterval = normalized.polling.interval;
  }
  if (normalized.cacheTTL !== undefined && !normalized.cache) {
    normalized.cache = { enabled: true, ttl: normalized.cacheTTL };
  } else if (normalized.cache?.ttl !== undefined) {
    normalized.cacheTTL = normalized.cache.ttl;
  }
  return normalized;
}
```ts

- Keeps legacy and new configuration formats in sync: a dashboard author can specify either `pollingInterval` or `polling.interval` and the plugin will see both.
- Cache settings use the same mirroring pattern (`cache.ttl` ↔ `cacheTTL`).
- Subclasses can override this method to add plugin-specific derived fields (e.g., HTTP headers normalization) but should `return super.normalizeConfig(...)` to retain the core behaviour.

---

## 6. `mergeConfigWithPreservation`

```typescript
// src/plugins/data-source/BaseDataSourcePlugin.ts:153:172
protected mergeConfigWithPreservation(
  baseConfig: any,
  newConfig: any,
  nestedKeys: string[] = ['polling', 'cache', 'retry', 'authentication', 'headers']
): any {
  const merged = { ...baseConfig, ...newConfig };
  nestedKeys.forEach(key => {
    if (newConfig[key] && typeof newConfig[key] === 'object' && baseConfig[key] && typeof baseConfig[key] === 'object') {
      merged[key] = {
        ...baseConfig[key],
        ...newConfig[key]
      };
    }
  });
  return this.normalizeConfig(merged);
}
```

- Used by concrete plugins when they support *partial* config updates (e.g., changing polling interval without wiping authentication).
- After merging, it reruns `normalizeConfig` so mirror fields stay consistent even in patch updates.

---

## 7. `shouldPreserveConfig`

```typescript
// src/plugins/data-source/BaseDataSourcePlugin.ts:182:184
protected shouldPreserveConfig(config?: any): boolean {
  return ConfigManager.shouldPreserveConfig(config);
}
```ts

- Delegates to the shared helper so data-source plugins follow the same “empty config means data-only update” contract as presentation plugins.
- Most render strategies call this before invoking expensive merge work.

---

## 8. `setConfig` override

```typescript
// src/plugins/data-source/BaseDataSourcePlugin.ts:196:199
setConfig(config: any): void {
  const mergedConfig = this.mergeConfig(config);
  super.setConfig(mergedConfig);
}
```

- By default, every `setConfig` call (initialization, hot reload, partial update) flows through `mergeConfig`.
- If a subclass needs async behaviour (e.g., start/stop polling timers), it can override `setConfig`, but it should still call `mergeConfig` or `mergeConfigWithPreservation` to keep defaults and normalization intact.

---

## 9. Extension checklist

When implementing a new data-source plugin:

1. **Define `metadata.configSchema`** so `extractSchemaDefaults` has meaningful defaults.  
2. **Call `mergeConfig`** (or rely on the default `setConfig`) inside `initialize` to normalize incoming config.  
3. **Use `mergeConfigWithPreservation`** when supporting runtime config patches (e.g., toggling polling).  
4. **Leverage `shouldPreserveConfig`** to distinguish data pushes from config pushes in your `update` implementation.  
5. **Override `normalizeConfig`** only if you need additional derived fields—remember to call `super.normalizeConfig()` to retain shared behaviour.

This walkthrough now covers every line of `BaseDataSourcePlugin`, giving you a reliable blueprint for authoring or debugging data-source plugins.

