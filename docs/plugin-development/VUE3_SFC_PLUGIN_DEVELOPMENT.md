# Vue 3 Single File Components (SFC) Plugin Development

## ✅ Yes! Vue 3 SFCs are Fully Supported

**Single File Components (`.vue` files) are the recommended approach** for developing plugins with complex UI. Many existing plugins use SFCs:

- ✅ **Card Plugin** - `Card.vue` (800+ lines, full SFC)
- ✅ **GIS Plugin** - `CesiumMap.vue` (2400+ lines, full SFC)
- ✅ **Table Plugin** - `DataTable.vue` (full SFC)
- ✅ **Button Group Plugin** - `ButtonGroup.vue` (full SFC)

## Quick Start: Create a Vue SFC Plugin

### 1. Create Your Vue Component

```vue
<!-- src/components/MyPluginComponent.vue -->
<template>
  <div class="my-plugin" :style="containerStyle">
    <h3>{{ config.title || 'My Plugin' }}</h3>
    
    <!-- Display data -->
    <div class="content">
      <div v-if="loading" class="loading">Loading...</div>
      <div v-else>
        <p>Data: {{ JSON.stringify(data) }}</p>
        <button @click="handleClick">Click Me</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';

// Define props
const props = defineProps<{
  config: {
    title?: string;
    backgroundColor?: string;
    padding?: string;
  };
  data?: any;
}>();

// Define emits
const emit = defineEmits<{
  click: [data: any];
  update: [value: number];
}>();

// Reactive state
const loading = ref(false);
const count = ref(0);

// Computed properties
const containerStyle = computed(() => ({
  width: '100%',
  height: '100%',
  padding: props.config.padding || '20px',
  backgroundColor: props.config.backgroundColor || '#f5f5f5',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center'
}));

// Watch for data changes
watch(() => props.data, (newData) => {
  console.log('Data changed:', newData);
  // Handle data updates
}, { deep: true });

// Methods
function handleClick() {
  count.value++;
  emit('click', props.data);
  emit('update', count.value);
}
</script>

<style scoped>
.my-plugin {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.content {
  margin-top: 20px;
}

.loading {
  color: #666;
  font-style: italic;
}

button {
  padding: 10px 20px;
  background: #409EFF;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  margin-top: 10px;
}

button:hover {
  background: #66b1ff;
}
</style>
```

### 2. Use the SFC in Your Plugin

```typescript
// src/metadata.ts
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'my-vue-sfc-plugin',
  name: 'My Vue SFC Plugin',
  version: '0.1.0',
  type: 'chart' as PluginType,
  description: 'A Vue 3 SFC plugin example',
  author: 'Your Name',
  capabilities: ['render', 'update', 'resize'],
  category: 'presentation'
};

// src/index.ts
import { createApp, reactive } from 'vue';
import { BasePresentationPlugin } from '@/plugins/presentation/BasePresentationPlugin';
import MyPluginComponent from './components/MyPluginComponent.vue';
import { PLUGIN_METADATA } from './metadata';

export default class MyVueSFCPlugin extends BasePresentationPlugin {
  readonly metadata = PLUGIN_METADATA;
    capabilities: ['render', 'update', 'resize', 'interactive'],
    category: 'visualization'
  };

  private vueApp: any = null;
  private reactiveState: { config: any; data: any } | null = null;

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    // ✅ AUTOMATIC: Container setup
    this.setupContainer(container);
    
    // ✅ AUTOMATIC: Config merging
    const mergedConfig = this.mergeConfig(config);
    this.setConfig({ ...this.getConfig(), ...mergedConfig });
    
    // ✅ AUTOMATIC: Data extraction
    const extractedData = this.extractData(data);
    if (extractedData) {
      this.setData(extractedData);
    }

    this.markLoading();
    container.innerHTML = '';

    try {
      // ============================================
      // 🎯 YOUR VUE SFC LOGIC STARTS HERE
      // ============================================
      
      // Create reactive state
      this.reactiveState = reactive({
        config: mergedConfig,
        data: extractedData || {}
      });

      // Create and mount Vue app with your SFC
      this.vueApp = createApp(MyPluginComponent, {
        config: this.reactiveState.config,
        data: this.reactiveState.data,
        // Optional: Handle events from the component
        onClick: (payload: any) => {
          this.handleInteraction('click', 'button', payload);
        },
        onUpdate: (value: number) => {
          console.log('Count updated:', value);
        }
      });

      this.vueApp.mount(container);
      
      // ============================================
      // 🎯 YOUR VUE SFC LOGIC ENDS HERE
      // ============================================
      
      this.markRendered();
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

  async update(data: any, config?: any): Promise<void> {
    if (!this.getContainer()) return;

    // ✅ AUTOMATIC: Config preservation
    if (!this.shouldPreserveConfig(config)) {
      const mergedConfig = this.mergeConfig(config);
      this.setConfig({ ...this.getConfig(), ...mergedConfig });
    }
    
    if (data) {
      const extractedData = this.extractData(data);
      this.setData(extractedData);
    }

    try {
      // ============================================
      // 🎯 YOUR VUE SFC UPDATE LOGIC
      // ============================================
      
      if (this.reactiveState) {
        // Update reactive state - Vue SFC will automatically update!
        if (config) {
          Object.assign(this.reactiveState.config, this.getConfig());
        }
        if (data) {
          this.reactiveState.data = this.getData();
        }
      }
      
      // ============================================
      // 🎯 YOUR VUE SFC UPDATE LOGIC ENDS HERE
      // ============================================
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

  async destroy(): Promise<void> {
    try {
      // ============================================
      // 🎯 YOUR CLEANUP LOGIC
      // ============================================
      
      if (this.vueApp) {
        this.vueApp.unmount();
        this.vueApp = null;
      }
      this.reactiveState = null;
      
      // ✅ AUTOMATIC: Container cleanup
      await super.destroy();
    } catch (error) {
      this.handleError(error as Error);
    }
  }
}
```ts

