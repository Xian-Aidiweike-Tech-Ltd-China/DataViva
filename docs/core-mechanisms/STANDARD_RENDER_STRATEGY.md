# StandardRenderStrategy — full code walkthrough

> Canonical file: `src/core/render-engine/strategies/StandardRenderStrategy.ts`

`StandardRenderStrategy` is the default implementation the Render Engine uses to render, update, resize, and destroy **every** plugin instance. This reference walks through the file sequentially so you can see how contexts move through the pipeline.

---

## 1. Imports & class shell

```1:31:src/core/render-engine/strategies/StandardRenderStrategy.ts
import { pluginLoader } from '@/core/plugin-system/plugin-loader';
import { pluginRegistry } from '@/config/plugin-registry';
import { PluginUtils } from '@/core/plugin-system/plugin-utils';
import type { RenderContext, RenderResult, ResizeEvent, IRenderStrategy, RenderEngineConfig } from '../types';
import type { UnifiedDataSet } from '@/types/data-protocol';

export class StandardRenderStrategy implements IRenderStrategy {
  private config: RenderEngineConfig;

  constructor(config: RenderEngineConfig) {
    this.config = config;
  }
```

- Depends on `pluginRegistry` + `pluginLoader` for dynamic class resolution, and `PluginUtils` for deep comparisons during update.
- Stores the render-engine config for future hooks (e.g., advanced strategies might use it for logging or feature flags).

---

## 2. Composite plugin id handling

```32:72:src/core/render-engine/strategies/StandardRenderStrategy.ts
private extractBasePluginType(pluginId: string): string {
  const dashIndex = pluginId.indexOf('-');
  if (dashIndex > 0) {
    const parts = pluginId.split('-');
    const separatorKeywords = ['panel', 'modal', 'instance', 'child', 'view'];
    if (parts.length >= 2 && parts[1] === 'view' && parts[2] === 'switcher') {
      return parts[0];
    }
    const separatorIndex = parts.findIndex((part, index) => index > 0 && separatorKeywords.includes(part));
    if (separatorIndex > 0) {
      return parts.slice(0, separatorIndex).join('-');
    }
  }
  return pluginId;
}
```

- Allows the render engine to treat IDs such as `echarts-panel-child-1739` or `button-group-modal-instance-foo` as variants of their base plugin (e.g., `echarts`, `button-group`).
- Needed because panel children, modal clones, and view switchers append suffixes to ensure uniqueness, but the registry/loader keys are still the base plugin ids.

---

## 3. Rendering flow

```77:161:src/core/render-engine/strategies/StandardRenderStrategy.ts
async render(context: RenderContext): Promise<RenderResult> {
  try {
    const basePluginType = this.extractBasePluginType(context.pluginId);
    const pluginConfig = pluginRegistry.getPlugin(basePluginType);
    if (!pluginConfig) {
      ...
      throw new Error(`Plugin not found...`);
    }
    const PluginClass = await pluginLoader.loadPlugin(basePluginType);
    if (!PluginClass) {
      ...
      throw new Error(`Failed to load plugin class...`);
    }

    const instance = new PluginClass();
    await instance.initialize(context.config || {});
    if (context.theme && instance.setTheme) {
      instance.setTheme(context.theme);
    }
    if (context.options?.parent && instance.setParent) {
      instance.setParent(context.options.parent);
    } else if (context.options?.parent) {
      (instance as any)._parent = context.options.parent;
    }

    if (instance.render && context.container) {
      if (!(context.container instanceof HTMLElement)) {
        throw new Error(`Container is not a valid HTMLElement`);
      }
      if (!context.container.style.height && !context.container.style.flex) {
        context.container.style.height = '100%';
      }
      if (!context.container.style.width) {
        context.container.style.width = '100%';
      }
      if (!context.container.style.boxSizing) {
        context.container.style.boxSizing = 'border-box';
      }
      await instance.render(context.container, context.data, context.config);
    } else {
      console.warn(`[StandardRenderStrategy] Plugin ${context.pluginId} has no render method or container`);
    }

    return { success: true, instance };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error', instance: null };
  }
}
```

- Looks up plugin metadata first for validation/logging.
- Loads plugin class lazily; supports both statically bundled and dynamically loaded plugins.
- Initializes the instance with raw `context.config`. Actual merging (theme, defaults) happens inside the plugin itself (`BasePresentationPlugin.mergeConfig`, `BaseDataSourcePlugin.mergeConfig`, etc.).
- Applies **theme** + **parent** if the plugin exposes setters. If not, it stashes `context.options.parent` on `_parent` so custom plugins can opt-in later.
- Container adjustments ensure the DOM node occupies available space even if the layout didn’t set width/height explicitly. This avoids zero-height panels when children rely on flex measurements.
- Returns `{ success, instance }` so `RenderEngine` can stash the instance inside the `RenderContext` and reuse it for updates/resizes/destroy.

