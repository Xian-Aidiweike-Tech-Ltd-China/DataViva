# Plugin Development Guide

## Overview

This guide explains how to develop new plugins for the DataViva platform. The platform uses an **auto-discovery plugin system** where plugins are automatically registered without modifying core code.

## Quick Start: Creating a New Plugin

### 1. Create Plugin Directory Structure

```ts
src/plugins/visualization/my-new-plugin/
├── src/
│   ├── index.ts              # Main plugin class (REQUIRED)
│   ├── components/           # Vue components (OPTIONAL)
│   │   └── index.ts
│   ├── utils/               # Utility functions (OPTIONAL)
│   │   └── index.ts
│   ├── types/               # TypeScript types (OPTIONAL)
│   │   └── index.ts
│   └── schemas/             # Configuration schemas (OPTIONAL)
│       └── index.ts
├── plugin-list.ts           # Plugin registration (REQUIRED)
├── package.json             # Plugin metadata
└── README.md                # Documentation
```

### 2. Create the Plugin Class (`src/index.ts`)

**Use the simplified approach with helper methods:**

```typescript
// src/metadata.ts
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'my-new-plugin',
  name: 'My New Plugin',
  version: '0.1.0',
  type: 'chart' as PluginType,
  description: 'My plugin description',
  author: 'Your Name',
  capabilities: ['render', 'update', 'resize'],
  category: 'presentation',
  configSchema: { /* ... */ }
};

// src/index.ts
import { BasePresentationPlugin } from '@/plugins/presentation/BasePresentationPlugin';
import { PLUGIN_METADATA } from './metadata';

export default class MyNewPlugin extends BasePresentationPlugin {
  readonly metadata = PLUGIN_METADATA;

  async initialize(config?: any): Promise<void> {
    this.setConfig(config || {});
    // Add your initialization logic here
  }

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    // Setup container (handles styling automatically)
    this.setupContainer(container);
    
    // Merge config with data source defaults (handled automatically)
    const mergedConfig = this.mergeConfig(config);
    this.setConfig({ ...this.getConfig(), ...mergedConfig });
    
    // Extract data from UnifiedDataSet format (handled automatically)
    const extractedData = this.extractData(data);
    if (extractedData) {
      this.setData(extractedData);
    }

    this.markLoading();
    container.innerHTML = '';

    try {
      // Add your rendering logic here
      this.markRendered();
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

  async update(data: any, config?: any): Promise<void> {
    if (!this.getContainer()) return;

    // Only update config if provided (preserves styles during data-only updates)
    if (!this.shouldPreserveConfig(config)) {
      const mergedConfig = this.mergeConfig(config);
      this.setConfig({ ...this.getConfig(), ...mergedConfig });
    }
    
    if (data) {
      const extractedData = this.extractData(data);
      this.setData(extractedData);
    }

    try {
      // Add your update logic here
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

  resize(): void {
    const container = this.getContainer();
    if (!container) return;
    // Add your resize logic here
  }

  setTheme(theme: string | object): void {
    // Store theme for use in config merging
    // Theme contributions are automatically merged by the platform
    this.theme = theme;
  }

  async destroy(): Promise<void> {
    try {
      // Add your custom cleanup logic here
      await super.destroy(); // Call parent destroy to cleanup container and lifecycle managers
    } catch (error) {
      this.handleError(error as Error);
    }
  }
}
```ts

**Key Benefits of Simplified Approach**:
- ✅ **No manual container styling**: `setupContainer()` handles it automatically
- ✅ **No manual config merging**: `mergeConfig()` merges with data source defaults automatically
- ✅ **No manual data extraction**: `extractData()` handles UnifiedDataSet format automatically
- ✅ **Automatic style preservation**: Styles are preserved during data-only updates
- ✅ **Automatic lifecycle tracking**: `markLoading()`, `markRendered()` track plugin state
- ✅ **Consistent error handling**: `handleError()` provides unified error handling

### 3. Create Plugin List File (`plugin-list.ts`)

This file registers your plugin with the system:

