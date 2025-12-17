# Validation Warnings UI Implementation

## Summary

Changed validation behavior from **errors** (throwing) to **warnings** (logging + UI display), and added a visual warning banner in the dashboard UI.

## Changes Made

### 1. Dashboard Store (`src/stores/dashboard.ts`)

- ✅ Added `validationWarnings` state: `ref<ValidationError[]>([])`
- ✅ Updated `setDashboard()` to accept `warnings` parameter
- ✅ Store warnings when dashboard is set
- ✅ Clear warnings when dashboard is cleared

### 2. Dashboard Loader (`src/utils/dashboard-loader.ts`)

- ✅ Changed from throwing errors to logging warnings
- ✅ Attach validation warnings to dashboard object as `__validationWarnings`
- ✅ Applied to both `loadSingleFileDashboard()` and `loadSplitFileDashboard()`

**Before:**
```typescript
if (!validationResult.isValid) {
  throw new Error(`Dashboard validation failed:\n${errorMessage}`);
}
```

**After:**
```typescript
if (!validationResult.isValid) {
  console.warn('[DashboardLoader] ⚠️ Dashboard validation warnings:', errorMessage);
}
(data as any).__validationWarnings = validationResult.errors || [];
```

### 3. Hot Reload (`src/utils/dashboard-hot-reload.ts`)

- ✅ Already using warning mode (no changes needed)
- ✅ Warnings are extracted from dashboard object and passed to store

### 4. Dashboard Viewer (`src/components/DashboardViewer.vue`)

- ✅ Added validation warnings banner at top of dashboard
- ✅ Shows warning count and list of validation errors
- ✅ Dismissible with × button
- ✅ Styled with yellow/warning theme
- ✅ Fixed position at top with z-index 10000

**Features:**
- Shows all validation warnings in a collapsible banner
- Each warning shows path and message
- Can be dismissed (hides all warnings)
- Auto-updates when dashboard is reloaded

### 5. App.vue

- ✅ Updated hot reload callback to extract and pass warnings to store

### 6. DashboardEditor.vue

- ✅ Updated `setDashboard` call to pass empty warnings array

## UI Design

### Warning Banner

- **Position**: Fixed at top of page
- **Color**: Yellow/warning theme (#fff3cd background, #ffc107 border)
- **Layout**: 
  - Header with icon, title, and dismiss button
  - List of warnings with path and message
- **Max Height**: 50vh with scroll
- **Z-Index**: 10000 (above all content)

### Warning Item

- Shows path (e.g., `/metadata/title`) and message
- Yellow background with left border accent
- Compact, readable format

## Behavior

### Development Mode

- ✅ Validates dashboard against JSON schema
- ✅ Logs warnings to console
- ✅ Displays warnings in UI banner
- ✅ Dashboard still loads (non-blocking)

### Production Mode

- ✅ Skips validation (no bundle impact)
- ✅ No warnings displayed

## Example Warning Display

```
⚠️ Dashboard Validation Warnings (3)                    [×]

/header/sections/center/layout: must be equal to one of the allowed values
/pages/0/plugins/0/config: must be object
/metadata/title: must have required property 'title'
```

## Testing

All tests pass (71/71):
- ✅ Dashboard loader tests
- ✅ Dashboard viewer tests
- ✅ Header composable tests

---

**Generated**: $(date)
