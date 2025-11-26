# Plugin Metadata System

## Overview

The plugin metadata system provides a **single source of truth** for plugin information, eliminating duplication and ensuring consistency across the platform.

## Architecture

### Three-Layer Metadata System

```ts
┌─────────────────────────────────────┐
│   metadata.ts                       │  ← Single Source of Truth
│   (Static metadata definition)     │
└──────────────┬──────────────────────┘
               │
               ├──────────────────────┐
               │                      │
               ▼                      ▼
┌──────────────────────┐  ┌──────────────────────┐
│   src/index.ts       │  │   plugin-list.ts     │
│   (Plugin class)     │  │   (Plugin discovery) │
│                      │  │                      │
│   readonly metadata  │  │   ...PLUGIN_METADATA  │
│   = PLUGIN_METADATA  │  │   (spread operator)  │
└──────────────────────┘  └──────────────────────┘
```

## File Structure

### Standard Plugin Structure

```
my-plugin/
├── src/
│   ├── metadata.ts      ← NEW: Single source of truth
│   └── index.ts          ← Uses: import { PLUGIN_METADATA } from './metadata'
└── plugin-list.ts        ← Uses: import { PLUGIN_METADATA } from './src/metadata'
```

## Implementation

### Step 1: Create `src/metadata.ts`

Create a dedicated metadata file:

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
  description: 'My custom visualization plugin',
  author: 'Your Name',
  capabilities: ['render', 'update', 'resize', 'interactive'],
  category: 'presentation',
  configSchema: MY_PLUGIN_SCHEMA
};
```

### Step 2: Use in Plugin Class (`src/index.ts`)

```typescript
import { BasePresentationPlugin } from '../../BasePresentationPlugin';
import { PLUGIN_METADATA } from './metadata';

export default class MyPlugin extends BasePresentationPlugin {
  /** Plugin metadata */
  readonly metadata = PLUGIN_METADATA;

  // ... rest of plugin implementation
}
```

### Step 3: Use in Plugin List (`plugin-list.ts`)

```typescript
/**
 * My Plugin List Configuration
 * 
 * This file uses metadata from metadata.ts as the single source of truth.
 * Only plugin-list specific fields (importPath, icon, tags) are defined here.
 * 
 * No plugin instantiation needed - metadata is imported statically!
 */

import MyPlugin from './src/index';
import { PLUGIN_METADATA } from './src/metadata';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  // Spread all metadata fields (id, name, version, type, description, author, capabilities, category, configSchema)
  ...PLUGIN_METADATA,
  // Ensure category is defined (required by PluginListConfig)
  category: PLUGIN_METADATA.category || 'presentation',
  // Plugin-list specific fields only
  importPath: './src/index',
  icon: '📊',
  tags: ['chart', 'visualization', 'custom']
};

export const pluginClass = MyPlugin;

export default { pluginList, pluginClass };
```

## Benefits

### ✅ No Duplication

**Before** (duplication):
```typescript
// src/index.ts
readonly metadata: PluginMetadata = {
  id: 'my-plugin',
  name: 'My Plugin',
  // ... 10 more fields
};

// plugin-list.ts
export const pluginList: PluginListConfig = {
  id: 'my-plugin',        // ❌ Duplicated
  name: 'My Plugin',      // ❌ Duplicated
  // ... same fields again
};
```

**After** (single source):
```typescript
// src/metadata.ts
export const PLUGIN_METADATA: PluginMetadata = { /* ... */ };

// src/index.ts
readonly metadata = PLUGIN_METADATA;  // ✅ Imported

// plugin-list.ts
...PLUGIN_METADATA,  // ✅ Spread from same source
```

### ✅ No Instantiation

**Before** (inefficient):
```typescript
// plugin-list.ts
const tempInstance = new MyPlugin();  // ❌ Creates instance just for metadata
const metadata = tempInstance.metadata;
```

**After** (static import):
```typescript
// plugin-list.ts
import { PLUGIN_METADATA } from './src/metadata';  // ✅ Static import, no instantiation
```

### ✅ Type Safety

TypeScript ensures consistency:
- `PLUGIN_METADATA` must match `PluginMetadata` interface
- Both plugin class and plugin-list use the same type
- Compile-time errors catch mismatches

### ✅ Better Performance

- **Faster plugin discovery**: No need to instantiate plugins during discovery
- **No side effects**: Static imports don't trigger constructor code
- **Tree-shakeable**: Unused metadata can be eliminated by bundlers

## Metadata Fields

### Required Fields

```typescript
{
  id: string;              // Unique plugin identifier
  name: string;            // Human-readable plugin name
  version: string;         // Semantic version (e.g., '0.1.0')
  type: PluginType;        // Plugin type (chart, table, map, etc.)
  description: string;     // Plugin description
  author: string;          // Plugin author
  capabilities: string[];  // List of plugin capabilities
  category: PluginCategory; // 'presentation' | 'data-source'
}
```

### Optional Fields

```typescript
{
  dependencies?: string[];     // Plugin dependencies
  configSchema?: any;          // Configuration schema
}
```

## Migration Guide

### Migrating Existing Plugins

1. **Create `src/metadata.ts`**:
   ```typescript
   export const PLUGIN_METADATA: PluginMetadata = {
     // Copy metadata from plugin class
   };
   ```

2. **Update `src/index.ts`**:
   ```typescript
   import { PLUGIN_METADATA } from './metadata';
   
   export default class MyPlugin extends BasePresentationPlugin {
     readonly metadata = PLUGIN_METADATA;
   }
   ```

3. **Update `plugin-list.ts`**:
   ```typescript
   import { PLUGIN_METADATA } from './src/metadata';
   
   export const pluginList: PluginListConfig = {
     ...PLUGIN_METADATA,
     category: PLUGIN_METADATA.category || 'presentation',
     importPath: './src/index',
     icon: '📊',
     tags: ['...']
   };
   ```

## Best Practices

### ✅ DO

- Define metadata once in `metadata.ts`
- Import statically in both plugin class and plugin-list
- Use TypeScript types for validation
- Keep metadata fields consistent
- Document metadata fields with JSDoc

### ❌ DON'T

- Don't duplicate metadata in multiple files
- Don't instantiate plugins just to read metadata
- Don't modify metadata at runtime
- Don't mix metadata with plugin logic

## Examples

See existing plugins for reference:
- `src/plugins/presentation/echarts-plugin/src/metadata.ts`
- `src/plugins/data-source/http-api-plugin/src/metadata.ts`
- `src/plugins/presentation/table-plugin/src/metadata.ts`

## Related Documentation

- [Plugin Development Manual](./PLUGIN_DEVELOPMENT_MANUAL.md) - Complete plugin development guide
- [Plugin Structure Guide](../plugin-management/PLUGIN_STRUCTURE_GUIDE.md) - Plugin file structure
- [Type Definitions](../../src/types/plugin.ts) - `PluginMetadata` interface definition

