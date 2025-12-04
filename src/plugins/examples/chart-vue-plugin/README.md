# Chart Vue Plugin - Medium Complexity Example

This is a **medium complexity** example plugin that demonstrates how to create a data visualization plugin using Vue 3 Single File Components (SFC).

## Complexity Levels

- **Level 1 (Simple)**: [Simple Counter Plugin](../simple-counter-plugin/) - ~150 lines, basic HTML rendering
- **Level 2 (Medium)**: This Plugin - ~300 lines, Vue SFC with data visualization
- **Level 3 (Complex)**: [GIS Plugin](../../presentation/gis-plugin/) - ~2000+ lines, multiple features, complex state management

## What This Example Demonstrates

✅ **Vue 3 SFC Integration** - Using Single File Components for complex UI  
✅ **Data Visualization** - Creating charts (bar, line, pie)  
✅ **Reactive State Management** - Using Vue's reactive system  
✅ **Component Lifecycle** - Proper mounting/unmounting  
✅ **Responsive Design** - Charts adapt to container size  
✅ **Data Format Handling** - Supports multiple data formats  

## Key Features

1. **Multiple Chart Types**: Bar, Line, and Pie charts
2. **Reactive Updates**: Vue automatically updates when data changes
3. **Responsive**: Charts resize with container
4. **Configurable**: Colors, legend, title all configurable
5. **Data Format Flexible**: Handles arrays, objects, and UnifiedDataSet format

## Code Structure

```
chart-vue-plugin/
├── src/
│   ├── index.ts              # Main plugin class (~150 lines)
│   ├── metadata.ts           # Plugin metadata
│   └── components/
│       └── SimpleChart.vue   # Vue SFC component (~250 lines)
├── plugin-list.ts            # Plugin registration
└── README.md                 # This file
```

## Key Learning Points

### 1. Vue SFC Integration

```typescript
// In render() method:
this.reactiveState = reactive({
  config: this.getConfig(),
  data: extractedData
});

this.vueApp = createApp({
  render() {
    return SimpleChart({
      config: self.reactiveState!.config,
      data: self.reactiveState!.data
    });
  }
});
this.vueApp.mount(container);
```

### 2. Reactive Updates

```typescript
// In update() method - just update reactive state!
if (this.reactiveState) {
  this.reactiveState.config = { ...this.getConfig() };
  this.reactiveState.data = this.getData();
}
// Vue automatically handles re-rendering!
```

### 3. Component Cleanup

```typescript
// In destroy() method:
if (this.vueApp) {
  this.vueApp.unmount();
  this.vueApp = null;
}
```

## Usage Example

```json
{
  "id": "my-chart",
  "type": "chart",
  "pluginId": "chart-vue-example",
  "config": {
    "title": "Sales Data",
    "chartType": "bar",
    "colors": ["#409EFF", "#67C23A", "#E6A23C"],
    "showLegend": true
  },
  "dataSource": {
    "pluginId": "static-data",
    "config": {
      "data": [
        { "label": "Q1", "value": 100 },
        { "label": "Q2", "value": 150 },
        { "label": "Q3", "value": 120 },
        { "label": "Q4", "value": 180 }
      ]
    }
  }
}
```

## Comparison with Simple Counter

| Feature | Simple Counter | Chart Vue Plugin |
|---------|---------------|------------------|
| **Lines of Code** | ~150 | ~300 |
| **UI Framework** | Plain HTML | Vue 3 SFC |
| **Data Visualization** | No | Yes (Charts) |
| **Reactive Updates** | Manual | Automatic (Vue) |
| **Component Lifecycle** | Simple | Full Vue lifecycle |
| **Complexity** | Low | Medium |

## Next Steps

After understanding this example, you can:

1. **Add More Chart Types** - Extend `SimpleChart.vue` with more chart types
2. **Add Interactions** - Click handlers, tooltips, animations
3. **Use Chart Libraries** - Integrate ECharts, Chart.js, or D3.js
4. **Add Data Transformations** - Preprocess data before rendering
5. **Move to Level 3** - Study the GIS plugin for complex state management

## See Also

- [Simple Counter Example](../simple-counter-plugin/) - Start here for basics
- [GIS Plugin](../../presentation/gis-plugin/) - Advanced example
- [Vue 3 SFC Development Guide](../../../docs/plugin-development/VUE3_SFC_PLUGIN_DEVELOPMENT.md)
- [Plugin Development Guide](../../../docs/plugin-development/PLUGIN_DEVELOPMENT.md)

---

**This example bridges the gap between simple plugins and complex ones!** 🎯

