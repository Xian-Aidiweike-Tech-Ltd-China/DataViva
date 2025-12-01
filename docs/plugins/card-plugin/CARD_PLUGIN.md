# CardPlugin — full code walkthrough

> Canonical file: `src/plugins/presentation/card-plugin/src/index.ts`

`CardPlugin` renders a single, highly-customizable card tile (value, title, subtitle, icon, etc.). It extends `BasePresentationPlugin`, so it inherits config/theme merging and container management, but adds strict guards around **panel-specific properties** (title, icon, subtitle) to ensure children never inherit parent metadata. This guide walks through the entire file so you can safely modify or debug the plugin.

---

## Contents

1. [Imports & metadata](#1-imports--metadata)
2. [State & panel-property safeguards](#2-state--panel-property-safeguards)
3. [Defaults & initialize](#3-defaults--initialize)
4. [Render pipeline](#4-render)
   1. Config merging & sanitization
   2. Data cleaning
   3. Vue mounting & reactive state
5. [Update behaviour](#5-update)
6. [Destroy/Resize/Theme stubs](#6-lifecycle-stubs)
7. [Helper notes](#7-helper-notes)
8. [Checklist](#8-checklist)

---

## 1. Imports & metadata

```typescript
// src/plugins/presentation/card-plugin/src/index.ts:1:30
import { createApp, reactive, computed } from 'vue';
import { BasePresentationPlugin } from '../../BasePresentationPlugin';
import Card from './components/Card.vue';
import CardPluginSchema from './schemas';
...
export default class CardPlugin extends BasePresentationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'card',
    name: 'Card Plugin',
    version: '0.1.0',
    type: 'control',
    description: 'Highly customizable card visualization plugin',
    author: 'DataViva Team',
    capabilities: ['render', 'update', 'resize', 'interactive'],
    configSchema: CardPluginSchema
  };
```ts

- Pulls in Vue to render the card component, extends the base plugin for theme/data-source merging, and now imports the canonical schema module so metadata stays in sync with `schemas/index.ts`.
- Metadata explicitly records `version: '0.1.0'` to match `package.json`/`manifest.json`, and exposes `configSchema: CardPluginSchema` so registry tooling and runtime validation read the same structure.

---

## 2. State & panel-property safeguards

```typescript
// src/plugins/presentation/card-plugin/src/index.ts:20:30
private app: any = null;
private reactiveState: { config: CardConfig; data: any } | null = null;
private instanceConfigPanelProperties = { title?: string; icon?: string; subtitle?: string };
```ts

- `app` holds the mounted Vue instance; `reactiveState` feeds reactive props to the Vue component.
- `instanceConfigPanelProperties` stores the card’s own `title/icon/subtitle`. These are treated as sacred—parents/themes are never allowed to override them. The values persist across re-renders/updates so debounced updates don’t lose the instance-defined text.

---

## 3. Defaults & initialize

```typescript
// src/plugins/presentation/card-plugin/src/index.ts:31:41
defaultConfig(): CardConfig {
  return { title: 'Card Title', value: '0', cardStyle: { backgroundColor: '#ffffff', padding: '20px' } };
}

async initialize(_, config?: CardConfig): Promise<void> {
  this.currentConfig = { ...this.defaultConfig(), ...config };
}
```ts

- Provides baseline styling/value. `initialize` simply merges defaults with whatever config the dashboard provided.

---

## 4. Render

### 4.1 Config merge & sanitization

The `render` method is long because it aggressively guards against parent/panel inheritance:

```typescript
// src/plugins/presentation/card-plugin/src/index.ts:43:127
this.setupContainer(container);
const baseConfig = this.reactiveState?.config ?? this.currentConfig;
const panelSpecificKeys = ['title', 'showHeader', 'headerStyle', ...];
const cleanedBaseConfig = { ...baseConfig };
panelSpecificKeys.forEach(key to remove...);
const mergedConfigWithDefaults = this.mergeConfig(config);
... remove panel keys from mergedConfigWithDefaults if they came from theme/parent ...
if (config?.title !== undefined) mergedConfigWithDefaults.title = config.title;
...
const mergedConfig = this.mergeConfigWithStyles(cleanedBaseConfig, mergedConfigWithDefaults, [...styleKeys]);
... final cleanup of panel-specific keys ...
this.currentConfig = JSON.parse(JSON.stringify(mergedConfig));
```ts

Key takeaways:
- Start from the previous reactive config if it exists (preserves styles across hot reloads), otherwise `currentConfig`.
- Remove all panel-specific keys before merging; those belong solely to the instance config (child) and must never bleed in from parents.
- Merge data-source defaults + theme via `mergeConfig`, then strip out panel keys that came from theme/parent.
- Apply instance config panel keys at the very end.
- Deep merge style objects with `mergeConfigWithStyles` so we don’t lose nested styling.

### 4.2 Data cleaning

```typescript
// src/plugins/presentation/card-plugin/src/index.ts:125:147
const isAlreadyTransformed = data && typeof data === 'object' && (data.value !== undefined ...);
const cleanedData = isAlreadyTransformed ? { ...data } : (this.extractData(data) || {});
if (mergedConfig.title !== undefined) delete cleanedData.title;
...
```ts

- Handles both the “already transformed” data (fields like `value`, `name`, etc.) and UnifiedDataSet objects by using `extractData` from the base class.
- Removes `title/icon/subtitle` from the data payload if they’re explicitly set in config, so UI never shows conflicting values.

### 4.3 Vue mounting & reactive state

Two pathways exist: first render or update of existing Vue app.

#### First render (no Vue app yet)

```148:209 ...
const reactiveConfig: any = {};
const panelSpecificKeys = [...];
Object.keys(mergedConfig).forEach(key => {
  if (!panelSpecificKeys.includes(key)) reactiveConfig[key] = mergedConfig[key];
});
if (config) {
  panelSpecificKeys.forEach(key => {
    if (config[key] !== undefined) {
      reactiveConfig[key] = config[key];
      if (key === 'title' || key === 'icon' || 'subtitle') {
        this.instanceConfigPanelProperties[key] = config[key];
      }
    }
  });
}
... ensure cardStyle exists ...
this.reactiveState = reactive({ config: reactiveConfig, data: cleanedData });
container.innerHTML = '';
this.app = createApp(Card, {
  config: this.reactiveState.config,
  parent: this.parent || undefined,
  data: computed(() => this.reactiveState?.data || {}),
  onCardClick: payload => {
    if (payload.action) {
      this.handleInteraction('click', payload, cleanedData);
      this.broadcastToPlugins('card-click', payload, { scope: 'dashboard' });
    }
  }
});
this.app.mount(container);
```

- Builds a fresh `reactiveConfig` minus panel keys, then selectively re-injects `title/icon/subtitle` from the instance config.
- Stores panel-specific values for later updates.
- Uses Vue’s `computed` to pass reactive data to the `Card` component.

#### Existing Vue app (update within `render`)

```210:345 ...
const existingCardStyle = clone(this.reactiveState.config.cardStyle);
Object.keys(mergedConfig).forEach(key => {
  if (panelSpecificKeys.includes(key)) {
    if (config?.[key] !== undefined) this.reactiveState.config[key] = config[key];
    else delete this.reactiveState.config[key];
    return;
  }
  if (!styleKey(key)) this.reactiveState.config[key] = mergedConfig[key];
});
if (mergedConfig.cardStyle)
  this.reactiveState.config.cardStyle = {
    ...this.reactiveState.config.cardStyle,
    ...mergedConfig.cardStyle
  };
else if (existingCardStyle)
  this.reactiveState.config.cardStyle = existingCardStyle;
... repeat for titleStyle/subtitleStyle/valueStyle/iconStyle/descriptionStyle ...
this.reactiveState.data = cleanedData;
ensureCardStyleExists();
```ts

- Updates reactive config without remounting the Vue app.
- Panel-specific keys are only applied if the new instance config explicitly set them; otherwise they’re removed.
- Style objects are merged key-by-key, preserving existing values when new config leaves them undefined.
- Ensures cardStyle never becomes empty (restores from previous snapshots if needed).

---

## 5. Update

The `update` method mirrors `render` but assumes the Vue app is already mounted. Highlights:

- No-op if `this.app`, `this.reactiveState`, or the container is missing (render should have run first).
- When `config` is provided:
  - Remove panel-specific keys from `currentConfig` before merging.
  - Merge new config via `mergeConfig`, strip panel keys from parent/theme, deep merge styles, and update `currentConfig` & base class config.
- When `config` is omitted:
  - Leave `currentConfig` untouched but scrub panel-specific keys from `reactiveState.config` if they ever leaked in.
- Always update data by calling `setData` and writing to `reactiveState.data`.
- Reapply guardrails to ensure panel-specific properties only come from the original instance config (stored in `instanceConfigPanelProperties`).
- Deep-merge style objects to keep existing border/padding/typography settings intact.
- Final safeguard ensures `cardStyle` never becomes empty—restores from previous snapshots if necessary.

Refer to lines 349‑714 in the source for full detail.

---

## 6. Lifecycle stubs

```typescript
// src/plugins/presentation/card-plugin/src/index.ts:716:729
async destroy(): Promise<void> {
  if (this.app) { this.app.unmount(); this.app = null; }
  this.reactiveState = null;
  const container = this.getContainer();
  if (container) container.innerHTML = '';
}
resize(): void {}
setTheme(_theme: string | object): void {}
```

- `destroy` unmounts Vue and cleans the DOM.
- `resize`/`setTheme` currently do nothing; theme changes are handled via config merging during render/update.

---

## 7. Helper notes

- `mergeWithDataSourceDefaults` at the bottom simply delegates to `mergeConfig`; it’s retained for backwards compatibility with very old dashboards.
- `handleInteraction`/`broadcastToPlugins` are inherited helpers that trigger cross-plugin events when the card emits an action.

---

## 8. Checklist

1. **Never merge panel-specific props** (`title`, `icon`, `subtitle`, etc.) from parents or themes. Always source them from the instance config.
2. **Use `mergeConfig` + `mergeConfigWithStyles`** to respect the defaults < theme < dashboard priority and preserve nested styles.
3. **Protect existing styles**: when updating reactive state, merge style objects key-by-key and fall back to stored snapshots if merges yield empty objects.
4. **Update via reactive state**: `render` mounts the Vue app once; all subsequent changes should only mutate `reactiveState.config/data`.
5. **Strip redundant data fields**: remove `title/icon/subtitle` from incoming data when config already sets them, so the UI doesn’t show conflicting values.

With this walkthrough you can extend or debug `CardPlugin` confidently, knowing exactly where each guardrail lives and how config/data transformations are applied.

---

## Chinese quick reference（中文更新摘要）

- **元数据**：`metadata.version` 现为 `0.1.0`，`configSchema` 指向 `CardPluginSchema`，与 `package.json`、`manifest.json` 和 `schemas/` 目录保持一致。
- **配置优先级**：遵循 `defaults.ts → theme.commonStyles.card → dashboard JSON`，并在渲染/更新时去除 panel 专属字段。
- **Vue 挂载**：首次渲染与已有实例更新分别复用 reactive state，确保深度合并样式且不重复挂载组件。
