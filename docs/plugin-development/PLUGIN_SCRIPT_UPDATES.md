# Plugin Script Updates - Metadata Structure Support

This document describes the updates made to plugin installation, update, and validation scripts to support the new `metadata.ts` structure.

## Overview

All plugin-related scripts have been updated to support the new metadata architecture where plugin metadata is defined in `src/metadata.ts` as a single source of truth, eliminating duplication between the plugin class and `plugin-list.ts`.

## Updated Scripts

### Installation Scripts

#### `tools/install-plugin.ts`

**Changes:**
- `getPluginCategory()`: Now checks `metadata.ts` first, then falls back to `plugin-list.ts`
- `getPluginId()`: Now checks `metadata.ts` first, then falls back to `plugin-list.ts`
- `registerPlugin()`: Validates `metadata.ts` structure and warns if missing

**Behavior:**
- ✅ Checks `src/metadata.ts` first for plugin information
- ✅ Falls back to `plugin-list.ts` if `metadata.ts` not found (backward compatible)
- ✅ Validates that `plugin-list.ts` uses `PLUGIN_METADATA` from `metadata.ts`
- ✅ Warns if plugin doesn't use the new structure

#### `tools/update-plugin.ts`

**Changes:**
- `pluginExists()`: Checks both `metadata.ts` and `plugin-list.ts` for plugin ID
- `getPluginInfo()`: Reads from `metadata.ts` first, falls back to `plugin-list.ts`
- Supports all plugin categories (presentation, data-source, utility, theme, extension)

**Behavior:**
- ✅ Checks `metadata.ts` first when locating plugins
- ✅ Reads plugin information from `metadata.ts` when available
- ✅ Falls back to `plugin-list.ts` for backward compatibility
- ✅ Validates plugin ID matches before updating

### Validation Scripts

#### `tools/plugin-validator.ts`

**Changes:**
- `extractPluginInfo()`: Detects `PLUGIN_METADATA` imports and reads from `metadata.ts`
- `validateMetadata()`: Validates `metadata.ts` structure and warns if using old inline pattern
- `extractMetadataFromFile()`: New method to extract metadata from `metadata.ts` files

**Behavior:**
- ✅ Detects if plugin uses `PLUGIN_METADATA` from `metadata.ts`
- ✅ Validates `metadata.ts` file structure
- ✅ Warns if plugin uses old inline metadata pattern
- ✅ Provides guidance on migrating to new structure

## Backward Compatibility

All scripts maintain **full backward compatibility** with the old inline metadata structure:

- ✅ Scripts check `metadata.ts` first, then fall back to `plugin-list.ts`
- ✅ Old plugins with inline metadata continue to work
- ✅ No breaking changes for existing plugins
- ✅ Gradual migration path available

## Migration Path

For existing plugins using inline metadata:

1. **Create `src/metadata.ts`**:
   ```typescript
   export const PLUGIN_METADATA: PluginMetadata = {
     // Move metadata here from plugin class
   };
   ```ts

2. **Update plugin class**:
   ```typescript
   import { PLUGIN_METADATA } from './metadata';
   
   export default class MyPlugin extends BasePlugin {
     readonly metadata = PLUGIN_METADATA;
   }
   ```ts

3. **Update `plugin-list.ts`**:
   ```typescript
   import { PLUGIN_METADATA } from './src/metadata';
   
   export const pluginList: PluginListConfig = {
     ...PLUGIN_METADATA,
     category: PLUGIN_METADATA.category || 'presentation',
     importPath: './src/index',
     icon: '📊',
     tags: ['tag1', 'tag2']
   };
   ```

## Benefits

- ✅ **No Duplication**: Metadata defined once in `metadata.ts`
- ✅ **No Instantiation**: Metadata imported statically (no plugin instantiation during discovery)
- ✅ **Better Type Safety**: TypeScript ensures consistency
- ✅ **Easier Maintenance**: Single source of truth for metadata
- ✅ **Validation**: Scripts validate and warn about structure

## See Also

- [Plugin Metadata System](./PLUGIN_METADATA.md) - Complete guide to the metadata architecture
- [Plugin Development Manual](./PLUGIN_DEVELOPMENT_MANUAL.md) - Plugin development guide
- [Plugin Management Tools](../tools/PLUGIN_MANAGEMENT.md) - Installation and update tools

