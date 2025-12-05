# DataViva MVP/v0.1.0 Implementation Plan (Revised)

## 10-Hour Implementation - GIS Plugin Last

---

## Revised Time Allocation

| Component | Time | Priority | Order |
|-----------|------|----------|-------|
| Core Platform (Minimal) + Layout System | 3h | Critical | 1st |
| ECharts Plugin (Basic) | 1.5h | High | 2nd |
| Table Plugin (Basic) | 1h | High | 3rd |
| HTTP Data Source Plugin | 0.5h | High | 4th |
| Dashboard Viewer (Simple) | 1h | Critical | 5th |
| GIS Plugin (Enhanced) + ILS Scene | 4h | Critical | 6th (Last) |
| **Total** | **10h** | | |

---

## Implementation Order

### Phase 1: Core Foundation + Layout System (3 hours) - First

**Goal:** Build the minimal core platform with layout management

**Tasks:**

1. **Event Bus (30 min)**
   - Basic event emitter
   - emit(), on(), off() methods
   - Skip typed events for MVP

2. **Plugin Registry (30 min)**
   - Simple plugin registration
   - Plugin lookup by ID
   - Skip dependency management

3. **Data Transformer (30 min)**
   - JSON → UnifiedDataSet conversion
   - Support: { data: [...] } → UnifiedDataSet
   - Basic field detection

4. **Base Plugin Classes (30 min)**
   - Verify BasePlugin exists
   - Verify BasePresentationPlugin exists
   - Verify BaseDataSourcePlugin exists

5. **Layout System (1 hour)** - Core Feature
   - Grid layout manager
   - Flex layout manager
   - Absolute positioning manager
   - Layout configuration interface
   - Responsive layout handling
   - Layout utilities and helpers

**Layout System Structure:**
```
src/core/layout/
├── index.ts                    # Main layout manager export
├── LayoutManager.ts            # Core layout management class
├── managers/
│   ├── GridLayoutManager.ts    # Grid layout implementation
│   ├── FlexLayoutManager.ts    # Flex layout implementation
│   └── AbsoluteLayoutManager.ts # Absolute positioning implementation
├── utils/
│   ├── layout-calculator.ts   # Layout calculations
│   ├── responsive-handler.ts  # Responsive breakpoints
│   └── position-converter.ts  # Position format conversion
└── types/
    └── layout-types.ts         # Layout configuration types
```

**Layout Manager Interface:**
```typescript
// src/core/layout/LayoutManager.ts
export class LayoutManager {
  /**
   * Apply grid layout to container
   */
  applyGridLayout(
    container: HTMLElement,
    config: GridLayoutConfig
  ): void;

  /**
   * Apply flex layout to container
   */
  applyFlexLayout(
    container: HTMLElement,
    config: FlexLayoutConfig
  ): void;

  /**
   * Apply absolute positioning to container
   */
  applyAbsoluteLayout(
    container: HTMLElement,
    config: AbsoluteLayoutConfig
  ): void;

  /**
   * Calculate responsive layout adjustments
   */
  calculateResponsiveLayout(
    container: HTMLElement,
    breakpoint: string
  ): LayoutAdjustment;

  /**
   * Handle container resize
   */
  handleResize(
    container: HTMLElement,
    dimensions: { width: number; height: number }
  ): void;
}
```

**Layout Configuration Types:**
```typescript
// src/core/layout/types/layout-types.ts
export interface GridLayoutConfig {
  type: 'grid';
  columns: number;
  rows?: number;
  gap: number;
  autoFlow?: 'row' | 'column';
}

export interface FlexLayoutConfig {
  type: 'flex';
  direction: 'row' | 'column';
  justifyContent?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around';
  alignItems?: 'flex-start' | 'center' | 'flex-end' | 'stretch';
  gap: number;
  wrap?: 'nowrap' | 'wrap';
}

export interface AbsoluteLayoutConfig {
  type: 'absolute';
  position: 'relative' | 'absolute' | 'fixed';
}
```

**Deliverable:** 
- ✅ Core platform can initialize and register plugins
- ✅ Layout system provides grid, flex, and absolute layout management
- ✅ Layout utilities available for all plugins

---

### Phase 2: ECharts Plugin (1.5 hours) - Second

**Goal:** Basic chart visualization

