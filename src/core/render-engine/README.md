# Render Engine

The Render Engine is a centralized rendering system that manages the complete lifecycle of plugin rendering, including initialization, updates, resizing, and cleanup.

## Features

### 🎯 **Centralized Rendering Management**
- Unified rendering interface for all plugins
- Consistent lifecycle management
- Performance monitoring and tracking

### 🔄 **Plugin Lifecycle Management**
- **INITIALIZING**: Plugin is being loaded and initialized
- **RENDERING**: Plugin is being rendered
- **RENDERED**: Plugin is successfully rendered
- **UPDATING**: Plugin configuration or data is being updated
- **ERROR**: Rendering failed with an error
- **DESTROYED**: Plugin has been destroyed and cleaned up

### ⚡ **Performance Optimization**
- Resize debouncing to reduce unnecessary re-renders
- Caching support for improved performance
- Error recovery with retry mechanisms
- Performance monitoring and metrics

### 🛡️ **Error Handling**
- Automatic error recovery with configurable retry attempts
- Exponential backoff for retries
- Comprehensive error logging and event emission

## Architecture

```
RenderEngine
├── IRenderStrategy (interface)
│   ├── render()
│   ├── update()
│   ├── resize()
│   └── destroy()
├── StandardRenderStrategy (default implementation)
└── RenderContext (lifecycle state)
```

## Usage

### Basic Usage

```typescript
import { renderEngine } from '@/core/render-engine';

// Render a plugin
const result = await renderEngine.render(
  'echarts',
  containerElement,
  data,
  {
    config: { chartType: 'bar' },
    theme: { colors: ['#4299e1', '#48bb78'] }
  }
);

if (result.success) {
  console.log(`Plugin rendered in ${result.duration}ms`);
}
```

### Update Plugin

```typescript
// Update plugin with new data
await renderEngine.update('echarts', newData, newConfig);

// Update only configuration
await renderEngine.update('echarts', undefined, newConfig);

// Update only data
await renderEngine.update('echarts', newData);
```

### Resize Plugin

```typescript
// Resize plugin when container dimensions change
await renderEngine.resize('echarts', {
  width: 800,
  height: 600,
  container: containerElement
});
```

### Destroy Plugin

```typescript
// Destroy plugin and clean up resources
await renderEngine.destroy('echarts');
```

### Check Plugin State

```typescript
// Check if plugin is rendered
const isRendered = renderEngine.isRendered('echarts');

// Get plugin instance
const instance = renderEngine.getInstance('echarts');

// Get render context
const context = renderEngine.getContext('echarts');
```

## Configuration

### Render Engine Configuration

```typescript
import { RenderEngine } from '@/core/render-engine';

const engine = new RenderEngine({
  // Enable caching
  enableCaching: true,
  cacheTTL: 300000, // 5 minutes
  
  // Enable resize debouncing
  enableResizeDebouncing: true,
  resizeDebounceDelay: 100,
  
  // Enable performance monitoring
  enablePerformanceMonitoring: true,
  
  // Enable error recovery
  enableErrorRecovery: true,
  maxRetryAttempts: 3
});
```

### Custom Render Strategy

```typescript
import { RenderEngine, IRenderStrategy } from '@/core/render-engine';

class CustomRenderStrategy implements IRenderStrategy {
  async render(context: RenderContext): Promise<RenderResult> {
    // Custom rendering logic
    return { success: true, instance: customInstance };
  }
  
  async update(context: RenderContext, data?: any, config?: any): Promise<void> {
    // Custom update logic
  }
  
  async resize(context: RenderContext, event: ResizeEvent): Promise<void> {
    // Custom resize logic
  }
  
  async destroy(context: RenderContext): Promise<void> {
    // Custom cleanup logic
  }
}

// Register custom strategy
renderEngine.registerStrategy('custom', new CustomRenderStrategy());
```

## Events

The Render Engine emits the following events via the event bus:

### Success Events
- `render:success` - Plugin rendered successfully
- `render:update` - Plugin updated successfully
- `render:resize` - Plugin resized successfully
- `render:destroy` - Plugin destroyed successfully

### Error Events
- `render:error` - Rendering failed
- `render:update:error` - Update failed
- `render:resize:error` - Resize failed

### Event Listeners

```typescript
import { eventBus } from '@/core/event-bus';

// Listen for render success
eventBus.on('render:success', ({ pluginId, duration }) => {
  console.log(`Plugin ${pluginId} rendered in ${duration}ms`);
});

// Listen for render errors
eventBus.on('render:error', ({ pluginId, error }) => {
  console.error(`Plugin ${pluginId} failed:`, error);
});
```

## Render Context

The Render Context provides detailed information about the plugin's rendering state:

```typescript
interface RenderContext {
  pluginId: string;
  container: HTMLElement;
  data?: UnifiedDataSet | any;
  config?: any;
  theme?: any;
  state: PluginLifecycleState;
  metadata?: {
    renderStartTime?: number;
    renderEndTime?: number;
    lastUpdateTime?: number;
    renderCount?: number;
  };
}
```

## Integration with PluginRenderer

The Render Engine is designed to be used by the `PluginRenderer` component:

```vue
<script setup lang="ts">
import { renderEngine } from '@/core/render-engine';
import { ref } from 'vue';

const containerRef = ref<HTMLElement | null>(null);

// Initialize and render plugin
onMounted(async () => {
  const result = await renderEngine.render(
    'echarts',
    containerRef.value!,
    data,
    { config, theme }
  );
});
</script>
```

## Benefits

### 1. **Separation of Concerns**
- Rendering logic is separated from component logic
- Easier to test and maintain
- Consistent behavior across all plugins

### 2. **Performance**
- Automatic resize debouncing
- Caching support
- Performance monitoring

### 3. **Reliability**
- Error recovery with retry mechanisms
- Comprehensive error handling
- Detailed logging and diagnostics

### 4. **Extensibility**
- Custom render strategies
- Configurable behavior
- Plugin-specific optimizations

## Best Practices

1. **Always check render result**
   ```typescript
   const result = await renderEngine.render(...);
   if (!result.success) {
     console.error('Render failed:', result.error);
   }
   ```

2. **Use event listeners for monitoring**
   ```typescript
   eventBus.on('render:error', ({ pluginId, error }) => {
     // Handle errors appropriately
   });
   ```

3. **Clean up on unmount**
   ```typescript
   onUnmounted(() => {
     await renderEngine.destroy(pluginId);
   });
   ```

4. **Debounce resize operations**
   ```typescript
   // Already handled automatically by the engine
   await renderEngine.resize(pluginId, event);
   ```

## Future Enhancements

- [ ] Advanced caching strategies
- [ ] Web Workers for heavy rendering
- [ ] Lazy loading support
- [ ] Virtual scrolling integration
- [ ] Memory leak detection

