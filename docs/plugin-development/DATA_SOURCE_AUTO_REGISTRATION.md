# Data Source Plugin Auto-Registration

## Overview

Data source plugins can now be automatically registered with `DataSourceManager` **without modifying core files**. This is achieved by declaring the `dataSourceType` in the plugin's `plugin-list.ts` file.

## How It Works

1. **Plugin Declaration**: Data source plugins declare their `dataSourceType` in `plugin-list.ts`
2. **Auto-Discovery**: `CorePlatform` automatically scans all plugins during initialization
3. **Auto-Registration**: `DataSourceManager` automatically registers type mappings for all data-source plugins that have a `dataSourceType` declared

## Creating a New Data Source Plugin

### Step 1: Create Your Plugin

Follow the standard plugin structure:

```
src/plugins/data-source/
└── your-plugin/
    ├── src/
    │   ├── index.ts
    │   └── metadata.ts
    ├── plugin-list.ts  # Required: Declare dataSourceType here
    └── package.json
```

### Step 2: Declare dataSourceType in plugin-list.ts

```typescript
import YourPlugin from './src/index';
import { PLUGIN_METADATA } from './src/metadata';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  ...PLUGIN_METADATA,
  category: 'data-source',
  importPath: './src/index',
  icon: '📊',
  tags: ['data-source', 'your-type'],
  // IMPORTANT: Declare the data source type this plugin handles
  // This allows automatic registration with DataSourceManager
  dataSourceType: 'your-custom-type'  // e.g., 'csv', 'websocket', 'database'
};

export const pluginClass = YourPlugin;
export default { pluginList, pluginClass };
```

### Step 3: That's It!

The plugin will be automatically registered when the platform initializes. No need to modify `DataSourceManager.ts` or any core files.

## Example: CSV Data Source Plugin

```typescript
// src/plugins/data-source/csv-plugin/plugin-list.ts
export const pluginList: PluginListConfig = {
  id: 'csv-plugin',
  name: 'CSV Data Source',
  category: 'data-source',
  type: 'control',
  description: 'Loads data from CSV files',
  capabilities: ['fetch-data', 'parse-csv'],
  importPath: './src/index',
  icon: '📄',
  tags: ['csv', 'data-source', 'file'],
  dataSourceType: 'csv'  // This enables auto-registration
};
```

Now you can use it in dashboard configuration:

```json
{
  "dataSources": [
    {
      "id": "my-csv-data",
      "type": "csv",
      "url": "https://example.com/data.csv"
    }
  ]
}
```

## How Auto-Registration Works

1. **Platform Initialization**: When `CorePlatform.initialize()` is called, it calls `initializeDataSourceMappings()`
2. **Plugin Discovery**: The system imports all plugin lists from `@/plugins/index`
3. **Filtering**: Only plugins with `category === 'data-source'` and `dataSourceType` defined are processed
4. **Registration**: For each matching plugin, `DataSourceManager.registerTypeMapping(dataSourceType, pluginId)` is called

## Manual Registration (Still Supported)

If you need to register a type mapping manually (e.g., for dynamic plugins), you can still use:

```typescript
import { dataSourceManager } from '@/core/data-sources/DataSourceManager';

dataSourceManager.registerTypeMapping('custom-type', 'custom-plugin-id');
```

## Benefits

✅ **Zero Core Modifications**: No need to modify `DataSourceManager.ts`  
✅ **Automatic Discovery**: Plugins are discovered and registered automatically  
✅ **Type Safety**: TypeScript ensures `dataSourceType` is properly typed  
✅ **Backward Compatible**: Existing manual registrations still work  
✅ **Developer Friendly**: Simple declaration in `plugin-list.ts` is all that's needed

## Migration Guide

### For Existing Plugins

If you have existing data source plugins, simply add `dataSourceType` to their `plugin-list.ts`:

```typescript
// Before
export const pluginList: PluginListConfig = {
  id: 'http-api',
  category: 'data-source',
  // ... other fields
};

// After
export const pluginList: PluginListConfig = {
  id: 'http-api',
  category: 'data-source',
  dataSourceType: 'http',  // Add this line
  // ... other fields
};
```

### For Core Data Sources

Core data sources (like `http-api` and `static-data`) have been updated to use auto-registration. The default mappings in `DataSourceManager` are kept for backward compatibility but will be overridden by auto-registration if plugins declare their types.

## Troubleshooting

### Plugin Not Found Error

If you get `No plugin registered for data source type: 'your-type'`:

1. **Check plugin-list.ts**: Ensure `dataSourceType` is declared
2. **Check category**: Ensure `category: 'data-source'`
3. **Check plugin discovery**: Verify the plugin appears in `@/plugins/index`
4. **Check initialization**: Ensure `CorePlatform.initialize()` has been called

### Type Conflict

If multiple plugins declare the same `dataSourceType`, the last one registered will win. To avoid conflicts:

- Use descriptive, unique type names (e.g., `'my-company-csv'` instead of `'csv'`)
- Check existing plugins for type names before creating new ones

## Build Verification

✅ **Works in Production Builds**

The auto-registration mechanism works perfectly in production builds because:
- `import.meta.glob` with `eager: true` processes all plugins at **build time**
- `pluginLists` array is already populated with all discovered plugins when the bundle loads
- No file system scanning is needed at runtime

See [Build Verification Guide](./DATA_SOURCE_AUTO_REGISTRATION_BUILD_VERIFICATION.md) for details.

## Related Documentation

- [Build Verification Guide](./DATA_SOURCE_AUTO_REGISTRATION_BUILD_VERIFICATION.md)
- [Plugin Development Guide](./PLUGIN_DEVELOPMENT.md)
- [Plugin Metadata](./PLUGIN_METADATA.md)
- [Data Source Manager Test Results](../test-results/DATA_SOURCE_MANAGER_TEST_RESULTS.md)

