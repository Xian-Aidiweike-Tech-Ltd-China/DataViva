# Dashboard Configuration

## How the System Knows Which Dashboard to Load

The dashboard file path is configured in **two ways**:

### 1. Environment Variable (Recommended)

Set the `VITE_DASHBOARD_URL` environment variable to specify which dashboard to load:

```bash
# In .env file
VITE_DASHBOARD_URL=/demo-dashboard.json
```ts

**Supported formats:**
- Single file: `/demo-dashboard.json`
- Split files (directory): `/dashboard-split/`
- Split files (manifest): `/dashboard-split/manifest.json`
- Custom dashboard: `/custom-dashboard.json`

### 2. Required Configuration

**⚠️ Dashboard URL is now required** - No hardcoded default exists. You must configure it via:
- Environment variable: `VITE_DASHBOARD_URL` (recommended)
- Or the application will show an error message with configuration instructions

## Configuration Location

### Code Location
```typescript
// src/App.vue
const dashboardUrl = import.meta.env.VITE_DASHBOARD_URL;

if (!dashboardUrl) {
  throw new Error('Dashboard URL not configured. Please set VITE_DASHBOARD_URL environment variable.');
}

await dashboardStore.loadDashboardFromUrl(dashboardUrl, 'auto');
```ts

### Environment Variable
- **Variable name**: `VITE_DASHBOARD_URL`
- **Required**: Yes (no default value)
- **File**: `.env` (create in project root)

## How to Change the Dashboard

### Method 1: Environment Variable (Recommended)

1. Create or edit `.env` file in project root:
   ```bash
   VITE_DASHBOARD_URL=/my-custom-dashboard.json
   ```ts

2. Restart the development server:
   ```bash
   yarn dev
   ```ts

### Method 2: Create .env File

Create a `.env` file in the project root:
```bash
# .env
VITE_DASHBOARD_URL=/demo-dashboard.json
```ts

**Note**: Direct code editing is no longer recommended. Use environment variables for configuration.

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

### Load Split File Dashboard (Current Default)
```bash
# .env
VITE_DASHBOARD_URL=/demo-dashboard-split/
```ts

**Note**: The split dashboard (`/demo-dashboard-split/`) is currently configured as the default in `.env`.

### Load Custom Dashboard
```bash
# .env
VITE_DASHBOARD_URL=/dashboards/production-dashboard.json
```ts

## Current Implementation

**File**: `src/App.vue`
**Lines**: 43-55
**Configuration**: Required via `VITE_DASHBOARD_URL` environment variable (no hardcoded default)

```typescript
const dashboardUrl = import.meta.env.VITE_DASHBOARD_URL;

if (!dashboardUrl) {
  throw new Error('Dashboard URL not configured. Please set VITE_DASHBOARD_URL environment variable.');
}

await dashboardStore.loadDashboardFromUrl(dashboardUrl, 'auto');
```

## Notes

- The path is relative to the `public/` directory
- Supports both single-file and split-file modes (auto-detected)
- Environment variables must be prefixed with `VITE_` to be accessible in Vite
- Changes to `.env` require server restart

