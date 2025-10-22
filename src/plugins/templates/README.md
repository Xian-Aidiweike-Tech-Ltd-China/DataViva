# Plugin Development Guide

This guide provides comprehensive instructions for third-party developers to create plugins for the data visualization platform.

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

- **Visualization Plugins**: Render charts, maps, tables, and other visual components
- **Data Source Plugins**: Fetch and transform data from various sources
- **Utility Plugins**: Provide helper functions and utilities

### Base Classes

All plugins must extend one of the base classes:

- `BasePlugin`: For data source and utility plugins
- `BaseVisualizationPlugin`: For visualization plugins (extends BasePlugin)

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

### Visualization Plugins

Visualization plugins render visual components in the dashboard. They extend `BaseVisualizationPlugin` and must implement all required methods.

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

Data source plugins fetch and provide data to visualization plugins. They extend `BasePlugin` and typically don't render UI.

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
│   └── index.ts          # Main plugin file
├── tests/
│   └── index.test.ts     # Plugin tests
├── package.json          # Plugin metadata
├── tsconfig.json         # TypeScript configuration
└── README.md            # Plugin documentation
```

### Installation

1. Copy the appropriate template from `src/plugins/templates/`
2. Update the plugin name and metadata
3. Install dependencies: `npm install`
4. Start development: `npm run dev`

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

Define your plugin's metadata:

```typescript
readonly metadata: PluginMetadata = {
  id: 'my-plugin',
  name: 'My Plugin',
  version: '1.0.0',
  type: 'chart' as PluginType,
  description: 'Plugin description',
  author: 'Your Name',
  capabilities: ['render', 'update', 'resize'],
  configSchema: {
    type: 'object',
    properties: {
      // Define configuration schema
    }
  }
};
```

### 2. Configuration Schema

Define your plugin's configuration using JSON Schema:

```typescript
configSchema: {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'Plugin title',
      default: 'My Plugin'
    },
    data: {
      type: 'array',
      description: 'Data to display'
    }
  },
  required: ['data']
}
```

### 3. Plugin State

Add private properties for plugin state:

```typescript
private container?: HTMLElement;
private config: any = {};
private isInitialized: boolean = false;
```

### 4. Method Implementation

Implement all required methods:

```typescript
async initialize(config?: any): Promise<void> {
  // Initialize plugin
}

async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  // Render plugin UI
}

async update(data: any, config?: any): Promise<void> {
  // Update plugin with new data/config
}

async destroy(): Promise<void> {
  // Clean up resources
}
```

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

1. Copy your plugin to the platform's plugins directory
2. Register the plugin in the platform
3. Test in the dashboard

## Packaging

### Build Process

1. Build your plugin: `npm run build`
2. Package for distribution: `npm run pack`

### Distribution

Package your plugin as an npm package:

```json
{
  "name": "my-visualization-plugin",
  "version": "1.0.0",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "dependencies": {
    "visualization-platform": "^1.0.0"
  }
}
```

## Best Practices

### 1. Code Organization

- Keep your plugin focused on a single responsibility
- Use TypeScript for type safety
- Follow the platform's coding conventions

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

### 5. Accessibility

- Support keyboard navigation
- Provide ARIA labels
- Ensure color contrast

## Troubleshooting

### Common Issues

**Plugin not loading:**
- Check that all required methods are implemented
- Verify the plugin extends the correct base class
- Ensure proper error handling

**Type errors:**
- Import all required types
- Use proper TypeScript syntax
- Check type definitions

**Runtime errors:**
- Add proper error handling
- Check for null/undefined values
- Validate input parameters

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
export default class SimpleChartPlugin extends BaseVisualizationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'simple-chart',
    name: 'Simple Chart',
    version: '1.0.0',
    type: 'chart' as PluginType,
    description: 'A simple chart plugin',
    author: 'Developer',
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
    version: '1.0.0',
    type: 'control' as PluginType,
    description: 'Fetches data from REST APIs',
    author: 'Developer',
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

This guide provides everything you need to create plugins for the data visualization platform. Start with the templates, follow the best practices, and don't hesitate to ask for help when needed.

Happy plugin development!