```typescript
import MyNewPlugin from './src/index';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  id: 'my-new-plugin',
  name: 'My New Plugin',
  category: 'visualization',
  type: 'chart', // or 'map', 'table', 'control', etc.
  description: 'Description of what this plugin does',
  capabilities: ['render', 'update', 'resize', 'interactive'],
  importPath: './src/index', // Best plugin-list.ts file
  icon: '📊',
  tags: ['chart', 'data-visualization'],
  author: 'Your Name',
  version: '1.0.0',
  configSchema: {
    type: 'object',
    properties: {
      // Define your configuration schema
      option1: {
        type: 'string',
        description: 'Option 1 description'
      },
      option2: {
        type: 'number',
        default: 100
      }
    }
  }
};

export const pluginClass = MyNewPlugin;

export default { pluginList, pluginClass };
```ts

### 4. That's It! 🎉

**No registration needed!** Your plugin will be automatically discovered by the system.

The `src/plugins/index.ts` file uses Vite's `import.meta.glob` to automatically scan for all `plugin-list.ts` files in the plugins directory. As long as your plugin has a valid `plugin-list.ts` file with the required exports (`pluginList`, `pluginClass`, and `default`), it will be automatically registered.

**Note**: Templates and examples are automatically excluded from production builds.

**That's it!** Your plugin is now automatically registered and ready to use.

## Plugin Development Checklist

### Required Files

- [ ] `src/index.ts` - Main plugin class
- [ ] `plugin-list.ts` - Plugin registration
- [ ] `package.json` - Plugin metadata
- [ ] Registration in `src/plugins/index.ts`

### Optional Files

- [ ] `components/*.vue` - Vue components
- [ ] `utils/*.ts` - Utility functions
- [ ] `types/*.ts` - TypeScript types
- [ ] `schemas/*.ts` - Configuration schemas
- [ ] `theme-contribution.ts` - Plugin theme contributions (see [Plugin Theme Contributions](./PLUGIN_THEME_CONTRIBUTIONS.md))
- [ ] `theme/` - Theme contribution directory (alternative to theme-contribution.ts)
- [ ] `README.md` - Documentation
- [ ] `tests/*.test.ts` - Unit tests

## Plugin Categories

### Visualization Plugins

Located in: `src/plugins/visualization/`

These plugins render visual representations of data:
- **Charts**: Bar, line, pie, etc.
- **Tables**: Data tables with sorting/filtering
- **Maps**: Geographic visualizations
- **Controls**: UI controls (buttons, inputs, etc.)
- **Containers**: Panels and containers for grouping

### Data Source Plugins

Located in: `src/plugins/data-source/`

These plugins fetch data from various sources:
- **HTTP API**: Fetch from REST APIs
- **Static Data**: Provide inline/static data
- **Databases**: Connect to databases
- **Files**: Read from local or remote files

## Plugin Configuration Schema

The `configSchema` field in your `plugin-list.ts` defines the configuration options available for your plugin:

```typescript
configSchema: {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'Chart title',
      default: 'My Chart'
    },
    showLegend: {
      type: 'boolean',
      description: 'Show legend',
      default: true
    },
    colors: {
      type: 'array',
      items: { type: 'string' },
      description: 'Color palette'
    }
  },
  required: ['title']
}
```ts

## Plugin Capabilities

Capabilities define what your plugin can do. Common capabilities include:

- `render` - Can render visualizations
- `update` - Can update with new data
- `resize` - Can handle resize events
- `interactive` - Supports user interactions
- `export` - Can export data/images
- `3d` - Supports 3D rendering
- `cache` - Can cache data
- `poll` - Can poll for data updates

## Base Classes

### BasePlugin

Base class for all plugins. Provides:
- Event handling methods
- Plugin communication
- Configuration management
- Lifecycle methods

### BaseVisualizationPlugin

Extends `BasePlugin` for visualization plugins. Adds:
- `resize()` method
- `setTheme()` method
- Rendering utilities

## Communication Patterns

### 1. Request/Response (Plugin to Plugin)

```typescript
const result = await this.requestFromPlugin(
  'target-plugin-id',
  'getData',
  [parameters]
);
```

### 2. Broadcast/Subscribe (One-to-Many)

```typescript
// Publisher
this.broadcastToPlugins('data-refresh', payload, {
  scope: 'dashboard'
});

// Subscriber
this.subscribeToBroadcasts('data-refresh', (payload) => {
  console.log('Data refresh requested');
});
```

### 3. Typed Events (Platform-Wide)