## Real-World Examples

### Example 1: Card Plugin (Full SFC)

```typescript
// card-plugin/src/index.ts
import { createApp, reactive } from 'vue';
import Card from './components/Card.vue';

async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  this.setupContainer(container);
  const mergedConfig = this.mergeConfig(config);
  const extractedData = this.extractData(data);
  
  this.reactiveState = reactive({
    config: mergedConfig,
    data: extractedData || {}
  });
  
  this.app = createApp(Card, {
    config: this.reactiveState.config,
    data: this.reactiveState.data,
    onCardClick: (payload: any) => {
      this.handleInteraction('click', payload, extractedData);
    }
  });
  
  this.app.mount(container);
}
```ts

**Card.vue** (800+ lines):
- Full `<template>` with complex UI
- `<script setup lang="ts">` with Composition API
- `<style scoped>` with component styles
- Computed properties, watchers, lifecycle hooks

### Example 2: GIS Plugin (Complex SFC)

```typescript
// gis-plugin/src/index.ts
const { createApp, h } = await import('vue');
const CesiumMap = await import('./components/CesiumMap.vue');

const app = createApp({
  render: () => h(CesiumMap.default, {
    config: {
      options: this.getConfig().options,
      entities: this.getConfig().entities || []
    }
  })
});

app.mount(container);
```ts

**CesiumMap.vue** (2400+ lines):
- Complex 3D map rendering
- Multiple utility imports
- Extensive TypeScript types
- Lifecycle management for Cesium viewer

## SFC Features You Can Use

### ✅ Template Syntax

```vue
<template>
  <!-- Conditional rendering -->
  <div v-if="config.showTitle">
    <h3>{{ config.title }}</h3>
  </div>
  <div v-else>No title</div>

  <!-- Lists -->
  <ul>
    <li v-for="item in data.items" :key="item.id">
      {{ item.name }}
    </li>
  </ul>

  <!-- Event handling -->
  <button @click="handleClick">Click</button>
  <input @input="handleInput" v-model="inputValue" />

  <!-- Class and style binding -->
  <div :class="{ active: isActive }" :style="dynamicStyle">
    Content
  </div>

  <!-- Slots (if needed) -->
  <slot name="header"></slot>
  <slot></slot>
</template>
```

### ✅ Composition API

```vue
<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';

// Props
const props = defineProps<{
  config: MyConfig;
  data: any;
}>();

// Emits
const emit = defineEmits<{
  click: [data: any];
  update: [value: number];
}>();

// Reactive state
const count = ref(0);
const loading = ref(false);

// Computed
const doubleCount = computed(() => count.value * 2);
const containerStyle = computed(() => ({
  padding: props.config.padding || '20px'
}));

// Watchers
watch(() => props.data, (newData) => {
  console.log('Data changed:', newData);
}, { deep: true });

// Lifecycle
onMounted(() => {
  console.log('Component mounted');
});

onUnmounted(() => {
  console.log('Component unmounted');
});

// Methods
function handleClick() {
  count.value++;
  emit('click', props.data);
}
</script>
```

