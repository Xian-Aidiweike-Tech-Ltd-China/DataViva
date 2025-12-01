# TablePlugin — full code walkthrough

> Canonical file: `src/plugins/presentation/table-plugin/src/index.ts`

`TablePlugin` is the Naive-UI-based table visualization. It extends `BasePresentationPlugin`, merges theme/default/dashboard configs, bootstraps a Vue app for rendering, and exposes table-specific actions (sort/filter/export/paginate). This document walks through the source file, section by section, so you can understand how data/config/state flow through the plugin.

---

## Contents

1. [Imports & metadata](#1-imports--metadata)
2. [State & deep merge helpers](#2-state--deep-merge-helpers)
3. [Config merge (`mergeTableConfig`)](#3-mergetableconfig)
4. [Initialization (`initialize`)](#4-initialize)
5. [Rendering (`render`)](#5-render)
6. [Update pipeline (`update`)](#6-update)
7. [Theme updates & lifecycle hooks](#7-theme--lifecycle)
8. [Data/table operations](#8-data--table-operations)
9. [Vue integration paths](#9-vue-integration)
10. [Public getters & helpers](#10-public-getters--helpers)

---

## 1. Imports & metadata

```typescript
// src/plugins/presentation/table-plugin/src/index.ts:1:54
import { createApp, reactive, h, watchEffect } from 'vue';
import { BasePresentationPlugin } from '../../BasePresentationPlugin';
...
export default class TablePlugin extends BasePresentationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'table',
    ...
    configSchema: TABLE_PLUGIN_SCHEMA
  };
```

- Pulls in Naive-UI-compatible helpers (`createApp`, `reactive`, `watchEffect`).
- Imports table defaults, schema validators, and utility helpers (sorting, filtering, pagination, exports).
- `metadata` describes capabilities (sort/filter/pagination/export) and injects the schema used for validation.

---

## 2. State & deep merge helpers

```typescript
// src/plugins/presentation/table-plugin/src/index.ts:36:111
protected container: HTMLElement | undefined;
private config: TablePluginConfig = { ...tableDefaults, ... };
private state: TablePluginState = { data: [], columns: [], ... };
private vueApp: any = null;
private reactiveState: { state: TablePluginState; config: TablePluginConfig } | null = null;
...
private deepMergeTableObjects(target: any, source: any): any { ... }
```ts

- Keeps an internal `config` snapshot (starting from `tableDefaults` + enforced selection/export defaults) and a `state` object that tracks filtered/sorted/paginated data.
- `reactiveState` mirrors `state + config` for Vue to consume; `vueApp` is the mounted Vue instance.
- `deepMergeTableObjects` recursively merges nested objects (skipping arrays) and underpins the config merge logic.

---

## 3. `mergeTableConfig`

```typescript
// src/plugins/presentation/table-plugin/src/index.ts:112:146
protected mergeTableConfig(config?: any): any {
  let merged: any = { ...tableDefaults };
  if (this.theme?.commonStyles?.table) {
    merged = this.deepMergeTableObjects(merged, this.theme.commonStyles.table);
  }
  if (config && typeof config === 'object') {
    merged = this.deepMergeTableObjects(merged, config);
  }
  return merged;
}
```ts

- Priority order: `tableDefaults` < `theme.commonStyles.table` < dashboard JSON config.
- Uses the deep merge helper so nested style objects (`styles`, `headerStyle`, etc.) overlay correctly.
- Called by `initialize`, `render`, `update`, and `setTheme` to keep configs consistent.

---

## 4. `initialize`

```typescript
// src/plugins/presentation/table-plugin/src/index.ts:148:167
async initialize(config?: any): Promise<void> {
  const mergedConfig = this.mergeTableConfig(config);
  this.config = mergedConfig;
  const validation = validateTableConfig(this.config);
  if (!validation.isValid) {
    throw new Error(...);
  }
  this.state.columns = this.processColumns(mergeColumnConfigs(this.config.columns));
  this.state.isLoading = true;
  this.state.isInitialized = true;
}
```ts

- Merges configs, validates via `TABLE_PLUGIN_SCHEMA`, and pre-processes column definitions.
- Sets initial loading state; data itself is supplied later via `render` or `update`.

---

## 5. `render`

### 5.1 Container & config merge

```typescript
// src/plugins/presentation/table-plugin/src/index.ts:169:211
this.setupContainer(container, {...flex styles...});
const mergedWithDataSourceDefaults = this.mergeConfig(config);
const finalConfig = this.mergeTableConfig(mergedWithDataSourceDefaults);
this.setConfig(finalConfig);
if (data) { this.setData(data); }
```

- Delegates to `BasePresentationPlugin.mergeConfig` for data-source defaults, then overlays table defaults/theme/dashboard.
- Stores the merged config directly (no incremental merging) to avoid stale nested references.

### 5.2 Data processing & reactive state bootstrapping

```typescript
// src/plugins/presentation/table-plugin/src/index.ts:213:247
this.state.isLoading = true;
await this.processDataAsync();
this.state.isLoading = false;
this.reactiveState = reactive({ state: { ...this.state }, config: { ...finalConfig } });
this.createVueApp();
this.state.isRendered = true;
```

- `processDataAsync()` chains filtering/sorting/pagination and enforces a minimum loading duration for smoother UX.
- Creates a shallow copied `reactiveState` to prevent Vue from mutating the original state/config objects directly.
- Calls `createVueApp` (documented later) to mount a Vue component or fallback renderer.

### 5.3 Debug logging

Lines 191‑205 & 232‑240 log merged/ reactive configs. These logs are temporary diagnostics helping verify theme/style application.

---

## 6. `update`

```typescript
// src/plugins/presentation/table-plugin/src/index.ts:253:321
if (!this.vueApp || !this.reactiveState || !this.container) { warn; return; }
if (!this.shouldPreserveConfig(config)) { ...merge + setConfig... }
if (data !== undefined && data !== null) { this.setData(data); }
else if (!this.getData() && !this.config.data) { return; }
this.processData();
this.reactiveState.state = ...copies of processed arrays...
if (config && Object.keys(config).length > 0) {
  this.reactiveState.config = { ...this.reactiveState.config, ...this.config };
}
```ts

- Ensures updates only run when a Vue instance is mounted (render complete).
- Configs update only when explicitly provided; data-only refreshes skip costly merges.
- Preserves existing datasets during debounce windows by bailing when `data` is `undefined` and there’s no stored data.
- After processing, copies arrays/objects into `reactiveState.state` so Vue reactivity triggers reliably.

---

## 7. Theme updates & lifecycle

```typescript
// src/plugins/presentation/table-plugin/src/index.ts:339:352
setTheme(theme: string | object): void {
  this.theme = theme;
  if (this.reactiveState && this.config) {
    const mergedWithDataSourceDefaults = this.mergeConfig(this.config);
    const mergedConfig = this.mergeTableConfig(mergedWithDataSourceDefaults);
    this.reactiveState.config = { ...mergedConfig };
  }
}
```ts

- If a theme change arrives after render, the plugin recomputes the merged config and updates the reactive state so Vue components restyle live.

Lifecycle helpers:
- `resize` is a no-op (table resizes via CSS/flex).
- `destroy` unmounts the Vue app, clears `reactiveState`, resets container/state flags.

---

## 8. Data & table operations

Key methods that manipulate `state` and optionally rebuild HTML (legacy behaviour kept for compatibility):

### 8.1 Export & stats

```typescript
// src/plugins/presentation/table-plugin/src/index.ts:375:404
exportData(format, filename) { ... exportToCSV/JSON ... }
getTableStats() { return getTableStats(this.state.data); }
getSelectedRows(), clearSelection()
```

- Wrap utility functions to expose CSV/JSON exports and stats to dashboard scripts.

### 8.2 Sort/filter/pagination controls

```typescript
// src/plugins/presentation/table-plugin/src/index.ts:404:458
sort(columnKey, order) { this.state.sortOrder = [...]; this.processData(); re-render HTML fallback }
filter(columnKey, value) { this.state.filters[columnKey] = value; ... }
clearFilters(), setPage(), setPageSize() follow the same pattern.
```ts

- After mutating state, call `processData()` to recompute filtered/sorted/paginated arrays.
- Legacy code regenerates static HTML + attaches event listeners. When using the Vue path, these methods primarily keep state in sync; the Vue component responds via reactivity.

### 8.3 Data processing core

```typescript
// src/plugins/presentation/table-plugin/src/index.ts:664:748
private processData(): void {
  let rawData = this.getData() || this.config.data;
  ... handle panel-format objects, unified data, arrays ...
  if (this.state.columns.length === 0 && data.length > 0) {
    this.state.columns = this.generateColumnsFromData(data);
  }
  data = generateRowKeys(data);
  this.state.filteredData = filterData(...);
  this.state.sortedData = sortData(...);
  this.state.paginatedData = this.config.pagination?.enabled
    ? paginateData(...)
    : this.state.sortedData;
  this.state.data = this.state.paginatedData;
}
```ts

- Supports multiple incoming data formats: panel-child payloads (`{ data, columns }`), unified data (arrays under `.data[0].value`), or raw arrays.
- Each stage (filter/sort/paginate) pulls from shared utility helpers.
- Preserves existing data when new payloads are invalid (e.g., `undefined` during debounce) to avoid flickering.

### 8.4 Column helpers

`processColumns`, `generateColumnsFromData`, `formatColumnTitle`, `inferColumnType`, etc. derive column configs from user input or auto-detected data shapes. These functions set width/align/sortability defaults and skip internal metadata keys.

### 8.5 HTML generators (legacy/fallback)

`generateTableHTML`, `generateLoadingHTML`, `generateEmptyTableHTML` build full table markup + inline styles + scrollbar styling. These are still used by the fallback renderer (`createVueAppFallback`) for environments without the Vue component.

---

## 9. Vue integration

### 9.1 Primary path (`createVueApp`)

```typescript
// src/plugins/presentation/table-plugin/src/index.ts:1210:1254
private createVueApp(): void {
  import('./components/DataTable.vue').then(({ default: DataTable }) => {
    const tableContainer = document.createElement('div');
    this.vueApp = createApp({
      setup: () => () => h(DataTable, {
        config: reactiveState.config,
        data: reactiveState.state.data,
        onEvent: (event, data) => this.handleTableEvent(event, data)
      })
    });
    this.vueApp.mount(tableContainer);
  }).catch(() => this.createVueAppFallback());
}
```ts

- Dynamically imports the Vue SFC to keep bundle size manageable.
- Passes reactive config/data props to the component; `handleTableEvent` is a placeholder for future event hooks.
- On failure (e.g., component absent), falls back to the watchEffect-based renderer.

### 9.2 Fallback path (`createVueAppFallback`)

```typescript
// src/plugins/presentation/table-plugin/src/index.ts:1256:1301
watchEffect(() => {
  const state = reactiveState.state;
  const config = reactiveState.config;
  const originalState = pluginInstance.state;
  pluginInstance.state = state;
  pluginInstance.config = config;
  const html = pluginInstance.generateTableHTML();
  pluginInstance.state = originalState;
  pluginInstance.config = originalConfig;
  tableContainer.innerHTML = html;
  pluginInstance.attachTableEventListeners(tableContainer);
});
```

- Uses `watchEffect` to regenerate static HTML whenever reactive data changes. It temporarily swaps `this.state/config` so HTML generators can reuse existing logic.
- Intended as a backward-compatible bridge until all dashboards rely on the Vue component.

---

## 10. Public getters & helpers

At the bottom of the file you’ll find small helpers that surface state information (`isTableInitialized`, `currentColumns`, `totalRows`, etc.), override `isLoading()` for the base class, and keep compatibility with legacy APIs (`mergeWithDataSourceDefaults` simply delegates to `mergeConfig`).

---

## Checklist for contributors

1. **Always merge configs via `mergeTableConfig`** after calling the base `mergeConfig`—the former expects theme defaults to be present.
2. **Keep `state` immutable when updating Vue**. Replace arrays/objects entirely inside `reactiveState` to ensure reactivity fires.
3. **Handle `undefined` data gracefully**. `processData()` already preserves existing data; new features should respect that behaviour.
4. **When adding new styling options**, make sure both the Vue component and HTML fallback read from the same config keys.
5. **If you introduce new event types**, wire them through `handleTableEvent` so both render paths can hook into the same callback.

With this walkthrough you can extend or debug `TablePlugin` confidently, knowing exactly how configuration, data processing, and Vue rendering interact.
