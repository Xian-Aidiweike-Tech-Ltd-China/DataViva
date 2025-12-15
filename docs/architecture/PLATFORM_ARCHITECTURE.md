# Platform Architecture & Structure

## Overview

This document provides a comprehensive overview of the DataViva platform's
architecture, components, and how they work together to provide a flexible,
extensible, and powerful data presentation system. The platform supports
diverse presentation modalities including visual (charts, GIS, 3D models),
audio, and other innovative ways of presenting data.

## Table of Contents

1.  [Platform Architecture](#platform-architecture)
2.  [Core Components](#core-components)
3.  [Three-Layer System](#three-layer-system)
4.  [Plugin Architecture](#plugin-architecture)
5.  [Data Flow](#data-flow)
6.  [Communication System](#communication-system)
7.  [Dashboard System](#dashboard-system)
8.  [Key Features](#key-features)

- - -
## Platform Architecture

### High-Level Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        User Interface Layer                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │ Dashboard    │  │ Editor       │  │ Viewer       │          │
│  │ Viewer       │  │              │  │              │          │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘          │
└─────────┼──────────────────┼──────────────────┼──────────────────┘
          │                  │                  │
          │                  │                  │
┌─────────┼──────────────────┼──────────────────┼──────────────────┐
│         ▼                  ▼                  ▼                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              Plugin Renderer System                       │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │   │
│  │  │ Plugin       │  │ Render       │  │ Plugin       │   │   │
│  │  │ Loader       │→ │ Engine       │→ │ Registry     │   │   │
│  │  └──────────────┘  └──────────────┘  └──────────────┘   │   │
│  └──────────────────────────────────────────────────────────┘   │
│                         │                                        │
│                         ▼                                        │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                   Plugin Layer                            │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │   │
│  │  │Presentation  │  │ Data Source  │  │  Control     │   │   │
│  │  │  Plugins     │  │   Plugins    │  │  Plugins     │   │   │
│  │  │              │  │              │  │              │   │   │
│  │  │• Charts      │  │• HTTP API    │  │• Button Group│   │   │
│  │  │• GIS         │  │• Static Data │  │• Input       │   │   │
│  │  │• 3D Models   │  │• Databases   │  │• Navigation  │   │   │
│  │  │• Audio       │  │              │  │              │   │   │
│  │  │• Tables      │  │              │  │              │   │   │
│  │  │• Maps        │  │              │  │              │   │   │
│  │  │• Panels      │  │              │  │              │   │   │
│  │  └──────────────┘  └──────────────┘  └──────────────┘   │   │
│  └────────────┬───────────────┬──────────────┬──────────────┘   │
│               │               │              │                   │
└───────────────┼───────────────┼──────────────┼───────────────────┘
                │               │              │
                ▼               ▼              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Core Platform Layer                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │ Event Bus    │  │ Data         │  │ API          │          │
│  │              │  │ Transformer  │  │ Gateway      │          │
│  Logic         │  │              │  │              │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │ Plugin       │  │ Communication│  │ Hot Reload   │          │
│  │ System       │  │ System       │  │ System       │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└─────────────────────────────────────────────────────────────────┘
```
- - -
## Core Components

### 1\. Core Platform (`src/core/platform/`)

The foundational layer that orchestrates all platform services.

#### CorePlatform (`CorePlatform.ts`)

- **Purpose**: Central initialization and lifecycle management
- **Responsibilities**:
  - Initialize all core services
  - Manage platform lifecycle
  - Coordinate system-wide operations
  - Health monitoring and diagnostics

```typescript
const corePlatform = new CorePlatform({
  enableHotReload: true,
  enableMonitoring: true,
  logLevel: 'info'
});


await corePlatform.initialize();
```
- - -
### 2\. Plugin System (`src/core/plugin-system/`)

The heart of the platform's extensibility.

#### Components

**A. Plugin Registry** (`registry.ts`)

- Manages all registered plugins
- Handles plugin dependencies
- Validates plugin manifests
- Tracks plugin instances

**B. Plugin Loader** (`plugin-loader.ts`)

- Loads plugins statically (for Vite build optimization)
- Supports dynamic plugin loading
- Caches loaded plugin classes
- Provides plugin discovery

```typescript
// Static plugin loading (build-time)
import ButtonGroupPlugin from '@/plugins/presentation/button-group-plugin/src/index';


const staticPluginImports = {
  'button-group': ButtonGroupPlugin,
  'echarts': EchartsPlugin,
  // ...
};
```
**C. Plugin Communication** (`communication.ts`)

- Enables inter-plugin messaging
- Request/response pattern
- Broadcast subscriptions
- Message routing

**D. Plugin Utilities** (`plugin-utils.ts`)

- Helper methods for plugins
- Event creation utilities
- Data transformation shortcuts
- Common utilities

- - -
### 3\. Event Bus (`src/core/event-bus/`)

Global event system for platform communication.

#### Components

**A. Event Bus** (`index.ts`)

- Global event emitter
- Subscription management
- Event history tracking
- Typed event system

**B. Typed Events** (`typed-events.ts`)

- Type-safe event definitions
- Predefined event types
- Event validation
- TypeScript integration

```typescript
// Typed events provide compile-time safety
eventBus.onTyped('data:updated', (event) => {
  // event is fully typed
  console.log(event.data, event.source, event.timestamp);
});
```
- - -
### 4\. Data Transformation (`src/core/data/`)

Handles all data processing and standardization.

#### Components

**A. Data Transformer** (`transformer.ts`)

- Converts any data to UnifiedDataSet
- Validates data structure
- Applies transformations
- Handles errors

**B. Built-in Transformations** (`transformations.ts`)

- CSV, JSON, XML support
- Database query results
- API response formats
- Custom transformation rules

```typescript
const unifiedData = await DataTransformer.toUnifiedFormat(
  rawData,
  'csv',
  { dataId: 'my-data', dataName: 'My Dataset' }
);
```
- - -
### 5\. Data Adapters (`src/core/data-adapters/`)

Intelligent data mapping for presentation (visual, audio, interactive).

#### Components

**A. Universal Data Mapper** (`UniversalDataMapper.ts`)

- Handles any data structure
- Automatic pattern detection
- Intelligent field mapping
- Chart-specific formatting

**B. Pattern Detectors**

- `DataPatternDetector.ts` \- Basic pattern detection
- `EnhancedPatternDetector.ts` \- Advanced pattern analysis
- `DataStructureAnalyzer.ts` \- Deep structure analysis

**C. Mapping Strategies** (`ChartMappingStrategies.ts`)

- Chart-specific mapping rules
- Fallback strategies
- Custom mapping support

```typescript
const result = UniversalDataMapper.mapData(unifiedData, {
  chartType: 'bar',
  dataFormat: {
    xField: 'date',
    yField: 'value'
  }
});
```
- - -
### 6\. Render Engine (`src/core/render-engine/`)

Centralized rendering lifecycle management.

#### Features

**A. Lifecycle Management**

- INITIALIZING → RENDERING → RENDERED → UPDATING → DESTROYED
- State tracking for each plugin
- Error recovery mechanisms

**B. Performance Optimization**

- Resize debouncing
- Caching support
- Performance monitoring
- Memory management

**C. Error Handling**

- Automatic retry with exponential backoff
- Graceful degradation
- Error logging and reporting

```typescript
const result = await renderEngine.render(
  'echarts',
  container,
  data,
  { config, theme }
);


if (result.success) {
  console.log(`Rendered in ${result.duration}ms`);
}
```ts


---


### 7. API Gateway (`src/core/api-gateway/`)


Handles all external API interactions.


#### Components


**A. ApiGateway** (`ApiGateway.ts`)
- Request routing
- Authentication
- Rate limiting
- Response caching


**B. Support Systems**
- `AuthProvider.ts` - Authentication management
- `RateLimiter.ts` - Rate limit enforcement
- `RequestLogger.ts` - Request logging
- `ApiMonitor.ts` - API health monitoring


---


## Four-Layer System


The platform follows a **micro-kernel, plugin-first architecture** with four distinct layers:


### 1. Core Layer (Kernel)


**Location**: `src/core/`


**Components**:
- Plugin System (registration, loading, communication)
- Event Bus (global event management)
- Data Transformation (unified data protocol)
- Data Preparation Services (Manager, Pipeline, Registry)
- Render Engine (lifecycle management)
- API Gateway (external communication)
- Hot Reload System (development)


**Responsibilities**:
- Provide core services
- Manage plugin lifecycle
- Handle inter-plugin communication
- Transform and validate data
- Provide common utilities


**No direct UI rendering** - Pure service layer


---


### 2. Data Preparation Layer


**Location**: `src/plugins/data-preparation/`


**Components**:
- **Data Cleaning Plugin** - Handles missing values, outliers, duplicates, normalization
- **Data Transformation Plugin** - Type conversions, unit conversions, format conversions, expressions
- **Data Aggregation Plugin** - Time series aggregation, group by, window functions
- **Data Validation Plugin** - Schema validation, business rules, data quality metrics
- **Data Cache Plugin** - Intelligent caching strategies


**Responsibilities**:
- Clean and preprocess data
- Transform data formats and types
- Aggregate data (time series, grouping, window functions)
- Validate data against schemas and business rules
- Cache data for performance optimization
- Ensure data quality before presentation


**Communication**: Receives UnifiedDataSet from data source layer via core, processes through pipeline, returns prepared data to presentation layer via core


**Core Services** (in `src/core/data-preparation/`):
- `DataPreparationManager` - Orchestrates data preparation workflows
- `DataPreparationPipeline` - Executes preparation plugins in sequence
- `DataPreparationRegistry` - Manages preparation plugin registration and discovery
- `BaseDataPreparationPlugin` - Base class for all preparation plugins


---


### 3. Presentation Layer


**Location**: `src/plugins/presentation/` (formerly `src/plugins/visualization/`)


**Components**:
- **ECharts Plugin** - Chart visualizations
- **Table Plugin** - Data tables
- **GIS Plugin** - 3D maps and geographic visualization
- **3D Model Plugin** - 3D model rendering and interaction
- **Audio Plugin** - Audio-based data presentation (sonification, audio feedback)
- **Panel Plugin** - Container for organizing plugins
- **Input Plugin** - Form inputs and controls
- **Button Group Plugin** - Button groups and navigation


**Responsibilities**:
- Present data through various modalities (visual, audio, interactive)
- Handle user interactions
- Display data in various formats
- Provide user interface elements
- Support multi-modal data presentation


**Communication**: Consumes prepared data from data preparation layer via core, uses event bus and plugin communication for data exchange


---


### 4. Data Source Layer


**Location**: `src/plugins/data-source/`


**Components**:
- **HTTP API Plugin** - Fetch data from HTTP endpoints
- **Static Data Plugin** - Provide static/inline data


**Responsibilities**:
- Fetch data from various sources
- Transform raw data to unified format
- Handle data caching
- Manage data updates and polling


**Communication**: Provides raw data to data preparation layer via the core


---


## Plugin Architecture


### Plugin Structure


All plugins follow a consistent structure:
```
plugin-name/ ├── src/ │   ├── index.ts              # Main plugin class
(REQUIRED) │   ├── components/           # Vue components (OPTIONAL) │   │  
└── index.ts │   ├── utils/               # Utility functions (OPTIONAL) │   │ 
 └── index.ts │   ├── types/               # TypeScript types (OPTIONAL) │   │ 
 └── index.ts │   ├── schemas/             # Configuration schemas (OPTIONAL) │
  │   └── index.ts │   └── services/            # External integrations
(OPTIONAL) ├── tests/ │   └── index.test.ts ├── package.json └── README.md

```

### Base Classes

#### BasePlugin (`src/plugins/base/BasePlugin.ts`)
- Base class for all plugins
- Provides common functionality
- Implements IPlugin interface

#### BasePresentationPlugin (`src/plugins/presentation/BasePresentationPlugin.ts`)
- Extends BasePlugin
- Specialized for presentation plugins (formerly BaseVisualizationPlugin)
- Adds presentation-specific methods (visual, audio, interactive)

### Required Methods

Every plugin must implement:

```typescript
async initialize(config?: any): Promise<void>
async render(container: HTMLElement, data: any, config?: any): Promise<void>
async update(data: any, config?: any): Promise<void>
async destroy(): Promise<void>
```ts

Presentation plugins additionally need:

```typescript
resize(): void
setTheme(theme: string | object): void
```ts

### Plugin Types

- **Presentation Plugins**: Charts, GIS, 3D models, audio, tables, maps, panels, controls
- **Data Preparation Plugins**: Cleaning, transformation, aggregation, validation, caching
- **Data Source Plugins**: HTTP APIs, databases, static data
- **Utility Plugins**: Helper functions and utilities

---

## Data Flow

### Complete Data Journey
```
1.  Dashboard JSON Configuration ↓
2.  Data Source Plugin (e.g., HttpApiPlugin) ↓ (Raw Data)
3.  Data Transformer → UnifiedDataSet ↓ (Unified Format)
4.  Data Preparation Layer (Cleaning, Transformation, Aggregation, Validation, Caching) ↓ (Prepared Data)
5.  Data Adapter → Presentation-Specific Format ↓ (Transformed Data)
6.  Presentation Plugin (e.g., EChartsPlugin, AudioPlugin, Model3DPlugin) ↓
    (Presented Data - Visual, Audio, Interactive, etc.)
7.  User Interaction ↓ (Events)
8.  Event Bus → Other Plugins

```


### Example: User Clicks Button
```
1.  User clicks button in Button Group Plugin ↓
2.  handleButtonClick() called ↓
3.  broadcastToPlugins() emits event ↓
4.  Event Bus distributes to subscribers ↓
5.  Subscribed plugins receive event ↓
6.  Plugins update their state/display

```


---


## Communication System


### Three Communication Patterns


#### 1. Request/Response (Plugin to Plugin)
```typescript
const result = await this.requestFromPlugin(
  'target-plugin-id',
  'getData',
  [parameters]
);
```
#### 2\. Broadcast/Subscribe (One-to-Many)

```typescript
// Publisher
this.broadcastToPlugins('data-refresh', payload, {
  scope: 'dashboard'
});

// Subscriber
this.subscribeToBroadcasts('data-refresh', (payload) => {
  console.log('Data refresh requested');
});
```
#### 3\. Typed Events (Platform-Wide)

```typescript
// Emit typed event
this.handleInteraction('click', elementRef, data);

// Listen to typed event
this.onTypedEvent('data:updated', (event) => {
  console.log('Data updated:', event);
});
```
- - -
## Dashboard System

### Dashboard Structure

```json
{
  "$schema": "./dashboard-schema.json",
  "version": "2.0.0",
  "metadata": { /* dashboard metadata */ },
  "dataSources": { /* global data sources */ },
  "theme": { /* theme configuration */ },
  "pages": [
    {
      "id": "page-id",
      "title": "Page Title",
      "layout": { /* grid layout */ },
      "plugins": [ /* plugin instances */ ]
    }
  ]
}
```ts

### Components

**A. Dashboard Schema** (`public/dashboard-schema.json`)
- Complete JSON Schema validation
- 100+ validation rules
- IDE autocomplete support

**B. Dashboard Validator** (`tools/dashboard-validator.ts`)
- Schema validation
- Optimization suggestions
- File size analysis

**C. Plugin Renderer** (`src/components/PluginRenderer.vue`)
- Renders individual plugins
- Handles plugin lifecycle
- Manages plugin state
- Error handling

**D. Dashboard Viewer** (`src/components/DashboardViewer.vue`)
- Renders complete dashboards
- Manages pages and navigation
- Coordinates plugins
- Handles interactions

---

## Key Features

### 1. Plugin-First Architecture
- ✅ All functionality through plugins
- ✅ Third-party extensibility
- ✅ Hot-swappable plugins
- ✅ Plugin marketplace ready

### 2. Unified Data Protocol
- ✅ Any data source → UnifiedDataSet
- ✅ Automatic transformation
- ✅ Data validation
- ✅ Quality assessment

### 3. Intelligent Data Mapping
- ✅ Automatic pattern detection
- ✅ Chart-specific mapping
- ✅ Fallback mechanisms
- ✅ Custom transformations

### 4. Responsive Grid Layout
- ✅ CSS Grid positioning
- ✅ Automatic responsiveness
- ✅ Flexible layouts
- ✅ Dynamic sizing

### 5. Event-Driven Communication
- ✅ Typed event system
- ✅ Inter-plugin messaging
- ✅ Broadcast/Subscribe
- ✅ Request/Response

### 6. Comprehensive Theming
- ✅ Token-based system
- ✅ Global theme support
- ✅ Per-plugin customization
- ✅ Dark/Light modes

### 7. Performance Optimization
- ✅ Render engine caching
- ✅ Debounced resizing
- ✅ Lazy loading support
- ✅ Memory management

### 8. Developer Experience
- ✅ TypeScript throughout
- ✅ Complete IDE support
- ✅ Plugin templates
- ✅ Validation tools

---

## Technology Stack

### Frontend
- **Framework**: Vue 3 (Composition API)
- **Build Tool**: Vite
- **UI Library**: Naive UI
- **Charts**: ECharts 5
- **3D**: CesiumJS (for GIS)
- **State**: Pinia

### Backend
- **Runtime**: Node.js + Express
- **Validation**: AJV (JSON Schema)
- **Security**: Helmet, CORS
- **Rate Limiting**: express-rate-limit

### Development Tools
- **TypeScript**: Full type safety
- **Testing**: Jest + Vue Test Utils
- **Linting**: ESLint
- **Validation**: Custom validators

---

## File Structure
```
project-root/ ├── src/ │   ├── core/                    # Core platform
services │   │   ├── api-gateway/         # API management │   │   ├── data/   
            \# Data transformation │   │   ├── data-adapters/       # Data
mapping │   │   ├── data-sources/        # Data source management │   │   ├──
event-bus/           # Event system │   │   ├── hot-reload/          #
Development hot reload │   │   ├── platform/            # Core platform │   │  
├── plugin-system/       # Plugin management │   │   ├── render-engine/       #
System │   │   └── schemas/             # Data schemas │   ├── plugins/        
        \# All plugins │   │   ├── base/                # Base plugin classes │ 
 │   ├── data-source/         # Data source plugins │   │   ├── templates/     
     \# Plugin templates │   │   └── presentation/        # Presentation plugins
(visual, audio, interactive) │   ├── components/              # Vue components
│   ├── config/                  # Configuration │   ├── stores/               
  \# Pinia stores │   ├── types/                   # TypeScript types │   └──
utils/                   # Utilities ├── server/                      # Backend
server ├── tools/                       # Development tools ├── docs/          
             \# Documentation └── public/                      # Static assets

```

---

## Integration Points

### For Third-P Different Developers

1. **Create Presentation Plugins**: Use templates in `src/plugins/templates/` to create visual, audio, or other presentation plugins
2. **Register Plugins**: Plugins are auto-discovered via `plugin-list.ts` files and registered in `src/plugins/index.ts`
3. **Extend Themes**: Add to theme system
4. **Custom Data Sources**: Implement data source plugin
5. **Build Dashboards**: Use JSON configuration with diverse presentation plugins

### For Platform Developers

1. **Extend Core**: Modify `src/core/` components
2. **Add Features**: Implement in core services
3. **Plugin System**: Extend plugin architecture
4. **Performance**: Optimize render engine
5. **Testing**: Add comprehensive tests

---

## Architecture Principles

The platform adheres to four core principles:

### 1. Loose Coupling
- Plugins communicate via events, not direct dependencies
- Well-defined interfaces
- Modular components
- Easy to swap implementations

### 2. High Cohesion
- Each component has single responsibility
- Related functionality grouped together
- Clear boundaries
- Focused implementations

### 3. Centralized Service Management
- Core services manage all operations
- Centralized configuration
- Service discovery
- Lifecycle management

### 4. Unified Data Protocol
- All data conforms to UnifiedDataSet
- Automatic transformations
- Consistent validation
- Type safety throughout

---

## Conclusion

The platform provides a **robust, extensible, and performant** foundation for building data presentation applications. The three-layer architecture (Core → Presentation → Data Source) ensures separation of concerns while the plugin system enables unlimited extensibility.

The platform goes beyond traditional data visualization to support diverse presentation modalities:
- **Visual presentations**: Charts, tables, GIS, 3D models
- **Audio presentations**: Sonification, audio feedback, spoken data
- **Interactive presentations**: Multi-modal experiences combining visual, audio, and interactive elements
- **Future modalities**: Extensible architecture supports new presentation methods as they emerge

Third-party developers can easily create custom presentation plugins using provided templates, while the platform handles all the complex orchestration, data transformation, and lifecycle management automatically.

```

