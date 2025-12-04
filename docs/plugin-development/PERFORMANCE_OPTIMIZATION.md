# Plugin Performance Optimization Guide

This guide covers performance optimization strategies for plugins of different complexity levels.

## Performance Principles

1. **Measure First** - Profile before optimizing
2. **Optimize Hot Paths** - Focus on frequently called code
3. **Lazy Load** - Load resources when needed
4. **Debounce/Throttle** - Limit frequent operations
5. **Cache Results** - Avoid redundant calculations

---

## Simple Plugins (< 200 lines)

### Optimization Strategies

#### 1. Avoid Unnecessary Re-renders

```typescript
// ❌ Bad: Always re-renders
async update(data: any, config?: any): Promise<void> {
  await this.render(this.getContainer()!, data, config);
}

// ✅ Good: Only re-render if needed
async update(data: any, config?: any): Promise<void> {
  const container = this.getContainer();
  if (!container) return;
  
  // Only update if data/config actually changed
  if (data && JSON.stringify(data) !== JSON.stringify(this.getData())) {
    await this.render(container, data, config);
  }
}
```

#### 2. Use Efficient DOM Updates

```typescript
// ❌ Bad: Replaces entire HTML
container.innerHTML = `<div>${data}</div>`;

// ✅ Good: Update only changed elements
const valueElement = container.querySelector('.value');
if (valueElement) {
  valueElement.textContent = data;
}
```

#### 3. Clean Up Event Listeners

```typescript
// Store listener reference for cleanup
private clickListener?: () => void;

async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  // ... setup code ...
  
  this.clickListener = () => this.handleClick();
  button.addEventListener('click', this.clickListener);
}

async destroy(): Promise<void> {
  // Remove listener
  if (this.clickListener) {
    button.removeEventListener('click', this.clickListener);
  }
  await super.destroy();
}
```

---

## Medium Plugins (200-500 lines)

### Optimization Strategies

#### 1. Use Vue Reactivity Efficiently

```typescript
// ✅ Good: Update reactive state, Vue handles rendering
async update(data: any, config?: any): Promise<void> {
  if (this.reactiveState) {
    // Vue automatically updates only changed parts
    if (data) this.reactiveState.data = data;
    if (config) this.reactiveState.config = { ...this.reactiveState.config, ...config };
  }
}
```

#### 2. Use Computed Properties

```vue
<script setup>
import { computed } from 'vue';

// ✅ Good: Computed properties are cached
const processedData = computed(() => {
  return props.data.map(item => ({
    ...item,
    formatted: formatValue(item.value)
  }));
});
</script>
```

#### 3. Lazy Load Heavy Dependencies

```typescript
// ✅ Good: Load chart library only when needed
async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  // ... setup code ...
  
  // Lazy load heavy library
  const ChartLibrary = await import('heavy-chart-library');
  const chart = new ChartLibrary.Chart(container, {
    data: extractedData,
    config: mergedConfig
  });
}
```

#### 4. Debounce Resize Handlers

```typescript
// ✅ Good: Debounce resize to avoid excessive updates
private debouncedResize = debounce(() => {
  if (this.chart) {
    this.chart.resize();
  }
}, 100);

resize(): void {
  this.debouncedResize();
}
```

---

## Complex Plugins (500+ lines)

### Optimization Strategies

#### 1. Separate Update Paths

```typescript
// ✅ Good: Separate data and config updates
protected async updateData(data: any): Promise<void> {
  // Lightweight path - only update data
  const extractedData = this.extractData(data);
  this.setData(extractedData);
  
  // Update only data-dependent parts
  if (this.chart) {
    this.chart.updateData(extractedData);
  }
}

protected async updateConfig(config: any): Promise<void> {
  // Heavyweight path - merge config and re-render if needed
  const mergedConfig = this.mergeConfig(config);
  this.setConfig(mergedConfig);
  
  // Only re-render if config actually changed
  if (this.hasConfigChanged(mergedConfig)) {
    await this.render(this.getContainer()!, this.getData(), mergedConfig);
  }
}
```

#### 2. Use Event Queue for Async Operations

```typescript
// ✅ Good: Queue events when not ready, process when ready
private eventQueue: Array<{ eventName: string; payload: any }> = [];

private handleEvent(eventName: string, payload: any): void {
  if (!this.isReady()) {
    // Queue event if not ready
    this.eventQueue.push({ eventName, payload });
    return;
  }
  
  // Process immediately if ready
  this.processEvent(eventName, payload);
}

private processEventQueue(): void {
  while (this.eventQueue.length > 0) {
    const event = this.eventQueue.shift()!;
    this.processEvent(event.eventName, event.payload);
  }
}
```

#### 3. Implement Virtual Scrolling for Large Lists

```typescript
// ✅ Good: Only render visible items
private visibleItems: any[] = [];
private scrollTop: number = 0;
private itemHeight: number = 50;

private updateVisibleItems(): void {
  const startIndex = Math.floor(this.scrollTop / this.itemHeight);
  const endIndex = startIndex + Math.ceil(this.containerHeight / this.itemHeight);
  
  this.visibleItems = this.allItems.slice(startIndex, endIndex);
}
```

