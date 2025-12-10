# Plugins Field Made Optional

## Summary

Made the `plugins` field optional in page JSON configuration. Pages can now exist without any plugins.

## Changes Made

### 1. JSON Schema (`public/dashboard-schema.json`)

- ✅ Removed `"plugins"` from `PageConfig.required` array
- ✅ `plugins` is now optional in page configuration

**Before:**
```json
"PageConfig": {
  "type": "object",
  "required": ["id", "title", "plugins"],
  ...
}
```

**After:**
```json
"PageConfig": {
  "type": "object",
  "required": ["id", "title"],
  ...
}
```

### 2. TypeScript Type Definition (`src/types/dashboard.ts`)

- ✅ Changed `plugins: PluginInstanceConfig[]` to `plugins?: PluginInstanceConfig[]`

**Before:**
```typescript
export interface PageConfig {
  ...
  plugins: PluginInstanceConfig[];
  ...
}
```

**After:**
```typescript
export interface PageConfig {
  ...
  plugins?: PluginInstanceConfig[];
  ...
}
```

### 3. Component Updates

#### DashboardViewer.vue
- ✅ Added null coalescing: `v-for="plugin in (page.plugins || [])"`

#### GridLayout.vue
- ✅ Added null coalescing in template: `v-for="plugin in (page.plugins || [])"`
- ✅ Added null coalescing in watch handlers: `(props.page.plugins || []).forEach(...)`
- ✅ Added null coalescing in resize handler: `(props.page.plugins || []).forEach(...)`

#### DashboardEditor.vue
- ✅ Added null coalescing in template: `v-for="(plugin, index) in (selectedPage.plugins || [])"`
- ✅ Added initialization check before `push`: ensures array exists before adding plugins
- ✅ Added null check before `splice`: ensures array exists before removing plugins

### 4. Test Updates (`src/__tests__/dashboard.spec.ts`)

- ✅ Updated validation logic to handle optional `plugins`
- ✅ Changed from `if (!Array.isArray(page.plugins))` to `if (page.plugins !== undefined && !Array.isArray(page.plugins))`
- ✅ Added null coalescing in plugin iteration: `for (const plugin of (page.plugins || []))`

## Default Behavior

The `page-defaults.ts` still provides `plugins: []` as the default value, which is appropriate because:
- Code uses `page.plugins || []` pattern, so empty array is safe
- Maintains backward compatibility
- Prevents iteration errors

## Example Usage

**Page without plugins:**
```json
{
  "id": "empty-page",
  "title": "Empty Page",
  "description": "This page has no plugins"
}
```

**Page with plugins (still works):**
```json
{
  "id": "page-with-plugins",
  "title": "Page With Plugins",
  "plugins": [
    {
      "id": "plugin-1",
      "pluginId": "echarts",
      "config": { ... }
    }
  ]
}
```

## Testing

All tests pass (71/71):
- ✅ Dashboard loader tests
- ✅ Dashboard viewer tests
- ✅ Header composable tests
- ✅ Dashboard validation tests

---

**Generated**: $(date)
