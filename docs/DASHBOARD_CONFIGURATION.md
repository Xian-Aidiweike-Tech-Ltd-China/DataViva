# Dashboard Configuration

## How the System Knows Which Dashboard to Load

The dashboard file path is configured in **two ways**:

### 1. Environment Variable (Recommended)

Set the `VITE_DASHBOARD_URL` environment variable to specify which dashboard to load:

```bash
# In .env file
VITE_DASHBOARD_URL=/demo-dashboard.json
```

**Supported formats:**
- Single file: `/demo-dashboard.json`
- Split files (directory): `/dashboard-split/`
- Split files (manifest): `/dashboard-split/manifest.json`
- Custom dashboard: `/custom-dashboard.json`

### 2. Hardcoded Default (Fallback)

If no environment variable is set, the system defaults to:
- **Default path**: `/demo-dashboard.json`
- **Location**: `src/App.vue` line 42

## Configuration Location

### Code Location
```typescript
// src/App.vue
const dashboardUrl = import.meta.env.VITE_DASHBOARD_URL || '/demo-dashboard.json';
await dashboardStore.loadDashboardFromUrl(dashboardUrl, 'auto');
```

### Environment Variable
- **Variable name**: `VITE_DASHBOARD_URL`
- **Default value**: `/demo-dashboard.json`
- **File**: `.env` (create from `.env.example`)

## How to Change the Dashboard

### Method 1: Environment Variable (Recommended)

1. Create or edit `.env` file in project root:
   ```bash
   VITE_DASHBOARD_URL=/my-custom-dashboard.json
   ```

2. Restart the development server:
   ```bash
   yarn dev
   ```

### Method 2: Direct Code Edit

Edit `src/App.vue` line 42:
```typescript
const dashboardUrl = '/my-custom-dashboard.json';
```

### Method 3: URL Query Parameter (Future Enhancement)

This could be added to support dynamic dashboard selection:
```typescript
// Future: support ?dashboard=/custom-dashboard.json
const urlParams = new URLSearchParams(window.location.search);
const dashboardUrl = urlParams.get('dashboard') || import.meta.env.VITE_DASHBOARD_URL || '/demo-dashboard.json';
```

## Examples

### Load Single File Dashboard
```bash
# .env
VITE_DASHBOARD_URL=/demo-dashboard.json
```

### Load Split File Dashboard
```bash
# .env
VITE_DASHBOARD_URL=/dashboard-split/
```

### Load Custom Dashboard
```bash
# .env
VITE_DASHBOARD_URL=/dashboards/production-dashboard.json
```

## Current Implementation

**File**: `src/App.vue`
**Line**: 42
**Current value**: `/demo-dashboard.json` (hardcoded, with env var fallback)

```typescript
const dashboardUrl = import.meta.env.VITE_DASHBOARD_URL || '/demo-dashboard.json';
await dashboardStore.loadDashboardFromUrl(dashboardUrl, 'auto');
```

## Notes

- The path is relative to the `public/` directory
- Supports both single-file and split-file modes (auto-detected)
- Environment variables must be prefixed with `VITE_` to be accessible in Vite
- Changes to `.env` require server restart

