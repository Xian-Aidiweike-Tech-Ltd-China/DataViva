# Plugin Architecture Decision Guide

This guide helps you make architectural decisions when developing plugins of different complexity levels.

## When to Use What Structure?

### Simple Plugins (< 200 lines)

**Structure:**
```
my-plugin/
├── src/
│   ├── index.ts          # All code here
│   └── metadata.ts       # Plugin metadata
├── plugin-list.ts
└── package.json
```

**When to use:**
- Basic HTML rendering
- Simple interactions
- No external libraries
- Minimal state management

**Example:** [Simple Counter Plugin](../../src/plugins/examples/simple-counter-plugin/)

---

### Medium Complexity Plugins (200-500 lines)

**Structure:**
```
my-plugin/
├── src/
│   ├── index.ts
│   ├── components/       # Vue components (if using Vue)
│   │   └── MyComponent.vue
│   ├── utils/            # Utility functions
│   │   └── helpers.ts
│   ├── types/            # TypeScript types
│   │   └── index.ts
│   ├── schemas/          # Configuration schemas
│   │   └── index.ts
│   └── metadata.ts
├── plugin-list.ts
└── package.json
```

**When to use:**
- Vue components needed
- Multiple utility functions
- Type safety important
- Configuration validation needed

**Example:** [Chart Vue Plugin](../../src/plugins/examples/chart-vue-plugin/)

---

### Complex Plugins (500+ lines)

**Structure:**
```
my-plugin/
├── src/
│   ├── index.ts
│   ├── features/         # Feature modules
│   │   ├── feature1.ts
│   │   ├── feature2.ts
│   │   └── index.ts
│   ├── utils/            # Utility functions
│   │   ├── util1.ts
│   │   ├── util2.ts
│   │   └── index.ts
│   ├── composables/      # Vue composables (if using Vue)
│   │   └── useFeature.ts
│   ├── components/       # Vue components
│   │   ├── Component1.vue
│   │   └── Component2.vue
│   ├── types/            # TypeScript types
│   │   └── index.ts
│   ├── schemas/          # Configuration schemas
│   │   └── index.ts
│   └── metadata.ts
├── plugin-list.ts
└── package.json
```

**When to use:**
- Multiple independent features
- Complex state management
- External library integration
- Performance optimizations needed

**Example:** [GIS Plugin](../../src/plugins/presentation/gis-plugin/)

---

## Directory Structure Decisions

### `features/` vs `utils/`

**Use `features/` when:**
- ✅ Feature is a self-contained module
- ✅ Feature has its own state/manager class
- ✅ Feature can be used independently
- ✅ Feature represents a major capability

**Examples:**
- `CameraManager` - Manages camera operations
- `ModelLoader` - Handles 3D model loading
- `CoordinateTransformer` - Transforms coordinates

**Use `utils/` when:**
- ✅ Function is a pure utility (no state)
- ✅ Function is used across multiple features
- ✅ Function is a helper/transformer
- ✅ Function is small and focused

**Examples:**
- `formatDate()` - Date formatting
- `validateConfig()` - Configuration validation
- `deepMerge()` - Object merging

### `components/` vs `composables/`

**Use `components/` when:**
- ✅ You need a Vue component (template + logic)
- ✅ Component has visual representation
- ✅ Component is reusable UI element

**Use `composables/` when:**
- ✅ You need reusable logic (no template)
- ✅ Logic is shared across components
- ✅ Logic manages state/effects
- ✅ Logic follows Vue 3 Composition API pattern

**Example:**
```typescript
// composables/useChartData.ts
export function useChartData(data: any) {
  const processedData = computed(() => {
    // Process data logic
  });
  return { processedData };
}

// components/Chart.vue
<script setup>
import { useChartData } from '../composables/useChartData';
const { processedData } = useChartData(props.data);
</script>
```

---

## State Management Decisions

### Simple State (Simple Plugins)

```typescript
// Just use class properties
private currentValue: number = 0;
private isActive: boolean = false;
```

### Reactive State (Vue Plugins)

```typescript
// Use Vue reactive for component state
private reactiveState = reactive({
  config: {},
  data: []
});
```

### Complex State (Complex Plugins)

```typescript
// Use dedicated managers
private cameraManager: CameraManager | null = null;
private entityManager: EntityManager | null = null;
private animationManager: AnimationManager | null = null;
```

---

## Configuration Management

### Simple Config (Simple Plugins)

```typescript
// Use base class methods
const mergedConfig = this.mergeConfig(config);
this.setConfig(mergedConfig);
```