---

## 4. Update flow (data/config separation)

```169:240:src/core/render-engine/strategies/StandardRenderStrategy.ts
async update(context: RenderContext, data?: UnifiedDataSet | any, config?: any): Promise<void> {
  if (!context.instance) {
    console.warn(`[StandardRenderStrategy] No instance for plugin: ${context.pluginId}`);
    return;
  }

  const hasUpdateData = typeof context.instance.updateData === 'function';
  const hasUpdateConfig = typeof context.instance.updateConfig === 'function';

  try {
    if (hasUpdateData && hasUpdateConfig) {
      if (data !== undefined) {
        await context.instance.updateData(data);
        context.data = data;
      }
      if (config !== undefined) {
        const currentConfig = context.config;
        if (config !== currentConfig) {
          const configChanged = !PluginUtils.deepEqual(config, currentConfig);
          if (configChanged) {
            await context.instance.updateConfig(config);
            context.config = config;
          }
        }
      }
    } else {
      if (!context.instance.update) {
        console.warn(`[StandardRenderStrategy] Plugin has no update method: ${context.pluginId}`);
        return;
      }
      const dataToUpdate = data !== undefined ? data : context.data;
      const configToUpdate = config !== undefined ? config : undefined;
      await context.instance.update(dataToUpdate, configToUpdate);
      if (config !== undefined) {
        context.config = config;
      }
      if (data !== undefined) {
        context.data = data;
      }
    }
  } catch (error) {
    console.error(`[StandardRenderStrategy] Error updating plugin ${context.pluginId}:`, error);
    throw error;
  }
}
```

- First branch (**preferred**): plugin exposes `updateData` + `updateConfig` (i.e., extends `BasePresentationPlugin`). Here we gain:
  - Data-only updates skip config merges entirely (`context.instance.updateConfig` never runs).
  - Deep comparison via `PluginUtils.deepEqual` prevents expensive theme merges when the incoming config object is semantically identical.
- Second branch (**fallback**): plugin only exposes a legacy `update` method. We still avoid passing config unless the caller explicitly provided one (`config !== undefined`), preventing accidental config recompute when only data changed.
- Context caching ensures the latest `data`/`config` are stored for future updates or resize hooks.

---

## 5. Resize handling

```245:259:src/core/render-engine/strategies/StandardRenderStrategy.ts
async resize(context: RenderContext, _event: ResizeEvent): Promise<void> {
  if (!context.instance) {
    return;
  }
  if (!context.instance.resize) {
    return;
  }
  try {
    context.instance.resize();
  } catch (error) {
    console.error(`[StandardRenderStrategy] Error resizing plugin ${context.pluginId}:`, error);
  }
}
```

- No fancy logic—delegates to the plugin if it exposes `resize()`. Errors are logged but not bubbled to keep resize observers resilient.

---

## 6. Destruction

```264:279:src/core/render-engine/strategies/StandardRenderStrategy.ts
async destroy(context: RenderContext): Promise<void> {
  if (!context.instance) {
    return;
  }
  if (!context.instance.destroy) {
    console.warn(`[StandardRenderStrategy] Plugin has no destroy method: ${context.pluginId}`);
    return;
  }
  try {
    await context.instance.destroy();
  } catch (error) {
    console.error(`[StandardRenderStrategy] Error destroying plugin ${context.pluginId}:`, error);
  }
}
```

- Ensures plugin-specific resources (polling timers, chart instances, observers) are disposed before the render context disappears.
- Emits warnings if plugins fail to implement a `destroy` method—useful during development when wiring new plugins.

---

## 7. Integration tips

1. **Always extend `BasePresentationPlugin`** (or `BaseDataSourcePlugin`) so the separated update path is available—this strategy recognizes those methods automatically.  
2. **Keep config references stable** when possible; if you mutate config objects immutably, the deep-equality short circuit will protect you from redundant merges.  
3. **Set container sizing** inside plugin renders if you need specific constraints. The strategy only enforces `width/height: 100%` as a sensible default.  
4. **Implement `resize` and `destroy`** even if they just forward to underlying libraries; it keeps the render engine’s lifecycle consistent.

With this walkthrough you can trace any execution path inside `StandardRenderStrategy`, making it easier to debug render issues or author alternative strategies.

