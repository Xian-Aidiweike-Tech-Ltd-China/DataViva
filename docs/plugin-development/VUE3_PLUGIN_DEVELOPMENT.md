# Vue 3 Plugin Development Guide

## ✅ Yes! Vue 3 is Fully Supported

Vue 3 is the **recommended approach** for developing plugins with complex UI. Many existing plugins use Vue 3, including:
- **Card Plugin** - Uses Vue 3 components
- **Button Group Plugin** - Uses Vue 3 reactive state
- **Table Plugin** - Uses Vue 3 with watchEffect
- **GIS Plugin** - Uses Vue 3 components
- **View Switcher Plugin** - Uses Vue 3 for button rendering

## Quick Start: Vue 3 Plugin

### 1. Create Your Vue Component

```vue
<!-- src/components/MyComponent.vue -->
<template>
  <div class="my-plugin" :style="containerStyle">
    <h3>{{ config.title || 'My Plugin' }}</h3>
    <div class="content">
      <p>Data: {{ JSON.stringify(data) }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  config: any;
  data: any;
}>();

const containerStyle = computed(() => ({
  width: '100%',
  height: '100%',
  padding: '20px',
  background: props.config.backgroundColor || '#f5f5f5'
}));
</script>

<style scoped>
.my-plugin {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
</style>
```

### 2. Use Vue 3 in Your Plugin

```typescript
// src/metadata.ts
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'my-vue-plugin',
  name: 'My Vue Plugin',
  version: '0.1.0',
  type: 'chart' as PluginType,
  description: 'A Vue 3 plugin example',
  author: 'Your Name',
  capabilities: ['render', 'update', 'resize'],
  category: 'presentation'
};

// src/index.ts
import { createApp, reactive } from 'vue';
import { BasePresentationPlugin } from '@/plugins/presentation/BasePresentationPlugin';
import MyComponent from './components/MyComponent.vue';
import { PLUGIN_METADATA } from './metadata';

export default class MyVuePlugin extends BasePresentationPlugin {
  readonly metadata = PLUGIN_METADATA;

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
      // 🎯 YOUR VUE 3 LOGIC STARTS HERE
      // ============================================
      
      // Create reactive state
      this.reactiveState = reactive({
        config: mergedConfig,
        data: extractedData || {}
      });

      // Create and mount Vue app
      this.vueApp = createApp(MyComponent, {
        config: this.reactiveState.config,
        data: this.reactiveState.data
      });

      this.vueApp.mount(container);
      
      // ============================================
      // 🎯 YOUR VUE 3 LOGIC ENDS HERE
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
      // 🎯 YOUR VUE 3 UPDATE LOGIC
      // ============================================
      
      if (this.reactiveState) {
        // Update reactive state - Vue will automatically update the component!
        if (config) {
          Object.assign(this.reactiveState.config, this.getConfig());
        }
        if (data) {
          this.reactiveState.data = this.getData();
        }
      }
      
      // ============================================
      // 🎯 YOUR VUE 3 UPDATE LOGIC ENDS HERE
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
```

## Vue 3 Features You Can Use

### ✅ Composition API

```vue
<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';

const props = defineProps<{
  config: any;
  data: any;
}>();

const count = ref(0);
const doubleCount = computed(() => count.value * 2);

watch(() => props.data, (newData) => {
  console.log('Data changed:', newData);
});

onMounted(() => {
  console.log('Component mounted');
});

onUnmounted(() => {
  console.log('Component unmounted');
});
</script>
```

### ✅ Reactive State

```typescript
import { reactive } from 'vue';

// In your plugin
this.reactiveState = reactive({
  config: mergedConfig,
  data: extractedData,
  internalState: {
    loading: false,
    error: null
  }
});

// Updates automatically trigger Vue reactivity
this.reactiveState.data = newData; // Component updates automatically!
```

### ✅ Template Syntax

```vue
<template>
  <!-- Conditional rendering -->
  <div v-if="config.showTitle">
    <h3>{{ config.title }}</h3>
  </div>

  <!-- Lists -->
  <ul>
    <li v-for="item in data.items" :key="item.id">
      {{ item.name }}
    </li>
  </ul>

  <!-- Event handling -->
  <button @click="handleClick">Click me</button>

  <!-- Computed properties -->
  <div :style="computedStyle">{{ computedValue }}</div>
</template>
```

### ✅ Props & Emits

```vue
<script setup lang="ts">
const props = defineProps<{
  config: {
    title: string;
    color: string;
  };
  data: any;
}>();

const emit = defineEmits<{
  click: [data: any];
  update: [value: number];
}>();

function handleClick() {
  emit('click', props.data);
}
</script>
```ts

