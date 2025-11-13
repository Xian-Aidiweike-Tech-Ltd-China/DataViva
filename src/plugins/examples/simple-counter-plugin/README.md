# Simple Counter Plugin - Example

This is a complete example plugin demonstrating the simplified plugin development approach.

## What This Example Shows

✅ **Minimal Code**: Only ~150 lines total, with most being the actual plugin logic  
✅ **Automatic Helpers**: Uses `setupContainer()`, `mergeConfig()`, `extractData()`  
✅ **Simple Logic**: Focuses only on the counter functionality  
✅ **Event Handling**: Demonstrates user interaction  
✅ **Data Updates**: Shows how to handle data-only updates  

## Key Features

- Simple increment/decrement counter
- Configurable title, initial value, step, and button color
- Interactive buttons with hover effects
- Emits interaction events
- Updates smoothly when data changes

## Code Structure

### What's Automatic (No Code Needed)

```typescript
// ✅ Container setup - ONE LINE
this.setupContainer(container);

// ✅ Config merging - ONE LINE  
const mergedConfig = this.mergeConfig(config);

// ✅ Data extraction - ONE LINE
const extractedData = this.extractData(data);

// ✅ Style preservation - ONE LINE
if (!this.shouldPreserveConfig(config)) { ... }
```

### What You Write (Your Logic)

```typescript
// 🎯 YOUR PLUGIN LOGIC
container.innerHTML = `...`; // Create UI
this.incrementButton?.addEventListener('click', () => { ... }); // Handle events
this.updateDisplay(); // Update UI
```

## Usage

To use this plugin in a dashboard:

```json
{
  "id": "my-counter",
  "type": "control",
  "pluginId": "simple-counter",
  "config": {
    "title": "My Counter",
    "initialValue": 10,
    "step": 5,
    "buttonColor": "#67C23A"
  }
}
```

## Learning Points

1. **Container Setup**: Notice how `setupContainer()` handles all the container styling automatically
2. **Config Merging**: `mergeConfig()` automatically merges with data source defaults
3. **Data Extraction**: `extractData()` handles UnifiedDataSet format conversion
4. **Style Preservation**: `shouldPreserveConfig()` ensures styles persist during data updates
5. **Event Handling**: Use standard DOM event listeners for interactions
6. **Cleanup**: Most cleanup is automatic via `super.destroy()`

## Next Steps

1. Copy this example to create your own plugin
2. Replace the counter logic with your visualization logic
3. Keep the automatic helper calls - they handle all the boilerplate
4. Focus on your unique functionality!

## See Also

- [Quick Start Guide](../../../../QUICK_START_PLUGIN_DEVELOPMENT.md)
- [Plugin Template](../../templates/presentation-plugin-template/)
- [Plugin Development Manual](../../../../docs/PLUGIN_DEVELOPMENT_MANUAL.md)

