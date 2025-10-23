# Plugin Creator Tool

The Plugin Creator is a command-line tool that helps developers quickly scaffold new plugins for the data visualization platform.

## Quick Start

```bash
# Create a basic visualization plugin
npm run create-plugin --name my-chart --type visualization --plugin-type chart

# Create a comprehensive plugin with all features
npm run create-plugin --name my-plugin --type visualization --plugin-type chart --vue-component --utils --types --schema --description "My awesome chart plugin" --author "John Doe"
```

## Usage

### Basic Command

```bash
npm run create-plugin [options]
```

### Options

| Option | Description | Required | Default |
|--------|-------------|----------|---------|
| `--name <name>` | Plugin name (lowercase, letters, numbers, hyphens only) | ✅ Yes | - |
| `--type <type>` | Plugin type: `visualization`, `data-source`, `utility` | No | `visualization` |
| `--plugin-type <type>` | Plugin subtype: `chart`, `map`, `table`, `kpi`, `ai-insight`, `vr-scene`, `control`, `navigation`, `custom` | No | `chart` |
| `--description <desc>` | Plugin description | No | `"A plugin"` |
| `--author <author>` | Plugin author | No | `"Developer"` |
| `--version <version>` | Plugin version | No | `"1.0.0"` |
| `--vue-component` | Include Vue component | No | `false` |
| `--utils` | Include utility functions | No | `false` |
| `--types` | Include TypeScript types | No | `false` |
| `--schema` | Include JSON schema | No | `false` |
| `--help`, `-h` | Show help message | No | - |

## Examples

### 1. Simple Chart Plugin

```bash
npm run create-plugin --name simple-chart --type visualization --plugin-type chart
```

Creates a basic chart plugin with minimal structure.

### 2. Comprehensive Map Plugin

```bash
npm run create-plugin \
  --name world-map \
  --type visualization \
  --plugin-type map \
  --vue-component \
  --utils \
  --types \
  --schema \
  --description "Interactive world map with CesiumJS" \
  --author "Jane Smith" \
  --version "2.0.0"
```

Creates a full-featured map plugin with:
- Vue component for rendering
- Utility functions for data processing
- TypeScript type definitions
- JSON schema for configuration validation

### 3. Data Source Plugin

```bash
npm run create-plugin \
  --name api-source \
  --type data-source \
  --description "REST API data source" \
  --utils \
  --types
```

Creates a data source plugin for fetching data from APIs.

### 4. Utility Plugin

```bash
npm run create-plugin \
  --name data-processor \
  --type utility \
  --description "Data processing utilities" \
  --utils \
  --types
```

Creates a utility plugin for data processing functions.

## Generated Structure

The tool creates a plugin with the following structure:

```
my-plugin/
├── src/
│   ├── index.ts              # Main plugin file
│   ├── components/           # Vue components (if --vue-component)
│   │   ├── MyPlugin.vue
│   │   └── index.ts
│   ├── utils/                # Utility functions (if --utils)
│   │   └── index.ts
│   ├── types/                # TypeScript types (if --types)
│   │   └── index.ts
│   └── schemas/              # JSON schemas (if --schema)
│       └── index.ts
├── tests/
│   └── index.test.ts         # Test file
├── package.json              # Plugin metadata
├── tsconfig.json             # TypeScript configuration
└── README.md                 # Plugin documentation
```

## Plugin Types

### Visualization Plugins

- **chart**: Charts and graphs (ECharts, D3.js)
- **map**: Maps and geographic visualizations (CesiumJS, Leaflet)
- **table**: Data tables (Naive UI, custom)
- **kpi**: Key performance indicators
- **ai-insight**: AI-powered insights and analytics
- **vr-scene**: Virtual reality scenes (Three.js)
- **control**: Control panels and widgets
- **navigation**: Navigation components
- **custom**: Custom visualization type

### Data Source Plugins

- Fetch data from external sources
- Transform data formats
- Cache data for performance
- Provide real-time updates

### Utility Plugins

- Helper functions and utilities
- Data processing functions
- Common algorithms
- Shared business logic

## Generated Files

### Main Plugin File (`src/index.ts`)

