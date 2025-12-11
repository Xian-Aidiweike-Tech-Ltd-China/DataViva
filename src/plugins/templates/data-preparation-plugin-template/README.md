# My Data Preparation Plugin

Template for creating a new data preparation plugin for the DataViva platform.

## Getting Started

1. Copy this template to your plugin directory:
   ```bash
   cp -r src/plugins/templates/data-preparation-plugin-template src/plugins/data-preparation/my-plugin
   ```

2. Update the plugin name and metadata:
   - `src/metadata.ts` - Update plugin metadata
   - `src/index.ts` - Update class name and implementation
   - `package.json` - Update package information

3. Implement your data preparation logic in the `prepare()` method

4. Test your plugin

## Plugin Structure

```
my-plugin/
├── src/
│   ├── index.ts          # Main plugin file
│   └── metadata.ts       # Plugin metadata
├── plugin-list.ts        # Plugin registration
├── package.json          # Package metadata
└── README.md            # Documentation
```

## Usage

After creating your plugin, it will be automatically discovered and registered through `plugin-list.ts`.