## Real-World Examples

### Example 1: Card Plugin (Full Vue Component)

```typescript
// card-plugin/src/index.ts
import { createApp, reactive } from 'vue';
import Card from './components/Card.vue';

async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  this.setupContainer(container);
  const mergedConfig = this.mergeConfig(config);
  this.setConfig({ ...this.getConfig(), ...mergedConfig });
  const extractedData = this.extractData(data);
  
  this.reactiveState = reactive({
    config: mergedConfig,
    data: extractedData || {}
  });
  
  this.app = createApp(Card, {
    config: this.reactiveState.config,
    data: this.reactiveState.data
  });
  
  this.app.mount(container);
}
```ts

### Example 2: Button Group Plugin (Vue Render Function)

```typescript
// button-group-plugin/src/index.ts
import { createApp, h, Fragment, reactive } from 'vue';

private createVueApp(): void {
  this.reactiveState = reactive({
    config: this.config,
    activeButtonId: this.activeButtonId
  });
  
  this.vueApp = createApp({
    render: () => {
      return h(Fragment, {}, 
        this.config.buttons.map(button => 
          h('button', {
            class: { active: button.id === this.reactiveState.activeButtonId },
            onClick: () => this.handleButtonClick(button.id)
          }, button.label)
        )
      );
    }
  });
  
  this.vueApp.mount(this.containerDiv);
}
```ts

### Example 3: Table Plugin (Vue with watchEffect)

```typescript
// table-plugin/src/index.ts
import { createApp, reactive, h, computed, watchEffect } from 'vue';

private createVueApp(): void {
  this.reactiveState = reactive({
    state: this.state,
    config: this.config
  });
  
  this.vueApp = createApp({
    setup: () => {
      watchEffect(() => {
        // Generate HTML from reactive state
        const html = this.generateTableHTML();
        this.tableContainer.innerHTML = html;
        this.attachEventListeners();
      });
      
      return () => h('div', { style: 'width: 100%; height: 100%;' });
    }
  });
  
  this.vueApp.mount(this.tableContainer);
}
```

## Best Practices

### 1. Use Reactive State for Updates

```typescript
// ✅ GOOD: Update reactive state, Vue handles rendering
this.reactiveState.data = newData;

// ❌ BAD: Don't unmount/remount on updates
this.vueApp.unmount();
this.vueApp = createApp(...);
this.vueApp.mount(container);
```

### 2. Clean Up Vue Apps

```typescript
async destroy(): Promise<void> {
  if (this.vueApp) {
    this.vueApp.unmount(); // Always unmount!
    this.vueApp = null;
  }
  await super.destroy();
}
```

### 3. Use Computed Properties for Styles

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
```

### 4. Handle Props Updates

```vue
<script setup lang="ts">
import { watch } from 'vue';

const props = defineProps<{
  config: any;
  data: any;
}>();

// Watch for config changes
watch(() => props.config, (newConfig) => {
  // Handle config updates
}, { deep: true });

// Watch for data changes
watch(() => props.data, (newData) => {
  // Handle data updates
}, { deep: true });
</script>
```ts

## Vue 3 vs. Plain HTML

### When to Use Vue 3

✅ **Use Vue 3 when:**
- Complex UI with multiple components
- Need reactive state management
- Want component reusability
- Need computed properties or watchers
- Building interactive components
- Need lifecycle hooks (onMounted, onUnmounted)

### When to Use Plain HTML

✅ **Use Plain HTML when:**
- Simple static content
- No interactivity needed
- Minimal UI complexity
- Performance-critical (though Vue 3 is very fast)

## Package Dependencies

Make sure your `package.json` includes Vue 3:

```json
{
  "peerDependencies": {
    "vue": "^3.0.0"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^4.0.0",
    "vue-tsc": "^1.0.0"
  }
}
```ts

## TypeScript Support

Vue 3 has excellent TypeScript support:

```vue
<script setup lang="ts">
import type { PropType } from 'vue';

interface MyConfig {
  title: string;
  value: number;
}

const props = defineProps<{
  config: MyConfig;
  data: any;
}>();

// Full type safety!
const title: string = props.config.title;
</script>
```

## Summary

✅ **Vue 3 is fully supported and recommended**  
✅ **Use `createApp` and `h` for rendering**  
✅ **Use `reactive` for state management**  
✅ **Update reactive state, don't remount**  
✅ **Always unmount in `destroy()`**  
✅ **Use Composition API with `<script setup>`**  

Vue 3 makes plugin development easier with:
- Reactive state management
- Component reusability
- Automatic updates
- TypeScript support
- Rich ecosystem

**Happy Vue 3 plugin development!** 🚀