**Features:**
- Bar chart
- Line chart
- Pie chart
- Auto-detect x/y fields from UnifiedDataSet
- Basic responsive resize

**Implementation:**
```typescript
// src/plugins/presentation/echarts-plugin/src/index.ts
export default class EChartsPlugin extends BasePresentationPlugin {
  async render(container, data, config) {
    // Initialize ECharts (20 min)
    // Transform UnifiedDataSet → ECharts format (30 min)
    // Render based on config.chartType (30 min)
    // Handle resize (10 min)
  }
}
```

**Deliverable:** Can render 3 basic chart types

---

### Phase 3: Table Plugin (1 hour) - Third

**Goal:** Basic data table display

**Features:**
- Display UnifiedDataSet as HTML table
- Client-side pagination (max 100 rows)
- Column sorting
- Basic styling

**Implementation:**
```typescript
// src/plugins/presentation/table-plugin/src/index.ts
export default class TablePlugin extends BasePresentationPlugin {
  async render(container, data, config) {
    // Create table structure (20 min)
    // Render data rows (20 min)
    // Add pagination (10 min)
    // Add sorting (10 min)
  }
}
```

**Deliverable:** Can display data in table with pagination and sorting

---

### Phase 4: HTTP Data Source Plugin (0.5 hours) - Fourth

**Goal:** Fetch data from HTTP endpoints

**Features:**
- HTTP GET requests
- JSON response handling
- Convert to UnifiedDataSet
- Basic error handling

**Implementation:**
```typescript
// src/plugins/data-source/http-api-plugin/src/index.ts
export default class HttpApiPlugin extends BaseDataSourcePlugin {
  async fetch(config) {
    // Make HTTP request (10 min)
    // Transform to UnifiedDataSet (15 min)
    // Error handling (5 min)
  }
}
```

**Deliverable:** Can fetch data from HTTP API and convert to UnifiedDataSet

---

### Phase 5: Dashboard Viewer (1 hour) - Fifth

**Goal:** Simple dashboard renderer (no editor)

**Features:**
- Load dashboard JSON from file
- Render plugins in layout containers
- Connect data sources to plugins
- Basic plugin lifecycle management
- Support for Layout plugin as root container

**Implementation:**
```vue
// src/components/DashboardViewer.vue
<template>
  <div class="dashboard">
    <plugin-renderer
      v-for="plugin in plugins"
      :key="plugin.id"
      :plugin-id="plugin.pluginId"
      :config="plugin.config"
      :data-binding="plugin.dataBinding"
    />
  </div>
</template>

<script setup>
// Load dashboard JSON (15 min)
// Initialize plugins (20 min)
// Connect data sources (15 min)
// Render plugins (10 min)
</script>
```

**Dashboard JSON Format:**
```json
{
  "version": "0.1.0",
  "layout": {
    "type": "grid",
    "columns": 12,
    "rows": 8,
    "gap": 8
  },
  "plugins": [
    {
      "id": "chart-1",
      "pluginId": "echarts",
      "position": {
        "gridColumn": { "start": 1, "end": 6 },
        "gridRow": { "start": 1, "end": 4 }
      },
      "config": { "chartType": "bar" },
      "dataSource": {
        "pluginId": "http-api-plugin",
        "config": { "url": "/api/data" }
      }
    },
    {
      "id": "table-1",
      "pluginId": "table",
      "position": {
        "gridColumn": { "start": 7, "end": 12 },
        "gridRow": { "start": 1, "end": 4 }
      },
      "dataSource": {
        "pluginId": "http-api-plugin",
        "config": { "url": "/api/table-data" }
      }
    }
  ]
}
```

**Deliverable:** Can load and render a complete dashboard using core layout system

---

### Phase 6: GIS Plugin + ILS Antenna Scene (4 hours) - Last

**Goal:** 3D GIS with ILS antenna equipment visualization

#### Part A: Core GIS Features (2.5h)

1. **Cesium Viewer Setup (30 min)**
   - Initialize Cesium Viewer
   - Basic camera controls (orbit, zoom, pan)
   - Set initial view (can be configured)

2. **Entity Management (1h)**
   - Point entities (markers)
   - Polyline entities (paths)
   - Polygon entities (areas)
   - Labels and billboards
   - Entity CRUD operations

