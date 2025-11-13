# Quick Start: Plugin Development for New Developers

## You Only Need to Write Your Plugin Logic!

As a new developer, you can create a plugin by focusing **only on your visualization logic**. Everything else is handled automatically.

## Minimal Plugin Example

Here's what you actually need to write:

```typescript
import { BasePresentationPlugin } from '@/plugins/presentation/BasePresentationPlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

export default class MySimplePlugin extends BasePresentationPlugin {
  // 1. Define your plugin metadata (one-time setup)
  readonly metadata: PluginMetadata = {
    id: 'my-simple-plugin',
    name: 'My Simple Plugin',
    version: '1.0.0',
    type: 'chart' as PluginType,
    description: 'A simple plugin example',
    author: 'Your Name',
    capabilities: ['render', 'update', 'resize'],
    category: 'visualization',
    configSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', default: 'My Chart' },
        color: { type: 'string', default: '#409EFF' }
      }
    }
  };

  // 2. Initialize (optional - only if you need to load libraries)
  async initialize(config?: any): Promise<void> {
    this.setConfig(config || {});
    // Load your chart library here if needed
    // this.chartLib = await import('some-chart-library');
  }

  // 3. Render - THIS IS WHERE YOUR LOGIC GOES!
  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    // ✅ Container setup - ONE LINE (handles all styling automatically)
    this.setupContainer(container);
    
    // ✅ Config merging - ONE LINE (merges with data source defaults automatically)
    const mergedConfig = this.mergeConfig(config);
    this.setConfig({ ...this.getConfig(), ...mergedConfig });
    
    // ✅ Data extraction - ONE LINE (handles UnifiedDataSet format automatically)
    const extractedData = this.extractData(data);
    if (extractedData) {
      this.setData(extractedData);
    }

    this.markLoading();
    container.innerHTML = '';

    try {
      // ============================================
      // 🎯 YOUR PLUGIN LOGIC STARTS HERE
      // ============================================
      
      // Example: Simple HTML rendering
      const title = this.getConfig().title || 'My Chart';
      const color = this.getConfig().color || '#409EFF';
      
      container.innerHTML = `
        <div style="
          width: 100%;
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: ${color};
          color: white;
          border-radius: 8px;
        ">
          <h3>${title}</h3>
          <p>Data: ${JSON.stringify(extractedData)}</p>
        </div>
      `;
      
      // OR: Use a chart library
      // const chart = this.chartLib.createChart(container, {
      //   data: extractedData,
      //   config: this.getConfig()
      // });
      // this.chart = chart;
      
      // ============================================
      // 🎯 YOUR PLUGIN LOGIC ENDS HERE
      // ============================================
      
      this.markRendered();
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

  // 4. Update - THIS IS WHERE YOUR UPDATE LOGIC GOES!
  async update(data: any, config?: any): Promise<void> {
    if (!this.getContainer()) return;

    // ✅ Config preservation - ONE LINE (preserves styles during data-only updates)
    if (!this.shouldPreserveConfig(config)) {
      const mergedConfig = this.mergeConfig(config);
      this.setConfig({ ...this.getConfig(), ...mergedConfig });
    }
    
    // ✅ Data extraction - ONE LINE
    if (data) {
      const extractedData = this.extractData(data);
      this.setData(extractedData);
    }

    try {
      // ============================================
      // 🎯 YOUR UPDATE LOGIC STARTS HERE
      // ============================================
      
      // Example: Update the visualization
      const title = this.getConfig().title || 'My Chart';
      const color = this.getConfig().color || '#409EFF';
      
      this.getContainer()!.innerHTML = `
        <div style="
          width: 100%;
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: ${color};
          color: white;
          border-radius: 8px;
        ">
          <h3>${title}</h3>
          <p>Data: ${JSON.stringify(this.getData())}</p>
        </div>
      `;
      
      // OR: Update chart
      // if (this.chart) {
      //   this.chart.update({
      //     data: this.getData(),
      //     config: this.getConfig()
      //   });
      // }
      
      // ============================================
      // 🎯 YOUR UPDATE LOGIC ENDS HERE
      // ============================================
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

  // 5. Resize (optional - only if you need custom resize handling)
  resize(): void {
    const container = this.getContainer();
    if (!container) return;
    
    // ============================================
    // 🎯 YOUR RESIZE LOGIC (if needed)
    // ============================================
    // Most plugins don't need this - container resize is handled automatically
    // Only override if you need custom resize behavior
  }

  // 6. Theme (optional - only if you support themes)
  setTheme(theme: string | object): void {
    // ============================================
    // 🎯 YOUR THEME LOGIC (if needed)
    // ============================================
  }

  // 7. Destroy (optional - only if you need custom cleanup)
  async destroy(): Promise<void> {
    try {
      // ============================================
      // 🎯 YOUR CLEANUP LOGIC (if needed)
      // ============================================
      // Example: Dispose chart
      // if (this.chart) {
      //   this.chart.dispose();
      //   this.chart = null;
      // }
      
      // ✅ Container cleanup - ONE LINE (handles everything automatically)
      await super.destroy();
    } catch (error) {
      this.handleError(error as Error);
    }
  }
}
```

## What You DON'T Need to Worry About

### ❌ Container Styling
**Before**: You had to manually set:
```typescript
container.style.width = '100%';
container.style.height = '100%';
container.style.minHeight = '0';
container.style.minWidth = '0';
container.style.display = 'block';
container.style.boxSizing = 'border-box';
container.style.position = 'relative';
```

**Now**: Just call `this.setupContainer(container)` - **ONE LINE!**

