# Plugin Registration System

This system uses **fully automatic discovery** to register plugins from `plugin-list.ts` files. **No manual configuration or code changes needed!**

## How It Works

1. **Auto-Discovery**: All plugins are automatically discovered using Vite's `import.meta.glob` in `src/plugins/index.ts`
2. **Plugin List Files**: Each plugin has a `plugin-list.ts` file that exports its configuration
3. **Automatic Registration**: Plugins are automatically discovered and registered - no manual imports or code changes required
4. **Dynamic Loading**: PluginRenderer dynamically loads plugins based on the registry
5. **Zero Core Modifications**: Adding new plugins requires **zero changes** to core files - just create a `plugin-list.ts` file!

## Adding a New Plugin

### Step 1: Create Your Plugin

Create your plugin following the existing structure:

```
src/plugins/
├── presentation/          # or data-source/, utility/
│   └── your-new-plugin/
│       ├── src/
│       │   └── index.ts
│       ├── plugin-list.ts  # Required: Plugin configuration
│       ├── manifest.json   # Optional: Plugin manifest
│       ├── package.json
│       └── tests/
```

### Step 2: Create plugin-list.ts

Each plugin must have a `plugin-list.ts` file that exports the plugin configuration:

```typescript
import YourNewPlugin from './src/index';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  id: 'your-new-plugin',  // Plugin ID (used in dashboard JSON)
  name: 'Your New Plugin',
  category: 'presentation',  // or 'data-source', 'utility', 'theme', 'extension'
  type: 'chart',  // or 'table', 'map', 'container', 'data-source', 'utility'
  description: 'Description of your plugin',
  capabilities: ['render', 'update', 'resize'],
  importPath: './src/index',
  icon: '📊',
  tags: ['chart', 'visualization'],
  author: 'Your Name',
  version: '1.0.0',
  configSchema: {
    type: 'object',
    properties: {
      // Your plugin's configuration schema
    }
  }
};

export const pluginClass = YourNewPlugin;

export default { pluginList, pluginClass };
```

### Step 3: That's It! 🎉

**No registration needed!** Your plugin will be automatically discovered by the system.

The `src/plugins/index.ts` file uses Vite's `import.meta.glob` to automatically scan for all `plugin-list.ts` files in the plugins directory. As long as your plugin has a valid `plugin-list.ts` file with the required exports, it will be automatically registered.

**Note**: Templates and examples are automatically excluded from production builds.

### Step 4: Use in Dashboard JSON

Use your plugin in the dashboard configuration:

```json
{
  "plugins": [
    {
      "id": "my-custom-chart",
      "pluginId": "your-new-plugin",
      "config": {
        // Your plugin's configuration
      }
    }
  ]
}
```

## Plugin Configuration Schema

### Required Properties in plugin-list.ts

- `id`: Unique plugin identifier (used in dashboard JSON `pluginId` field)
- `name`: Human-readable plugin name
- `category`: Plugin category (`presentation`, `data-source`, `utility`, `theme`, `extension`)
- `type`: Plugin type (`chart`, `table`, `map`, `container`, `data-source`, `utility`)
- `description`: Plugin description
- `capabilities`: Array of plugin capabilities
- `importPath`: Path to the plugin's main file (relative to plugin directory)
- `pluginClass`: The plugin class export

### Optional Properties

- `icon`: Icon emoji or URL
- `tags`: Array of tags for categorization
- `author`: Plugin author
- `version`: Plugin version
- `configSchema`: JSON schema for plugin configuration

## Registry Methods

The plugin registry provides several utility methods:

```typescript
import { pluginRegistry } from '@/config/plugin-registry';

// Get a specific plugin
const plugin = pluginRegistry.getPlugin('echarts');

// Get all plugins by category
const presentationPlugins = pluginRegistry.getPluginsByCategory('presentation');

// Get all plugin IDs
const pluginIds = pluginRegistry.getPluginIds();

// Check if a plugin exists
const exists = pluginRegistry.hasPlugin('echarts');

// Add a new plugin dynamically (runtime)
pluginRegistry.addPlugin(newPluginConfig);

// Remove a plugin dynamically (runtime)
pluginRegistry.removePlugin('plugin-id');
```

## Plugin Categories

### Presentation Plugins
- Visual (charts, tables, maps, containers)
- Audial (text-to-speech, audio alerts)
- Haptic (vibration, tactile feedback)
- Other presentation modalities
- Must extend `BasePresentationPlugin`
- Capabilities: `render`, `update`, `resize`, `interactive`, `export`
- Location: `src/plugins/presentation/`

### Data Source Plugins
- Data loading and processing
- Must extend `BasePlugin` and implement `IDataSourcePlugin`
- Capabilities: `fetch`, `poll`, `transform`, `cache`
- Location: `src/plugins/data-source/`

### Utility Plugins
- Helper functions and utilities
- Must extend `BasePlugin`
- Capabilities: `transform`, `validate`, `normalize`
- Location: `src/plugins/utility/`

## Benefits

1. **Fully Automatic Discovery**: Plugins are automatically discovered using Vite's glob import - zero manual configuration
2. **Zero Core Modifications**: Add new plugins without touching any core files
3. **Type Safety**: Full TypeScript support with proper type checking
4. **Dynamic Loading**: Plugins are loaded on-demand for optimal performance
5. **Easy Installation**: Just copy the plugin files - discovery is automatic
6. **True Extensibility**: Third-party developers can add plugins without modifying any core code

## Installation

When you install a plugin using the install scripts, it automatically:
1. Copies plugin files to the production system
2. Verifies the plugin has a valid `plugin-list.ts` file
3. The plugin is automatically discovered - no registration needed!

**No manual configuration or code changes needed!** Just ensure your plugin has a `plugin-list.ts` file with the required exports.

## Troubleshooting

### Plugin Not Found Error
- Check that the plugin ID in your JSON matches the `id` in `plugin-list.ts`
- Verify the plugin has a `plugin-list.ts` file with `export const pluginList` and `export const pluginClass`
- Ensure the plugin file exists and exports a default class
- Check that the plugin is not in `templates/` or `examples/` directories (these are excluded)

### Import Errors
- Check that the plugin extends the correct base class
- Verify the plugin's `plugin-list.ts` file is correct
- Check browser console for detailed error messages

### Configuration Errors
- Validate your plugin's `configSchema` matches the JSON configuration
- Check that required properties are provided
- Use the registry's validation methods to debug issues
