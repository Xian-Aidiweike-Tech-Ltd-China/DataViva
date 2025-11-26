# 插件开发手册

## 目录

1. [介绍](#介绍)
2. [插件架构](#插件架构)
3. [快速开始](#快速开始)
4. [插件结构](#插件结构)
5. [基类](#基类)
6. [插件生命周期](#插件生命周期)
7. [数据处理](#数据处理)
8. [通信](#通信)
9. [配置](#配置)
10. [最佳实践](#最佳实践)
11. [示例](#示例)
12. [故障排除](#故障排除)
13. [高级主题](#高级主题)

---

## 介绍

### 什么是插件？

插件是一个自包含的模块，用于扩展平台的功能。插件可以是：
- **可视化插件**：将数据渲染为图表、表格、地图等
- **数据源插件**：从各种源获取数据
- **工具插件**：提供辅助函数和工具

### 为什么使用插件？

- **可扩展性**：在不修改核心代码的情况下添加新功能
- **模块化**：每个插件都是独立且可重用的
- **可维护性**：清晰的关注点分离
- **可重用性**：插件可以在多个仪表板中使用

### 插件类别

#### 可视化插件
- **位置**：`src/plugins/visualization/`
- **目的**：渲染数据的可视化表示
- **示例**：图表、表格、地图、面板、控件

#### 数据源插件
- **位置**：`src/plugins/data-source/`
- **目的**：获取和提供数据
- **示例**：HTTP API、静态数据、数据库

---

## 插件架构

### 插件系统概述

```
┌─────────────────────────────────────────┐
│         插件注册表                       │
│  （从列表自动发现插件）                  │
└──────────────────┬──────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────┐
│         插件加载器                       │
│  （静态加载插件类）                      │
└──────────────────┬──────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────┐
│      插件实例管理器                      │
│  （创建和管理插件实例）                  │
└──────────────────┬──────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────┐
│         插件渲染器                      │
│  （在容器中渲染插件）                    │
└─────────────────────────────────────────┘
```

### 插件注册流程

1. **插件列表文件** (`plugin-list.ts`) 定义插件元数据
2. **插件索引** (`src/plugins/index.ts`) 导入插件列表
3. **插件加载器** 发现并加载插件类
4. **插件注册表** 通过验证注册插件
5. **插件实例** 在需要时创建

---

## 快速开始

### 先决条件

- Node.js 18+ 和 Yarn
- TypeScript 知识
- Vue 3 基础（用于可视化插件）
- 了解平台架构

### 快速开始：创建插件

#### 选项1：使用插件创建工具

```bash
yarn create-plugin
```

按照提示：
1. 选择插件类型（可视化/数据源）
2. 输入插件名称和 ID
3. 选择模板
4. 生成插件结构

#### 选项2：手动创建

1. **创建插件目录**：
```bash
mkdir -p src/plugins/visualization/my-plugin/src
```

2. **创建插件元数据** (`src/metadata.ts`)：
```typescript
/**
 * 我的插件元数据
 * 
 * 此文件包含插件元数据 - 单一数据源。
 * 它被插件类和 plugin-list.ts 导入以避免重复。
 */

import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
import { MY_PLUGIN_SCHEMA } from './schemas';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'my-plugin',
  name: '我的插件',
  version: '0.1.0',
  type: 'chart' as PluginType,
  description: '我的自定义插件',
  author: '您的姓名',
  capabilities: ['render', 'update', 'resize'],
  category: 'presentation',
  configSchema: MY_PLUGIN_SCHEMA
};
```

3. **创建插件类** (`src/index.ts`)：
```typescript
import { BasePresentationPlugin } from '../../BasePresentationPlugin';
import { PLUGIN_METADATA } from './metadata';

export default class MyPlugin extends BasePresentationPlugin {
  readonly metadata = PLUGIN_METADATA;

  async initialize(config?: any): Promise<void> { /* ... */ }
  async render(container: HTMLElement, data: any, config?: any): Promise<void> { /* ... */ }
  async update(data: any, config?: any): Promise<void> { /* ... */ }
  async destroy(): Promise<void> { /* ... */ }
  resize(): void { /* ... */ }
  setTheme(theme: string | object): void { /* ... */ }
}
```

4. **创建插件列表** (`plugin-list.ts`)：
```typescript
/**
 * 我的插件列表配置
 * 
 * 此文件使用 metadata.ts 作为单一数据源。
 * 仅定义插件列表特定字段（importPath, icon, tags）。
 */

import MyPlugin from './src/index';
import { PLUGIN_METADATA } from './src/metadata';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  // 从 metadata.ts 展开所有元数据字段
  ...PLUGIN_METADATA,
  // 确保 category 已定义（PluginListConfig 要求）
  category: PLUGIN_METADATA.category || 'presentation',
  // 仅插件列表特定字段
  importPath: './src/index',
  icon: '📊',
  tags: ['chart', 'visualization']
};

export const pluginClass = MyPlugin;
export default { pluginList, pluginClass };
```

> **注意**：有关元数据架构的详细信息，请参阅[插件元数据系统](./PLUGIN_METADATA_CN.md)。

4. **注册插件** (`src/plugins/index.ts`)：
```typescript
import myPluginList from './visualization/my-plugin/plugin-list';

export const pluginLists = [
  // ... 现有插件
  myPluginList.pluginList,
];

export const pluginClasses = {
  // ... 现有插件
  'my-plugin': myPluginList.pluginClass,
};
```

---

## 插件结构

### 必需文件

```
my-plugin/
├── src/
│   ├── metadata.ts           # 插件元数据（必需）
│   └── index.ts              # 主插件类（必需）
├── plugin-list.ts            # 插件注册（必需）
├── package.json              # 插件元数据（必需）
└── README.md                 # 文档（推荐）
```

### 可选文件

```
my-plugin/
├── src/
│   ├── components/           # Vue 组件（可选）
│   │   └── index.ts
│   ├── utils/               # 工具函数（可选）
│   │   └── index.ts
│   ├── types/               # TypeScript 类型（可选）
│   │   └── index.ts
│   ├── schemas/             # 配置架构（可选）
│   │   └── index.ts
│   └── services/            # 外部集成（可选）
│       └── index.ts
├── tests/                   # 单元测试（可选）
│   └── index.test.ts
├── manifest.json            # 插件清单（可选）
└── README.md                # 文档
```

### 文件描述

#### `src/metadata.ts`（必需）
导出 `PLUGIN_METADATA` 的插件元数据文件。这是插件信息的单一数据源，被插件类和 `plugin-list.ts` 导入。详细信息请参阅[插件元数据系统](./PLUGIN_METADATA_CN.md)。

#### `src/index.ts`（必需）
扩展 `BasePlugin` 或 `BasePresentationPlugin` 的主插件类。从 `metadata.ts` 导入并使用 `PLUGIN_METADATA`。

#### `plugin-list.ts`（必需）
导出 `pluginList` 和 `pluginClass` 的插件注册文件。从 `metadata.ts` 导入 `PLUGIN_METADATA` 并将其展开到 `pluginList` 中，仅添加插件列表特定字段（importPath, icon, tags）。

#### `package.json`（必需）
包含名称、版本、依赖项的插件元数据。

#### `components/`（可选）
用于渲染 UI 的 Vue 组件。

#### `utils/`（可选）
特定于插件的工具函数。

#### `types/`（可选）
TypeScript 类型定义。

#### `schemas/`（可选）
用于验证的配置架构。

#### `theme-contribution.ts`（可选）
插件主题贡献文件，为插件提供默认样式。详细信息请参阅 [插件主题贡献](./PLUGIN_THEME_CONTRIBUTIONS.zh-CN.md)。

#### `theme/`（可选）
包含主题贡献 JSON 文件的目录（`theme-contribution.ts` 的替代方案）。

---

## 基类

### BasePlugin

**位置**：`src/plugins/base/BasePlugin.ts`

**所有插件的基础类**。

#### 属性

```typescript
abstract readonly metadata: PluginMetadata;
protected container?: HTMLElement;
protected currentData?: UnifiedDataSet;
protected currentConfig?: any;
```

#### 必需方法

```typescript
abstract initialize(context?, config?): Promise<void>
abstract render(container, data, config?): Promise<void>
abstract update(data, config?): Promise<void>
abstract destroy(): Promise<void>
```

#### 辅助方法

**数据转换**：
```typescript
protected async transformData(
  rawData: any,
  sourceType: string,
  options?: { dataId?, dataName?, source?, version? }
): Promise<UnifiedDataSet>

protected validateData(data: UnifiedDataSet): DataValidationResult
```

**插件通信**：
```typescript
protected async requestFromPlugin<T>(
  targetPluginId: string,
  method: string,
  parameters?: any[],
  options?: { timeout?, priority? }
): Promise<T>

protected broadcastToPlugins(
  topic: string,
  payload: any,
  options?: { scope?, priority?, ttl? }
): void

protected subscribeToBroadcasts(
  topic: string,
  callback: (payload: any) => void,
  options?: { scope? }
): () => void
```

**事件**：
```typescript
protected handleInteraction(
  interactionType: 'click' | 'hover' | 'select' | ...,
  elementId?: string,
  data?: any,
  coordinates?: { x: number, y: number }
): void

protected emitTypedEvent<T extends PluginEvent>(event: T): void
protected onTypedEvent<T>(eventType: T, callback: (event) => void): void
```

**工具**：
```typescript
protected debounce<T>(func: T, wait: number): T
protected throttle<T>(func: T, limit: number): T
protected deepClone<T>(obj: T): T
protected deepEqual(obj1: any, obj2: any): boolean
protected generateId(): string
```

### BaseVisualizationPlugin

**位置**：`src/plugins/visualization/BaseVisualizationPlugin.ts`

**扩展 BasePlugin 用于可视化插件**。

#### 附加方法

```typescript
abstract resize(): void
abstract setTheme(theme: string | object): void
```

#### 使用示例

```typescript
export default class MyChartPlugin extends BaseVisualizationPlugin {
  readonly metadata: PluginMetadata = { /* ... */ };

  async initialize(config?: any): Promise<void> {
    // 初始化图表库
  }

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    // 渲染图表
  }

  async update(data: any, config?: any): Promise<void> {
    // 更新图表数据
  }

  resize(): void {
    // 处理调整大小
  }

  setTheme(theme: string | object): void {
    // 应用主题
  }

  async destroy(): Promise<void> {
    // 清理
  }
}
```

---

## 插件生命周期

### 生命周期阶段

```
1. 注册
   ↓
2. 实例化
   ↓
3. 初始化（initialize()）
   ↓
4. 渲染（render()）
   ↓
5. 更新（update()）
   ↓
6. 销毁（destroy()）
```

### 阶段详情

#### 1. 注册

**何时**：发现插件并在系统中注册。

**发生什么**：
- 导入插件列表文件
- 验证插件元数据
- 在插件注册表中注册插件类

**开发者操作**：无（自动）。

#### 2. 实例化

**何时**：需要插件实例（仪表板加载）。

**发生什么**：
- 实例化插件类：`new PluginClass()`
- 创建插件实例

**开发者操作**：无（自动）。

#### 3. 初始化

**何时**：调用 `initialize()`。

**目的**：设置插件、加载依赖项、准备渲染。

**示例**：
```typescript
async initialize(context?: any, config?: any): Promise<void> {
  // 加载外部库
  this.chartLibrary = await import('some-chart-library');
  
  // 设置配置
  this.setConfig(config || this.getDefaultConfig());
  
  // 验证配置
  if (!this.validateConfig(this.getConfig())) {
    throw new Error('无效配置');
  }
  
  // 初始化状态
  this.isInitialized = true;
}
```

#### 4. 渲染

**何时**：调用 `render()`。

**目的**：在容器中使用数据渲染插件。

**示例**：
```typescript
async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  // 验证容器
  if (!container) {
    throw new Error('容器是必需的');
  }

  // 存储容器引用
  this.container = container;

  // 合并配置
  this.setConfig({ ...this.getConfig(), ...config });

  // 存储数据
  if (data) {
    this.setData(data);
  }

  // 清空容器
  container.innerHTML = '';

  // 渲染可视化
  const chart = this.chartLibrary.createChart(container, {
    data: this.getData(),
    config: this.getConfig()
  });

  // 存储图表实例
  this.chart = chart;
}
```

#### 5. 更新

**何时**：调用 `update()`（数据或配置更改）。

**目的**：使用新数据或配置更新可视化。

**示例**：
```typescript
async update(data: any, config?: any): Promise<void> {
  if (!this.container || !this.chart) {
    return;
  }

  // 更新配置
  if (config) {
    this.setConfig({ ...this.getConfig(), ...config });
  }

  // 更新数据
  if (data) {
    this.setData(data);
  }

  // 更新图表
  this.chart.update({
    data: this.getData(),
    config: this.getConfig()
  });
}
```

#### 6. 销毁

**何时**：调用 `destroy()`（插件被移除）。

**目的**：清理资源、移除事件监听器、释放对象。

**示例**：
```typescript
async destroy(): Promise<void> {
  // 释放图表
  if (this.chart) {
    this.chart.dispose();
    this.chart = null;
  }

  // 移除事件监听器
  if (this.resizeHandler) {
    window.removeEventListener('resize', this.resizeHandler);
    this.resizeHandler = null;
  }

  // 清空容器
  if (this.container) {
    this.container.innerHTML = '';
  }

  // 重置状态
  this.isInitialized = false;
}
```

---

## 数据处理

### 数据格式

#### UnifiedDataSet 格式

所有数据通过 UnifiedDataSet 格式流动：

```typescript
interface UnifiedDataSet {
  id: string;
  name: string;
  source: string;
  version: string;
  timestamp: number;
  metadata: {
    totalRecords: number;
    fields: Field[];
    dataQuality: 'excellent' | 'good' | 'fair' | 'poor';
  };
  data: any[];
  schema?: any;
}
```

#### 接收数据

**在 render() 和 update() 中**：
```typescript
async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  // 数据可能是 UnifiedDataSet 或已转换
  if (data) {
    this.setData(data);
  }

  // 使用数据
  const chartData = this.transformDataForChart(this.getData());
  this.renderChart(chartData);
}
```

#### 转换数据

**使用数据适配器**：
```typescript
import { UniversalDataMapper } from '@/core/data-adapters';

const result = UniversalDataMapper.mapData(unifiedData, {
  chartType: 'bar',
  dataFormat: {
    xField: 'category',
    yField: 'value'
  }
});
```

#### 数据验证

**验证数据质量**：
```typescript
const validation = this.validateData(unifiedData);
if (validation.errors.length > 0) {
  console.error('数据验证错误：', validation.errors);
}
```

---

## 通信

### 通信模式

#### 1. 请求/响应

**用例**：与特定插件的直接通信。

```typescript
// 从另一个插件请求数据
const data = await this.requestFromPlugin(
  'data-source-plugin-id',
  'getData',
  [{ source: 'api-endpoint' }],
  { timeout: 5000 }
);
```

#### 2. 广播/订阅

**用例**：一个插件通知多个插件。

```typescript
// 发布者
this.broadcastToPlugins('data-refresh', {
  source: 'button-click',
  timestamp: Date.now()
}, {
  scope: 'dashboard',
  priority: 'high'
});

// 订阅者
const unsubscribe = this.subscribeToBroadcasts(
  'data-refresh',
  (payload) => {
    console.log('请求数据刷新：', payload);
    this.refreshData();
  },
  { scope: 'dashboard' }
);

// 清理
this.on('destroy', () => {
  unsubscribe();
});
```

#### 3. 类型化事件

**用例**：具有类型安全性的平台范围事件。

```typescript
// 发出交互事件
this.handleInteraction('click', 'button-id', {
  action: 'refresh'
});

// 监听数据更新事件
this.onTypedEvent('data:updated', (event) => {
  console.log('数据已更新：', event.data);
  this.update(event.data);
});
```

---

## 配置

### 配置架构

**在 `plugin-list.ts` 中定义**：
```typescript
export const pluginList: PluginListConfig = {
  // ...
  configSchema: {
    type: 'object',
    properties: {
      title: {
        type: 'string',
        description: '图表标题',
        default: '我的图表'
      },
      showLegend: {
        type: 'boolean',
        description: '显示图例',
        default: true
      },
      colors: {
        type: 'array',
        items: { type: 'string' },
        description: '调色板',
        default: ['#409EFF', '#67C23A', '#E6A23C']
      }
    },
    required: ['title']
  }
};
```

### 访问配置

```typescript
// 获取当前配置
const config = this.getConfig();

// 设置配置
this.setConfig({ ...config, title: '新标题' });

// 获取插件默认值（通过 getPluginDefaults()）
protected getPluginDefaults(): any {
  return { ...myPluginDefaults };
}

// 验证配置
if (!this.validateConfig(config)) {
  throw new Error('无效配置');
}
```

### 插件默认值

每个插件应该在 `src/config/defaults.ts` 中定义默认值，并通过覆盖 `getPluginDefaults()` 方法提供：

```typescript
// src/config/defaults.ts
export const myPluginDefaults = {
  title: 'My Plugin',
  cardStyle: {
    borderRadius: '8px',
    padding: '16px'
  }
};

// src/index.ts
import { myPluginDefaults } from './config/defaults';

export default class MyPlugin extends BasePresentationPlugin {
  protected getPluginDefaults(): any {
    return { ...myPluginDefaults };
  }
}
```

**优先级顺序（从高到低）：**
1. **仪表板 JSON 模式** - 用户配置（最高优先级）
2. **内置主题** - 主题特定样式（`theme.commonStyles[pluginType]`）
3. **数据源默认值** - 来自数据源 `dataMapping`
4. **插件默认值** - 基础默认值（`getPluginDefaults()`）

详细信息请参阅[样式系统架构](../core-mechanisms/STYLING_SYSTEM_CN.md)。

### 配置验证

**覆盖 `validateConfig()`**：
```typescript
validateConfig(config: any): boolean {
  if (!config || typeof config !== 'object') {
    return false;
  }

  // 验证必需字段
  if (!config.title || typeof config.title !== 'string') {
    return false;
  }

  // 验证类型
  if (config.showLegend !== undefined && typeof config.showLegend !== 'boolean') {
    return false;
  }

  return true;
}
```

---

## 最佳实践

### 1. 插件组织

- ✅ 保持插件代码自包含
- ✅ 在插件内使用相对导入
- ✅ 导出清晰的默认类
- ✅ 分离关注点（组件、工具、类型）

### 2. 错误处理

```typescript
async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  try {
    // 渲染逻辑
  } catch (error) {
    console.error(`[${this.metadata.id}] 渲染错误：`, error);
    this.handleError(error);
    this.showError(container, '渲染可视化失败');
  }
}
```

### 3. 资源清理

```typescript
async destroy(): Promise<void> {
  // 移除事件监听器
  if (this.resizeObserver) {
    this.resizeObserver.disconnect();
    this.resizeObserver = null;
  }

  // 清除定时器
  if (this.updateTimer) {
    clearInterval(this.updateTimer);
    this.updateTimer = null;
  }

  // 释放外部库
  if (this.chart) {
    this.chart.dispose();
    this.chart = null;
  }

  // 清空 DOM
  if (this.container) {
    this.container.innerHTML = '';
  }
}
```

### 4. 性能优化

- ✅ 防抖调整大小处理器
- ✅ 缓存计算值
- ✅ 对大数据集使用虚拟滚动
- ✅ 优化重新渲染
- ✅ 延迟加载重依赖项

**示例**：
```typescript
private resizeHandler = this.debounce(() => {
  if (this.chart) {
    this.chart.resize();
  }
}, 300);
```

### 5. 类型安全

```typescript
// 定义类型
interface MyPluginConfig {
  title: string;
  showLegend: boolean;
  colors: string[];
}

// 使用类型
async render(container: HTMLElement, data: any, config?: MyPluginConfig): Promise<void> {
  const typedConfig = config as MyPluginConfig;
  // ...
}
```

### 6. 文档

```typescript
/**
 * 我的自定义插件
 * 
 * 将数据渲染为自定义可视化。
 * 
 * @example
 * ```typescript
 * const plugin = new MyPlugin();
 * await plugin.initialize({ title: '我的图表' });
 * await plugin.render(container, data);
 * ```ts
 */
export default class MyPlugin extends BaseVisualizationPlugin {
  // ...
}
```

---

## 示例

### 示例1：简单图表插件

```typescript
import { BaseVisualizationPlugin } from '../../BaseVisualizationPlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

export default class SimpleChartPlugin extends BaseVisualizationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'simple-chart',
    name: '简单图表',
    version: '1.0.0',
    type: 'chart' as PluginType,
    description: '一个简单的图表可视化',
    author: '开发者',
    capabilities: ['render', 'update', 'resize'],
    category: 'visualization',
    configSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', default: '图表' },
        height: { type: 'number', default: 400 }
      }
    }
  };

  private chart?: HTMLCanvasElement;
  private ctx?: CanvasRenderingContext2D;

  async initialize(config?: any): Promise<void> {
    this.setConfig(config || {});
  }

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    this.container = container;
    this.setConfig({ ...this.getConfig(), ...config });

    container.innerHTML = '';
    
    const canvas = document.createElement('canvas');
    canvas.width = container.clientWidth;
    canvas.height = this.getConfig().height || 400;
    
    this.chart = canvas;
    this.ctx = canvas.getContext('2d')!;
    
    container.appendChild(canvas);
    
    if (data) {
      this.renderChart(data);
    }
  }

  private renderChart(data: any): void {
    if (!this.ctx) return;
    
    const ctx = this.ctx;
    const width = this.chart!.width;
    const height = this.chart!.height;
    
    // 清空画布
    ctx.clearRect(0, 0, width, height);
    
    // 绘制图表
    // ... 图表绘制逻辑
  }

  async update(data: any, config?: any): Promise<void> {
    if (config) {
      this.setConfig({ ...this.getConfig(), ...config });
    }
    if (data) {
      this.renderChart(data);
    }
  }

  resize(): void {
    if (this.chart && this.container) {
      this.chart.width = this.container.clientWidth;
      this.chart.height = this.getConfig().height || 400;
      if (this.getData()) {
        this.renderChart(this.getData());
      }
    }
  }

  setTheme(theme: string | object): void {
    // 应用主题
  }

  async destroy(): Promise<void> {
    if (this.chart) {
      this.chart.remove();
      this.chart = undefined;
      this.ctx = undefined;
    }
  }
}
```ts

---

## 故障排除

### 常见问题

#### 插件未找到

**问题**：`Plugin not found: my-plugin`

**解决方案**：
1. 检查插件目录中是否存在 `plugin-list.ts`
2. 验证在 `src/plugins/index.ts` 中的注册
3. 确保两个文件中的插件 ID 匹配
4. 检查插件类导出是否正确

#### 导入错误

**问题**：`Cannot import plugin class`

**解决方案**：
1. 检查 `src/index.ts` 是否导出默认类
2. 验证 `plugin-list.ts` 中的导入使用相对路径
3. 确保所有依赖项都已安装
4. 检查 TypeScript 编译错误

#### 配置不工作

**问题**：配置未应用

**解决方案**：
1. 检查 `configSchema` 是否正确定义
2. 验证 `validateConfig()` 返回 true
3. 检查配置在 `render()` 中是否正确合并
4. 确保设置了默认值

#### 渲染问题

**问题**：插件未渲染

**解决方案**：
1. 检查容器元素是否有效
2. 验证数据格式是否正确
3. 检查控制台中的 JavaScript 错误
4. 确保在 `initialize()` 之后调用 `render()`

#### 内存泄漏

**问题**：内存使用随时间增加

**解决方案**：
1. 确保在 `destroy()` 中移除所有事件监听器
2. 清除间隔和定时器
3. 释放外部库实例
4. 清除 DOM 引用

---

## 高级主题

### 插件主题贡献

插件可以提供默认值，这些默认值会自动与内置主题和仪表板 JSON 合并。这允许插件提供合理的默认值，同时仍允许主题和仪表板作者覆盖它们。

**优先级顺序（从高到低）：**
1. **仪表板 JSON 模式** - 用户配置（最高优先级）
2. **内置主题** - 主题特定样式（`theme.commonStyles[pluginType]`）
3. **插件默认值** - 基础默认值（`src/config/defaults.ts`）

详细信息请参阅[样式系统架构](../core-mechanisms/STYLING_SYSTEM_CN.md)。

**注意**：上述优先级已更新为三层样式系统。请参阅[样式系统架构](../core-mechanisms/STYLING_SYSTEM_CN.md)了解详细信息。

#### 创建主题贡献

在插件的根目录创建 `theme-contribution.ts` 文件：

```typescript
// src/plugins/presentation/my-plugin/theme-contribution.ts
import type { ThemeConfig } from '@/types/dashboard';

const myPluginThemeContribution: Partial<ThemeConfig> = {
  commonStyles: {
    myPlugin: {  // 使用插件 ID 作为键
      cardStyle: {
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderRadius: '12px',
        padding: '16px'
      }
    }
  }
};

export default myPluginThemeContribution;
```

**优势**：
- ✅ 自动发现 - 无需手动注册
- ✅ 为插件提供合理的默认值
- ✅ 主题可以覆盖您的默认值
- ✅ 仪表板 JSON 仍可以覆盖所有内容

详细信息请参阅 [插件主题贡献指南](./PLUGIN_THEME_CONTRIBUTIONS.zh-CN.md)。

### 自定义数据适配器

为特定数据格式创建自定义数据适配器：

```typescript
import { UniversalDataMapper } from '@/core/data-adapters';

class CustomAdapter {
  static mapData(data: UnifiedDataSet, options: any) {
    // 自定义映射逻辑
    return mappedData;
  }
}
```

### 插件依赖

声明插件依赖：

```typescript
readonly metadata: PluginMetadata = {
  // ...
  dependencies: ['required-plugin-id']
};
```

### 动态插件加载

在运行时加载插件：

```typescript
const pluginModule = await import('./my-plugin');
const PluginClass = pluginModule.default;
const instance = new PluginClass();
```

### 插件测试

为插件编写单元测试：

```typescript
import { describe, it, expect } from 'jest';
import MyPlugin from '../src/index';

describe('MyPlugin', () => {
  it('应该正确初始化', async () => {
    const plugin = new MyPlugin();
    await plugin.initialize({ title: '测试' });
    expect(plugin).toBeDefined();
  });

  it('应该正确渲染', async () => {
    const plugin = new MyPlugin();
    const container = document.createElement('div');
    await plugin.initialize();
    await plugin.render(container, { data: [] });
    expect(container.children.length).toBeGreaterThan(0);
  });
});
```

---

## 结论

本手册为可视化平台开发插件提供了全面的指导。遵循最佳实践，使用提供的基类，并利用平台的通信和数据处理功能来创建强大、可扩展的插件。

更多信息，请参阅：
- [平台架构文档](./COMPREHENSIVE_ARCHITECTURE_CN.md)
- [现有插件示例](../src/plugins/visualization/)
- [插件模板](../src/plugins/templates/)

