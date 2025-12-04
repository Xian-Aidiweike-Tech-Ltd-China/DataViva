# Presentation Plugin Template

This is a template for creating new visualization/presentation plugins for the DataViva platform.

## 🎯 Quick Start

1. **Copy this template** to your plugin directory:
   ```bash
   cp -r src/plugins/templates/presentation-plugin-template src/plugins/presentation/my-new-plugin
   ```

2. **Update the files**:
   - `src/index.ts` - Replace class name and add your plugin logic
   - `src/metadata.ts` - Update plugin metadata (single source of truth)
   - `plugin-list.ts` - Update plugin-list specific fields (icon, tags)
   - `package.json` - Update package name and description

3. **That's it!** Your plugin will be **automatically discovered** and registered.
   
   The platform uses automatic plugin discovery via `import.meta.glob`, so you don't need to manually register your plugin. Just make sure:
   - ✅ Your plugin has a `plugin-list.ts` file (already included in template)
   - ✅ Your plugin is in the correct directory (`src/plugins/presentation/` for presentation plugins)
   - ✅ Your plugin exports both `pluginList` and `pluginClass` from `plugin-list.ts`
   
   The plugin will be automatically loaded when the platform starts!

## 📁 File Structure

```
my-new-plugin/
├── src/
│   └── index.ts          # Main plugin class (YOUR LOGIC GOES HERE)
├── plugin-list.ts        # Plugin registration (REQUIRED)
├── package.json          # Package metadata
└── README.md            # This file
```

## 🎯 What You Need to Write

### 1. Plugin Metadata (`plugin-list.ts`)

Update the `pluginList` object with your plugin information:

```typescript
export const pluginList: PluginListConfig = {
  id: 'my-new-plugin',
  name: 'My New Plugin',
  category: 'presentation',
  type: 'chart',
  // ... rest of config
};
```

### 2. Plugin Logic (`src/index.ts`)

**You only need to focus on your rendering logic!** Everything else is automatic:

```typescript
async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  // ✅ AUTOMATIC: Container setup, config merging, data extraction
  this.setupContainer(container);
  const mergedConfig = this.mergeConfig(config);
  this.setConfig({ ...this.getConfig(), ...mergedConfig });
  const extractedData = this.extractData(data);
  if (extractedData) this.setData(extractedData);

  this.markLoading();
  container.innerHTML = '';

  try {
    // ============================================
    // 🎯 YOUR PLUGIN LOGIC STARTS HERE
    // ============================================
    
    // Just write your visualization code here!
    container.innerHTML = `<div>My Visualization</div>`;
    
    // ============================================
    // 🎯 YOUR PLUGIN LOGIC ENDS HERE
    // ============================================
    
    this.markRendered();
  } catch (error) {
    this.handleError(error as Error);
    throw error;
  }
}
```

## ✅ What's Automatic

The following are handled automatically - **you don't need to write any code for these**:

- ✅ **Container setup**: `setupContainer()` handles all styling (width, height, display, position, etc.)
- ✅ **Config merging**: `mergeConfig()` merges with data source defaults automatically
- ✅ **Data extraction**: `extractData()` handles UnifiedDataSet format conversion automatically
- ✅ **Style preservation**: Styles are preserved during data-only updates automatically
- ✅ **Lifecycle tracking**: `markLoading()`, `markRendered()` track plugin state automatically
- ✅ **Error handling**: `handleError()` provides consistent error handling
- ✅ **Container cleanup**: `super.destroy()` handles container and lifecycle cleanup automatically

## 📚 Examples

### Simple HTML Rendering

```typescript
async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  this.setupContainer(container);
  const mergedConfig = this.mergeConfig(config);
  this.setConfig({ ...this.getConfig(), ...mergedConfig });
  const extractedData = this.extractData(data);
  if (extractedData) this.setData(extractedData);

  this.markLoading();
  container.innerHTML = '';

  try {
    const title = this.getConfig().title || 'My Chart';
    container.innerHTML = `
      <div style="padding: 20px;">
        <h3>${title}</h3>
        <div>${JSON.stringify(extractedData)}</div>
      </div>
    `;
    this.markRendered();
  } catch (error) {
    this.handleError(error as Error);
    throw error;
  }
}
```

### Using a Chart Library

```typescript
private chart: any = null;

async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  this.setupContainer(container);
  const mergedConfig = this.mergeConfig(config);
  this.setConfig({ ...this.getConfig(), ...mergedConfig });
  const extractedData = this.extractData(data);
  if (extractedData) this.setData(extractedData);

  this.markLoading();
  container.innerHTML = '';

  try {
    const chartLib = await import('your-chart-library');
    this.chart = chartLib.createChart(container, {
      data: extractedData,
      config: this.getConfig()
    });
    this.markRendered();
  } catch (error) {
    this.handleError(error as Error);
    throw error;
  }
}

async update(data: any, config?: any): Promise<void> {
  if (!this.getContainer()) return;
  if (!this.shouldPreserveConfig(config)) {
    const mergedConfig = this.mergeConfig(config);
    this.setConfig({ ...this.getConfig(), ...mergedConfig });
  }
  if (data) {
    const extractedData = this.extractData(data);
    this.setData(extractedData);
  }
  if (this.chart) {
    this.chart.update(this.getData());
  }
}
```

### Using Vue Components

```typescript
private vueApp: any = null;

async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  this.setupContainer(container);
  const mergedConfig = this.mergeConfig(config);
  this.setConfig({ ...this.getConfig(), ...mergedConfig });
  const extractedData = this.extractData(data);
  if (extractedData) this.setData(extractedData);

  this.markLoading();
  container.innerHTML = '';

  try {
    const { createApp, h } = await import('vue');
    const MyComponent = await import('./components/MyComponent.vue');
    
    this.vueApp = createApp({
      render: () => h(MyComponent.default, {
        config: this.getConfig(),
        data: extractedData
      })
    });
    
    this.vueApp.mount(container);
    this.markRendered();
  } catch (error) {
    this.handleError(error as Error);
    throw error;
  }
}

async destroy(): Promise<void> {
  if (this.vueApp) {
    this.vueApp.unmount();
    this.vueApp = null;
  }
  await super.destroy();
}
```

## 📖 Documentation

For more detailed information, see:
- [Quick Start Guide](../../../../QUICK_START_PLUGIN_DEVELOPMENT.md)
- [Plugin Development Manual](../../../../docs/PLUGIN_DEVELOPMENT_MANUAL.md)
- [Plugin Development Guide](../../../../docs/PLUGIN_DEVELOPMENT.md)

## 🎉 Happy Coding!

Remember: **Focus on your plugin logic, we handle the rest!**