```typescript
// Emit typed event
this.handleInteraction('click', elementRef, data);

// Listen to typed event
this.onTypedEvent('data:updated', (event) => {
  console.log('Data updated:', event);
});
```

## Best Practices

### 1. Plugin Organization

- Keep plugin code self-contained
- Use relative imports within the plugin
- Export a clear default class

### 2. Configuration

- Provide sensible defaults
- Document all configuration options
- Validate configuration in `initialize()`

### 3. Error Handling

```typescript
async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  try {
    // Render logic
  } catch (error) {
    console.error(`[MyPlugin] Render error:`, error);
    this.showError(container, 'Failed to render visualization');
  }
}
```

### 4. Resource Cleanup

```typescript
async destroy(): Promise<void> {
  // Remove event listeners
  // Clear timers
  // Clean up DOM elements
  // Release memory
}
```ts

### 5. Performance

- Debounce resize handlers
- Cache computed values
- Use virtual scrolling for large datasets
- Optimize re-renders

## Testing Your Plugin

### 1. Manual Testing

Create a dashboard JSON with your plugin:

```json
{
  "plugins": [
    {
      "id": "plugin-1",
      "pluginId": "my-new-plugin",
      "type": "chart",
      "position": { "gridColumn": { "span": 12 } },
      "config": {
        "option1": "value1",
        "option2": 100
      }
    }
  ]
}
```ts

### 2. Unit Testing

Create tests in `tests/` directory:

```typescript
import { describe, it, expect } from 'jest';
import MyNewPlugin from '../src/index';

describe('MyNewPlugin', () => {
  it('should initialize correctly', async () => {
    const plugin = new MyNewPlugin();
    await plugin.initialize({ option1: 'test' });
    expect(plugin).toBeDefined();
  });
});
```ts

## Troubleshooting

### Plugin Not Found

**Problem**: `Plugin not found: my-new-plugin`

**Solution**: 
1. Check that `plugin-list.ts` exists in your plugin directory
2. Verify registration in `src/plugins/index.ts`
3. Ensure `importPath` in plugin-list.ts is correct

### Configuration Schema Errors

**Problem**: Configuration not being validated

**Solution**:
1. Check that `configSchema` is properly defined
2. Ensure all required properties are listed
3. Verify schema structure matches expected format

### Import Errors

**Problem**: Cannot import plugin class

**Solution**:
1. Check that `src/index.ts` exports a default class
2. Verify imports in `plugin-list.ts` use relative paths
3. Ensure all dependencies are installed

## Example: Button Group Plugin

See `src/plugins/visualization/button-group-plugin/` for a complete example of a control plugin with:
- Custom Vue components
- Event handling
- Styling customization
- Interaction events

## Plugin Theme Contributions

Plugins can contribute default styling that is automatically merged with built-in themes. This allows plugins to provide sensible defaults while still allowing themes and dashboard authors to override them.

**Priority**: Built-in Theme < Plugin Contributions < Dashboard JSON

### Creating Theme Contributions

Create a `theme-contribution.ts` file in your plugin's root directory:

```typescript
// src/plugins/presentation/my-plugin/theme-contribution.ts
import type { ThemeConfig } from '@/types/dashboard';

const myPluginThemeContribution: Partial<ThemeConfig> = {
  commonStyles: {
    myPlugin: {  // Use your plugin ID as the key
      cardStyle: {
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderRadius: '12px',
        padding: '16px'
      }
    }
  }
};

export default myPluginThemeContribution;
```

**Benefits**:
- ✅ Automatic discovery - no manual registration needed
- ✅ Provides sensible defaults for your plugin
- ✅ Themes can override your defaults
- ✅ Dashboard JSON can still override everything

For detailed information, see [Plugin Theme Contributions Guide](./PLUGIN_THEME_CONTRIBUTIONS.md).

## Resources

- [Platform Architecture](./PLATFORM_ARCHITECTURE.md)
- [Plugin Theme Contributions](./PLUGIN_THEME_CONTRIBUTIONS.md) - Guide to contributing plugin themes
- [Theme Extension Guide](./THEME_EXTENSION.md) - Guide to extending and creating themes
- [Dashboard Schema](../public/dashboard-schema.json)

## Support

For questions or issues:
1. Check existing plugins for examples
2. Review the architecture documentation
3. Open an issue with details

---

**Happy Plugin Development!** 🚀