#### 4. Use Web Workers for Heavy Calculations

```typescript
// ✅ Good: Offload heavy calculations to worker
private worker: Worker | null = null;

async initialize(): Promise<void> {
  // Create worker for heavy calculations
  this.worker = new Worker(new URL('./worker.ts', import.meta.url));
  this.worker.onmessage = (e) => {
    this.handleWorkerResult(e.data);
  };
}

private processLargeDataset(data: any[]): void {
  // Send to worker
  this.worker?.postMessage({ type: 'process', data });
}
```

#### 5. Implement Caching

```typescript
// ✅ Good: Cache expensive calculations
private cache = new Map<string, any>();

private getProcessedData(data: any): any {
  const cacheKey = JSON.stringify(data);
  
  if (this.cache.has(cacheKey)) {
    return this.cache.get(cacheKey);
  }
  
  const processed = this.expensiveProcessing(data);
  this.cache.set(cacheKey, processed);
  return processed;
}
```

#### 6. Lazy Load Features

```typescript
// ✅ Good: Load features on demand
private async loadFeature(featureName: string): Promise<void> {
  if (this.loadedFeatures.has(featureName)) {
    return;
  }
  
  const feature = await import(`./features/${featureName}`);
  this.loadedFeatures.set(featureName, feature);
  await feature.initialize();
}
```

---

## Memory Management

### 1. Clean Up Resources

```typescript
async destroy(): Promise<void> {
  // Clean up all resources
  if (this.chart) {
    this.chart.dispose();
    this.chart = null;
  }
  
  if (this.worker) {
    this.worker.terminate();
    this.worker = null;
  }
  
  // Clear caches
  this.cache.clear();
  
  // Remove event listeners
  this.removeAllListeners();
  
  await super.destroy();
}
```

### 2. Avoid Memory Leaks

```typescript
// ❌ Bad: Creates new listener on every render
async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  button.addEventListener('click', () => {
    // This creates a closure that holds reference to 'this'
  });
}

// ✅ Good: Store listener and clean up
private clickListener?: () => void;

async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  // Remove old listener if exists
  if (this.clickListener) {
    button.removeEventListener('click', this.clickListener);
  }
  
  // Create new listener
  this.clickListener = () => this.handleClick();
  button.addEventListener('click', this.clickListener);
}
```

---

## Performance Monitoring

### 1. Measure Render Time

```typescript
async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  const startTime = performance.now();
  
  // ... render code ...
  
  const endTime = performance.now();
  console.log(`[${this.metadata.id}] Render time: ${endTime - startTime}ms`);
}
```

### 2. Monitor Memory Usage

```typescript
private logMemoryUsage(): void {
  if ('memory' in performance) {
    const memory = (performance as any).memory;
    console.log(`[${this.metadata.id}] Memory:`, {
      used: `${(memory.usedJSHeapSize / 1048576).toFixed(2)} MB`,
      total: `${(memory.totalJSHeapSize / 1048576).toFixed(2)} MB`
    });
  }
}
```

### 3. Track Update Frequency

```typescript
private updateCount: number = 0;
private lastUpdateTime: number = 0;

async update(data: any, config?: any): Promise<void> {
  this.updateCount++;
  const now = Date.now();
  const timeSinceLastUpdate = now - this.lastUpdateTime;
  
  if (timeSinceLastUpdate > 1000) {
    console.log(`[${this.metadata.id}] Updates per second: ${this.updateCount}`);
    this.updateCount = 0;
    this.lastUpdateTime = now;
  }
  
  // ... update code ...
}
```

---

## Best Practices Summary

1. **Measure Before Optimizing** - Use performance profiling tools
2. **Optimize Hot Paths** - Focus on frequently called code
3. **Lazy Load Heavy Dependencies** - Load only when needed
4. **Use Debouncing/Throttling** - Limit frequent operations
5. **Cache Expensive Calculations** - Avoid redundant work
6. **Clean Up Resources** - Prevent memory leaks
7. **Separate Update Paths** - Optimize data vs config updates
8. **Use Event Queues** - Handle async operations gracefully
9. **Monitor Performance** - Track render times and memory usage
10. **Test with Real Data** - Use realistic data sizes in tests

---

## Performance Checklist

### Simple Plugins
- [ ] Avoid unnecessary re-renders
- [ ] Use efficient DOM updates
- [ ] Clean up event listeners
- [ ] Test with typical data sizes

### Medium Plugins
- [ ] Use Vue reactivity efficiently
- [ ] Use computed properties
- [ ] Lazy load heavy dependencies
- [ ] Debounce resize handlers
- [ ] Test with larger datasets

### Complex Plugins
- [ ] Separate update paths
- [ ] Use event queues
- [ ] Implement virtual scrolling (if needed)
- [ ] Use Web Workers (if needed)
- [ ] Implement caching
- [ ] Lazy load features
- [ ] Monitor performance metrics
- [ ] Test with large datasets

---

## See Also

- [Architecture Decision Guide](./ARCHITECTURE_DECISIONS.md)
- [Plugin Development Guide](./PLUGIN_DEVELOPMENT.md)
- [Vue 3 Performance Guide](https://vuejs.org/guide/best-practices/performance.html)