### ✅ Scoped Styles

```vue
<style scoped>
/* Styles are scoped to this component */
.my-plugin {
  padding: 20px;
}

/* Can use CSS variables */
.content {
  color: var(--text-color, #333);
}

/* Can use deep selectors */
:deep(.nested-component) {
  margin: 10px;
}
</style>
```

### ✅ TypeScript Support

```vue
<script setup lang="ts">
import type { MyConfig } from '../types';

interface Props {
  config: MyConfig;
  data: any;
}

const props = defineProps<Props>();

// Full type safety!
const title: string = props.config.title;
</script>
```

## Directory Structure

```
my-vue-sfc-plugin/
├── src/
│   ├── index.ts                    # Main plugin class
│   ├── components/                 # Vue SFCs
│   │   ├── MyPluginComponent.vue  # Main component
│   │   ├── SubComponent.vue       # Sub-components
│   │   └── index.ts               # Component exports
│   ├── types/                      # TypeScript types
│   │   └── index.ts
│   └── utils/                      # Utilities
│       └── index.ts
├── plugin-list.ts
└── package.json
```

## Best Practices

### 1. Use `<script setup>` (Recommended)

```vue
<script setup lang="ts">
// ✅ RECOMMENDED: Clean, concise, type-safe
import { ref, computed } from 'vue';

const props = defineProps<{ config: any; data: any }>();
const count = ref(0);
</script>
```

### 2. Use Scoped Styles

```vue
<style scoped>
/* ✅ GOOD: Styles are scoped to component */
.my-component {
  padding: 20px;
}
</style>
```

### 3. Handle Props Updates

```vue
<script setup lang="ts">
import { watch } from 'vue';

const props = defineProps<{ config: any; data: any }>();

// Watch for config changes
watch(() => props.config, (newConfig) => {
  // Handle config updates
}, { deep: true });

// Watch for data changes
watch(() => props.data, (newData) => {
  // Handle data updates
}, { deep: true });
</script>
```

### 4. Use Computed for Styles

```vue
<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  config: {
    backgroundColor?: string;
    padding?: string;
  };
}>();

const containerStyle = computed(() => ({
  backgroundColor: props.config.backgroundColor || '#fff',
  padding: props.config.padding || '20px'
}));
</script>

<template>
  <div :style="containerStyle">Content</div>
</template>
```

### 5. Emit Events for Plugin Communication

```vue
<script setup lang="ts">
const emit = defineEmits<{
  click: [data: any];
  update: [value: number];
}>();

function handleClick() {
  emit('click', props.data);
}
</script>

<template>
  <button @click="handleClick">Click</button>
</template>
```

```typescript
// In your plugin
this.vueApp = createApp(MyComponent, {
  config: this.reactiveState.config,
  data: this.reactiveState.data,
  onClick: (payload: any) => {
    this.handleInteraction('click', 'button', payload);
  }
});
```

## Import Patterns

### Direct Import (Recommended)

```typescript
import MyComponent from './components/MyComponent.vue';

this.vueApp = createApp(MyComponent, { ... });
```

### Dynamic Import (For Code Splitting)

```typescript
const MyComponent = await import('./components/MyComponent.vue');

this.vueApp = createApp(MyComponent.default, { ... });
```ts

## Multiple Components

You can use multiple SFCs in one plugin:

```vue
<!-- src/components/MainComponent.vue -->
<template>
  <div>
    <HeaderComponent :title="config.title" />
    <ContentComponent :data="data" />
    <FooterComponent />
  </div>
</template>

<script setup lang="ts">
import HeaderComponent from './HeaderComponent.vue';
import ContentComponent from './ContentComponent.vue';
import FooterComponent from './FooterComponent.vue';

const props = defineProps<{ config: any; data: any }>();
</script>
```

## Summary

✅ **Vue 3 SFCs are fully supported and recommended**  
✅ **Use `<script setup lang="ts">` for Composition API**  
✅ **Use `<style scoped>` for component styles**  
✅ **Import `.vue` files directly**  
✅ **Use `createApp` to mount SFCs**  
✅ **Update reactive state, Vue handles rendering**  
✅ **Full TypeScript support**  
✅ **All Vue 3 features available**  

**Vue 3 SFCs make plugin development easier with:**
- Clean component structure
- Scoped styles
- Type safety
- Automatic reactivity
- Rich template syntax
- Composition API

**Happy Vue 3 SFC plugin development!** 🚀

