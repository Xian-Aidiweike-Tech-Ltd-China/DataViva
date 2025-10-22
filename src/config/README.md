# Plugin Registration System

This system allows you to register plugins using organized TypeScript configuration files instead of modifying the core PluginRenderer component.

## How It Works

1. **Plugin Registry**: All plugins are defined in organized files under `/src/config/plugins/`
2. **Dynamic Loading**: PluginRenderer dynamically loads plugins based on the registry
3. **No Core Modifications**: Adding new plugins doesn't require changing core files
4. **Category Organization**: Plugins are organized by category (visualization, data-source, utility)

## Adding a New Plugin

### Step 1: Create Your Plugin

Create your plugin following the existing structure:

```
src/plugins/
├── visualization/
│   └── your-new-plugin/
│       ├── src/
│       │   └── index.ts
│       ├── package.json
│       └── tests/
```

### Step 2: Add to Registry

Add your plugin to the appropriate category file:

**For Visualization Plugins** (`src/config/plugins/visualization.ts`):
```typescript
{
  id: 'your-new-plugin',
  name: 'Your New Plugin',
  category: 'visualization',
  importPath: '@/plugins/visualization/your-new-plugin/src/index',
  type: 'chart', // or 'table', 'map', 'container'
  description: 'Description of your plugin',
  capabilities: ['render', 'update', 'resize'],
  configSchema: {
    type: 'object',
    properties: {
      // Your plugin's configuration schema
    }
  }
}
```

**For Data Source Plugins** (`src/config/plugins/data-source.ts`):
```typescript
{
  id: 'your-data-plugin',
  name: 'Your Data Plugin',
  category: 'data-source',
  importPath: '@/plugins/data-source/your-data-plugin/src/index',
  type: 'data-source',
  description: 'Description of your data plugin',
  capabilities: ['fetch-data', 'transform-data'],
  configSchema: {
    type: 'object',
    properties: {
      // Your plugin's configuration schema
    }
  }
}
```

**For Utility Plugins** (`src/config/plugins/utility.ts`):
```typescript
{
  id: 'your-utility-plugin',
  name: 'Your Utility Plugin',
  category: 'utility',
  importPath: '@/plugins/utility/your-utility-plugin/src/index',
  type: 'utility',
  description: 'Description of your utility plugin',
  capabilities: ['transform', 'validate'],
  configSchema: {
    type: 'object',
    properties: {
      // Your plugin's configuration schema
    }
  }
}
```

### Step 3: Use in Dashboard JSON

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

### Required Properties

- `id`: Unique plugin identifier
- `name`: Human-readable plugin name
- `category`: Plugin category (`visualization`, `data-source`, `utility`)
- `importPath`: Path to the plugin's main file
- `type`: Plugin type (`chart`, `table`, `map`, `container`, `data-source`, `utility`)
- `description`: Plugin description
- `capabilities`: Array of plugin capabilities
- `configSchema`: JSON schema for plugin configuration

### Optional Properties

- `dependencies`: Array of required dependencies
- `version`: Plugin version
- `author`: Plugin author

## Registry Methods

The plugin registry provides several utility methods:

```typescript
import { pluginRegistry } from '@/config/plugin-registry';

// Get a specific plugin
const plugin = pluginRegistry.getPlugin('echarts');

// Get all plugins by category
const visualizationPlugins = pluginRegistry.getPluginsByCategory('visualization');

// Get all plugin IDs
const pluginIds = pluginRegistry.getPluginIds();

// Check if a plugin exists
const exists = pluginRegistry.hasPlugin('echarts');

// Add a new plugin
pluginRegistry.addPlugin(newPluginConfig);

// Remove a plugin
pluginRegistry.removePlugin('plugin-id');
```

## Plugin Categories

### Visualization Plugins
- Charts, tables, maps, containers
- Must implement `IVisualizationPlugin` interface
- Capabilities: `render`, `update`, `resize`, `interactive`, `export`

### Data Source Plugins
- Data loading and processing
- Must implement `IDataSourcePlugin` interface
- Capabilities: `load`, `parse`, `validate`, `transform`

### Utility Plugins
- Helper functions and utilities
- Must implement `IPlugin` interface
- Capabilities: `transform`, `validate`, `normalize`

## Example: Complete Plugin Registration

See `/src/config/plugin-examples.ts` for complete examples of how to register different types of plugins.

## Benefits

1. **No Core Modifications**: Add plugins without touching core files
2. **Type Safety**: Full TypeScript support
3. **Dynamic Loading**: Plugins are loaded on-demand
4. **Easy Management**: Centralized plugin configuration
5. **Validation**: Automatic configuration validation
6. **Extensibility**: Easy to add new plugin categories

## Migration from Old System

If you have existing plugins registered in PluginRenderer, you can migrate them by:

1. Moving the plugin configuration to the registry file
2. Removing the hardcoded import logic from PluginRenderer
3. The system will automatically use the registry-based loading

## Troubleshooting

### Plugin Not Found Error
- Check that the plugin ID in your JSON matches the registry
- Verify the `importPath` is correct
- Ensure the plugin file exists and exports a default class

### Import Errors
- Check that the plugin implements the required interface
- Verify the plugin's `initialize` method is properly implemented
- Check browser console for detailed error messages

### Configuration Errors
- Validate your plugin's `configSchema` matches the JSON configuration
- Check that required properties are provided
- Use the registry's validation methods to debug issues