### Custom Config Merging (Medium/Complex Plugins)

```typescript
// Override mergeConfig if needed
protected mergeConfig(config?: any): any {
  const base = super.mergeConfig(config);
  // Add custom merging logic
  return { ...base, ...customConfig };
}
```

---

## Data Handling

### Simple Data (Simple Plugins)

```typescript
// Use base class extractData
const extractedData = this.extractData(data);
```

### Custom Data Transformation (Medium/Complex Plugins)

```typescript
// Override transformData if needed
transformData(data: any): any {
  const extracted = this.extractData(data);
  // Add custom transformation
  return this.processData(extracted);
}
```

---

## Event Handling

### Simple Events (Simple Plugins)

```typescript
// Direct DOM event listeners
button.addEventListener('click', () => {
  this.handleClick();
});
```

### Plugin Events (Medium Plugins)

```typescript
// Use base class event system
this.emit('button-clicked', { id: buttonId });
this.broadcastToPlugins('my-event', data);
```

### Complex Event System (Complex Plugins)

```typescript
// Event queue for async operations
private eventQueue: Array<{ eventName: string; payload: any }> = [];

// Process queue when ready
private processEventQueue(): void {
  while (this.eventQueue.length > 0) {
    const event = this.eventQueue.shift();
    this.handleEvent(event);
  }
}
```

---

## Performance Optimization Decisions

### When to Optimize Update Path

**Simple Plugins:** Always re-render
```typescript
async update(data: any, config?: any): Promise<void> {
  await this.render(this.getContainer()!, data, config);
}
```

**Medium Plugins:** Update reactive state
```typescript
async update(data: any, config?: any): Promise<void> {
  if (this.reactiveState) {
    this.reactiveState.data = data;
    this.reactiveState.config = config;
  }
}
```

**Complex Plugins:** Optimized update paths
```typescript
async update(data: any, config?: any): Promise<void> {
  if (data) await this.updateData(data);
  if (config) await this.updateConfig(config);
}
```

### When to Use Lazy Loading

**Use lazy loading when:**
- ✅ External library is large (> 100KB)
- ✅ Library is only used conditionally
- ✅ Plugin has multiple features (not all needed at once)

```typescript
// Lazy load heavy dependencies
const heavyLibrary = await import('heavy-library');
```

### When to Use Debouncing/Throttling

**Use for:**
- ✅ Resize handlers
- ✅ Scroll handlers
- ✅ Frequent data updates
- ✅ User input handlers

```typescript
// In resize()
private debouncedResize = debounce(() => {
  this.handleResize();
}, 100);
```

---

## Testing Strategy

### Simple Plugins
- Unit tests for core logic
- Integration tests with container

### Medium Plugins
- Unit tests for utilities
- Component tests for Vue components
- Integration tests for plugin lifecycle

### Complex Plugins
- Unit tests for each feature module
- Integration tests for feature interactions
- Performance tests for large datasets
- E2E tests for user workflows

---

## Migration Path

### From Simple to Medium

1. Extract utilities to `utils/`
2. Add TypeScript types to `types/`
3. Add configuration schemas to `schemas/`
4. Consider Vue components if UI is complex

### From Medium to Complex

1. Extract features to `features/`
2. Add composables for shared logic
3. Implement managers for state
4. Add performance optimizations
5. Consider lazy loading

---

## Decision Tree

```
Start: New Plugin
│
├─ Is it < 200 lines?
│  └─ Yes → Simple Structure
│
├─ Does it need Vue components?
│  ├─ Yes → Medium Structure
│  └─ No → Continue
│
├─ Does it have multiple features?
│  ├─ Yes → Complex Structure
│  └─ No → Medium Structure
│
└─ Does it need performance optimization?
   ├─ Yes → Complex Structure
   └─ No → Medium Structure
```

---

## Best Practices

1. **Start Simple** - Begin with simple structure, refactor as needed
2. **Extract When Needed** - Don't over-engineer, extract when code grows
3. **Follow Patterns** - Use existing plugins as reference
4. **Document Decisions** - Comment why you chose a structure
5. **Test Incrementally** - Test as you build, not at the end

---

## See Also

- [Plugin Development Guide](./PLUGIN_DEVELOPMENT.md)
- [Performance Optimization Guide](./PERFORMANCE_OPTIMIZATION.md)
- [Simple Counter Example](../../src/plugins/examples/simple-counter-plugin/)
- [Chart Vue Example](../../src/plugins/examples/chart-vue-plugin/)
- [GIS Plugin Example](../../src/plugins/presentation/gis-plugin/)