3. **Data Integration (45 min)**
   - Load entities from UnifiedDataSet
   - Support GeoJSON format
   - Coordinate transformation (WGS84)
   - Entity positioning from coordinates

4. **Basic Styling (15 min)**
   - Entity colors
   - Point sizes
   - Line widths
   - Basic materials

#### Part B: ILS Antenna Scene (1.5h)

**ILS (Instrument Landing System) Antenna Requirements:**
- 盲降设备天线 (ILS Antenna Equipment)
- Typically includes:
  - Localizer antenna array
  - Glide slope antenna array
  - Marker beacons
  - Runway alignment

**Scene Implementation:**

1. **ILS Antenna Models/Entities (45 min)**
   ```typescript
   // Create ILS antenna visualization
   - Localizer antenna (directional array)
   - Glide slope antenna (elevation array)
   - Marker beacons (points along approach path)
   - Runway representation
   - Approach path visualization
   ```

2. **ILS Configuration (30 min)**
   ```typescript
   // ILS-specific configuration
   - Antenna positions (lat/lon/alt)
   - Runway heading
   - Approach path angle
   - Coverage area visualization
   ```

3. **ILS Scene Setup (15 min)**
   ```typescript
   // Complete scene setup
   - Camera positioning for ILS view
   - Entity placement
   - Labels and annotations
   - Basic interaction
   ```

**ILS Scene JSON Example:**
```json
{
  "id": "ils-scene",
  "pluginId": "gis-plugin",
  "config": {
    "initialView": {
      "longitude": 116.4074,
      "latitude": 39.9042,
      "height": 5000
    },
    "entities": [
      {
        "type": "localizer-antenna",
        "position": { "lon": 116.4074, "lat": 39.9042, "alt": 50 },
        "heading": 90,
        "label": "Localizer Antenna"
      },
      {
        "type": "glideslope-antenna",
        "position": { "lon": 116.4080, "lat": 39.9045, "alt": 30 },
        "label": "Glide Slope Antenna"
      },
      {
        "type": "runway",
        "positions": [
          { "lon": 116.4070, "lat": 39.9040 },
          { "lon": 116.4100, "lat": 39.9045 }
        ],
        "width": 45
      },
      {
        "type": "approach-path",
        "start": { "lon": 116.4074, "lat": 39.9042, "alt": 50 },
        "end": { "lon": 116.4070, "lat": 39.9040, "alt": 0 },
        "angle": 3.0
      }
    ]
  },
  "dataSource": {
    "pluginId": "http-api-plugin",
    "config": {
      "url": "/api/ils-equipment"
    }
  }
}
```

**GIS Plugin Structure:**
```
src/plugins/presentation/gis-plugin/
├── src/
│   ├── index.ts                    # Main plugin class
│   ├── components/
│   │   └── CesiumMap.vue          # Vue component
│   ├── composables/
│   │   └── useCesiumMap.ts        # Cesium management
│   ├── utils/
│   │   ├── entity-manager.ts      # Entity CRUD
│   │   ├── coordinate-utils.ts   # Coordinate transform
│   │   └── ils-scene-builder.ts  # ILS scene builder (NEW)
│   └── types/
│       └── ils-types.ts           # ILS-specific types (NEW)
```

**ILS Scene Builder:**
```typescript
// src/plugins/presentation/gis-plugin/src/utils/ils-scene-builder.ts
export class ILSSceneBuilder {
  /**
   * Build ILS antenna equipment scene
   * @param viewer - Cesium viewer instance
   * @param config - ILS configuration
   */
  static buildILSScene(viewer: Viewer, config: ILSConfig): void {
    // 1. Create localizer antenna array
    // 2. Create glide slope antenna
    // 3. Create marker beacons
    // 4. Create runway representation
    // 5. Create approach path visualization
    // 6. Add labels and annotations
  }
}
```

**Deliverable:** 
- ✅ Functional 3D GIS with Cesium
- ✅ ILS antenna equipment scene visualization
- ✅ Entity management
- ✅ GeoJSON data support
- ✅ ILS-specific scene configuration

---

## Revised Implementation Checklist

