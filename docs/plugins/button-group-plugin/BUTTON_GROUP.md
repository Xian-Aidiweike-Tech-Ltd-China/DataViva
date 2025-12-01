# ButtonGroupPlugin — full code walkthrough

> Canonical file: `src/plugins/presentation/button-group-plugin/src/index.ts`

`ButtonGroupPlugin` renders a configurable set of buttons that can emit events or trigger navigation. It extends `BasePresentationPlugin`, inherits config/theme merging, and mounts a lightweight Vue app to keep button styles and active state reactive. This document explains every major code block so you can extend or debug the plugin safely.

---

## Contents

1. [Imports & metadata](#1-imports--metadata)
2. [State & defaults](#2-state--defaults)
3. [Initialization](#3-initialize)
4. [Render pipeline](#4-render)
5. [Update behaviour](#5-update)
6. [Vue app lifecycle](#6-vue-app-lifecycle)
7. [Styling helpers](#7-styling-helpers)
8. [Interaction handling](#8-interaction-handling)
9. [Checklist](#9-checklist)

---

## 1. Imports & metadata

```typescript
// src/plugins/presentation/button-group-plugin/src/index.ts:1:52
import { createApp, h, Fragment, reactive } from 'vue';
import { BasePresentationPlugin } from '../../BasePresentationPlugin';
import { BUTTON_GROUP_PLUGIN_SCHEMA, validateButtonGroupConfig, DEFAULT_BUTTON_GROUP_CONFIG } from './schemas';
...
export default class ButtonGroupPlugin extends BasePresentationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'button-group',
    name: 'Button Group Plugin',
    version: '0.1.0',
    type: 'control',
    description: 'Customizable button group plugin...',
    capabilities: ['render', 'update', 'resize', 'interactive', 'event-emission'],
    configSchema: BUTTON_GROUP_PLUGIN_SCHEMA
  };
```ts

- Pulls Vue helpers (`createApp`, `Fragment`, `reactive`) and loads defaults/validation schema.
- Metadata now advertises the canonical `name`, `version: '0.1.0'`, and the same schema module used elsewhere (keeps docs, manifests, and runtime validation aligned).

---

## 2. State & defaults

```typescript
// src/plugins/presentation/button-group-plugin/src/index.ts:20:57
type ResolvedButtonStyle = ButtonStyle & { padding: string; fontSize: string; ... };
const DEFAULT_BUTTON_STYLE: ResolvedButtonStyle = { padding: '8px 16px', fontSize: '14px', ... };

export default class ButtonGroupPlugin extends BasePresentationPlugin {
  private config: ButtonGroupConfig = { ...DEFAULT_BUTTON_GROUP_CONFIG };
  private vueApp: any = null;
  private activeButtonId: string = '';
  private containerDiv: HTMLElement | null = null;
  private reactiveState: { config: ButtonGroupConfig; activeButtonId: string } | null = null;
}
```

- `DEFAULT_BUTTON_STYLE` normalizes button CSS so merge logic can fill missing fields.
- Keeps track of the currently active button (`activeButtonId`) plus the mounted Vue app & reactive state.

---

## 3. `initialize`

```typescript
// src/plugins/presentation/button-group-plugin/src/index.ts:62:74
async initialize(config?: any): Promise<void> {
  this.config = { ...DEFAULT_BUTTON_GROUP_CONFIG, ...config };
  const validation = validateButtonGroupConfig(this.config);
  if (!validation.isValid) throw new Error(...);
  this.markInitialized();
}
```

- Merges user config with defaults, validates against the schema, and marks the plugin initialized.

---

## 4. `render`

```typescript
// src/plugins/presentation/button-group-plugin/src/index.ts:76:104
async render(container: HTMLElement, _data: any, config?: any): Promise<void> {
  if (!(container instanceof HTMLElement)) throw new Error(...);
  this.setupContainer(container, { minHeight: '50px', minWidth: '200px' });
  this.container = container;
  const mergedConfig = this.mergeConfig(config);
  this.setConfig({ ...this.getConfig(), ...mergedConfig });
  if (config) {
    this.config = { ...this.config, ...mergedConfig };
  }
  this.createVueApp();
}
```ts

- Validates container, applies base container styles, then uses `BasePresentationPlugin.mergeConfig` to blend data-source defaults + theme.
- `setConfig` updates the base-class config; the local `this.config` maintains the plugin’s snapshot.
- Calls `createVueApp` to mount the Vue renderer (detailed below).

---

## 5. `update`

```typescript
// src/plugins/presentation/button-group-plugin/src/index.ts:106:136
async update(_data: any, config?: any): Promise<void> {
  if (!this.vueApp || !this.reactiveState || !this.container || !this.containerDiv) { warn; return; }
  if (!this.shouldPreserveConfig(config)) {
    const mergedConfig = this.mergeConfig(config);
    this.setConfig({ ...this.getConfig(), ...mergedConfig });
    this.config = { ...this.config, ...mergedConfig };
    this.reactiveState.config = {
      ...this.reactiveState.config,
      ...this.config
    };
    if (config.layout || config.alignment || config.containerStyle) {
      this.containerDiv.style.cssText = this.getContainerStyle();
    }
  }
}
```ts

- No data handling (buttons don’t consume data); `update` is purely config-driven.
- If config is provided, merges it via the same `mergeConfig` path, updates `reactiveState.config`, and recomputes container styles when layout/alignment changes.
- If config is omitted, nothing changes—existing styles remain intact.

---

## 6. Vue app lifecycle

### 6.1 `createVueApp`

```typescript
// src/plugins/presentation/button-group-plugin/src/index.ts:153:208
private createVueApp(): void {
  if (!this.container) return;
  this.destroyVueApp(); // ensure clean slate
  this.reactiveState = reactive({ config: { ...this.config }, activeButtonId: this.activeButtonId });
  if (this.containerDiv && this.container.contains(this.containerDiv)) {
    this.container.removeChild(this.containerDiv);
  }
  const containerDiv = document.createElement('div');
  containerDiv.style.cssText = this.getContainerStyle();
  this.container.appendChild(containerDiv);
  this.containerDiv = containerDiv;
  const reactiveState = this.reactiveState;
  this.vueApp = createApp({
    setup: () => () => {
      const visibleButtons = reactiveState.config.buttons.filter(btn => btn.visible !== false);
      const activeButtonId = reactiveState.activeButtonId;
      return h(Fragment, {}, visibleButtons.map(button =>
        h('button', {
          key: button.id,
          disabled: button.disabled,
          onClick: () => this.handleButtonClick(button),
          style: this.getButtonStyleString(button, activeButtonId === button.id),
          class: 'navigation-button'
        }, [
          button.icon ? h('span', { class: 'nav-icon', style: this.getIconStyle(button) }, button.icon) : null,
          button.label
        ])
      ));
    }
  });
  this.vueApp.mount(containerDiv);
}
```ts

- Destroys any previously mounted app to avoid duplicate button sets.
- Creates a new `containerDiv` with styles computed by `getContainerStyle`.
- Uses the Composition API to render a fragment of `<button>` elements based on the reactive config; Vue tracks visiblity/disabled/style changes automatically.

### 6.2 `destroyVueApp`

```typescript
// src/plugins/presentation/button-group-plugin/src/index.ts:210:220
private destroyVueApp(): void {
  if (this.vueApp) {
    this.vueApp.unmount();
    this.vueApp = null;
  }
  this.reactiveState = null;
  if (this.container && this.containerDiv && this.container.contains(this.containerDiv)) {
    this.container.removeChild(this.containerDiv);
  }
  this.containerDiv = null;
}
```

- Unmounts Vue, removes the dynamically-created container div, and clears reactive state.

---

## 7. Styling helpers

### 7.1 Alignment converter

```typescript
// src/plugins/presentation/button-group-plugin/src/index.ts:222:245
private mapAlignmentValue(value: string | undefined, defaultVal: string): string {
  const mapping = { left: 'flex-start', right: 'flex-end', ... };
  return mapping[value.toLowerCase()] || value;
}
```

- Converts dashboard-friendly alignment names (“left”, “center”) into valid Flexbox values.

### 7.2 Container style

```typescript
// src/plugins/presentation/button-group-plugin/src/index.ts:246:274
private getContainerStyle(): string {
  const config = this.reactiveState?.config || this.config;
  const flexDirection = config.layout?.direction || 'row';
  const isColumn = flexDirection === 'column' || flexDirection === 'column-reverse';
  const horizontalAlign = this.mapAlignmentValue(config.alignment?.horizontal, 'flex-start');
  const verticalAlign = this.mapAlignmentValue(config.alignment?.vertical, 'center');
  const style = {
    display: 'flex',
    flexDirection,
    gap: config.layout?.gap || '8px',
    flexWrap: config.layout?.wrap ? 'wrap' : 'nowrap',
    justifyContent: isColumn ? verticalAlign : horizontalAlign,
    alignItems: isColumn ? horizontalAlign : verticalAlign,
    width: '100%',
    height: '100%',
    boxSizing: 'border-box',
    ...config.containerStyle
  };
  return Object.entries(style).map(([key, value]) => `${this.camelToKebab(key)}: ${value}`).join('; ');
}
```

- Builds a CSS string based on layout/alignment settings, adapting behaviour when buttons flow vertically vs. horizontally.

### 7.3 Button style computation

```typescript
// src/plugins/presentation/button-group-plugin/src/index.ts:276:337
private getButtonStyleString(button: ButtonConfig, isActive: boolean): string {
  const globalButtonStyle = baseConfig?.buttonStyle || {};
  const resolvedStyle: ResolvedButtonStyle = {
    ...DEFAULT_BUTTON_STYLE,
    ...globalButtonStyle,
    ...(button.buttonStyle || {})
  };
  const widthRules = isColumn ? 'width: 100%; ...' : '';
  const boxShadow = isActive ? resolvedStyle.activeBoxShadow : resolvedStyle.boxShadow;
  const defaultStateBg = resolvedStyle.background ?? resolvedStyle.backgroundColor ?? resolvedStyle.color ?? 'transparent';
  const bg = isActive ? (resolvedStyle.activeColor || defaultStateBg) : defaultStateBg;
  const color = isActive ? (resolvedStyle.activeTextColor || '#fff') : resolvedStyle.textColor;
  const border = isActive ? activeBorder : baseBorder;
  const styleRules = [...strings...];
  return styleRules.filter(Boolean).join('; ');
}
```

- Builds an inline CSS string for each button, merging default/global/per-button styles and adjusting colors/border when active.
- Handles gradient backgrounds via `getBackgroundRule` (see below).

### 7.4 Misc helpers

```typescript
// src/plugins/presentation/button-group-plugin/src/index.ts:407:415
private camelToKebab(str: string): string { ... }
private getBackgroundRule(value: string): string {
  const property = value.includes('gradient') ? 'background' : 'background-color';
  return `${property}: ${value}`;
}
```

- Utility methods for CSS string generation.

---

## 8. Interaction handling

```typescript
// src/plugins/presentation/button-group-plugin/src/index.ts:354:405
private handleButtonClick(button: ButtonConfig): void {
  if (button.disabled) return;
  if (this.config.enableActiveState && this.reactiveState) {
    this.activeButtonId = button.id;
    this.reactiveState.activeButtonId = button.id;
  }
  this.handleInteraction('button-click', button.id, { button });
  switch (button.action) {
    case 'event':
      if (button.eventName) {
        this.broadcastToPlugins(button.eventName, { buttonId: button.id, label: button.label, ...button.eventData }, { scope: 'dashboard' });
      }
      break;
    case 'navigate':
      if (button.target) {
        this.broadcastToPlugins('navigate', { target: button.target, buttonId: button.id }, { scope: 'dashboard' });
      }
      break;
    case 'custom':
      if (button.customHandler) {
        this.broadcastToPlugins(button.customHandler, { buttonId: button.id, label: button.label }, { scope: 'dashboard' });
      }
      break;
    case 'callback':
      this.broadcastToPlugins('callback', { buttonId: button.id, label: button.label }, { scope: 'dashboard' });
      break;
  }
}
```

- Updates active state reactively (if enabled) and emits platform-wide events based on the button’s configured action.
- `handleInteraction` (from the base class) records analytics / triggers event bus listeners; `broadcastToPlugins` notifies other plugins.

---

## 9. Checklist

1. **Always merge configs via `mergeConfig`** so data-source defaults and theme styles apply before dashboard overrides.
2. **Use `shouldPreserveConfig` in updates** to skip config merges during noop refreshes.
3. **Remember that data is not used**—`update` purely adjusts config/reactive state; `render` handles initial mounting.
4. **When adding new alignment/layout options**, update both `mapAlignmentValue` and `getContainerStyle`.
5. **Leave Vue mounted**: `render` (and `createVueApp`) should only be called for the initial mount or after destroy; all subsequent changes should mutate `reactiveState.config`/`activeButtonId` instead of remounting.

With this walkthrough you can now extend or troubleshoot `ButtonGroupPlugin` confidently, understanding how configuration, styling, and events flow through the plugin.

---

## 中文速记

- **插件元数据**：`id/name/version/configSchema` 全部在代码中定义，版本统一为 `0.1.0`。
- **配置合并**：`DEFAULT_BUTTON_GROUP_CONFIG → theme.commonStyles.button-group → dashboard JSON`，并在 `shouldPreserveConfig` 返回 `false` 时才写入 reactive state。
- **交互广播**：`handleButtonClick` 会更新 `activeButtonId`、调用 `handleInteraction`、并依据 `action` 广播事件/导航/自定义回调，中文读者可快速定位交互入口。