### ❌ Config Merging with Data Sources
**Before**: You had to manually merge:
```typescript
const dataSourceConfig = config.dataSource || config.dataSourceConfig;
const dataSourceMapping = dataSourceConfig?.dataMapping;
if (dataSourceMapping && !merged.dataFormat) {
  merged.dataFormat = {
    xField: dataSourceMapping.xField,
    yField: dataSourceMapping.yField,
    // ... more merging logic
  };
}
```

**Now**: Just call `this.mergeConfig(config)` - **ONE LINE!**

### ❌ Data Format Conversion
**Before**: You had to manually extract:
```typescript
let extractedData = data;
if (data && typeof data === 'object' && 'data' in data && Array.isArray(data.data)) {
  if (data.data[0] && 'value' in data.data[0]) {
    extractedData = data.data[0].value;
  }
  // ... more extraction logic
}
```

**Now**: Just call `this.extractData(data)` - **ONE LINE!**

### ❌ Style Preservation
**Before**: You had to manually check and preserve:
```typescript
if (config && Object.keys(config).length > 0) {
  // Update config
} else {
  // Preserve existing config
}
```

**Now**: Just call `this.shouldPreserveConfig(config)` - **ONE LINE!**

### ❌ Lifecycle Tracking
**Before**: You had to manually track:
```typescript
this.isInitialized = true;
this.isRendered = true;
this.isLoading = false;
```

**Now**: Just call `this.markRendered()`, `this.markLoading()` - **ONE LINE!**

## Real-World Example: Simple Chart Plugin

```typescript
import { BasePresentationPlugin } from '@/plugins/presentation/BasePresentationPlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

export default class SimpleChartPlugin extends BasePresentationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'simple-chart',
    name: 'Simple Chart',
    version: '1.0.0',
    type: 'chart' as PluginType,
    description: 'A simple bar chart',
    author: 'Developer',
    capabilities: ['render', 'update', 'resize'],
    category: 'visualization',
    configSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', default: 'My Chart' },
        barColor: { type: 'string', default: '#409EFF' }
      }
    }
  };

  private chart: any = null; // Your chart instance

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    // ✅ Automatic setup (3 lines)
    this.setupContainer(container);
    const mergedConfig = this.mergeConfig(config);
    this.setConfig({ ...this.getConfig(), ...mergedConfig });
    const extractedData = this.extractData(data);
    if (extractedData) this.setData(extractedData);

    this.markLoading();
    container.innerHTML = '';

    try {
      // 🎯 YOUR LOGIC: Create chart
      const chartData = this.getData();
      const chartConfig = this.getConfig();
      
      // Example: Using a chart library
      // this.chart = new BarChart(container, {
      //   data: chartData,
      //   color: chartConfig.barColor,
      //   title: chartConfig.title
      // });
      
      // Or: Simple HTML visualization
      this.renderSimpleChart(container, chartData, chartConfig);
      
      this.markRendered();
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

  async update(data: any, config?: any): Promise<void> {
    if (!this.getContainer()) return;

    // ✅ Automatic config preservation (2 lines)
    if (!this.shouldPreserveConfig(config)) {
      const mergedConfig = this.mergeConfig(config);
      this.setConfig({ ...this.getConfig(), ...mergedConfig });
    }
    if (data) {
      const extractedData = this.extractData(data);
      this.setData(extractedData);
    }

    try {
      // 🎯 YOUR LOGIC: Update chart
      // if (this.chart) {
      //   this.chart.update(this.getData());
      // }
      
      // Or: Re-render
      this.renderSimpleChart(this.getContainer()!, this.getData(), this.getConfig());
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

  resize(): void {
    // 🎯 YOUR LOGIC: Resize chart (if needed)
    // if (this.chart) {
    //   this.chart.resize();
    // }
  }

  setTheme(theme: string | object): void {
    // 🎯 YOUR LOGIC: Apply theme (if needed)
  }

  async destroy(): Promise<void> {
    // 🎯 YOUR LOGIC: Cleanup
    // if (this.chart) {
    //   this.chart.dispose();
    //   this.chart = null;
    // }
    
    await super.destroy(); // ✅ Automatic cleanup
  }

  // Helper method for your logic
  private renderSimpleChart(container: HTMLElement, data: any, config: any): void {
    container.innerHTML = `
      <div style="padding: 20px;">
        <h3>${config.title || 'Chart'}</h3>
        <div>Data: ${JSON.stringify(data)}</div>
      </div>
    `;
  }
}
```

## Summary: What You Actually Write

### Required (Minimal)
1. **Metadata** - Define your plugin info
2. **render()** - Your visualization logic (~10-20 lines)
3. **update()** - Your update logic (~5-10 lines)

### Optional (Only if needed)
4. **initialize()** - Load libraries
5. **resize()** - Custom resize handling
6. **setTheme()** - Theme support
7. **destroy()** - Custom cleanup

### Automatic (Zero lines of code)
- ✅ Container styling
- ✅ Config merging
- ✅ Data extraction
- ✅ Style preservation
- ✅ Lifecycle tracking
- ✅ Error handling
- ✅ Container cleanup

## Next Steps

1. **Copy the template**: `src/plugins/templates/presentation-plugin-template/`
2. **Replace the class name** and metadata
3. **Add your rendering logic** in `render()`
4. **Add your update logic** in `update()`
5. **That's it!** Everything else is handled automatically.

## Need Help?

- See `src/plugins/templates/presentation-plugin-template/src/index.ts` for a complete example
- Check `docs/PLUGIN_DEVELOPMENT_MANUAL.md` for detailed documentation
- Look at existing plugins in `src/plugins/presentation/` for real-world examples

**Happy coding! Focus on your logic, we handle the rest!** 🚀

