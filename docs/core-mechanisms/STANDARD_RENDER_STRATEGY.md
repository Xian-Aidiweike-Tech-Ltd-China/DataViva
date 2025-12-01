# StandardRenderStrategy — full code walkthrough

> Canonical file: `src/core/render-engine/strategies/StandardRenderStrategy.ts`

`StandardRenderStrategy` is the default implementation the Render Engine uses to render, update, resize, and destroy **every** plugin instance. This reference walks through the file sequentially so you can see how contexts move through the pipeline.

---

## 1. Imports & class shell

```typescript
// src/core/render-engine/strategies/StandardRenderStrategy.ts:1:31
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
```ts

- Depends on `pluginRegistry` + `pluginLoader` for dynamic class resolution, and `PluginUtils` for deep comparisons during update.
- Stores the render-engine config for future hooks (e.g., advanced strategies might use it for logging or feature flags).

---

## 2. Composite plugin ID handling

The strategy handles composite plugin IDs by extracting the base plugin type and resolving it against the plugin registry, including handling plugins with `-plugin` suffix.

### 2.1 Extracting base plugin type

```typescript
// src/core/render-engine/strategies/StandardRenderStrategy.ts:40:78
private extractBasePluginType(pluginId: string): string {
  // If pluginId contains a dash and looks like a composite ID (e.g., "echarts-panel-child-123"),
  // extract the base plugin type (the part before the first meaningful separator)
  // Common patterns: "echarts-panel-child-123", "table-panel-instance-456", "table-modal-instance-789",
  // "button-group-modal-instance-modal-tabs", "panel-instance-energy-consumption-panel", etc.
  const dashIndex = pluginId.indexOf('-');
  if (dashIndex > 0) {
    // Split into parts to check for composite ID patterns
    const parts = pluginId.split('-');
    
    // Separator keywords that indicate a composite ID
    const separatorKeywords = ['panel', 'modal', 'instance', 'child', 'view'];
    
    // Special case: check for "view-switcher" pattern (view followed by switcher)
    if (parts.length >= 2 && parts[1] === 'view' && parts[2] === 'switcher') {
      // For "table-view-switcher-viewId-..." pattern, extract "table" as base type
      const baseType = parts[0];
      // Try to find in registry with common variations
      return this.resolvePluginId(baseType);
    }
    
    // Find the first occurrence of a separator keyword
    const separatorIndex = parts.findIndex((part, index) => 
      index > 0 && separatorKeywords.includes(part)
    );
    
    if (separatorIndex > 0) {
      // Extract base plugin type (all parts before the separator)
      // e.g., "button-group-modal-instance-..." -> "button-group"
      // e.g., "echarts-panel-child-..." -> "echarts"
      // e.g., "panel-instance-..." -> "panel"
      const baseType = parts.slice(0, separatorIndex).join('-');
      // Try to find in registry with common variations
      return this.resolvePluginId(baseType);
    }
  }
  // Not a composite ID, return as-is (but still try to resolve variations)
  return this.resolvePluginId(pluginId);
}
```

### 2.2 Resolving plugin ID variations

```typescript
// src/core/render-engine/strategies/StandardRenderStrategy.ts:80:106
/**
 * Resolve plugin ID by checking registry with common variations
 * 
 * Tries the base ID first, then common variations like "-plugin" suffix
 * This handles cases where plugin IDs have suffixes (e.g., "panel-plugin" vs "panel")
 */
private resolvePluginId(baseType: string): string {
  // First, try the base type as-is
  if (pluginRegistry.hasPlugin(baseType)) {
    return baseType;
  }
  
  // Try common variations
  const variations = [
    `${baseType}-plugin`,  // e.g., "panel" -> "panel-plugin"
    `${baseType}-plugin-plugin`, // unlikely but handle it
  ];
  
  for (const variation of variations) {
    if (pluginRegistry.hasPlugin(variation)) {
      return variation;
    }
  }
  
  // If no variation found, return the base type (will fail later with a clearer error)
  return baseType;
}
```ts

**How it works:**
- Allows the render engine to treat IDs such as `echarts-panel-child-1739` or `button-group-modal-instance-foo` as variants of their base plugin (e.g., `echarts`, `button-group`).
- Handles plugins with `-plugin` suffix: when extracting `panel` from `panel-instance-energy-consumption-panel`, it automatically resolves to `panel-plugin` if that's the registered ID.
- Needed because panel children, modal clones, and view switchers append suffixes to ensure uniqueness, but the registry/loader keys may have different naming conventions (e.g., `panel-plugin` vs `panel`).

**Example flow:**
1. Input: `panel-instance-energy-consumption-panel`
2. Extract base type: `panel`
3. Check registry: `panel` not found
4. Try variation: `panel-plugin` found ✓
5. Return: `panel-plugin`

---

## 3. Rendering flow

```typescript
// src/core/render-engine/strategies/StandardRenderStrategy.ts:77:161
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
```ts

- Looks up plugin metadata first for validation/logging.
- Loads plugin class lazily; supports both statically bundled and dynamically loaded plugins.
- Initializes the instance with raw `context.config`. Actual merging (theme, defaults) happens inside the plugin itself (`BasePresentationPlugin.mergeConfig`, `BaseDataSourcePlugin.mergeConfig`, etc.).
- Applies **theme** + **parent** if the plugin exposes setters. If not, it stashes `context.options.parent` on `_parent` so custom plugins can opt-in later.
- Container adjustments ensure the DOM node occupies available space even if the layout didn’t set width/height explicitly. This avoids zero-height panels when children rely on flex measurements.
- Returns `{ success, instance }` so `RenderEngine` can stash the instance inside the `RenderContext` and reuse it for updates/resizes/destroy.

---

## 4. Update flow (data/config separation)

```typescript
// src/core/render-engine/strategies/StandardRenderStrategy.ts:169:240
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
```ts

- First branch (**preferred**): plugin exposes `updateData` + `updateConfig` (i.e., extends `BasePresentationPlugin`). Here we gain:
  - Data-only updates skip config merges entirely (`context.instance.updateConfig` never runs).
  - Deep comparison via `PluginUtils.deepEqual` prevents expensive theme merges when the incoming config object is semantically identical.
- Second branch (**fallback**): plugin only exposes a legacy `update` method. We still avoid passing config unless the caller explicitly provided one (`config !== undefined`), preventing accidental config recompute when only data changed.
- Context caching ensures the latest `data`/`config` are stored for future updates or resize hooks.

---

## 5. Resize handling

```typescript
// src/core/render-engine/strategies/StandardRenderStrategy.ts:245:259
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

```typescript
// src/core/render-engine/strategies/StandardRenderStrategy.ts:264:279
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