### Hour 1-3: Core Platform + Layout System (First)
- [ ] Event Bus (basic)
- [ ] Plugin Registry (basic)
- [ ] Data Transformer (JSON → UnifiedDataSet)
- [ ] Base Plugin classes verification
- [ ] Layout Manager (core)
- [ ] Grid Layout Manager
- [ ] Flex Layout Manager
- [ ] Absolute Layout Manager
- [ ] Layout utilities

### Hour 3-4.5: ECharts Plugin (Second)
- [ ] ECharts initialization
- [ ] 3 chart types (bar, line, pie)
- [ ] Data transformation
- [ ] Resize handling

### Hour 4.5-5.5: Table Plugin (Third)
- [ ] Table rendering
- [ ] Pagination (100 rows)
- [ ] Column sorting

### Hour 5.5-6: HTTP Data Source (Fourth)
- [ ] HTTP GET requests
- [ ] JSON → UnifiedDataSet
- [ ] Error handling

### Hour 6-7: Dashboard Viewer (Fifth)
- [ ] JSON loader
- [ ] Plugin renderer
- [ ] Data source connection
- [ ] Core layout system integration

### Hour 7-11: GIS Plugin + ILS Scene (Last)
- [ ] Cesium viewer setup
- [ ] Entity management
- [ ] GeoJSON support
- [ ] ILS antenna scene builder
- [ ] ILS equipment visualization
- [ ] Scene configuration

---

## ILS Antenna Scene Details

### Components to Visualize:

1. **Localizer Antenna (航向台天线)**
   - Directional antenna array
   - Positioned at runway end
   - Shows horizontal guidance

2. **Glide Slope Antenna (下滑台天线)**
   - Elevation antenna array
   - Positioned beside runway
   - Shows vertical guidance

3. **Marker Beacons (指点标)**
   - Outer marker (外指点标)
   - Middle marker (中指点标)
   - Inner marker (内指点标)

4. **Runway (跑道)**
   - Runway representation
   - Alignment visualization

5. **Approach Path (进近路径)**
   - 3D approach path
   - Glide slope angle visualization

### Data Format for ILS:
```json
{
  "id": "ils-equipment",
  "name": "ILS Antenna Equipment",
  "data": [
    {
      "type": "localizer",
      "position": { "lon": 116.4074, "lat": 39.9042, "alt": 50 },
      "heading": 90,
      "frequency": "110.5",
      "identifier": "ILS-36"
    },
    {
      "type": "glideslope",
      "position": { "lon": 116.4080, "lat": 39.9045, "alt": 30 },
      "angle": 3.0,
      "frequency": "330.8"
    }
  ]
}
```

---

## Success Criteria (Revised)

MVP is successful if:
- ✅ Core platform initializes and manages plugins
- ✅ Layout system provides grid, flex, and absolute layout management
- ✅ ECharts plugin renders 3 chart types
- ✅ Table plugin displays data with pagination
- ✅ HTTP data source fetches and transforms data
- ✅ Dashboard viewer loads and renders complete dashboard using core layout
- ✅ GIS plugin displays 3D map with Cesium
- ✅ ILS antenna equipment scene is visualized correctly
- ✅ All plugins work together in a dashboard with core layout management

---

## Key Benefits of This Order

1. **Foundation first:** Core platform with layout system provides foundation for all components
2. **Layout as core:** Layout is a core feature, not a plugin, available to all components
3. **Test early:** Can test with charts and tables before GIS
4. **GIS last:** Build ILS scene with all components ready
5. **Data ready:** HTTP data source available for ILS equipment data
6. **Integration:** Dashboard viewer uses core layout system for all plugin positioning

This order lets you build the foundation first with layout as a core capability, then create the ILS antenna scene at the end when everything else is working.

---

## Layout System Integration Points

### As Core Feature
- Layout Manager is part of core platform
- Available to all plugins and components
- Provides unified layout management interface

### With Dashboard Viewer
- Dashboard uses core Layout Manager for all plugin positioning
- Supports grid, flex, and absolute layouts
- Handles responsive breakpoints automatically

### With Plugins
- All plugins can use layout utilities from core
- Layout Manager handles responsive resizing
- Plugins receive layout events from core system

### Layout Configuration
- Layout config defined at dashboard/page level
- Plugin position config uses unified positioning interface
- Core Layout Manager applies appropriate layout type

---

*Last Updated: 2024*
*Version: MVP/v0.1.0 (Revised with Layout Plugin)*

