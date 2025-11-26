# Dashboard Loading Modes

The dashboard system supports **two modes** for loading dashboard configurations:

## 1. Single File Mode (Default)

Load the complete dashboard from a single JSON file. This is the **default mode** and is used when dashboards are generated automatically.

### Structure
```
public/
  └── demo-dashboard.json  (complete dashboard in one file)
```

### Usage
```typescript
// Auto-detect (will use single-file mode for .json files)
await dashboardStore.loadDashboardFromUrl('/demo-dashboard.json', 'auto');

// Explicitly use single-file mode
await dashboardStore.loadDashboardFromUrl('/demo-dashboard.json', 'single');
```

### Example
```json
{
  "$schema": "./dashboard-schema.json",
  "version": "2.0.0",
  "metadata": { ... },
  "dataSources": { ... },
  "theme": { ... },
  "navigation": { ... },
  "pages": [ ... ]
}
```ts

---

## 2. Split File Mode

Split the dashboard into multiple JSON files for better organization and maintainability. This mode is useful when:
- Dashboards are manually edited
- Multiple developers work on different parts
- You want to reuse components across dashboards
- You need better version control granularity

### Structure
```
public/
  └── dashboard-split/
      ├── manifest.json          (main configuration file)
      ├── metadata.json          (dashboard metadata)
      ├── dataSources.json       (all data sources)
      ├── theme.json             (theme configuration)
      ├── navigation.json        (navigation configuration)
      ├── globalLayout.json      (global layout settings)
      └── pages/
          ├── overview.json      (page 1)
          └── monitoring.json    (page 2)
```

### Manifest File (`manifest.json`)

The manifest file defines the structure and references to all other files:

```json
{
  "$schema": "../dashboard-schema.json",
  "version": "2.0.0",
  "mode": "split",
  "files": {
    "metadata": "metadata.json",
    "dataSources": "dataSources.json",
    "theme": "theme.json",
    "navigation": "navigation.json",
    "pages": [
      "pages/overview.json",
      "pages/monitoring.json"
    ],
    "globalLayout": "globalLayout.json"
  }
}
```

### File Structure Details

#### `metadata.json`
```json
{
  "title": "Dashboard Title",
  "description": "Dashboard description",
  "createdAt": "2024-10-20T00:00:00.000Z",
  "updatedAt": "2024-12-19T00:00:00.000Z",
  "author": "Author Name",
  "tags": ["tag1", "tag2"]
}
```

#### `dataSources.json`
```json
{
  "source1": {
    "id": "source1",
    "type": "http",
    "endpoint": "http://api.example.com/data",
    "refreshInterval": 10000
  },
  "source2": {
    "id": "source2",
    "type": "websocket",
    "url": "ws://api.example.com/stream"
  }
}
```ts

**Alternative: Multiple Data Source Files**

You can also split data sources into individual files:

```json
// manifest.json
{
  "files": {
    "dataSources": [
      "dataSources/source1.json",
      "dataSources/source2.json"
    ]
  }
}
```

#### `theme.json`
```json
{
  "variables": {
    "primaryColor": "#1890ff",
    "backgroundColor": "#f7fafc",
    "textColor": "#333333"
  },
  "tokens": { ... }
}
```

#### `navigation.json`
```json
{
  "type": "tabs",
  "items": [
    {
      "id": "overview",
      "label": "Overview",
      "icon": "📊"
    },
    {
      "id": "monitoring",
      "label": "Monitoring",
      "icon": "📈"
    }
  ]
}
```

#### `pages/overview.json`
```json
{
  "id": "overview",
  "title": "Overview",
  "layout": {
    "type": "grid",
    "columns": 12,
    "rows": "auto",
    "gap": "16px"
  },
  "plugins": [
    {
      "id": "chart1",
      "type": "chart",
      "position": { "x": 0, "y": 0, "w": 6, "h": 4 }
    }
  ]
}
```

