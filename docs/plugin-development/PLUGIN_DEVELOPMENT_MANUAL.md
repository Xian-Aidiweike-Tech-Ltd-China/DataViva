# Plugin Development Manual

## Table of Contents

1. [Introduction](#introduction)
2. [Plugin Architecture](#plugin-architecture)
3. [Getting Started](#getting-started)
4. [Plugin Structure](#plugin-structure)
5. [Base Classes](#base-classes)
6. [Plugin Lifecycle](#plugin-lifecycle)
7. [Data Handling](#data-handling)
8. [Communication](#communication)
9. [Configuration](#configuration)
10. [Best Practices](#best-practices)
11. [Examples](#examples)
12. [Troubleshooting](#troubleshooting)
13. [Advanced Topics](#advanced-topics)

---

## Introduction

### What is a Plugin?

A plugin is a self-contained module that extends the platform's functionality. Plugins can be:
- **Visualization Plugins**: Render data as charts, tables, maps, etc.
- **Data Source Plugins**: Fetch data from various sources
- **Utility Plugins**: Provide helper functions and utilities

### Why Use Plugins?

- **Extensibility**: Add new functionality without modifying core code
- **Modularity**: Each plugin is independent and reusable
- **Maintainability**: Clear separation of concerns
- **Reusability**: Plugins can be used across multiple dashboards

### Plugin Categories

#### Visualization Plugins
- **Location**: `src/plugins/visualization/`
- **Purpose**: Render visual representations of data
- **Examples**: Charts, tables, maps, panels, controls

#### Data Source Plugins
- **Location**: `src/plugins/data-source/`
- **Purpose**: Fetch and provide data
- **Examples**: HTTP API, static data, databases

---

## Plugin Architecture

### Plugin System Overview

```
┌─────────────────────────────────────────┐
│         Plugin Registry                 │
│  (Auto-discovers plugins from lists)   │
└──────────────────┬──────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────┐
│         Plugin Loader                   │
│  (Loads plugin classes statically)      │
└──────────────────┬──────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────┐
│      Plugin Instance Manager            │
│  (Creates and manages plugin instances)│
└──────────────────┬──────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────┐
│         Plugin Renderer                │
│  (Renders plugins in containers)        │
└─────────────────────────────────────────┘
```

### Plugin Registration Flow

1. **Plugin List File** (`plugin-list.ts`) defines plugin metadata
2. **Plugin Index** (`src/plugins/index.ts`) imports plugin list
3. **Plugin Loader** discovers and loads plugin class
4. **Plugin Registry** registers plugin with validation
5. **Plugin Instance** is created when needed

---

## Getting Started

### Prerequisites

- Node.js 18+ and Yarn
- TypeScript knowledge
- Vue 3 basics (for visualization plugins)
- Understanding of the platform architecture

### Quick Start: Create a Plugin

#### Option 1: Using Plugin Creator Tool

```bash
yarn create-plugin
```ts

Follow the prompts to:
1. Select plugin type (visualization/data-source)
2. Enter plugin name and ID
3. Choose template
4. Generate plugin structure

#### Option 2: Manual Creation

1. **Create Plugin Directory**:
```bash
mkdir -p src/plugins/visualization/my-plugin/src
```ts

2. **Create Plugin Metadata** (`src/metadata.ts`):
```typescript
/**
 * My Plugin Metadata
 * 
 * This file contains the plugin metadata - the single source of truth.
 * It's imported by both the plugin class and plugin-list.ts to avoid duplication.
 */

import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
import { MY_PLUGIN_SCHEMA } from './schemas';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'my-plugin',
  name: 'My Plugin',
  version: '0.1.0',
  type: 'chart' as PluginType,
  description: 'My custom plugin',
  author: 'Your Name',
  capabilities: ['render', 'update', 'resize'],
  category: 'presentation',
  configSchema: MY_PLUGIN_SCHEMA
};
```ts

3. **Create Plugin Class** (`src/index.ts`):
```typescript
import { BasePresentationPlugin } from '../../BasePresentationPlugin';
import { PLUGIN_METADATA } from './metadata';

export default class MyPlugin extends BasePresentationPlugin {
  readonly metadata = PLUGIN_METADATA;

  async initialize(config?: any): Promise<void> { /* ... */ }
  async render(container: HTMLElement, data: any, config?: any): Promise<void> { /* ... */ }
  async update(data: any, config?: any): Promise<void> { /* ... */ }
  async destroy(): Promise<void> { /* ... */ }
  resize(): void { /* ... */ }
  setTheme(theme: string | object): void { /* ... */ }
}
```ts

4. **Create Plugin List** (`plugin-list.ts`):
```typescript
/**
 * My Plugin List Configuration
 * 
 * This file uses metadata from metadata.ts as the single source of truth.
 * Only plugin-list specific fields (importPath, icon, tags) are defined here.
 */

import MyPlugin from './src/index';
import { PLUGIN_METADATA } from './src/metadata';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  // Spread all metadata fields from metadata.ts
  ...PLUGIN_METADATA,
  // Ensure category is defined (required by PluginListConfig)
  category: PLUGIN_METADATA.category || 'presentation',
  // Plugin-list specific fields only
  importPath: './src/index',
  icon: '📊',
  tags: ['chart', 'visualization']
};

export const pluginClass = MyPlugin;
export default { pluginList, pluginClass };
```ts

> **Note**: See [Plugin Metadata System](./PLUGIN_METADATA.md) for detailed information about the metadata architecture.

4. **Register Plugin** (`src/plugins/index.ts`):
```typescript
import myPluginList from './visualization/my-plugin/plugin-list';

export const pluginLists = [
  // ... existing plugins
  myPluginList.pluginList,
];

export const pluginClasses = {
  // ... existing plugins
  'my-plugin': myPluginList.pluginClass,
};
```

---

## Plugin Structure

### Required Files

```
my-plugin/
├── src/
│   ├── metadata.ts           # Plugin metadata (REQUIRED)
│   └── index.ts              # Main plugin class (REQUIRED)
├── plugin-list.ts            # Plugin registration (REQUIRED)
├── package.json              # Plugin metadata (REQUIRED)
└── README.md                 # Documentation (RECOMMENDED)
```

### Optional Files

```
my-plugin/
├── src/
│   ├── components/           # Vue components (OPTIONAL)
│   │   └── index.ts
│   ├── utils/               # Utility functions (OPTIONAL)
│   │   └── index.ts
│   ├── types/               # TypeScript types (OPTIONAL)
│   │   └── index.ts
│   ├── schemas/             # Configuration schemas (OPTIONAL)
│   │   └── index.ts
│   └── services/            # External integrations (OPTIONAL)
│       └── index.ts
├── tests/                   # Unit tests (OPTIONAL)
│   └── index.test.ts
├── manifest.json            # Plugin manifest (OPTIONAL)
└── README.md                # Documentation
```

### File Descriptions

#### `src/metadata.ts` (Required)
Plugin metadata file that exports `PLUGIN_METADATA`. This is the single source of truth for plugin information, imported by both the plugin class and `plugin-list.ts`. See [Plugin Metadata System](./PLUGIN_METADATA.md) for details.

#### `src/index.ts` (Required)
Main plugin class that extends `BasePlugin` or `BasePresentationPlugin`. Imports and uses `PLUGIN_METADATA` from `metadata.ts`.

#### `plugin-list.ts` (Required)
Plugin registration file that exports `pluginList` and `pluginClass`. Imports `PLUGIN_METADATA` from `metadata.ts` and spreads it into `pluginList`, adding only plugin-list specific fields (importPath, icon, tags).

#### `package.json` (Required)
Plugin metadata including name, version, dependencies.

#### `components/` (Optional)
Vue components for rendering UI.

#### `utils/` (Optional)
Utility functions specific to the plugin.

#### `types/` (Optional)
TypeScript type definitions.

#### `schemas/` (Optional)
Configuration schemas for validation.

#### `theme-contribution.ts` (Optional)
Plugin theme contribution file that provides default styling for the plugin. See [Plugin Theme Contributions](./PLUGIN_THEME_CONTRIBUTIONS.md) for details.

#### `theme/` (Optional)
Directory containing theme contribution JSON files (alternative to `theme-contribution.ts`).

---

## Base Classes

### BasePlugin

**Location**: `src/plugins/base/BasePlugin.ts`

**Base class for all plugins**.

#### Properties

```typescript
abstract readonly metadata: PluginMetadata;
protected container?: HTMLElement;
protected currentData?: UnifiedDataSet;
protected currentConfig?: any;
```

#### Required Methods

```typescript
abstract initialize(context?, config?): Promise<void>
abstract render(container, data, config?): Promise<void>
abstract update(data, config?): Promise<void>
abstract destroy(): Promise<void>
```ts

#### Helper Methods

**Data Transformation**:
```typescript
protected async transformData(
  rawData: any,
  sourceType: string,
  options?: { dataId?, dataName?, source?, version? }
): Promise<UnifiedDataSet>

protected validateData(data: UnifiedDataSet): DataValidationResult
```ts

**Plugin Communication**:
```typescript
protected async requestFromPlugin<T>(
  targetPluginId: string,
  method: string,
  parameters?: any[],
  options?: { timeout?, priority? }
): Promise<T>

protected broadcastToPlugins(
  topic: string,
  payload: any,
  options?: { scope?, priority?, ttl? }
): void

protected subscribeToBroadcasts(
  topic: string,
  callback: (payload: any) => void,
  options?: { scope? }
): () => void
```ts

**Events**:
```typescript
protected handleInteraction(
  interactionType: 'click' | 'hover' | 'select' | ...,
  elementId?: string,
  data?: any,
  coordinates?: { x: number, y: number }
): void

protected emitTypedEvent<T extends PluginEvent>(event: T): void
protected onTypedEvent<T>(eventType: T, callback: (event) => void): void
```ts

**Utilities**:
```typescript
protected debounce<T>(func: T, wait: number): T
protected throttle<T>(func: T, limit: number): T
protected deepClone<T>(obj: T): T
protected deepEqual(obj1: any, obj2: any): boolean
protected generateId(): string
```ts

### BasePresentationPlugin

**Location**: `src/plugins/presentation/BasePresentationPlugin.ts`

**Extends BasePlugin for presentation/visualization plugins**.

#### Additional Methods

```typescript
abstract resize(): void
abstract setTheme(theme: string | object): void
```ts

#### Simplified Helper Methods (NEW!)

**Container Management**:
```typescript
protected setupContainer(container: HTMLElement, customStyles?: Record<string, string>): void
protected getContainer(): HTMLElement | null
protected observeResize(callback: (width: number, height: number) => void, debounceMs?: number): void
```ts

**Configuration Management**:
```typescript
protected getPluginDefaults(): any  // Override to provide plugin defaults
protected mergeConfig(config?: any): any  // Merges: defaults → data source → theme → dashboard JSON
protected mergeConfigWithStyles(baseConfig: any, newConfig: any, styleKeys?: string[]): any
protected shouldPreserveConfig(config?: any): boolean  // Checks if config should be preserved
```ts

**Styling System Priority** (handled automatically by `mergeConfig()`):
1. **Dashboard JSON Schema** (highest priority - overrides everything)
2. **Built-in Theme** (`theme.commonStyles[pluginType]`)
3. **Data Source Defaults** (from data source `dataMapping`)
4. **Plugin Defaults** (lowest priority - from `getPluginDefaults()`)

See [Styling System Architecture](../core-mechanisms/STYLING_SYSTEM.md) for detailed information.

**Data Extraction**:
```typescript
protected extractData(data: any): any  // Extracts from UnifiedDataSet format automatically
```ts

**Lifecycle Management**:
```typescript
protected markInitialized(): void
protected markRendered(): void
protected markLoading(): void
protected markNotLoading(): void
protected isInitialized(): boolean
protected isRendered(): boolean
protected isLoading(): boolean
```

#### Usage Example (Simplified Approach)

```typescript
export default class MyChartPlugin extends BasePresentationPlugin {
  readonly metadata: PluginMetadata = { /* ... */ };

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
      // e.g., create DOM elements, initialize charts, etc.
      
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
    
    // Extract and set data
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

  resize(): void {
    const container = this.getContainer();
    if (!container) return;
    // Add your resize logic here
    // NOTE: Container resize observation is handled automatically by observeResize()
  }

  setTheme(theme: string | object): void {
    // Add your theme logic here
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
```

---

## Plugin Lifecycle

### Lifecycle Stages

```
1. Registration
   ↓
2. Instantiation
   ↓
3. Initialization (initialize())
   ↓
4. Rendering (render())
   ↓
5. Updates (update())
   ↓
6. Destruction (destroy())
```

### Stage Details

#### 1. Registration

**When**: Plugin is discovered and registered with the system.

**What Happens**:
- Plugin list file is imported
- Plugin metadata is validated
- Plugin class is registered in plugin registry

**Developer Action**: None (automatic).

#### 2. Instantiation

**When**: Plugin instance is needed (dashboard loading).

**What Happens**:
- Plugin class is instantiated: `new PluginClass()`
- Plugin instance is created

**Developer Action**: None (automatic).

#### 3. Initialization

**When**: `initialize()` is called.

**Purpose**: Set up plugin, load dependencies, prepare for rendering.

**Example**:
```typescript
async initialize(context?: any, config?: any): Promise<void> {
  // Load external libraries
  this.chartLibrary = await import('some-chart-library');
  
  // Set configuration
  this.setConfig(config || this.getDefaultConfig());
  
  // Validate configuration
  if (!this.validateConfig(this.getConfig())) {
    throw new Error('Invalid configuration');
  }
  
  // Initialize state
  this.isInitialized = true;
}
```ts

#### 4. Rendering

**When**: `render()` is called.

**Purpose**: Render plugin in container with data.

**Example (Simplified Approach)**:
```typescript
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
    // Render visualization
    const chart = this.chartLibrary.createChart(container, {
      data: this.getData(),
      config: this.getConfig()
    });

    // Store chart instance
    this.chart = chart;
    
    this.markRendered();
  } catch (error) {
    this.handleError(error as Error);
    throw error;
  }
}
```ts

**Key Simplifications**:
- ✅ **Container setup**: `setupContainer()` handles all default styling automatically
- ✅ **Config merging**: `mergeConfig()` merges with data source defaults automatically
- ✅ **Data extraction**: `extractData()` handles UnifiedDataSet format automatically
- ✅ **Lifecycle tracking**: `markLoading()`, `markRendered()` track plugin state automatically
- ✅ **Error handling**: `handleError()` provides consistent error handling

#### 5. Updates

**When**: `update()` is called (data or config changes).

**Purpose**: Update visualization with new data or configuration.

**Example (Simplified Approach)**:
```typescript
async update(data: any, config?: any): Promise<void> {
  if (!this.getContainer() || !this.chart) {
    return;
  }

  // Only update config if provided (preserves styles during data-only updates)
  if (!this.shouldPreserveConfig(config)) {
    const mergedConfig = this.mergeConfig(config);
    this.setConfig({ ...this.getConfig(), ...mergedConfig });
  }
  
  // Extract and set data
  if (data) {
    const extractedData = this.extractData(data);
    this.setData(extractedData);
  }

  // Update chart
  this.chart.update({
    data: this.getData(),
    config: this.getConfig()
  });
}
```ts

**Key Simplifications**:
- ✅ **Config preservation**: `shouldPreserveConfig()` automatically detects data-only updates
- ✅ **Style preservation**: Styles are automatically preserved during data-only refreshes
- ✅ **Data extraction**: `extractData()` handles UnifiedDataSet format automatically

#### 6. Destruction

**When**: `destroy()` is called (plugin is removed).

**Purpose**: Clean up resources, remove event listeners, dispose objects.

**Example (Simplified Approach)**:
```typescript
async destroy(): Promise<void> {
  try {
    // Add your custom cleanup logic here
    if (this.chart) {
      this.chart.dispose();
      this.chart = null;
    }

    // Remove event listeners
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }

    // Call parent destroy to cleanup container and lifecycle managers
    await super.destroy();
  } catch (error) {
    this.handleError(error as Error);
  }
}
```ts

**Key Simplifications**:
- ✅ **Container cleanup**: `super.destroy()` handles container cleanup automatically
- ✅ **Lifecycle reset**: Lifecycle state is automatically reset
- ✅ **Error handling**: `handleError()` provides consistent error handling

---

## Data Handling

### Data Formats

#### UnifiedDataSet Format

All data flows through the UnifiedDataSet format:

```typescript
interface UnifiedDataSet {
  id: string;
  name: string;
  source: string;
  version: string;
  timestamp: number;
  metadata: {
    totalRecords: number;
    fields: Field[];
    dataQuality: 'excellent' | 'good' | 'fair' | 'poor';
  };
  data: any[];
  schema?: any;
}
```ts

#### Receiving Data

**In render() and update()**:
```typescript
async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  // Data may be UnifiedDataSet or already transformed
  if (data) {
    this.setData(data);
  }

  // Use data
  const chartData = this.transformDataForChart(this.getData());
  this.renderChart(chartData);
}
```ts

#### Transforming Data

**Use Data Adapters**:
```typescript
import { UniversalDataMapper } from '@/core/data-adapters';

const result = UniversalDataMapper.mapData(unifiedData, {
  chartType: 'bar',
  dataFormat: {
    xField: 'category',
    yField: 'value'
  }
});
```ts

#### Data Validation

**Validate data quality**:
```typescript
const validation = this.validateData(unifiedData);
if (validation.errors.length > 0) {
  console.error('Data validation errors:', validation.errors);
}
```ts

---

## Communication

### Communication Patterns

#### 1. Request/Response

**Use Case**: Direct communication with specific plugin.

```typescript
// Request data from another plugin
const data = await this.requestFromPlugin(
  'data-source-plugin-id',
  'getData',
  [{ source: 'api-endpoint' }],
  { timeout: 5000 }
);
```ts

#### 2. Broadcast/Subscribe

**Use Case**: One plugin notifies many plugins.

```typescript
// Publisher
this.broadcastToPlugins('data-refresh', {
  source: 'button-click',
  timestamp: Date.now()
}, {
  scope: 'dashboard',
  priority: 'high'
});

// Subscriber
const unsubscribe = this.subscribeToBroadcasts(
  'data-refresh',
  (payload) => {
    console.log('Data refresh requested:', payload);
    this.refreshData();
  },
  { scope: 'dashboard' }
);

// Cleanup
this.on('destroy', () => {
  unsubscribe();
});
```ts

#### 3. Typed Events

**Use Case**: Platform-wide events with type safety.

```typescript
// Emit interaction event
this.handleInteraction('click', 'button-id', {
  action: 'refresh'
});

// Listen to data update event
this.onTypedEvent('data:updated', (event) => {
  console.log('Data updated:', event.data);
  this.update(event.data);
});
```ts

---

## Configuration

### Configuration Schema

**Define in `plugin-list.ts`**:
```typescript
export const pluginList: PluginListConfig = {
  // ...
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
        description: 'Color palette',
        default: ['#409EFF', '#67C23A', '#E6A23C']
      }
    },
    required: ['title']
  }
};
```

### Accessing Configuration

```typescript
// Get current config
const config = this.getConfig();

// Set config
this.setConfig({ ...config, title: 'New Title' });

// Get default config
const defaultConfig = this.getDefaultConfig();

// Validate config
if (!this.validateConfig(config)) {
  throw new Error('Invalid configuration');
}
```ts

### Configuration Validation

**Override `validateConfig()`**:
```typescript
validateConfig(config: any): boolean {
  if (!config || typeof config !== 'object') {
    return false;
  }

  // Validate required fields
  if (!config.title || typeof config.title !== 'string') {
    return false;
  }

  // Validate types
  if (config.showLegend !== undefined && typeof config.showLegend !== 'boolean') {
    return false;
  }

  return true;
}
```

---

## Best Practices

### 1. Plugin Organization

- ✅ Keep plugin code self-contained
- ✅ Use relative imports within plugin
- ✅ Export clear default class
- ✅ Separate concerns (components, utils, types)

### 2. Error Handling

```typescript
async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  try {
    // Render logic
  } catch (error) {
    console.error(`[${this.metadata.id}] Render error:`, error);
    this.handleError(error);
    this.showError(container, 'Failed to render visualization');
  }
}
```

### 3. Resource Cleanup

```typescript
async destroy(): Promise<void> {
  // Remove event listeners
  if (this.resizeObserver) {
    this.resizeObserver.disconnect();
    this.resizeObserver = null;
  }

  // Clear timers
  if (this.updateTimer) {
    clearInterval(this.updateTimer);
    this.updateTimer = null;
  }

  // Dispose external libraries
  if (this.chart) {
    this.chart.dispose();
    this.chart = null;
  }

  // Clear DOM
  if (this.container) {
    this.container.innerHTML = '';
  }
}
```ts

### 4. Performance Optimization

- ✅ Debounce resize handlers
- ✅ Cache computed values
- ✅ Use virtual scrolling for large datasets
- ✅ Optimize re-renders
- ✅ Lazy load heavy dependencies

**Example**:
```typescript
private resizeHandler = this.debounce(() => {
  if (this.chart) {
    this.chart.resize();
  }
}, 300);
```

### 5. Type Safety

```typescript
// Define types
interface MyPluginConfig {
  title: string;
  showLegend: boolean;
  colors: string[];
}

// Use types
async render(container: HTMLElement, data: any, config?: MyPluginConfig): Promise<void> {
  const typedConfig = config as MyPluginConfig;
  // ...
}
```

### 6. Documentation

```typescript
/**
 * My Custom Plugin
 * 
 * Renders data as a custom visualization.
 * 
 * @example
 * ```typescript
 * const plugin = new MyPlugin();
 * await plugin.initialize({ title: 'My Chart' });
 * await plugin.render(container, data);
 * ```ts
 */
export default class MyPlugin extends BaseVisualizationPlugin {
  // ...
}
```

---

## Examples

### Example 1: Simple Chart Plugin

```typescript
import { BaseVisualizationPlugin } from '../../BaseVisualizationPlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

export default class SimpleChartPlugin extends BaseVisualizationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'simple-chart',
    name: 'Simple Chart',
    version: '0.1.0',
    type: 'chart' as PluginType,
    description: 'A simple chart visualization',
    author: 'Your Name',
    capabilities: ['render', 'update', 'resize'],
    category: 'visualization',
    configSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', default: 'Chart' },
        height: { type: 'number', default: 400 }
      }
    }
  };

  private chart?: HTMLCanvasElement;
  private ctx?: CanvasRenderingContext2D;

  async initialize(config?: any): Promise<void> {
    this.setConfig(config || {});
  }

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    this.container = container;
    this.setConfig({ ...this.getConfig(), ...config });

    container.innerHTML = '';
    
    const canvas = document.createElement('canvas');
    canvas.width = container.clientWidth;
    canvas.height = this.getConfig().height || 400;
    
    this.chart = canvas;
    this.ctx = canvas.getContext('2d')!;
    
    container.appendChild(canvas);
    
    if (data) {
      this.renderChart(data);
    }
  }

  private renderChart(data: any): void {
    if (!this.ctx) return;
    
    const ctx = this.ctx;
    const width = this.chart!.width;
    const height = this.chart!.height;
    
    // Clear canvas
    ctx.clearRect(0, 0, width, height);
    
    // Draw chart
    // ... chart drawing logic
  }

  async update(data: any, config?: any): Promise<void> {
    if (config) {
      this.setConfig({ ...this.getConfig(), ...config });
    }
    if (data) {
      this.renderChart(data);
    }
  }

  resize(): void {
    if (this.chart && this.container) {
      this.chart.width = this.container.clientWidth;
      this.chart.height = this.getConfig().height || 400;
      if (this.getData()) {
        this.renderChart(this.getData());
      }
    }
  }

  setTheme(theme: string | object): void {
    // Apply theme
  }

  async destroy(): Promise<void> {
    if (this.chart) {
      this.chart.remove();
      this.chart = undefined;
      this.ctx = undefined;
    }
  }
}
```ts

---

## Troubleshooting

### Common Issues

#### Plugin Not Found

**Problem**: `Plugin not found: my-plugin`

**Solutions**:
1. Check `plugin-list.ts` exists in plugin directory
2. Verify registration in `src/plugins/index.ts`
3. Ensure plugin ID matches in both files
4. Check plugin class export is correct

#### Import Errors

**Problem**: `Cannot import plugin class`

**Solutions**:
1. Check `src/index.ts` exports default class
2. Verify imports in `plugin-list.ts` use relative paths
3. Ensure all dependencies are installed
4. Check TypeScript compilation errors

#### Configuration Not Working

**Problem**: Configuration not being applied

**Solutions**:
1. Check `configSchema` is properly defined
2. Verify `validateConfig()` returns true
3. Check configuration is merged correctly in `render()`
4. Ensure default values are set

#### Rendering Issues

**Problem**: Plugin not rendering

**Solutions**:
1. Check container element is valid
2. Verify data format is correct
3. Check for JavaScript errors in console
4. Ensure `render()` is called after `initialize()`

#### Memory Leaks

**Problem**: Memory usage increasing over time

**Solutions**:
1. Ensure all event listeners are removed in `destroy()`
2. Clear intervals and timers
3. Dispose external library instances
4. Clear DOM references

---

## Advanced Topics

### Plugin Theme Contributions

Plugins can provide default values that are automatically merged with built-in themes and dashboard JSON. This allows plugins to provide sensible defaults while still allowing themes and dashboard authors to override them.

**Priority Order (highest to lowest):**
1. **Dashboard JSON Schema** - User configuration (highest priority)
2. **Built-in Theme** - Theme-specific styling (`theme.commonStyles[pluginType]`)
3. **Plugin Defaults** - Base default values (`src/config/defaults.ts`)

For detailed information, see [Styling System Architecture](../core-mechanisms/STYLING_SYSTEM.md).

#### Creating Theme Contributions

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
```ts

**Benefits**:
- ✅ Automatic discovery - no manual registration needed
- ✅ Provides sensible defaults for your plugin
- ✅ Themes can override your defaults
- ✅ Dashboard JSON can still override everything

For detailed information, see [Plugin Theme Contributions Guide](./PLUGIN_THEME_CONTRIBUTIONS.md).

### Custom Data Adapters

Create custom data adapters for specific data formats:

```typescript
import { UniversalDataMapper } from '@/core/data-adapters';

class CustomAdapter {
  static mapData(data: UnifiedDataSet, options: any) {
    // Custom mapping logic
    return mappedData;
  }
}
```ts

### Plugin Dependencies

Declare plugin dependencies:

```typescript
readonly metadata: PluginMetadata = {
  // ...
  dependencies: ['required-plugin-id']
};
```ts

### Dynamic Plugin Loading

Load plugins at runtime:

```typescript
const pluginModule = await import('./my-plugin');
const PluginClass = pluginModule.default;
const instance = new PluginClass();
```ts

### Plugin Testing

Write unit tests for plugins:

```typescript
import { describe, it, expect } from 'jest';
import MyPlugin from '../src/index';

describe('MyPlugin', () => {
  it('should initialize correctly', async () => {
    const plugin = new MyPlugin();
    await plugin.initialize({ title: 'Test' });
    expect(plugin).toBeDefined();
  });

  it('should render correctly', async () => {
    const plugin = new MyPlugin();
    const container = document.createElement('div');
    await plugin.initialize();
    await plugin.render(container, { data: [] });
    expect(container.children.length).toBeGreaterThan(0);
  });
});
```

---

## Conclusion

This manual provides comprehensive guidance for developing plugins for the DataViva platform. Follow the best practices, use the provided base classes, and leverage the platform's communication and data handling capabilities to create powerful, extensible plugins.

For more information, see:
- [Platform Architecture Documentation](./COMPREHENSIVE_ARCHITECTURE.md)
- [Existing Plugin Examples](../src/plugins/visualization/)
- [Plugin Templates](../src/plugins/templates/)

