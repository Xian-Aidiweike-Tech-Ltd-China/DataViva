# Styling System Architecture

## Overview

The Styling System provides a three-layer configuration architecture that ensures all plugin properties and styles can be fully customized through dashboard JSON, while maintaining sensible defaults and theme support.

## Core Principles

1. **All properties and styles can be configured via dashboard JSON schema**
   - Every styling property supports JSON configuration
   - No restrictions on what can be customized
   - Complete control over plugin appearance and behavior

2. **All properties and styles have default values in separate files**
   - Each plugin maintains defaults in `src/config/defaults.ts`
   - Defaults are self-contained within each plugin directory
   - Easy to extend and modify plugin defaults

3. **Priority order: Dashboard JSON > Built-in Theme > Defaults**
   - Dashboard JSON schema has highest priority (overrides everything)
   - Built-in theme overrides defaults
   - Defaults provide the base layer

## Architecture

### Three-Layer System

```
┌─────────────────────────────────────┐
│  Dashboard JSON Schema              │ ← Highest Priority
│  (User Configuration)               │
└─────────────────────────────────────┘
           ↓ overrides
┌─────────────────────────────────────┐
│  Built-in Theme                     │
│  (theme.commonStyles[pluginType])   │
└─────────────────────────────────────┘
           ↓ overrides
┌─────────────────────────────────────┐
│  Plugin Defaults                    │ ← Lowest Priority
│  (src/config/defaults.ts)          │
└─────────────────────────────────────┘
```

### Configuration Flow

1. **Plugin Defaults** (`getPluginDefaults()`)
   - Base layer with sensible defaults
   - Defined in `src/config/defaults.ts`
   - Provides fallback values for all properties

2. **Data Source Defaults**
   - Merged from data source `dataMapping`
   - Overrides plugin defaults
   - Provides data-specific configuration

3. **Built-in Theme** (`theme.commonStyles[pluginType]`)
   - Theme-specific styling
   - Overrides defaults and data source defaults
   - Applied via `mergeThemeStyles()`

4. **Dashboard JSON Schema**
   - User-provided configuration
   - Highest priority - overrides everything
   - Complete control over final appearance

## Implementation

### BasePresentationPlugin.mergeConfig()

The base class handles all merging automatically:

```typescript
protected mergeConfig(config?: any): any {
  // Step 1: Start with plugin defaults (lowest priority)
  const pluginDefaults = this.getPluginDefaults();
  let merged: any = { ...pluginDefaults };
  
  // Step 2: Merge with data source defaults
  const dataSourceDefaults = ConfigManager.mergeWithDataSourceDefaults({});
  merged = this.deepMerge(merged, dataSourceDefaults);
  
  // Step 3: Merge with built-in theme styles
  if (this.theme && this.metadata?.id) {
    merged = this.mergeThemeStyles(merged, this.metadata.id);
  }
  
  // Step 4: Finally, merge instance config (dashboard JSON) - highest priority
  const instanceConfig = config || {};
  merged = this.deepMerge(merged, instanceConfig);
  
  return merged;
}
```ts

### Plugin Implementation

Plugins override `getPluginDefaults()` to provide their defaults:

```typescript
export default class MyPlugin extends BasePresentationPlugin {
  /**
   * Get plugin-specific default values
   * 
   * Priority order:
   * 1. Dashboard JSON schema (highest priority)
   * 2. Built-in theme (theme.commonStyles.myPlugin)
   * 3. Plugin defaults (lowest priority, this method)
   */
  protected getPluginDefaults(): any {
    return { ...myPluginDefaults };
  }
}
```ts

## Default Values Location

Each plugin maintains defaults in its own directory:

```
my-plugin/
├── src/
│   ├── config/
│   │   └── defaults.ts      ← Plugin defaults here
│   └── index.ts
└── ...
```

**Benefits:**
- Self-contained: All plugin code in one place
- Easy to extend: Everything is in the plugin directory
- Better for third-party developers: No cross-directory dependencies
- Consistent pattern: All plugins follow the same structure

## Example: Panel Plugin

### Defaults File

```typescript
// src/plugins/presentation/panel-plugin/src/config/defaults.ts
export const panelDefaults: Partial<PanelConfig> = {
  title: 'Panel',
  showHeader: true,
  layout: {
    type: 'flex' as const,
    direction: 'column' as const,
    gap: 16,
  },
  cardStyle: {
    borderRadius: '4px',
    border: 'none',
    padding: '0',
  },
  headerStyle: {
    padding: '12px 16px',
    fontWeight: '600',
    fontSize: '14px',
  },
  contentStyle: {
    padding: '20px',
  }
};
```

### Plugin Implementation