#### `globalLayout.json`
```json
{
  "type": "grid",
  "columns": 12,
  "rows": "auto",
  "gap": "16px",
  "padding": "16px"
}
```

### Usage

```typescript
// Auto-detect (will detect split mode from manifest.json)
await dashboardStore.loadDashboardFromUrl('/dashboard-split/', 'auto');

// Explicitly use split-file mode
await dashboardStore.loadDashboardFromUrl('/dashboard-split/manifest.json', 'split');
```ts

---

## Auto-Detection Logic

The system automatically detects the mode based on:

1. **File Extension**: `.json` files are tried as single-file first
2. **Manifest Detection**: If a file contains `"mode": "split"`, it's loaded as split files
3. **Directory Detection**: If URL is a directory, looks for `manifest.json`
4. **Fallback**: If single-file fails, tries split-file mode

### Detection Flow

```
URL → Is it a .json file?
  ├─ Yes → Try single-file mode
  │   ├─ Success → Return dashboard
  │   └─ Has "mode": "split"? → Try split-file mode
  │
  └─ No (directory) → Look for manifest.json → Try split-file mode
```

---

## Benefits of Split File Mode

### ✅ Better Organization
- Separate concerns into different files
- Easier to navigate large dashboards
- Clear file structure

### ✅ Team Collaboration
- Multiple developers can work on different files
- Reduced merge conflicts
- Better version control history

### ✅ Reusability
- Reuse data sources across dashboards
- Share theme configurations
- Common page templates

### ✅ Maintainability
- Easier to update specific parts
- Clearer change tracking
- Better documentation structure

---

## Migration Guide

### From Single File to Split Files

1. **Create directory structure**:
   ```bash
   mkdir -p public/dashboard-split/pages
   ```ts

2. **Create manifest.json** with file references

3. **Split the dashboard**:
   - Extract `metadata` → `metadata.json`
   - Extract `dataSources` → `dataSources.json`
   - Extract `theme` → `theme.json`
   - Extract `navigation` → `navigation.json`
   - Extract each page → `pages/page-id.json`
   - Extract `globalLayout` → `globalLayout.json`

4. **Update loading code**:
   ```typescript
   // Before
   await dashboardStore.loadDashboardFromUrl('/demo-dashboard.json');
   
   // After
   await dashboardStore.loadDashboardFromUrl('/dashboard-split/', 'auto');
   ```ts

---

## API Reference

### `loadDashboard(url: string): Promise<DashboardConfig>`
Auto-detects and loads dashboard in either mode.

### `loadSingleFileDashboard(url: string): Promise<DashboardConfig>`
Explicitly loads a single-file dashboard.

### `loadSplitFileDashboard(manifestUrl: string): Promise<DashboardConfig>`
Explicitly loads a split-file dashboard from manifest.

### `dashboardStore.loadDashboardFromUrl(url, mode?)`
Store method that supports both modes:
- `mode: 'auto'` - Auto-detect (default)
- `mode: 'single'` - Force single-file mode
- `mode: 'split'` - Force split-file mode

---

## Examples

### Example 1: Single File (Current)
```typescript
// App.vue
await dashboardStore.loadDashboardFromUrl('/demo-dashboard.json', 'auto');
```ts

### Example 2: Split Files
```typescript
// App.vue
await dashboardStore.loadDashboardFromUrl('/dashboard-split/', 'auto');
```ts

### Example 3: Explicit Mode Selection
```typescript
// Force single-file mode
await dashboardStore.loadDashboardFromUrl('/dashboard.json', 'single');

// Force split-file mode
await dashboardStore.loadDashboardFromUrl('/dashboard/manifest.json', 'split');
```

---

## Notes

- Both modes produce the same `DashboardConfig` object
- Schema validation works for both modes
- Split files are combined in memory before validation
- File paths in manifest are relative to manifest file location
- Absolute URLs (http/https) are supported in manifest

