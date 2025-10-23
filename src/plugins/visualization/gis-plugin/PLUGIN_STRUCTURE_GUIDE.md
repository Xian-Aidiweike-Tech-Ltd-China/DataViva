# Plugin Directory Structure Guide

## 📁 **Recommended Plugin Directory Structure**

For plugins with custom components and complex functionality, use this organized structure:

```
src/plugins/visualization/your-plugin/
├── src/
│   ├── index.ts                    # Main plugin class (REQUIRED)
│   ├── components/                 # Vue/React components (OPTIONAL)
│   │   ├── index.ts               # Component exports
│   │   ├── YourMainComponent.vue  # Primary UI component
│   │   └── YourSubComponent.vue   # Secondary components
│   ├── utils/                     # Utility functions (OPTIONAL)
│   │   ├── index.ts               # Utility exports
│   │   ├── helper1.ts
│   │   └── helper2.ts
│   ├── types/                     # Type definitions (OPTIONAL)
│   │   ├── index.ts               # Type exports
│   │   └── interfaces.ts
│   ├── schemas/                   # JSON schemas (OPTIONAL)
│   │   ├── index.ts               # Schema exports
│   │   └── config-schema.ts
│   ├── services/                  # External service integrations (OPTIONAL)
│   │   ├── index.ts
│   │   └── api-client.ts
│   └── constants/                 # Constants and enums (OPTIONAL)
│       ├── index.ts
│       └── enums.ts
├── package.json                   # Plugin dependencies
├── README.md                      # Plugin documentation
└── tests/                         # Plugin tests (OPTIONAL)
    ├── index.test.ts
    └── components/
        └── YourComponent.test.ts
```

## 🎯 **When to Use Each Directory**

### **✅ Use `components/` directory when:**
- You have **multiple Vue/React components**
- Components are **reusable** within the plugin
- You want **clear separation** of UI concerns
- Components are **complex** and deserve their own files
- You're building a **composite plugin** with multiple UI parts

### **✅ Use `utils/` directory when:**
- You have **utility functions** used across the plugin
- You have **data transformation** logic
- You have **helper functions** that don't belong in the main class
- You want to **separate business logic** from UI logic

### **✅ Use `types/` directory when:**
- You have **custom TypeScript interfaces**
- You have **complex type definitions**
- You want to **share types** across multiple files
- You have **API response types** or **configuration types**

### **✅ Use `schemas/` directory when:**
- You have **JSON Schema definitions**
- You have **configuration validation** schemas
- You have **API contract** schemas
- You want to **centralize schema management**

### **✅ Use `services/` directory when:**
- You have **external API integrations**
- You have **data fetching** services
- You have **third-party library** wrappers
- You want to **separate external dependencies**

## 📋 **Directory Guidelines**

### **1. Always Create Index Files**
Each directory should have an `index.ts` file that exports all public APIs:

```typescript
// components/index.ts
export { default as YourComponent } from './YourComponent.vue';
export type { YourComponentProps } from './YourComponent.vue';

// utils/index.ts
export { helperFunction1, helperFunction2 } from './helpers';
export { validateData } from './validation';

// types/index.ts
export type { PluginConfig, DataResponse } from './interfaces';
export { PluginEvents } from './events';
```

### **2. Keep Main Index Clean**
The main `index.ts` should only contain:
- Plugin class definition
- Imports from organized directories
- Public API exports

```typescript
// index.ts
import { BaseVisualizationPlugin } from '../../BaseVisualizationPlugin';
import { YourComponent } from './components';
import { helperFunction } from './utils';
import { PluginConfig } from './types';
import { CONFIG_SCHEMA } from './schemas';

export default class YourPlugin extends BaseVisualizationPlugin {
  // Plugin implementation
}

// Re-export public APIs
export { YourComponent, helperFunction, PluginConfig, CONFIG_SCHEMA };
```

### **3. Use Consistent Naming**
- **Files**: `kebab-case.ts` or `PascalCase.tsx`
- **Directories**: `kebab-case`
- **Exports**: `camelCase` for functions, `PascalCase` for types/components

## 🚫 **When NOT to Use Subdirectories**

### **❌ Don't create subdirectories when:**
- You have only **one simple component**
- Component is **tightly coupled** to the main plugin
- You want to **keep things simple**
- You have **minimal functionality**
- You're following the **template structure**

### **Simple Plugin Structure (Recommended for Basic Plugins):**
```
src/plugins/visualization/simple-plugin/
├── src/
│   └── index.ts                   # Everything in one file
├── package.json
└── README.md
```

## 🔄 **Migration Example**

### **Before (Unorganized):**
```
src/plugins/visualization/gis-plugin/src/
├── index.ts
├── CesiumMap.vue
├── CoordinateTransformer.ts
├── CoordinateSystemDetector.ts
├── GISPluginSchema.ts
├── HybridModelLoader.ts
└── ModelFormatRegistry.ts
```

### **After (Organized):**
```
src/plugins/visualization/gis-plugin/src/
├── index.ts
├── components/
│   ├── index.ts
│   └── CesiumMap.vue
├── utils/
│   ├── index.ts
│   ├── CoordinateTransformer.ts
│   └── CoordinateSystemDetector.ts
├── schemas/
│   ├── index.ts
│   └── GISPluginSchema.ts
├── HybridModelLoader.ts
└── ModelFormatRegistry.ts
```

## ✅ **Best Practices**

1. **Start Simple**: Begin with a single `index.ts` file
2. **Organize When Needed**: Add subdirectories when files grow
3. **Consistent Exports**: Always use index files for clean imports
4. **Clear Separation**: Separate concerns logically
5. **Documentation**: Document the structure in README.md
6. **Type Safety**: Use TypeScript interfaces for all public APIs

## 🎯 **Answer to Your Question**

**Do you need a `components/` directory?**

**It depends on your plugin complexity:**

- **Simple plugins** (1-2 files): Keep everything in `src/`
- **Complex plugins** (3+ components): Use `src/components/`
- **Multi-feature plugins**: Use organized subdirectories

**The key is consistency and maintainability!**
