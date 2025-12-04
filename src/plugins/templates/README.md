# Plugin Development Guide

This guide provides comprehensive instructions for third-party developers to create plugins for the DataViva platform.

## Table of Contents

1. [Plugin Architecture Overview](#plugin-architecture-overview)
2. [Plugin Types](#plugin-types)
3. [Getting Started](#getting-started)
4. [Plugin Templates](#plugin-templates)
5. [Plugin Development](#plugin-development)
6. [Testing](#testing)
7. [Packaging](#packaging)
8. [Best Practices](#best-practices)
9. [Troubleshooting](#troubleshooting)

## Plugin Architecture Overview

The platform uses a plugin-based architecture that allows third-party developers to extend functionality through:

- **Presentation Plugins**: Render visual (charts, maps, tables), audial (text-to-speech, audio alerts), haptic (vibration, tactile feedback), and other presentation modalities
- **Data Source Plugins**: Fetch and transform data from various sources
- **Utility Plugins**: Provide helper functions and utilities

### Base Classes

All plugins must extend one of the base classes:

- `BasePlugin`: For data source and utility plugins
- `BasePresentationPlugin`: For presentation/visualization plugins (extends BasePlugin)

### Required Methods

Every plugin must implement these methods:

```typescript
async initialize(config?: any): Promise<void>
async render(container: HTMLElement, data: any, config?: any): Promise<void>
async update(data: any, config?: any): Promise<void>
async destroy(): Promise<void>
```

Visualization plugins must also implement:

```typescript
resize(): void
setTheme(theme: string | object): void
```

## Plugin Types

### Presentation Plugins

Presentation plugins render data in various modalities (visual, audial, haptic, etc.) in the dashboard. They extend `BasePresentationPlugin` and must implement all required methods.

**Supported Types:**
- `chart`: Charts and graphs
- `map`: Maps and geographic visualizations
- `table`: Data tables
- `kpi`: Key performance indicators
- `ai-insight`: AI-powered insights
- `vr-scene`: Virtual reality scenes
- `control`: Control panels
- `navigation`: Navigation components

### Data Source Plugins

Data source plugins fetch and provide data to presentation plugins. They extend `BasePlugin` and typically don't render UI.

**Common Capabilities:**
- `fetch-data`: Retrieve data from external sources
- `transform-data`: Transform data formats
- `cache-data`: Cache data for performance
- `real-time-updates`: Provide real-time data updates
- `polling`: Poll for data changes

## Getting Started

### Prerequisites

- Node.js 16+ and npm/yarn
- TypeScript 4.0+
- Basic knowledge of Vue.js 3 (for visualization plugins)

### Project Structure

```
my-plugin/
├── src/
│   ├── index.ts          # Main plugin file
│   ├── components/       # Vue components (for visualization plugins)
│   │   └── index.ts      # Component exports
│   ├── utils/            # Utility functions
│   │   └── index.ts      # Utility exports
│   ├── types/            # TypeScript type definitions
│   │   └── index.ts      # Type exports
│   └── schemas/          # JSON Schema definitions
│       └── index.ts      # Schema exports
├── tests/
│   └── index.test.ts     # Plugin tests
├── package.json          # Plugin metadata
├── tsconfig.json         # TypeScript configuration
└── README.md            # Plugin documentation
```

### Installation

1. Copy the appropriate template from `src/plugins/templates/` to your plugin directory:
   ```bash
   # For presentation plugins
   cp -r src/plugins/templates/presentation-plugin-template src/plugins/presentation/my-new-plugin
   
   # For data source plugins
   cp -r src/plugins/templates/data-source-plugin-template src/plugins/data-source/my-new-plugin
   ```

2. Update the plugin name and metadata:
   - `src/metadata.ts` - Update plugin metadata (single source of truth)
   - `plugin-list.ts` - Update plugin-list specific fields (icon, tags)
   - `package.json` - Update package name and description

3. **That's it!** Your plugin will be **automatically discovered** and registered.
   
   The platform uses automatic plugin discovery via `import.meta.glob`, so you don't need to manually register your plugin. Just make sure:
   - ✅ Your plugin has a `plugin-list.ts` file (already included in template)
   - ✅ Your plugin is in the correct directory
   - ✅ Your plugin exports both `pluginList` and `pluginClass` from `plugin-list.ts`
   
   The plugin will be automatically loaded when the platform starts!

4. Install dependencies: `npm install`
5. Start development: `npm run dev`

## Plugin Templates

The platform provides two templates to get you started:

### Visualization Plugin Template

Located at: `src/plugins/templates/visualization-plugin-template/`

**Features:**
- Complete plugin structure
- All required methods implemented
- Example rendering logic
- Theme support
- Resize handling

### Data Source Plugin Template

Located at: `src/plugins/templates/data-source-plugin-template/`

**Features:**
- Complete plugin structure
- Data fetching methods
- Schema inference
- Data transformation
- Connection testing

## Plugin Development

### 1. Plugin Metadata

Define your plugin's metadata with all required fields:

```typescript
readonly metadata: PluginMetadata = {
  id: 'my-plugin',
  name: 'My Plugin',
  version: '0.1.0',
  type: 'chart' as PluginType,
  description: 'Plugin description',
  author: 'Your Name',
  category: 'presentation' as const,
  capabilities: ['render', 'update', 'resize'],
  platformVersion: '0.1.0',
  configSchema: {
    type: 'object',
    properties: {
      // Define configuration schema
    }
  }
};
```

**Required Fields:**
- `id`: Unique plugin identifier (lowercase, hyphens only)
- `name`: Display name
- `version`: Semantic version (e.g., "0.1.0")
- `type`: Plugin type (chart, map, table, etc.)
- `description`: Plugin description
- `author`: Plugin author
- `category`: Plugin category (visualization, data-source, utility)
- `capabilities`: Array of supported capabilities
- `platformVersion`: Platform version compatibility
- `configSchema`: JSON Schema for configuration validation

### 2. Configuration Schema

Define your plugin's configuration using JSON Schema with proper validation:

```typescript
// In schemas/MyPluginSchema.ts
export const MY_PLUGIN_SCHEMA = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'Plugin title',
      default: 'My Plugin'
    },
    data: {
      type: 'array',
      description: 'Data to display',
      items: {
        type: 'object',
        additionalProperties: true
      }
    },
    styles: {
      type: 'object',
      properties: {
        backgroundColor: { type: 'string' },
        color: { type: 'string' },
        fontSize: { type: 'string' }
      }
    }
  },
  required: ['data'],
  additionalProperties: false
};

// Validation function
export function validateMyPluginConfig(config: any): { isValid: boolean; errors?: string[] } {
  const errors: string[] = [];
  
  if (!config.data || !Array.isArray(config.data)) {
    errors.push('Data must be an array');
  }
  
  return {
    isValid: errors.length === 0,
    errors: errors.length > 0 ? errors : undefined
  };
}
```

### 3. Plugin State

Add private properties for plugin state:

```typescript
private container?: HTMLElement;
private config: any = {};
private isInitialized: boolean = false;
private isRendered: boolean = false;
private currentData?: any;
```

**State Management:**
- Use `this.container` to store the DOM container
- Use `this.config` to store the current configuration
- Use `this.currentData` to store the current data
- Use boolean flags to track plugin state

### 4. Method Implementation (Simplified Approach)

**Use the helper methods provided by BasePresentationPlugin** - they handle all the boilerplate automatically:

```typescript
async initialize(config?: any): Promise<void> {
  this.setConfig(config || {});
  // Add your initialization logic here
  // e.g., load external libraries, set up event listeners, etc.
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
    // For Vue components, use createApp and mount
    // For HTML, use container.innerHTML
    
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
    // NOTE: No need to handle config merging or data extraction - it's done above!
  } catch (error) {
    this.handleError(error as Error);
    throw error;
  }
}

async destroy(): Promise<void> {
  try {
    // Add your custom cleanup logic here
    // e.g., remove event listeners, dispose of charts, etc.
    
    // Call parent destroy to cleanup container and lifecycle managers
    await super.destroy();
  } catch (error) {
    this.handleError(error as Error);
  }
}
```

**What's Simplified**:
- ✅ **Container setup**: `setupContainer()` handles all default styling (width, height, display, position, etc.)
- ✅ **Config merging**: `mergeConfig()` automatically merges with data source defaults
- ✅ **Data extraction**: `extractData()` automatically handles UnifiedDataSet format conversion
- ✅ **Style preservation**: `shouldPreserveConfig()` ensures styles persist during data-only updates
- ✅ **Lifecycle tracking**: `markLoading()`, `markRendered()` track plugin state automatically
- ✅ **Error handling**: `handleError()` provides consistent error handling
- ✅ **Container cleanup**: `super.destroy()` handles container and lifecycle cleanup automatically

### 5. Error Handling

Always wrap your code in try-catch blocks:

```typescript
try {
  // Your code here
} catch (error) {
  console.error(`[${this.metadata.id}] Error:`, error);
  throw error;
}
```

## Testing

### Unit Tests

Create tests for your plugin:

```typescript
import MyPlugin from '../src/index';

describe('MyPlugin', () => {
  let plugin: MyPlugin;

  beforeEach(() => {
    plugin = new MyPlugin();
  });

  it('should initialize correctly', async () => {
    await plugin.initialize({ title: 'Test' });
    expect(plugin.getConfig().title).toBe('Test');
  });

  it('should render without errors', async () => {
    const container = document.createElement('div');
    await plugin.render(container, []);
    expect(container.children.length).toBeGreaterThan(0);
  });
});
```

### Integration Tests

Test your plugin with the platform:

1. Copy your plugin to the platform's plugins directory (e.g., `src/plugins/presentation/` or `src/plugins/data-source/`)
2. **No registration needed!** The plugin will be automatically discovered via `plugin-list.ts`
3. Test in the dashboard - your plugin should appear automatically

## Packaging

### Build Process

1. Build your plugin: `npm run build`
2. Package for distribution: `npm run pack`

### Distribution

Package your plugin as an npm package:

```json
{
  "name": "my-visualization-plugin",
  "version": "0.1.0",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "dependencies": {
    "dataviva": "^0.1.0"
  }
}
```

## Best Practices

### 1. Code Organization

**Structured Plugin Organization:**
```
src/
├── index.ts              # Main plugin file
├── components/           # Vue components
│   ├── MyComponent.vue   # Vue component
│   └── index.ts          # Component exports
├── utils/                # Utility functions
│   ├── MyUtils.ts        # Utility functions
│   └── index.ts          # Utility exports
├── types/                # TypeScript types
│   ├── MyTypes.ts        # Type definitions
│   └── index.ts          # Type exports
└── schemas/              # JSON Schema definitions
    ├── MySchema.ts       # Schema definitions
    └── index.ts          # Schema exports
```

**Best Practices:**
- Keep your plugin focused on a single responsibility
- Use TypeScript for type safety
- Follow the platform's coding conventions
- Organize code into logical modules
- Export everything through index.ts files

### 2. Performance

- Implement proper cleanup in `destroy()`
- Use efficient data structures
- Avoid memory leaks

### 3. Error Handling

- Always handle errors gracefully
- Provide meaningful error messages
- Log errors for debugging

### 4. Configuration

- Provide sensible defaults
- Validate configuration input
- Document all configuration options

### 5. Vue Component Integration

**For Visualization Plugins with Vue Components:**

```typescript
// In render method
async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  const { createApp, h } = await import('vue');
  const MyComponent = await import('./components/MyComponent.vue');
  
  // Create Vue app with proper context binding
  const self = this;
  const app = createApp({
    render() {
      return h(MyComponent.default, {
        config: self.getConfig(),
        data: data,
        onEvent: (eventData: any) => {
          self.handleEvent(eventData);
        }
      });
    }
  });
  
  app.mount(container);
}
```

**Component Structure:**
```vue
<!-- MyComponent.vue -->
<template>
  <div class="my-component">
    <!-- Your component template -->
  </div>
</template>

<script setup lang="ts">
import { defineProps, defineEmits } from 'vue';

const props = defineProps<{
  config: any;
  data: any;
}>();

const emit = defineEmits<{
  event: [data: any];
}>();

// Component logic here
</script>
```

### 7. GIS Plugin Development

**For GIS/Map Plugins with CesiumJS:**

```typescript
// Example GIS plugin structure
export default class MyGisPlugin extends BasePresentationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'my-gis-plugin',
    name: 'My GIS Plugin',
    version: '0.1.0',
    type: 'map' as PluginType,
    description: 'A GIS plugin with CesiumJS',
    author: 'Your Name',
    category: 'presentation' as const,
    capabilities: ['render', 'update', 'resize'],
    platformVersion: '0.1.0',
    configSchema: {
      type: 'object',
      properties: {
        accessToken: { type: 'string' },
        initialView: {
          type: 'object',
          properties: {
            longitude: { type: 'number' },
            latitude: { type: 'number' },
            height: { type: 'number' },
            coordinateSystem: { 
              type: 'string', 
              enum: ['WGS84', 'GCJ02', 'BD09'],
              default: 'WGS84'
            }
          }
        },
        entities: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              type: { type: 'string' },
              position: {
                type: 'object',
                properties: {
                  longitude: { type: 'number' },
                  latitude: { type: 'number' },
                  height: { type: 'number' },
                  coordinateSystem: { type: 'string' }
                }
              }
            }
          }
        }
      }
    }
  };

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    const { createApp, h } = await import('vue');
    const CesiumMap = await import('./components/CesiumMap.vue');
    
    const self = this;
    const app = createApp({
      render() {
        return h(CesiumMap.default, {
          config: {
            options: {
              accessToken: self.getConfig().accessToken,
              camera: {
                position: self.getConfig().initialView
              },
              entities: self.getConfig().entities || []
            }
          }
        });
      }
    });
    
    app.mount(container);
  }
}
```

**Coordinate System Support:**
- **WGS84**: Standard GPS coordinates (used by CesiumJS)
- **GCJ-02**: Chinese coordinate system (Mars coordinates)
- **BD-09**: Baidu coordinate system

**Coordinate Transformation:**
```typescript
// Use coordtransform package for coordinate conversion
import * as coordtransform from 'coordtransform';

// Convert GCJ-02 to WGS84
const [wgs84Lng, wgs84Lat] = coordtransform.gcj02towgs84(longitude, latitude);

// Convert BD-09 to WGS84
const [wgs84Lng, wgs84Lat] = coordtransform.bd09towgs84(longitude, latitude);
```

**3D Model Support:**
- **Cesium Native**: glTF, GLB formats
- **Three.js Integration**: OBJ, STL, FBX, COLLADA, PLY, 3DS, AWD, BVH, G-Code, MD2, MMD, PDB, PRWM, SEA3D, VRML, X3D, IFC

### 9. TypeScript Best Practices

**Type Safety:**
```typescript
// Use proper type definitions
interface MyPluginConfig {
  title: string;
  data: any[];
  styles?: {
    backgroundColor?: string;
    color?: string;
  };
}

// Use type assertions for dynamic properties
const color = (Cesium.Color as any)[colorName] || Cesium.Color.RED;

// Cast DOM elements properly
(viewer.value.cesiumWidget.creditContainer as HTMLElement).style.display = 'none';

// Use any type for complex third-party libraries
const options: any = {
  // Cesium options that don't match TypeScript definitions
};
```

**Common TypeScript Issues:**
- **Dynamic property access**: Use `(Object as any)[property]` for dynamic property access
- **Third-party library types**: Use `as any` for complex library objects
- **DOM element casting**: Cast to `HTMLElement` for style properties
- **Optional chaining**: Use `?.` for safe property access
- **Type guards**: Check types before using properties

### 10. Accessibility

- Support keyboard navigation
- Provide ARIA labels
- Ensure color contrast

## Recent Updates & Fixes

### Plugin System Improvements (v1.2.0)

**Fixed Issues:**
- ✅ Plugin loading errors ("Plugin package must contain a manifest")
- ✅ Table plugin width validation (now supports both numeric and percentage values)
- ✅ GIS plugin context binding issues in Vue components
- ✅ Vue template compilation issues
- ✅ Plugin metadata validation errors
- ✅ TypeScript compilation errors in CesiumMap.vue
- ✅ Camera positioning issues in GIS plugin
- ✅ Coordinate transformation integration with coordtransform package

**New Features:**
- ✅ Enhanced table styling with full dashboard theme support
- ✅ Improved error handling and debugging
- ✅ Better TypeScript type safety
- ✅ Structured plugin organization (components/, utils/, types/, schemas/)
- ✅ GIS plugin with CesiumJS integration and 3D model support
- ✅ Coordinate system transformation (WGS84, GCJ-02, BD-09)
- ✅ Hybrid 3D model loading (CesiumJS + Three.js)
- ✅ Enhanced camera positioning and entity management

**Breaking Changes:**
- Plugin metadata now requires `category` and `platformVersion` fields
- Configuration validation is now stricter
- Plugin structure follows new organized pattern
- GIS plugin requires proper coordinate system specification

## Troubleshooting

### Common Issues

**Plugin not loading:**
- Check that all required methods are implemented
- Verify the plugin extends the correct base class
- Ensure proper error handling
- Verify metadata includes `category` and `platformVersion` fields

**Type errors:**
- Import all required types
- Use proper TypeScript syntax
- Check type definitions
- Ensure proper type assertions for dynamic properties
- Use `(Object as any)[property]` for dynamic property access
- Cast DOM elements to `HTMLElement` for style properties

**Runtime errors:**
- Add proper error handling
- Check for null/undefined values
- Validate input parameters
- Use proper context binding in Vue components
- Handle coordinate transformation errors
- Validate camera positioning parameters

**Configuration validation errors:**
- Ensure all required fields are provided
- Check data types match schema definitions
- Use proper validation functions
- Validate coordinate system specifications
- Check camera position coordinates are valid numbers

### Debugging

Enable debug logging:

```typescript
console.log(`[${this.metadata.id}] Debug message`);
```

Use browser dev tools to inspect:
- DOM elements
- Network requests
- Console errors

### Getting Help

- Check the platform documentation
- Review existing plugins for examples
- Contact the platform team for support

## Examples

### Simple Chart Plugin

```typescript
export default class SimpleChartPlugin extends BasePresentationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'simple-chart',
    name: 'Simple Chart',
    version: '0.1.0',
    type: 'chart' as PluginType,
    description: 'A simple chart plugin',
    author: 'Your Name',
    capabilities: ['render', 'update', 'resize'],
    configSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', default: 'Chart' },
        data: { type: 'array' }
      },
      required: ['data']
    }
  };

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    container.innerHTML = `
      <div class="chart-container">
        <h3>${this.getConfig().title}</h3>
        <div class="chart-content">
          ${JSON.stringify(data)}
        </div>
      </div>
    `;
  }

  // ... implement other required methods
}
```

### API Data Source Plugin

```typescript
export default class ApiDataSourcePlugin extends BasePlugin {
  readonly metadata: PluginMetadata = {
    id: 'api-data-source',
    name: 'API Data Source',
    version: '0.1.0',
    type: 'control' as PluginType,
    description: 'Fetches data from REST APIs',
    author: 'Your Name',
    capabilities: ['fetch-data', 'transform-data'],
    configSchema: {
      type: 'object',
      properties: {
        url: { type: 'string' },
        headers: { type: 'object' }
      },
      required: ['url']
    }
  };

  async fetchData(query?: any): Promise<UnifiedDataResponse> {
    try {
      const response = await fetch(this.getConfig().url, {
        headers: this.getConfig().headers
      });
      const data = await response.json();
      
      return {
        data,
        metadata: {
          source: this.getConfig().url,
          timestamp: Date.now()
        }
      };
    } catch (error) {
      return {
        data: [],
        metadata: {
          source: this.getConfig().url,
          timestamp: Date.now()
        },
        errors: [error.message]
      };
    }
  }

  // ... implement other required methods
}
```

## Conclusion

This guide provides everything you need to create plugins for the DataViva platform. Start with the templates, follow the best practices, and don't hesitate to ask for help when needed.

Happy plugin development!
