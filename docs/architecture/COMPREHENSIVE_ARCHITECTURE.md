# Comprehensive Platform Architecture Documentation

## Table of Contents

1. [Platform Overview](#platform-overview)
2. [Architecture Principles](#architecture-principles)
3. [Three-Layer Architecture](#three-layer-architecture)
4. [Core Components](#core-components)
5. [Plugin System](#plugin-system)
6. [Data Flow Architecture](#data-flow-architecture)
7. [Communication System](#communication-system)
8. [Technology Stack](#technology-stack)
9. [Platform Functions](#platform-functions)
10. [Development Workflow](#development-workflow)

---

## Platform Overview

### What is This Platform?

This is a **micro-kernel, plugin-first data presentation platform (DataViva)** designed for building flexible, extensible dashboard applications. The platform provides a robust foundation for creating data presentation dashboards through a modular plugin architecture. While it supports traditional data visualization (charts, tables, maps), it extends beyond visualization to encompass diverse data presentation methods including GIS, 3D models, audio, and other innovative ways of presenting data.

### Key Characteristics

- **Micro-Kernel Architecture**: Minimal core with all functionality provided through plugins
- **Plugin-First Design**: Everything is a plugin - presentation, data sources, utilities
- **Four-Layer Separation**: Clear separation between Core, Presentation, Data Preparation, and Data Source layers
- **Event-Driven Communication**: Plugins communicate via events, not direct dependencies
- **Unified Data Protocol**: All data flows through a standardized format
- **Type-Safe**: Full TypeScript support throughout
- **Extensible**: Third-party developers can create plugins without modifying core code
- **Multi-Modal Presentation**: Supports various presentation forms including visual (charts, GIS, 3D models), audio, and other innovative data presentation methods

### Platform Goals

1. **Extensibility**: Easy to add new presentation methods (visual, audio, interactive) and data sources
2. **Modularity**: Plugins are independent and reusable
3. **Performance**: Optimized rendering and data processing
4. **Developer Experience**: Excellent tooling and documentation
5. **Maintainability**: Clear architecture and separation of concerns
6. **Versatility**: Support for diverse data presentation modalities beyond traditional visualization

---

## Architecture Principles

The platform follows four core architectural principles:

### 1. Loose Coupling

- **Plugins communicate via events**, not direct dependencies
- **Well-defined interfaces** between components
- **Modular components** that can be swapped independently
- **No circular dependencies** between plugins

### 2. High Cohesion

- **Each component has a single responsibility**
- **Related functionality is grouped together**
- **Clear boundaries** between components
- **Focused implementations** that do one thing well

### 3. Centralized Service Management

- **Core services manage all operations**
- **Centralized configuration** and state management
- **Service discovery** and lifecycle management
- **Consistent APIs** across the platform

### 4. Unified Data Protocol

- **All data conforms to UnifiedDataSet format**
- **Automatic transformations** from any source format
- **Consistent validation** and quality checking
- **Type safety** throughout the data pipeline

---

## Four-Layer Architecture

The platform follows a strict four-layer architecture:

```ts
┌─────────────────────────────────────────────────────────┐
│              Presentation Layer (Plugins)                │
│  Presentation Plugins: Charts, GIS, 3D Models, Audio,   │
│  Tables, Maps, and other data presentation methods     │
└──────────────────────┬──────────────────────────────────┘
                        │
                        │ [Data Flow: Prepared UnifiedDataSet]
                        │ [Event Flow: interaction:*, plugin:*]
                        │ [Service Call: RenderEngine.render/update]
                        ▼
┌─────────────────────────────────────────────────────────┐
│         Data Preparation Layer (Plugins)                │
│  Cleaning | Transformation | Aggregation |             │
│  Validation | Caching                                   │
└──────────────────────┬──────────────────────────────────┘
                        │
                        │ [Data Flow: UnifiedDataSet]
                        │ [Pipeline Flow: Sequential Processing]
                        │ [Service Call: DataPreparationManager.prepareData]
                        ▼
┌─────────────────────────────────────────────────────────┐
│                  Core Layer (Kernel)                    │
│  Plugin System | Event Bus | Data Transformation        │
│  Render Engine | API Gateway | Communication            │
│  Data Preparation Services (Manager, Pipeline)          │
└──────────────────────┬──────────────────────────────────┘
                        │
                        │ [Data Flow: UnifiedDataSet]
                        │ [Event Flow: data:updated, plugin:*]
                        │ [Service Call: DataSourceManager.fetchData]
                        ▼
┌─────────────────────────────────────────────────────────┐
│              Data Source Layer (Plugins)                │
│  HTTP API | Static Data | Databases | Files             │
└─────────────────────────────────────────────────────────┘
```

> **📖 For detailed flow relationships** (data flow, event flow, control flow, pipeline flow, communication flow, lifecycle flow, error flow, and cache flow), see [Four-Layer Architecture with Complete Flows](./FOUR_LAYER_ARCHITECTURE_WITH_FLOWS.md).

### Layer 1: Core Layer (Kernel)

**Location**: `src/core/`

**Purpose**: Provides foundational services that all plugins depend on.

**Components**:

1. **Plugin System** (`plugin-system/`)
   - Plugin registry and discovery
   - Plugin loader (static and dynamic)
   - Plugin communication system
   - Lifecycle management

2. **Event Bus** (`event-bus/`)
   - Global event emitter
   - Typed event system
   - Event history and tracking
   - Cross-plugin communication

3. **Data Transformation** (`data/`)
   - UnifiedDataSet format
   - Data transformer
   - Built-in transformations
   - Data validation

4. **Data Adapters** (`data-adapters/`)
   - Universal data mapper
   - Pattern detection
   - Chart-specific mapping
   - Data structure analysis

5. **Data Preparation Services** (`data-preparation/`)
   - DataPreparationManager - High-level data preparation orchestration
   - DataPreparationPipeline - Pipeline execution engine
   - DataPreparationRegistry - Plugin registry and discovery
   - BaseDataPreparationPlugin - Base class for preparation plugins

6. **Render Engine** (`render-engine/`)
   - Lifecycle management
   - Performance optimization
   - Error handling and retry
   - State tracking

7. **API Gateway** (`api-gateway/`)
   - Request routing
   - Authentication
   - Rate limiting
   - Response caching

8. **Core Platform** (`platform/`)
   - System initialization
   - Service orchestration
   - Health monitoring
   - Shutdown management

**Key Rules**:
- ❌ **NO UI rendering** - Pure service layer
- ✅ **Only provides services** - No direct UI manipulation
- ✅ **Plugin-agnostic** - Core doesn't know about specific plugins

### Layer 2: Data Preparation Layer (Data Preparation Plugins)

**Location**: `src/plugins/data-preparation/`

**Purpose**: Preprocess, clean, transform, aggregate, validate, and cache data before it reaches presentation plugins.

**Components**:

1. **Data Cleaning Plugin** - Handles missing values, outliers, duplicates, normalization
2. **Data Transformation Plugin** - Type conversions, unit conversions, format conversions, expressions
3. **Data Aggregation Plugin** - Time series aggregation, group by, window functions
4. **Data Validation Plugin** - Schema validation, business rules, data quality metrics
5. **Data Cache Plugin** - Intelligent caching strategies

**Responsibilities**:
- Clean and preprocess data
- Transform data formats and types
- Aggregate data (time series, grouping, window functions)
- Validate data against schemas and business rules
- Cache data for performance optimization
- Ensure data quality before presentation

**Communication**:
- Receives UnifiedDataSet from data source layer via core
- Processes data through pipeline
- Returns prepared UnifiedDataSet to presentation layer via core
- Can be configured per data source or globally

**Core Services** (in `src/core/data-preparation/`):
- `DataPreparationManager` - Orchestrates data preparation workflows
- `DataPreparationPipeline` - Executes preparation plugins in sequence
- `DataPreparationRegistry` - Manages preparation plugin registration and discovery
- `BaseDataPreparationPlugin` - Base class for all preparation plugins

### Layer 3: Presentation Layer (Presentation Plugins)

**Location**: `src/plugins/presentation/` (formerly `src/plugins/visualization/`)

**Purpose**: Present data through various modalities including visual, audio, and interactive forms.

**Components**:

1. **ECharts Plugin** - Chart visualizations (bar, line, pie, etc.)
2. **Table Plugin** - Data tables with sorting/filtering
3. **GIS Plugin** - 3D maps and geographic visualization (Cesium)
4. **3D Model Plugin** - 3D model rendering and interaction
5. **Audio Plugin** - Audio-based data presentation (sonification, audio feedback)
6. **Panel Plugin** - Container for organizing plugins
7. **Card Plugin** - KPI cards and metrics display
8. **Button Group Plugin** - Button groups and navigation
9. **Input Plugin** - Form inputs and controls
10. **Navigation Plugin** - Navigation components
11. **Modal Plugin** - Modal dialogs and overlays

**Responsibilities**:
- Present data through various modalities (visual, audio, interactive)
- Handle user interactions
- Display data in various formats
- Provide user interface elements
- Support multi-modal data presentation (not limited to visual)

**Communication**:
- Consumes prepared data from data preparation layer via core
- Emits interaction events via event bus
- Communicates with other plugins via plugin communication
- Can coordinate with other presentation plugins for multi-modal experiences

### Layer 4: Data Source Layer

**Location**: `src/plugins/data-source/`

**Purpose**: Fetch and provide data from various sources.

**Components**:

1. **HTTP API Plugin** - Fetch data from REST APIs
2. **Static Data Plugin** - Provide inline/static data

**Responsibilities**:
- Fetch data from various sources
- Transform raw data to UnifiedDataSet format
- Handle data caching
- Manage data updates and polling
- Emit data update events

**Communication**:
- Provides raw data to data preparation layer via core
- Emits `data:updated` events when data changes
- Can be polled for real-time updates

---

## Core Components

### 1. Plugin System (`src/core/plugin-system/`)

The plugin system is the heart of the platform's extensibility.

#### Plugin Registry (`registry.ts`)

**Purpose**: Manages all registered plugins.

**Features**:
- Plugin registration and validation
- Dependency management
- Plugin instance tracking
- Manifest validation

**Key Methods**:
```typescript
register(manifest, factory): Promise<boolean>
unregister(pluginId): Promise<boolean>
getPlugin(pluginId): IPlugin | null
getAllPlugins(): IPlugin[]
```ts

#### Plugin Loader (`plugin-loader.ts`)

**Purpose**: Loads plugins statically or dynamically.

**Features**:
- Static plugin loading (build-time optimization)
- Dynamic plugin loading (runtime extensibility)
- Plugin caching
- Auto-discovery from plugin lists

**Static Loading**:
```typescript
// Plugins are imported at build time
import { pluginClasses } from '@/plugins/index';
const PluginClass = pluginClasses['echarts'];
const instance = new PluginClass();
```ts

#### Plugin Communication (`communication.ts`)

**Purpose**: Enables inter-plugin messaging.

**Features**:
- Request/response pattern
- Broadcast/subscribe
- Message routing
- Timeout handling

**Usage**:
```typescript
// Request from another plugin
const result = await request(targetPluginId, 'getData', [params]);

// Broadcast to all plugins
broadcast('data-refresh', payload, { scope: 'dashboard' });

// Subscribe to broadcasts
subscribe('data-refresh', (payload) => { ... });
```ts

### 2. Event Bus (`src/core/event-bus/`)

Global event system for platform-wide communication.

#### Event Bus (`index.ts`)

**Features**:
- Global event emitter
- Subscription management
- Event history tracking
- Typed event support

**Usage**:
```typescript
// Emit event
eventBus.emit('plugin:loaded', { pluginId: 'echarts' });

// Listen to event
eventBus.on('plugin:loaded', (data) => { ... });

// Remove listener
eventBus.off('plugin:loaded', handler);
```ts

#### Typed Events (`typed-events.ts`)

**Features**:
- Type-safe event definitions
- Predefined event types
- Event validation
- TypeScript integration

**Event Types**:
- `data:updated` - Data has been updated
- `plugin:loaded` - Plugin has been loaded
- `plugin:error` - Plugin error occurred
- `interaction:click` - User interaction
- `resize` - Container resize

### 3. Data Transformation (`src/core/data/`)

Handles all data processing and standardization.

#### Data Transformer (`transformer.ts`)

**Purpose**: Converts any data format to UnifiedDataSet.

**Features**:
- Format detection
- Automatic transformation
- Data validation
- Error handling

**Supported Formats**:
- JSON
- CSV
- XML
- Database query results
- API responses

**Usage**:
```typescript
const unifiedData = await DataTransformer.toUnifiedFormat(
  rawData,
  'json',
  { dataId: 'my-data', dataName: 'My Dataset' }
);
```ts

#### UnifiedDataSet Format

**Structure**:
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

### 4. Data Adapters

**Core Layer** (`src/core/data-adapters/`):
- `IDataAdapter` - Data adapter interface
- `BaseDataAdapter` - Base adapter class with common utilities

**Plugin-Specific Adapters** (e.g., `src/plugins/presentation/echarts-plugin/src/adapters/`):
- `EChartsAdapter` - ECharts data adapter
- `UniversalDataMapper` - Universal data mapper
- `DataPatternDetector` - Data pattern detector
- `ChartMappingStrategies` - Chart mapping strategies
- `EChartsAdapterRegistry` - ECharts adapter registry

> **Note**: ECharts-specific data adapters have been moved from the core layer to the ECharts plugin for better plugin encapsulation and architecture compliance. Each plugin should implement its own adapters to handle format conversion for specific visualization libraries.

#### Universal Data Mapper (`UniversalDataMapper.ts`)

**Location**: `src/plugins/presentation/echarts-plugin/src/adapters/UniversalDataMapper.ts`

**Purpose**: Maps UnifiedDataSet to ECharts-specific formats.

**Features**:
- Automatic pattern detection
- Intelligent field mapping
- Chart-specific formatting
- Fallback strategies

**Usage**:
```typescript
import { UniversalDataMapper } from '@/plugins/presentation/echarts-plugin/src/adapters';

const result = UniversalDataMapper.mapData(unifiedData, {
  chartType: 'bar',
  dataFormat: {
    xField: 'date',
    yField: 'value'
  }
});
```

#### Pattern Detection

**Patterns Detected**:
- Paired arrays (e.g., `{ x: [...], y: [...] }`)
- Array of objects (e.g., `[{ x: 1, y: 2 }, ...]`)
- Key-value pairs
- Time series data
- Hierarchical data

### 5. Render Engine (`src/core/render-engine/`)

Centralized rendering lifecycle management.

#### Features

**Lifecycle States**:
- `INITIALIZING` → `RENDERING` → `RENDERED` → `UPDATING` → `DESTROYED`

**Performance Optimizations**:
- Resize debouncing
- Caching support
- Performance monitoring
- Memory management

**Error Handling**:
- Automatic retry with exponential backoff
- Graceful degradation
- Error logging and reporting

**Usage**:
```typescript
const result = await renderEngine.render(
  'echarts',
  container,
  data,
  { config, theme }
);
```ts

### 6. API Gateway (`src/core/api-gateway/`)

Handles all external API interactions.

#### Components

**ApiGateway** (`ApiGateway.ts`):
- Request routing
- Authentication
- Rate limiting
- Response caching

**Support Systems**:
- `AuthProvider.ts` - Authentication management
- `RateLimiter.ts` - Rate limit enforcement
- `RequestLogger.ts` - Request logging
- `ApiMonitor.ts` - API health monitoring

### 7. Core Platform (`src/core/platform/CorePlatform.ts`)

Central initialization and lifecycle management.

#### Responsibilities

- Initialize all core services
- Manage platform lifecycle
- Coordinate system-wide operations
- Health monitoring and diagnostics

**Initialization Sequence**:
1. Data transformation system
2. Plugin communication system
3. Plugin system
4. State management
5. Global event handlers
6. Monitoring (if enabled)
7. Hot reload (if enabled)

---

## Plugin System

### Plugin Architecture

All plugins follow a consistent structure and extend base classes.

### Base Classes

#### BasePlugin (`src/plugins/base/BasePlugin.ts`)

**Base class for all plugins**.

**Features**:
- Lifecycle management
- Data handling
- Event communication
- Utility methods

**Required Methods**:
```typescript
abstract initialize(context?, config?): Promise<void>
abstract render(container, data, config?): Promise<void>
abstract update(data, config?): Promise<void>
abstract destroy(): Promise<void>
```ts

**Helper Methods**:
- `transformData()` - Transform raw data to unified format
- `validateData()` - Validate data quality
- `requestFromPlugin()` - Request from another plugin
- `broadcastToPlugins()` - Broadcast to all plugins
- `subscribeToBroadcasts()` - Subscribe to broadcasts
- `handleInteraction()` - Emit interaction events
- `handleError()` - Error handling

#### BasePresentationPlugin (`src/plugins/presentation/BasePresentationPlugin.ts`)

**Extends BasePlugin for presentation plugins** (formerly BaseVisualizationPlugin).

**Additional Methods**:
```typescript
abstract resize(): void
abstract setTheme(theme: string | object): void
```ts

### Plugin Registration

#### Plugin List File (`plugin-list.ts`)

**Required file** for plugin registration.

**Structure**:
```typescript
export const pluginList: PluginListConfig = {
  id: 'my-plugin',
  name: 'My Plugin',
  category: 'presentation',
  type: 'chart',
  description: 'Description',
  capabilities: ['render', 'update', 'resize'],
  configSchema: { ... }
};

export const pluginClass = MyPluginClass;
```ts

#### Plugin Index (`src/plugins/index.ts`)

**Central registry** for all plugins.

**Registration**:
```typescript
import myPluginList from './presentation/my-plugin/plugin-list';

export const pluginLists = [
  // ... existing plugins
  myPluginList.pluginList,
];

export const pluginClasses = {
  // ... existing plugins
  'my-plugin': myPluginList.pluginClass,
};
```ts

### Plugin Lifecycle

1. **Registration**: Plugin is discovered and registered
2. **Initialization**: `initialize()` is called with context and config
3. **Rendering**: `render()` is called with container and data
4. **Updates**: `update()` is called when data or config changes
5. **Destruction**: `destroy()` is called for cleanup

---

## Data Flow Architecture

### Complete Data Journey

```
1. Dashboard JSON Configuration
   ↓
2. Data Source Plugin (e.g., HttpApiPlugin)
   ↓ (Raw Data)
3. Data Transformer → UnifiedDataSet
   ↓ (Unified Format)
4. Data Preparation Layer (Cleaning, Transformation, Aggregation, Validation, Caching)
   ↓ (Prepared Data)
5. Data Adapter → Chart-Specific Format
   ↓ (Transformed Data)
6. Presentation Plugin (e.g., EChartsPlugin, AudioPlugin, Model3DPlugin)
   ↓ (Rendered UI)
7. User Interaction
   ↓ (Events)
8. Event Bus → Other Plugins
```

### Data Flow Example

**Scenario**: Displaying a bar chart from HTTP API data

1. **Dashboard Configuration**:
```json
{
  "plugins": [{
    "id": "chart-1",
    "pluginId": "echarts",
    "dataSource": {
      "pluginId": "http-api-plugin",
      "config": { "url": "/api/data" }
    }
  }]
}
```ts

2. **Data Source Plugin** fetches data:
```typescript
// HttpApiPlugin fetches from /api/data
const rawData = await fetch('/api/data');
```ts

3. **Data Transformer** converts to UnifiedDataSet:
```typescript
const unifiedData = await DataTransformer.toUnifiedFormat(
  rawData,
  'json',
  { dataId: 'chart-1-data' }
);
```ts

4. **Data Adapter** maps to presentation-specific format:
```typescript
// ECharts plugin uses its own adapter
import { UniversalDataMapper } from '@/plugins/presentation/echarts-plugin/src/adapters';

const presentationData = UniversalDataMapper.mapData(unifiedData, {
  chartType: 'bar', // ECharts chart type
  dataFormat: { xField: 'category', yField: 'value' }
});
```

> **Note**: Each visualization plugin (e.g., ECharts, 3D Model, GIS) should implement its own data adapters to handle format conversion for specific visualization libraries.ts

5. **Presentation Plugin** presents the data:
```typescript
await echartsPlugin.render(container, presentationData, config);
// or for audio presentation:
await audioPlugin.present(audioData, config);
// or for 3D model presentation:
await model3dPlugin.render(container, modelData, config);
```ts

---

## Communication System

### Three Communication Patterns

#### 1. Request/Response (Plugin to Plugin)

**Use Case**: Direct communication between specific plugins.

```typescript
// Request from another plugin
const result = await this.requestFromPlugin(
  'target-plugin-id',
  'getData',
  [parameters],
  { timeout: 5000 }
);
```ts

#### 2. Broadcast/Subscribe (One-to-Many)

**Use Case**: One plugin notifies many plugins.

```typescript
// Publisher
this.broadcastToPlugins('data-refresh', payload, {
  scope: 'dashboard',
  priority: 'high'
});

// Subscriber
const unsubscribe = this.subscribeToBroadcasts(
  'data-refresh',
  (payload) => { ... }
);
```ts

#### 3. Typed Events (Platform-Wide)

**Use Case**: Platform-wide events with type safety.

```typescript
// Emit typed event
this.handleInteraction('click', elementId, data);

// Listen to typed event
this.onTypedEvent('data:updated', (event) => {
  console.log('Data updated:', event);
});
```ts

---

## Technology Stack

### Frontend Technologies

#### Core Framework
- **Vue 3** (v3.3.0) - Progressive JavaScript framework
  - Composition API
  - Reactivity system
  - Component-based architecture

#### Build Tools
- **Vite** (v4.4.0) - Next-generation frontend build tool
  - Fast HMR (Hot Module Replacement)
  - Optimized production builds
  - Code splitting

#### UI Libraries
- **Naive UI** (v2.34.0) - Vue 3 component library
  - Comprehensive component set
  - TypeScript support
  - Theme customization

#### Visualization Libraries
- **ECharts** (v5.4.0) - Apache ECharts for charts
  - Rich chart types
  - Interactive features
  - Canvas/SVG rendering

- **Cesium** (v1.107.0) - 3D globe and maps
  - 3D terrain rendering
  - Geographic visualization
  - Entity management

- **Three.js** (v0.155.0) - 3D graphics library
  - WebGL rendering
  - 3D models and animations
  - Scene management

- **D3.js** (v7.8.0) - Data visualization library
  - Data manipulation
  - Custom visualizations
  - SVG rendering

#### State Management
- **Pinia** (v2.1.0) - Vue state management
  - TypeScript support
  - DevTools integration
  - Plugin system

#### Utilities
- **Axios** (v1.5.0) - HTTP client
- **date-fns** (v4.1.0) - Date utility library
- **uuid** (v9.0.0) - UUID generation
- **coordtransform** (v2.1.2) - Coordinate transformation
- **lru-cache** (v10.0.0) - LRU cache implementation

### Backend Technologies

#### Runtime
- **Node.js** - JavaScript runtime
- **Express** (v4.18.2) - Web framework

#### Security
- **Helmet** (v7.0.0) - Security headers
- **CORS** (v2.8.5) - Cross-origin resource sharing
- **bcryptjs** (v2.4.3) - Password hashing
- **jsonwebtoken** (v9.0.2) - JWT authentication

#### Rate Limiting
- **express-rate-limit** (v8.1.0) - Rate limiting middleware

#### Compression
- **compression** (v1.7.4) - Response compression

### Development Tools

#### Language
- **TypeScript** (v5.0.0) - Typed JavaScript
  - Full type safety
  - IDE support
  - Compile-time error checking

#### Testing
- **Jest** (v30.2.0) - JavaScript testing framework
- **Vue Test Utils** (v2.4.6) - Vue component testing
- **Testing Library** (v8.1.0) - Testing utilities
- **Vitest** (v3.2.4) - Fast unit test framework

#### Build Tools
- **Babel** (v7.28.4) - JavaScript compiler
- **Sass** (v1.93.2) - CSS preprocessor
- **tsx** (v4.20.6) - TypeScript execution

#### Validation
- **AJV** (v8.17.1) - JSON Schema validator
- **ajv-formats** (v2.1.1) - Additional format validators

#### Development Utilities
- **nodemon** (v3.0.1) - Auto-restart server
- **concurrently** (v8.0.1) - Run multiple commands
- **cross-env** (v10.1.0) - Cross-platform environment variables

---

## Platform Functions

### Core Functions

#### 1. Dashboard Management

- **Dashboard Loading**: Load dashboards from JSON configuration
- **Dashboard Validation**: Validate dashboard schema and structure
- **Dashboard Rendering**: Render complete dashboards with multiple pages
- **Dashboard Navigation**: Navigate between dashboard pages
- **Dashboard Export**: Export dashboard configurations

#### 2. Plugin Management

- **Plugin Discovery**: Auto-discover plugins from plugin lists
- **Plugin Registration**: Register plugins with validation
- **Plugin Loading**: Load plugins statically or dynamically
- **Plugin Lifecycle**: Manage plugin initialization, rendering, updates, destruction
- **Plugin Communication**: Enable inter-plugin messaging
- **Plugin Validation**: Validate plugin manifests and configurations

#### 3. Data Management

- **Data Fetching**: Fetch data from various sources (HTTP, static, databases)
- **Data Transformation**: Convert any format to UnifiedDataSet
- **Data Validation**: Validate data quality and structure
- **Data Mapping**: Map UnifiedDataSet to presentation-specific formats
- **Data Caching**: Cache data for performance
- **Data Polling**: Poll data sources for real-time updates

#### 4. Rendering

- **Plugin Rendering**: Render plugins in containers
- **Lifecycle Management**: Manage rendering lifecycle states
- **Performance Optimization**: Optimize rendering performance
- **Error Handling**: Handle rendering errors gracefully
- **Resize Handling**: Handle container resize events
- **Theme Support**: Apply themes to presentations

#### 5. Communication

- **Event Bus**: Global event system for platform-wide communication
- **Plugin Communication**: Inter-plugin request/response and broadcast
- **Typed Events**: Type-safe event system
- **Event History**: Track event history for debugging

#### 6. API Management

- **API Gateway**: Route and manage API requests
- **Authentication**: Handle API authentication
- **Rate Limiting**: Limit API request rates
- **Caching**: Cache API responses
- **Monitoring**: Monitor API health and performance

#### 7. Development Tools

- **Hot Reload**: Hot module replacement for development
- **Plugin Validator**: Validate plugin structure and configuration
- **Dashboard Validator**: Validate dashboard JSON configuration
- **Plugin Creator**: Create new plugins from templates
- **Type Checking**: TypeScript type checking

---

## Development Workflow

### Getting Started

1. **Install Dependencies**:
```bash
yarn install
```ts

2. **Start Development Server**:
```bash
yarn dev:all  # Starts both frontend and backend
```ts

3. **Access Dashboard**:
```
http://localhost:3002
```

### Creating a New Plugin

1. **Use Plugin Template**:
```bash
yarn create-plugin
```ts

2. **Or Create Manually**:
   - Create plugin directory in `src/plugins/presentation/`
   - Create `plugin-list.ts` file
   - Implement plugin class extending `BasePresentationPlugin`
   - Register in `src/plugins/index.ts`

3. **Test Plugin**:
   - Add plugin to dashboard JSON
   - Load dashboard in browser
   - Verify plugin renders correctly

### Building for Production

1. **Validate**:
```bash
yarn validate-plugins
yarn validate-dashboard
```ts

2. **Build**:
```bash
yarn build
```ts

3. **Preview**:
```bash
yarn preview
```ts

### Testing

1. **Run Tests**:
```bash
yarn test
```ts

2. **Watch Mode**:
```bash
yarn test:watch
```ts

3. **Coverage**:
```bash
yarn test:coverage
```

---

## Conclusion

This platform provides a **robust, extensible, and performant** foundation for building data presentation applications. The four-layer architecture (Presentation → Data Preparation → Core → Data Source) ensures clear separation of concerns, while the plugin system enables unlimited extensibility without modifying core code.

The platform goes beyond traditional data visualization to support diverse presentation modalities including:
- **Visual presentations**: Charts, tables, GIS, 3D models
- **Audio presentations**: Sonification, audio feedback, spoken data
- **Interactive presentations**: Multi-modal experiences combining visual, audio, and interactive elements
- **Future modalities**: Extensible architecture supports new presentation methods as they emerge

Third-party developers can easily create custom presentation plugins using provided templates and tools, while the platform handles all the complex orchestration, data transformation, and lifecycle management automatically.

---

## Additional Resources

- [Plugin Development Manual](./PLUGIN_DEVELOPMENT_MANUAL.md)
- [Platform Architecture](./PLATFORM_ARCHITECTURE.md)
- [Data Flow Architecture](./DATA_FLOW_ARCHITECTURE.md)
- [Four-Layer Architecture with Complete Flows](./FOUR_LAYER_ARCHITECTURE_WITH_FLOWS.md) - **Complete flow relationships including data flow, event flow, control flow, service calls, plugin registration, and lifecycle management**
- [API Gateway Documentation](./API_GATEWAY.md)
- [Dashboard Schema](./../public/dashboard-schema.json)

