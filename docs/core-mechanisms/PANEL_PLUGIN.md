# PanelPlugin — full code walkthrough

> Canonical file: `src/plugins/presentation/panel-plugin/src/index.ts`

`PanelPlugin` is the platform's primary **container plugin**. It builds panel chrome (header, body, backgrounds), renders child plugins, manages data/config inheritance, and fans out updates/events to every child instance. This document walks through the file in execution order so you can trace every responsibility.

---

## 0. Contents

0. [Metadata & schema wiring](#metadata--schema-wiring)
1. [Deep merge helper](#1-deepmergepanelobjects)
2. [Panel config merge](#2-mergepanelconfig)
3. [Render lifecycle](#3-render)
4. [Update pathways](#4-update-pathways)
5. [Child rendering + inheritance](#5-renderchildplugins--inheritance)
6. [Resize + observers](#6-resize--observers)
7. [Reference checklist](#7-reference-checklist)

---

## Metadata & schema wiring

```typescript
// src/plugins/presentation/panel-plugin/src/index.ts:249:260
readonly metadata: PluginMetadata = {
  id: 'panel-plugin',
  name: 'Panel Plugin',
  version: '0.1.0',
  type: 'panel',
  description: 'Container panel plugin for organizing and managing child plugins',
  capabilities: ['render', 'update', 'resize', 'layout', 'child-management'],
  category: 'presentation',
  configSchema: PANEL_PLUGIN_SCHEMA
};
```ts

- Declares the canonical version (`0.1.0`) and panel capabilities so registries, manifests, and runtime metadata stay synchronized.
- `configSchema: PANEL_PLUGIN_SCHEMA` imports the shared schema module under `src/plugins/presentation/panel-plugin/src/schemas`, eliminating duplicate inline JSON and guaranteeing dashboards validate against the same source.

---

## 1. `deepMergePanelObjects`

```typescript
// src/plugins/presentation/panel-plugin/src/index.ts:340:361
private deepMergePanelObjects(target: any, source: any): any {
  const result = { ...target };
  Object.keys(source).forEach(key => {
    if (source[key] !== undefined && source[key] !== null) {
      if (
        typeof source[key] === 'object' &&
        !Array.isArray(source[key]) &&
        typeof target[key] === 'object' &&
        !Array.isArray(target[key]) &&
        target[key] !== null
      ) {
        result[key] = this.deepMergePanelObjects(target[key], source[key]);
      } else {
        result[key] = source[key];
      }
    }
  });
  return result;
}
```ts

- Allows panel configs to contain nested objects (`headerStyle`, `layout.gap`, etc.) without losing defaults. Arrays are *not* merged; incoming arrays replace the target entirely.
- Used everywhere a "panel defaults < theme < dashboard" overlay is required.

---

## 2. `mergePanelConfig`

```typescript
// src/plugins/presentation/panel-plugin/src/index.ts:363:393
protected mergePanelConfig(config?: any): any {
  let merged: any = { ...panelDefaults };
  // Theme already merged in BasePresentationPlugin.mergeConfig()
  if (config && typeof config === 'object') {
    merged = this.deepMergePanelObjects(merged, config);
  }
  return merged;
}
```

- Starts from `panelDefaults` (gap, showHeader, base card styles).
- Theme styles were already injected by `BasePresentationPlugin.mergeConfig`, so here we only overlay defaults with dashboard JSON.
- All other panel logic references the output of this method to guarantee the same priority order.

---

## 3. `render`

### 3.1 Setup & merging

```typescript
// src/plugins/presentation/panel-plugin/src/index.ts:405:438
async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  this.setupContainer(container);
  this.container = container;
  const mergedWithDataSourceDefaults = this.mergeConfig(config);
  const mergedConfig = this.mergePanelConfig(mergedWithDataSourceDefaults);
  this.setConfig(mergedConfig);
  if (data) {
    this.setData(data);
  }
  container.innerHTML = '';
  const currentConfig = mergedConfig;
  const headerStyle = { ...(panelDefaults.headerStyle || {}), ...(currentConfig.headerStyle || {}) };
  const cardStyle = { ...(panelDefaults.cardStyle || {}), ...(currentConfig.cardStyle || {}) };
  const contentStyle = { ...(panelDefaults.contentStyle || {}), ...(currentConfig.contentStyle || {}) };
```ts

- Delegates to the base class to merge **data defaults + theme** before layering panel defaults.
- Clones styles early so later DOM styling logic can mutate without touching `panelDefaults`.

### 3.2 Background resolution

```typescript
// src/plugins/presentation/panel-plugin/src/index.ts:439:503
const resolveBackgroundReference = (bgRef: any): any => { ... };
const resolvedBackground = resolveBackgroundReference(currentConfig.background);
const cardBackground = cardStyle.background;
const isCardBackgroundTransparent = ...;
const mergedBackground = resolvedBackground || currentConfig.background;
if (mergedBackground) {
  const { background, ...cardStyleWithoutBg } = cardStyle;
  const backgroundStyles = this.generateBackgroundStyles(mergedBackground);
  panelStyles = { ...cardStyleWithoutBg, display: 'flex', flexDirection: 'column', ...backgroundStyles };
} else {
  const { background: cardBg, ...cardStyleRest } = cardStyle;
  panelStyles = { display: 'flex', flexDirection: 'column', ...cardStyleRest };
  if (!isCardBackgroundTransparent) {
    panelStyles.backgroundColor = cardBg startsWith(...) ? cardBg : undefined;
  }
}
```ts

- Supports theme references (`background: "monitoring"`) by looking up `theme.backgrounds`.
- Ensures background settings never conflict with `cardStyle` (if a background image is applied, card background is stripped to avoid double-stacking).

### 3.3 DOM scaffold

```typescript
// src/plugins/presentation/panel-plugin/src/index.ts:506:575
const panelDiv = document.createElement('div');
panelDiv.style.cssText = this.generateStyleCSS(panelDivFinalStyles);
if (currentConfig.showHeader) {
  const header = document.createElement('div');
  header.style.cssText = this.generateStyleCSS({ ...headerStyle, flexShrink: '0' });
  header.textContent = currentConfig.title || 'My Panel';
  panelDiv.appendChild(header);
}
const contentDiv = document.createElement('div');
contentDiv.style.cssText = this.generateStyleCSS({ ...contentStyle, display: 'flex', flexDirection: 'column', flex: '1 1 auto', ... });
panelDiv.appendChild(contentDiv);
container.appendChild(panelDiv);
if (currentConfig.children?.length) {
  await this.renderChildPlugins(contentDiv);
} else {
  contentDiv.textContent = 'No child plugins configured';
}
```

- Parent container + content area are mounted **before** child rendering so children can read correct dimensions.
- `contentDiv` always uses flex layout so arbitrarily nested child plugins can request `100%` height and get predictable behaviour.

---

## 4. Update pathways

### 4.1 `updateConfig`

```typescript
// src/plugins/presentation/panel-plugin/src/index.ts:624:650
protected async updateConfig(config: any): Promise<void> {
  if (!config || this.shouldPreserveConfig(config)) {
    return;
  }
  if (!this.container) {
    console.warn('[PanelPlugin] updateConfig() called but container is not ready. Skipping update.');
    return;
  }
  const currentConfig = this.getConfig();
  if (config === currentConfig) {
    return;
  }
  const mergedWithDataSourceDefaults = this.mergeConfig(config);
  const mergedConfig = this.mergePanelConfig(mergedWithDataSourceDefaults);
  if (!this.deepEqual(mergedConfig, currentConfig)) {
    this.setConfig(mergedConfig);
  }
}
```

- Adds the container guard (panel updates are meaningless until render completes).
- Uses deep equality to avoid thrashing re-renders when dashboards send identical configs.

### 4.2 `updateData`

```typescript
// src/plugins/presentation/panel-plugin/src/index.ts:660:681
protected async updateData(data: any): Promise<void> {
  if (!this.container) {
    console.warn('[PanelPlugin] updateData() called but container is not ready. Skipping update.');
    return;
  }
  await super.updateData(data);
  for (const child of this.childPlugins) {
    if (child.instance?.update) {
      await child.instance.update(data, undefined);
    }
  }
}
```

- Calls the base implementation to refresh panel-level data, then pushes the same payload to every child (config set to `undefined` so children keep their own styles/layout).

### 4.3 `update`

```typescript
// src/plugins/presentation/panel-plugin/src/index.ts:688:721
async update(data: any, config?: any): Promise<void> {
  if (!this.container) {
    console.warn('[PanelPlugin] update() called but container is not ready. Skipping update.');
    return;
  }
  if (config !== undefined) {
    await this.updateConfig(config);
  }
  if (data !== undefined) {
    await this.updateData(data);
  }
  if (config !== undefined && !this.shouldPreserveConfig(config)) {
    for (const child of this.childPlugins) {
      if (child.instance?.update) {
        await child.instance.update(undefined, child.config.config);
      }
    }
  }
}
```ts

- Respects the same order as `BasePresentationPlugin.update` (config first, data second).
- After a *real* config change it explicitly replays each child’s own configuration so nested plugins stay in sync with mutated layouts.

---

## 5. `renderChildPlugins` & inheritance

This method (≈ lines 820‑1176) handles everything from child container creation to data-source resolution. Key phases:

### 5.1 Container scaffolding

```typescript
// src/plugins/presentation/panel-plugin/src/index.ts:857:941
const childContainer = document.createElement('div');
childContainer.className = `panel-child panel-child-${childConfig.id}`;
childContainer.style.cssText = ...; // flex/grid placement, z-index, etc.
contentContainer.appendChild(childContainer);
```

- Sets up per-child containers with grid/flex metadata derived from `childConfig.position`, `gridColumn`, `absolute`, etc.

### 5.2 Data-source wiring

```typescript
// src/plugins/presentation/panel-plugin/src/index.ts:960:1073
if (childConfig.dataSource) {
  const dataSourceConfig = await resolveDataSourceReference(childConfig.dataSource);
  if (dataSourceConfig) {
    const handleChildDataUpdate = async (event: any) => { ... };
    eventBus.onTyped('data:updated', handleChildDataUpdate);
    setTimeout(async () => {
      await dataSourceManager.fetchData(dataSourceConfig);
    }, 0);
  }
}
```

- Looks up the referenced data source, registers an event listener **before** triggering initial fetch, and stores cleanup callbacks so child removal unsubscribes properly.

### 5.3 Transforming & rendering child plugins

```typescript
// src/plugins/presentation/panel-plugin/src/index.ts:1012:1176
const extractedData = childNeedsFullUnified ? unifiedData : this.extractDataFromUnifiedDataSet(unifiedData, childConfig);
const transformedData = shouldApplyTransformer
  ? transformDataForPlugin(extractedData, { ...childConfig.config?.dataFormat, ... })
  : extractedData;
const renderResult = await renderEngine.render(
  compositePluginId,
  childContainer,
  childData ?? undefined,
  {
    config: finalConfig,
    theme: this.theme,
    parent: filteredParentConfigWithEvents,
    options: { instanceId: childInstanceId }
  }
);
```

- `finalConfig` is produced by merging child defaults + dashboard overrides.
- `parent` carries **only non-panel-specific** styles/events (see below) so children can opt-in to inheritance without having values pre-merged.

### 5.4 Data update events for children

```typescript
// src/plugins/presentation/panel-plugin/src/index.ts:1019:1041
await renderEngine.update(childInstance.pluginId, transformedData, undefined);
```

- When a data-source event fires, the handler queues a direct `update` call with `config = undefined` so only data changes propagate.

### 5.5 Parent config filtering

```352:377 (renderChildPlugins excerpt)
const panelSpecificKeys = [...] // title, layout, children, etc.
const filteredParentConfig: any = {};
if (panelConfig && typeof panelConfig === 'object') {
  Object.keys(panelConfig).forEach(key => {
    if (!panelSpecificKeys.includes(key)) {
      if (key === 'styles' || (key.endsWith('Style') && key !== 'cardStyle' && key !== 'headerStyle' && key !== 'contentStyle')) {
        filteredParentConfig[key] = panelConfig[key];
      }
    }
  });
}
const parentEvents = panelConfig?.events || undefined;
```

- Ensures only inheritable style objects flow to children. Layout metadata, titles, backgrounds, etc. remain panel-scoped.

---

## 6. Resize & observers

```typescript
// src/plugins/presentation/panel-plugin/src/index.ts:582:612
private setupContainerResizeObserver(): void {
  if (this.resizeObserver) {
    this.resizeObserver.disconnect();
    this.resizeObserver = null;
  }
  if (!this.container) {
    return;
  }
  if (typeof ResizeObserver !== 'undefined') {
    this.resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0 && entry.contentRect.height > 0) {
          this.resize();
          break;
        }
      }
    });
    this.resizeObserver.observe(this.container);
  }
}
```

- Watches the panel container and triggers `this.resize()`, which in turn loops over child instances and calls their `resize()` methods so charts/tables recompute dimensions whenever the panel grid changes.

---

## 7. Reference checklist

1. **Merging** — Always call `mergePanelConfig` after `mergeConfig`; the former expects theme defaults to already be present.
2. **Rendering** — Mount `panelDiv`/`contentDiv` before invoking `renderChildPlugins` so child plugins can measure the DOM.
3. **Data updates** — Pass `undefined` for config when pushing panel data to children. They retain their own styling/config.
4. **Config updates** — After a config change, the panel replays each child’s config to keep nested plugins aligned. Don’t bypass `update` unless you replicate this behaviour.
5. **Inheritance** — Only non-panel style keys (e.g., `titleStyle`, `rowStyle`) get forwarded via the `parent` option. Child plugins must opt-in explicitly.
6. **Cleanup** — When adding new observers or event listeners inside `renderChildPlugins`, make sure to store cleanup callbacks with each `childPlugin` entry so removal/destroy is graceful.

With this walkthrough you can now extend or debug `PanelPlugin` with confidence, knowing exactly where data/config flows are controlled and how child plugins inherit state.

---

## 中文补充

- **元数据**：`version` 更新为 `0.1.0`，`configSchema` 指向 `PANEL_PLUGIN_SCHEMA`，与代码和 schema 目录保持一致。
- **配置优先级**：`panelDefaults → theme.commonStyles.panel → dashboard JSON`，其中 `mergePanelConfig` 负责深合并面板层级的样式。
- **生命周期**：`render` 负责容器/子插件挂载，`updateConfig` 与 `updateData` 加入容器与深度对比保护，`setupContainerResizeObserver` 统一监听尺寸变化。
