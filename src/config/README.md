# Plugin Registration System

This system uses **auto-discovery** to register plugins automatically from `plugin-list.ts` files. No manual configuration needed!

## How It Works

1. **Auto-Discovery**: All plugins are automatically discovered from `src/plugins/index.ts`
2. **Plugin List Files**: Each plugin has a `plugin-list.ts` file that exports its configuration
3. **Automatic Registration**: Plugins are registered when their `plugin-list.ts` is imported in `src/plugins/index.ts`
4. **Dynamic Loading**: PluginRenderer dynamically loads plugins based on the registry
5. **No Core Modifications**: Adding new plugins only requires adding them to `src/plugins/index.ts` (done automatically by install scripts)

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

### Step 3: Register in src/plugins/index.ts

The install script automatically adds your plugin to `src/plugins/index.ts`. If installing manually:

```typescript
// Add import
import yourNewPluginList from './presentation/your-new-plugin/plugin-list';

// Add to pluginLists array
export const pluginLists = [
  // ... existing plugins
  yourNewPluginList.pluginList,
];

// Add to pluginClasses object
export const pluginClasses = {
  // ... existing plugins
  'your-new-plugin': yourNewPluginList.pluginClass,
};
```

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

1. **Auto-Discovery**: Plugins are automatically discovered from `plugin-list.ts` files
2. **No Manual Config**: No need to manually edit config files
3. **Type Safety**: Full TypeScript support
4. **Dynamic Loading**: Plugins are loaded on-demand
5. **Easy Installation**: Install scripts automatically register plugins
6. **Extensibility**: Easy to add new plugins without modifying core files

## Installation

When you install a plugin using the install scripts, it automatically:
1. Copies plugin files to the production system
2. Registers the plugin in `src/plugins/index.ts`
3. Updates import statements and plugin lists

No manual configuration needed!

## Troubleshooting

### Plugin Not Found Error
- Check that the plugin ID in your JSON matches the `id` in `plugin-list.ts`
- Verify the plugin is registered in `src/plugins/index.ts`
- Ensure the plugin file exists and exports a default class

### Import Errors
- Check that the plugin extends the correct base class
- Verify the plugin's `plugin-list.ts` file is correct
- Check browser console for detailed error messages

### Configuration Errors
- Validate your plugin's `configSchema` matches the JSON configuration
- Check that required properties are provided
- Use the registry's validation methods to debug issues