```typescript
export default class MyPlugin extends BaseVisualizationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'my-plugin',
    name: 'My Plugin',
    version: '1.0.0',
    type: 'chart' as PluginType,
    description: 'A plugin',
    author: 'Developer',
    category: 'visualization' as const,
    capabilities: ['render', 'update', 'resize'],
    platformVersion: '1.0.0',
    configSchema: {
      // Generated schema
    }
  };

  // Generated methods
}
```

### Vue Component (if `--vue-component`)

```vue
<template>
  <div class="my-plugin-component">
    <h3>{{ config.title || 'My Plugin' }}</h3>
    <div class="content">
      <!-- Your component content here -->
    </div>
  </div>
</template>

<script setup lang="ts">
// Generated component logic
</script>
```

### Utility Functions (if `--utils`)

```typescript
export function formatData(data: any): any {
  // Add your data formatting logic here
  return data;
}

export function validateConfig(config: any): boolean {
  // Add your config validation logic here
  return true;
}
```

### TypeScript Types (if `--types`)

```typescript
export interface MyPluginConfig {
  title?: string;
  data?: any[];
  styles?: {
    backgroundColor?: string;
    color?: string;
    fontSize?: string;
  };
}
```

### JSON Schema (if `--schema`)

```typescript
export const MyPluginSchema = {
  type: 'object',
  properties: {
    title: { type: 'string', default: 'My Plugin' },
    data: { type: 'array' }
  },
  required: ['data']
};
```

## Next Steps

After creating a plugin:

1. **Navigate to the plugin directory**:
   ```bash
   cd src/plugins/visualization/my-plugin-plugin
   ```

2. **Install dependencies** (if not done automatically):
   ```bash
   npm install
   ```

3. **Start development**:
   ```bash
   npm run dev
   ```

4. **Customize the plugin**:
   - Update the main plugin file with your logic
   - Modify Vue components if included
   - Add utility functions
   - Define custom types
   - Update JSON schema

5. **Test your plugin**:
   ```bash
   npm test
   ```

6. **Register the plugin** in the platform:
   - Add to `src/config/plugin-registry.ts`
   - Update dashboard configuration

## Best Practices

### Plugin Naming

- Use lowercase letters
- Use hyphens to separate words
- Be descriptive but concise
- Examples: `bar-chart`, `api-source`, `data-processor`

### File Organization

- Keep related functionality together
- Use index.ts files for clean exports
- Separate concerns (components, utils, types, schemas)
- Follow the generated structure

### Development Workflow

1. Start with a basic plugin structure
2. Add features incrementally
3. Test frequently
4. Document your plugin
5. Follow TypeScript best practices

## Troubleshooting

### Common Issues

**Plugin name validation error**:
- Ensure the name is lowercase
- Use only letters, numbers, and hyphens
- Start with a letter

**Template not found**:
- Ensure you're running from the project root
- Check that templates exist in `src/plugins/templates/`

**Permission denied**:
- Make sure the script is executable: `chmod +x scripts/create-plugin.sh`

**Dependencies not installed**:
- Run `npm install` manually in the plugin directory

### Getting Help

- Check the plugin development guide: `src/plugins/templates/README.md`
- Review existing plugins for examples
- Use `--help` to see all available options

## Advanced Usage

### Custom Plugin Types

For custom plugin types, use `--plugin-type custom` and manually update the generated code.

### Batch Plugin Creation

Create multiple plugins with a script:

```bash
#!/bin/bash
plugins=(
  "chart1:visualization:chart"
  "chart2:visualization:chart"
  "api-source:data-source"
  "processor:utility"
)

for plugin in "${plugins[@]}"; do
  IFS=':' read -r name type subtype <<< "$plugin"
  npm run create-plugin --name "$name" --type "$type" --plugin-type "$subtype" --utils --types
done
```

### Integration with CI/CD

Add plugin creation to your build process:

```yaml
# .github/workflows/plugin-test.yml
- name: Create test plugin
  run: npm run create-plugin --name test-plugin --type visualization --plugin-type chart --vue-component --utils --types --schema
```

This tool makes plugin development faster and more consistent across the platform!