```typescript
// src/plugins/presentation/panel-plugin/src/index.ts
import { panelDefaults } from './config/defaults';

export default class PanelPlugin extends BasePresentationPlugin {
  protected getPluginDefaults(): any {
    return { ...panelDefaults };
  }
  
  // BasePresentationPlugin.mergeConfig() handles all merging automatically
}
```

### Theme Configuration

```json
{
  "commonStyles": {
    "panel": {
      "cardStyle": {
        "backgroundColor": "rgba(255, 255, 255, 0.05)",
        "borderRadius": "8px"
      },
      "headerStyle": {
        "color": "#e2e8f0"
      }
    }
  }
}
```

### Dashboard JSON Override

```json
{
  "id": "my-panel",
  "pluginId": "panel-plugin",
  "config": {
    "title": "Custom Panel",
    "cardStyle": {
      "backgroundColor": "#1a1a1a",
      "borderRadius": "12px"
    },
    "headerStyle": {
      "color": "#ffffff",
      "fontSize": "16px"
    }
  }
}
```ts

**Result:**
- `title`: "Custom Panel" (from dashboard JSON)
- `cardStyle.backgroundColor`: "#1a1a1a" (from dashboard JSON, overrides theme)
- `cardStyle.borderRadius`: "12px" (from dashboard JSON, overrides theme and defaults)
- `headerStyle.color`: "#ffffff" (from dashboard JSON, overrides theme)
- `headerStyle.fontSize`: "16px" (from dashboard JSON, overrides theme)
- `headerStyle.padding`: "12px 16px" (from defaults, not overridden)
- `layout.type`: "flex" (from defaults, not overridden)

## Deep Merging

The system uses deep merging for nested objects:

```typescript
// Defaults
{
  cardStyle: {
    backgroundColor: 'transparent',
    borderRadius: '4px',
    padding: '0'
  }
}

// Theme
{
  cardStyle: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: '8px'
  }
}

// Dashboard JSON
{
  cardStyle: {
    borderRadius: '12px'
  }
}

// Final Result
{
  cardStyle: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',  // from theme
    borderRadius: '12px',                          // from dashboard JSON
    padding: '0'                                    // from defaults
  }
}
```ts

## Style Keys

Special style objects are deeply merged:

- `headerStyle`
- `rowStyle`
- `cardStyle`
- `titleStyle`
- `subtitleStyle`
- `valueStyle`
- `iconStyle`
- `descriptionStyle`
- `containerStyle`
- `buttonStyle`

These are merged deeply, allowing partial overrides:

```json
{
  "config": {
    "cardStyle": {
      "borderRadius": "12px"
    }
  }
}
```ts

This only overrides `borderRadius`, keeping other `cardStyle` properties from theme/defaults.

## Excluded Keys

Some keys are never merged from theme/defaults and only come from dashboard JSON:

- `columns`
- `data`
- `pagination`
- `selection`
- `id`
- `type`
- `title`
- `icon`
- `subtitle`

These ensure dashboard JSON always has full control over plugin-specific properties.

## Benefits

1. **Complete Customization**
   - Every property can be configured via JSON
   - No restrictions on styling
   - Full control over plugin appearance

2. **Sensible Defaults**
   - Plugins provide working defaults
   - No need to configure everything
   - Good out-of-the-box experience

3. **Theme Support**
   - Themes can override defaults
   - Consistent styling across plugins
   - Easy theme customization

4. **Clear Priority**
   - Predictable merging behavior
   - Easy to understand what overrides what
   - No surprises

5. **Self-Contained Plugins**
   - Defaults live with plugin code
   - Easy to extend and modify
   - Better for third-party developers

## Migration Guide

### For Plugin Developers

1. **Move defaults to plugin directory:**
   ```bash
   # Create config directory
   mkdir -p src/config
   
   # Move defaults file
   mv src/config/defaults.ts src/config/defaults.ts
   ```ts

2. **Override `getPluginDefaults()`:**
   ```typescript
   import { myPluginDefaults } from './config/defaults';
   
   protected getPluginDefaults(): any {
     return { ...myPluginDefaults };
   }
   ```

3. **Remove custom merge logic:**
   - Base class handles all merging
   - No need for custom `mergeXxxConfig()` methods
   - Simplify plugin code

### For Dashboard Authors

No changes needed! The system is backward compatible. All existing dashboard JSON configurations continue to work.

## Related Documentation

- [BasePresentationPlugin](./BASE_PRESENTATION_PLUGIN.md) - Base class implementation
- [Config Manager](./CONFIG_MANAGER.md) - Configuration merging utilities
- [Dashboard JSON Customization](../dashboard/DASHBOARD_JSON_CUSTOMIZATION.md) - JSON configuration guide
- [Theme Extension](../themes/THEME_EXTENSION.md) - Theme customization guide
- [Plugin Development](../plugin-development/PLUGIN_DEVELOPMENT_MANUAL.md) - Plugin development guide

