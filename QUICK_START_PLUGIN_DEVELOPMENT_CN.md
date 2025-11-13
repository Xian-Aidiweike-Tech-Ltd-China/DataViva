# 快速入门：新开发者插件开发指南

## 您只需要编写插件逻辑！

作为新开发者，您可以专注于**可视化逻辑**来创建插件。其他所有内容都会自动处理。

## 最小插件示例

以下是您实际需要编写的内容：

```typescript
import { BasePresentationPlugin } from '@/plugins/presentation/BasePresentationPlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

export default class MySimplePlugin extends BasePresentationPlugin {
  // 1. 定义插件元数据（一次性设置）
  readonly metadata: PluginMetadata = {
    id: 'my-simple-plugin',
    name: '我的简单插件',
    version: '1.0.0',
    type: 'chart' as PluginType,
    description: '一个简单的插件示例',
    author: '您的名字',
    capabilities: ['render', 'update', 'resize'],
    category: 'visualization',
    configSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', default: '我的图表' },
        color: { type: 'string', default: '#409EFF' }
      }
    }
  };

  // 2. 初始化（可选 - 仅在需要加载库时）
  async initialize(config?: any): Promise<void> {
    this.setConfig(config || {});
    // 如果需要，在此处加载您的图表库
    // this.chartLib = await import('some-chart-library');
  }

  // 3. 渲染 - 这是您的逻辑所在！
  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    // ✅ 容器设置 - 一行代码（自动处理所有样式）
    this.setupContainer(container);
    
    // ✅ 配置合并 - 一行代码（自动与数据源默认值合并）
    const mergedConfig = this.mergeConfig(config);
    this.setConfig({ ...this.getConfig(), ...mergedConfig });
    
    // ✅ 数据提取 - 一行代码（自动处理 UnifiedDataSet 格式）
    const extractedData = this.extractData(data);
    if (extractedData) {
      this.setData(extractedData);
    }

    this.markLoading();
    container.innerHTML = '';

    try {
      // ============================================
      // 🎯 您的插件逻辑从这里开始
      // ============================================
      
      // 示例：简单的 HTML 渲染
      const title = this.getConfig().title || '我的图表';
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
          <p>数据: ${JSON.stringify(extractedData)}</p>
        </div>
      `;
      
      // 或者：使用图表库
      // const chart = this.chartLib.createChart(container, {
      //   data: extractedData,
      //   config: this.getConfig()
      // });
      // this.chart = chart;
      
      // ============================================
      // 🎯 您的插件逻辑到这里结束
      // ============================================
      
      this.markRendered();
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

  // 4. 更新 - 这是您的更新逻辑所在！
  async update(data: any, config?: any): Promise<void> {
    if (!this.getContainer()) return;

    // ✅ 配置保留 - 一行代码（在仅数据更新时保留样式）
    if (!this.shouldPreserveConfig(config)) {
      const mergedConfig = this.mergeConfig(config);
      this.setConfig({ ...this.getConfig(), ...mergedConfig });
    }
    
    // ✅ 数据提取 - 一行代码
    if (data) {
      const extractedData = this.extractData(data);
      this.setData(extractedData);
    }

    try {
      // ============================================
      // 🎯 您的更新逻辑从这里开始
      // ============================================
      
      // 示例：更新可视化
      const title = this.getConfig().title || '我的图表';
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
          <p>数据: ${JSON.stringify(this.getData())}</p>
        </div>
      `;
      
      // 或者：更新图表
      // if (this.chart) {
      //   this.chart.update({
      //     data: this.getData(),
      //     config: this.getConfig()
      //   });
      // }
      
      // ============================================
      // 🎯 您的更新逻辑到这里结束
      // ============================================
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

  // 5. 调整大小（可选 - 仅在需要自定义调整大小处理时）
  resize(): void {
    const container = this.getContainer();
    if (!container) return;
    
    // ============================================
    // 🎯 您的调整大小逻辑（如果需要）
    // ============================================
    // 大多数插件不需要这个 - 容器调整大小会自动处理
    // 仅在需要自定义调整大小行为时覆盖
  }

  // 6. 主题（可选 - 仅在支持主题时）
  setTheme(theme: string | object): void {
    // ============================================
    // 🎯 您的主题逻辑（如果需要）
    // ============================================
  }

  // 7. 销毁（可选 - 仅在需要自定义清理时）
  async destroy(): Promise<void> {
    try {
      // ============================================
      // 🎯 您的清理逻辑（如果需要）
      // ============================================
      // 示例：释放图表
      // if (this.chart) {
      //   this.chart.dispose();
      //   this.chart = null;
      // }
      
      // ✅ 容器清理 - 一行代码（自动处理所有内容）
      await super.destroy();
    } catch (error) {
      this.handleError(error as Error);
    }
  }
}
```

## 您不需要担心的事情

### ❌ 容器样式
**之前**：您必须手动设置：
```typescript
container.style.width = '100%';
container.style.height = '100%';
container.style.minHeight = '0';
container.style.minWidth = '0';
container.style.display = 'block';
container.style.boxSizing = 'border-box';
container.style.position = 'relative';
```

**现在**：只需调用 `this.setupContainer(container)` - **一行代码！**

### ❌ 与数据源的配置合并
**之前**：您必须手动合并：
```typescript
const dataSourceConfig = config.dataSource || config.dataSourceConfig;
const dataSourceMapping = dataSourceConfig?.dataMapping;
if (dataSourceMapping && !merged.dataFormat) {
  merged.dataFormat = {
    xField: dataSourceMapping.xField,
    yField: dataSourceMapping.yField,
    // ... 更多合并逻辑
  };
}
```

**现在**：只需调用 `this.mergeConfig(config)` - **一行代码！**

### ❌ 数据格式转换
**之前**：您必须手动提取：
```typescript
let extractedData = data;
if (data && typeof data === 'object' && 'data' in data && Array.isArray(data.data)) {
  if (data.data[0] && 'value' in data.data[0]) {
    extractedData = data.data[0].value;
  }
  // ... 更多提取逻辑
}
```

**现在**：只需调用 `this.extractData(data)` - **一行代码！**

### ❌ 样式保留
**之前**：您必须手动检查和保留：
```typescript
if (config && Object.keys(config).length > 0) {
  // 更新配置
} else {
  // 保留现有配置
}
```

**现在**：只需调用 `this.shouldPreserveConfig(config)` - **一行代码！**

### ❌ 生命周期跟踪
**之前**：您必须手动跟踪：
```typescript
this.isInitialized = true;
this.isRendered = true;
this.isLoading = false;
```

**现在**：只需调用 `this.markRendered()`, `this.markLoading()` - **一行代码！**

## 真实世界示例：简单图表插件

```typescript
import { BasePresentationPlugin } from '@/plugins/presentation/BasePresentationPlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

export default class SimpleChartPlugin extends BasePresentationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'simple-chart',
    name: '简单图表',
    version: '1.0.0',
    type: 'chart' as PluginType,
    description: '一个简单的柱状图',
    author: '开发者',
    capabilities: ['render', 'update', 'resize'],
    category: 'visualization',
    configSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', default: '我的图表' },
        barColor: { type: 'string', default: '#409EFF' }
      }
    }
  };

  private chart: any = null; // 您的图表实例

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    // ✅ 自动设置（3 行）
    this.setupContainer(container);
    const mergedConfig = this.mergeConfig(config);
    this.setConfig({ ...this.getConfig(), ...mergedConfig });
    const extractedData = this.extractData(data);
    if (extractedData) this.setData(extractedData);

    this.markLoading();
    container.innerHTML = '';

    try {
      // 🎯 您的逻辑：创建图表
      const chartData = this.getData();
      const chartConfig = this.getConfig();
      
      // 示例：使用图表库
      // this.chart = new BarChart(container, {
      //   data: chartData,
      //   color: chartConfig.barColor,
      //   title: chartConfig.title
      // });
      
      // 或者：简单的 HTML 可视化
      this.renderSimpleChart(container, chartData, chartConfig);
      
      this.markRendered();
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

  async update(data: any, config?: any): Promise<void> {
    if (!this.getContainer()) return;

    // ✅ 自动配置保留（2 行）
    if (!this.shouldPreserveConfig(config)) {
      const mergedConfig = this.mergeConfig(config);
      this.setConfig({ ...this.getConfig(), ...mergedConfig });
    }
    if (data) {
      const extractedData = this.extractData(data);
      this.setData(extractedData);
    }

    try {
      // 🎯 您的逻辑：更新图表
      // if (this.chart) {
      //   this.chart.update(this.getData());
      // }
      
      // 或者：重新渲染
      this.renderSimpleChart(this.getContainer()!, this.getData(), this.getConfig());
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

  resize(): void {
    // 🎯 您的逻辑：调整图表大小（如果需要）
    // if (this.chart) {
    //   this.chart.resize();
    // }
  }

  setTheme(theme: string | object): void {
    // 🎯 您的逻辑：应用主题（如果需要）
  }

  async destroy(): Promise<void> {
    // 🎯 您的逻辑：清理
    // if (this.chart) {
    //   this.chart.dispose();
    //   this.chart = null;
    // }
    
    await super.destroy(); // ✅ 自动清理
  }

  // 您的逻辑的辅助方法
  private renderSimpleChart(container: HTMLElement, data: any, config: any): void {
    container.innerHTML = `
      <div style="padding: 20px;">
        <h3>${config.title || '图表'}</h3>
        <div>数据: ${JSON.stringify(data)}</div>
      </div>
    `;
  }
}
```

## 总结：您实际编写的内容

### 必需（最少）
1. **元数据** - 定义您的插件信息
2. **render()** - 您的可视化逻辑（约 10-20 行）
3. **update()** - 您的更新逻辑（约 5-10 行）

### 可选（仅在需要时）
4. **initialize()** - 加载库
5. **resize()** - 自定义调整大小处理
6. **setTheme()** - 主题支持
7. **destroy()** - 自定义清理

### 自动（零行代码）
- ✅ 容器样式
- ✅ 配置合并
- ✅ 数据提取
- ✅ 样式保留
- ✅ 生命周期跟踪
- ✅ 错误处理
- ✅ 容器清理

## 下一步

1. **复制模板**：`src/plugins/templates/presentation-plugin-template/`
2. **替换类名**和元数据
3. **在 `render()` 中添加您的渲染逻辑**
4. **在 `update()` 中添加您的更新逻辑**
5. **完成！** 其他所有内容都会自动处理。

## 需要帮助？

- 查看 `src/plugins/templates/presentation-plugin-template/src/index.ts` 获取完整示例
- 查看 `docs/PLUGIN_DEVELOPMENT_MANUAL.md` 获取详细文档
- 查看 `src/plugins/presentation/` 中的现有插件获取真实世界示例

**祝编码愉快！专注于您的逻辑，我们处理其余部分！** 🚀

