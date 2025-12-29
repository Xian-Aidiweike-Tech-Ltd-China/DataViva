# 平台架构综合文档

## 目录

1.  [平台概述](#平台概述)
2.  [架构原则](#架构原则)
3.  [四层架构](#四层架构)
4.  [核心组件](#核心组件)
5.  [插件系统](#插件系统)
6.  [数据流架构](#数据流架构)
7.  [通信系统](#通信系统)
8.  [技术栈](#技术栈)
9.  [平台功能](#平台功能)
10. [开发工作流](#开发工作流)

- - -
## 平台概述

### 什么是这个平台？

这是一个**微内核、插件优先的数据呈现平台**
，用于构建灵活、可扩展的仪表板应用程序。平台通过模块化插件架构为创建数据呈现仪表板提供了坚实的基础。虽然它支持传统的数据可视化（图表、表格、地图），但它超越了可
化，涵盖了多样化的数据呈现方法，包括 GIS、3D 模型、音频和其他创新的数据呈现方式。

### 关键特性

- **微内核架构**：最小化核心，所有功能通过插件提供
- **插件优先设计**：一切都是插件 - 呈现、数据源、工具
- **四层分离**：核心层、数据准备层、表示层和数据源层之间的清晰分离
- **事件驱动通信**：插件通过事件通信，而非直接依赖
- **统一数据协议**：所有数据通过标准化格式流动
- **类型安全**：全面支持 TypeScript
- **可扩展性**：第三方开发者可以创建插件而无需修改核心代码
- **多模态呈现**：支持各种呈现形式，包括视觉（图表、GIS、3D 模型）、音频和其他创新的数据呈现方法

### 平台目标

1.  **可扩展性**：易于添加新的呈现方法（视觉、音频、交互式）和数据源
2.  **模块化**：插件独立且可重用
3.  **性能**：优化的渲染和数据处理
4.  **开发体验**：优秀的工具和文档
5.  **可维护性**：清晰的架构和关注点分离
6.  **多样性**：支持超越传统可视化的多样化数据呈现模式

- - -
## 架构原则

平台遵循四个核心架构原则：

### 1\. 松耦合

- **插件通过事件通信**，而非直接依赖
- **组件之间定义良好的接口**
- **可独立交换的模块化组件**
- **插件之间无循环依赖**

### 2\. 高内聚

- **每个组件具有单一职责**
- **相关功能分组在一起**
- **组件之间的清晰边界**
- **专注的单一实现**

### 3\. 集中式服务管理

- **核心服务管理所有操作**
- **集中式配置和状态管理**
- **服务发现和生命周期管理**
- **跨平台的一致 API**

### 4\. 统一数据协议

- **所有数据符合 UnifiedDataSet 格式**
- **从任何源格式自动转换**
- **一致的验证和质量检查**
- **整个数据管道的类型安全**

- - -
## 四层架构

平台遵循严格的四层架构：

```
┌─────────────────────────────────────────────────────────┐
│              表示层（插件）                              │
│  呈现插件：图表、GIS、3D 模型、音频、表格、地图          │
│  和其他数据呈现方法                                     │
└──────────────────────┬──────────────────────────────────┘
                       │
                       │ [数据流：准备好的 UnifiedDataSet]
                       │ [事件流：interaction:*, plugin:*]
                       │ [服务调用：RenderEngine.render/update]
                       ▼
┌─────────────────────────────────────────────────────────┐
│           数据准备层（插件）                             │
│  清洗 | 转换 | 聚合 | 验证 | 缓存                        │
└──────────────────────┬──────────────────────────────────┘
                       │
                       │ [数据流：UnifiedDataSet]
                       │ [管道流：顺序处理]
                       │ [服务调用：DataPreparationManager.prepareData]
                       ▼
┌─────────────────────────────────────────────────────────┐
│                  核心层（内核）                          │
│  插件系统 | 事件总线 | 数据转换                          │
│  渲染引擎 | API 网关 | 通信系统                          │
│  数据准备服务（管理器、管道）                            │
└──────────────────────┬──────────────────────────────────┘
                       │
                       │ [数据流：UnifiedDataSet]
                       │ [事件流：data:updated, plugin:*]
                       │ [服务调用：DataSourceManager.fetchData]
                       ▼
┌─────────────────────────────────────────────────────────┐
│              数据源层（插件）                            │
│  HTTP API | 静态数据 | 数据库 | 文件                     │
└─────────────────────────────────────────────────────────┘
```

> **📖 详细的流程关系**（数据流、事件流、控制流、管道流、通信流、生命周期流、错误流和缓存流），请参阅 [四层架构完整流程关系图](./FOUR_LAYER_ARCHITECTURE_WITH_FLOWS_CN.md)。
### 第1层：核心层（内核）

**位置**：`src/core/`

**目的**：提供所有插件依赖的基础服务。

**组件**：

1.  **插件系统** (`plugin-system/`)
- 插件注册和发现
- 插件加载器（静态和动态）
- 插件通信系统
- 生命周期管理
2.  **事件总线** (`event-bus/`)
- 全局事件发射器
- 类型化事件系统
- 事件历史记录和跟踪
- 跨插件通信
3.  **数据转换** (`data/`)
- UnifiedDataSet 格式
- 数据转换器
- 内置转换
- 数据验证
4.  **数据适配器** (`data-adapters/`)
- 通用数据映射器
- 模式检测
- 图表特定映射
- 数据结构分析
5.  **数据准备服务** (`data-preparation/`)
- DataPreparationManager - 高级数据准备编排
- DataPreparationPipeline - 管道执行引擎
- DataPreparationRegistry - 插件注册和发现
- BaseDataPreparationPlugin - 准备插件基类
6.  **渲染引擎** (`render-engine/`)
- 生命周期管理
- 性能优化
- 错误处理和重试
- 状态跟踪
7.  **API 网关** (`api-gateway/`)
- 请求路由
- 身份验证
- 速率限制
- 响应缓存
8.  **核心平台** (`platform/`)
- 系统初始化
- 服务编排
- 健康监控
- 关闭管理

**关键规则**：

- ❌ **无 UI 渲染** \- 纯服务层
- ✅ **仅提供服务** \- 不直接操作 UI
- ✅ **插件无关** \- 核心不关心特定插件

### 第2层：数据准备层（数据准备插件）

**位置**：`src/plugins/data-preparation/`

**目的**：在数据到达呈现插件之前进行预处理、清洗、转换、聚合、验证和缓存。

**组件**：

1. **数据清洗插件** - 处理缺失值、异常值、重复值、归一化
2. **数据转换插件** - 类型转换、单位转换、格式转换、表达式计算
3. **数据聚合插件** - 时间序列聚合、分组聚合、窗口函数
4. **数据验证插件** - 模式验证、业务规则验证、数据质量指标
5. **数据缓存插件** - 智能缓存策略

**职责**：
- 清洗和预处理数据
- 转换数据格式和类型
- 聚合数据（时间序列、分组、窗口函数）
- 根据模式和业务规则验证数据
- 缓存数据以优化性能
- 确保呈现前的数据质量

**通信**：
- 通过核心从数据源层接收 UnifiedDataSet
- 通过管道处理数据
- 通过核心向表示层返回准备好的 UnifiedDataSet
- 可以按数据源或全局配置

**核心服务**（在 `src/core/data-preparation/`）：
- `DataPreparationManager` - 编排数据准备工作流
- `DataPreparationPipeline` - 按顺序执行准备插件
- `DataPreparationRegistry` - 管理准备插件的注册和发现
- `BaseDataPreparationPlugin` - 所有准备插件的基类

### 第3层：表示层（呈现插件）

**位置**：`src/plugins/presentation/`（原为 `src/plugins/visualization/`）

**目的**：通过各种模态（包括视觉、音频和交互形式）呈现数据。

**组件**：

1.  **ECharts 插件** \- 图表可视化（柱状图、折线图、饼图等）
2.  **表格插件** \- 带排序/过滤功能的数据表格
3.  **GIS 插件** \- 3D 地图和地理可视化（Cesium）
4.  **3D 模型插件** \- 3D 模型渲染和交互
5.  **音频插件** \- 基于音频的数据呈现（声音化、音频反馈）
6.  **面板插件** \- 用于组织插件的容器
7.  **卡片插件** \- KPI 卡片和指标显示
8.  **按钮组插件** \- 按钮组和导航
9.  **输入插件** \- 表单输入和控件
10. **导航插件** \- 导航组件
11. **模态框插件** \- 模态对话框和覆盖层

**职责**：

- 通过各种模态（视觉、音频、交互式）呈现数据
- 处理用户交互
- 以各种格式显示数据
- 提供用户界面元素
- 支持多模态数据呈现（不仅限于视觉）

**通信**：

- 通过核心从数据准备层消费准备好的数据
- 通过事件总线发出交互事件
- 通过插件通信与其他插件通信
- 可以与其他呈现插件协调以实现多模态体验

### 第4层：数据源层

**位置**：`src/plugins/data-source/`

**目的**：从各种源获取和提供数据。

**组件**：

1.  **HTTP API 插件** \- 从 REST API 获取数据
2.  **静态数据插件** \- 提供内联/静态数据

**职责**：

- 从各种源获取数据
- 将原始数据转换为 UnifiedDataSet 格式
- 处理数据缓存
- 管理数据更新和轮询
- 发出数据更新事件

**通信**：

- 通过核心向数据准备层提供原始数据
- 数据更改时发出 `data:updated` 事件
- 可轮询以获取实时更新

- - -
## 核心组件

### 1\. 插件系统 (`src/core/plugin-system/`)

插件系统是平台可扩展性的核心。

#### 插件注册表 (`registry.ts`)

**目的**：管理所有注册的插件。

**功能**：

- 插件注册和验证
- 依赖管理
- 插件实例跟踪
- 清单验证

**关键方法**：

```typescript
register(manifest, factory): Promise<boolean>
unregister(pluginId): Promise<boolean>
getPlugin(pluginId): IPlugin | null
getAllPlugins(): IPlugin[]
```
#### 插件加载器 (`plugin-loader.ts`)

**目的**：静态或动态加载插件。

**功能**：

- 静态插件加载（构建时优化）
- 动态插件加载（运行时扩展）
- 插件缓存
- 从插件列表自动发现

**静态加载**：

```typescript
// 插件在构建时导入
import { pluginClasses } from '@/plugins/index';
const PluginClass = pluginClasses['echarts'];
const instance = new PluginClass();
```
#### 插件通信 (`communication.ts`)

**目的**：启用插件间消息传递。

**功能**：

- 请求/响应模式
- 广播/订阅
- 消息路由
- 超时处理

**用法**：

```typescript
// 从另一个插件请求
const result = await request(targetPluginId, 'getData', [params]);

// 向所有插件广播
broadcast('data-refresh', payload, { scope: 'dashboard' });

// 订阅广播
subscribe('data-refresh', (payload) => { ... });
```
### 2\. 事件总线 (`src/core/event-bus/`)

用于平台范围通信的全局事件系统。

#### 事件总线 (`index.ts`)

**功能**：

- 全局事件发射器
- 订阅管理
- 事件历史跟踪
- 类型化事件支持

**用法**：

```typescript
// 发出事件
eventBus.emit('plugin:loaded', { pluginId: 'echarts' });

// 监听事件
eventBus.on('plugin:loaded', (data) => { ... });

// 移除监听器
eventBus.off('plugin:loaded', handler);
```ts

#### 类型化事件 (`typed-events.ts`)

**功能**：
- 类型安全的事件定义
- 预定义的事件类型
- 事件验证
- TypeScript 集成

**事件类型**：
- `data:updated` - 数据已更新
- `plugin:loaded` - 插件已加载
- `plugin:error` - 插件错误
- `interaction:click` - 用户交互
- `resize` - 容器调整大小

### 3. 数据转换 (`src/core/data/`)

处理所有数据处理和标准化。

#### 数据转换器 (`transformer.ts`)

**目的**：将任何数据格式转换为 UnifiedDataSet。

**功能**：
- 格式检测
- 自动转换
- 数据验证
- 错误处理

**支持的格式**：
- JSON
- CSV
- XML
- 数据库查询结果
- API 响应

**用法**：
```typescript
const unifiedData = await DataTransformer.toUnifiedFormat(
  rawData,
  'json',
  { dataId: 'my-data', dataName: '我的数据集' }
);
```
#### UnifiedDataSet 格式

**结构**：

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
### 4\. 数据适配器

**核心层** (`src/core/data-adapters/`):
- `IDataAdapter` - 数据适配器接口
- `BaseDataAdapter` - 基础适配器类（提供通用工具方法）

**插件特定适配器** (例如 `src/plugins/presentation/echarts-plugin/src/adapters/`):
- `EChartsAdapter` - ECharts 数据适配器
- `UniversalDataMapper` - 通用数据映射器
- `DataPatternDetector` - 数据模式检测器
- `ChartMappingStrategies` - 图表映射策略
- `EChartsAdapterRegistry` - ECharts 适配器注册表

> **注意**: ECharts 特定的数据适配器已从核心层移动到 ECharts 插件内部，以实现更好的插件封装和架构合规性。每个插件应该实现自己的适配器来处理特定可视化库的数据格式转换。

#### 通用数据映射器 (`UniversalDataMapper.ts`)

**位置**: `src/plugins/presentation/echarts-plugin/src/adapters/UniversalDataMapper.ts`

**目的**：将 UnifiedDataSet 映射到 ECharts 特定格式。

**功能**：

- 自动模式检测
- 智能字段映射
- 图表特定格式化
- 回退策略

**用法**：

```typescript
import { UniversalDataMapper } from '@/plugins/presentation/echarts-plugin/src/adapters';

const result = UniversalDataMapper.mapData(unifiedData, {
  chartType: 'bar',
  dataFormat: {
    xField: 'date',
    yField: 'value'
  }
});
```

#### 模式检测

**检测的模式**：
- 配对数组（例如：`{ x: [...], y: [...] }`）
- 对象数组（例如：`[{ x: 1, y: 2 }, ...]`）
- 键值对
- 时间序列数据
- 分层数据

### 5. 渲染引擎 (`src/core/render-engine/`)

集中式渲染生命周期管理。

#### 功能

**生命周期状态**：
- `INITIALIZING` → `RENDERING` → `RENDERED` → `UPDATING` → `DESTROYED`

**性能优化**：
- 调整大小防抖
- 缓存支持
- 性能监控
- 内存管理

**错误处理**：
- 指数退避自动重试
- 优雅降级
- 错误日志和报告

**用法**：
```typescript
const result = await renderEngine.render(
  'echarts',
  container,
  data,
  { config, theme }
);
```
### 6\. API 网关 (`src/core/api-gateway/`)

处理所有外部 API 交互。

#### 组件

**ApiGateway** (`ApiGateway.ts`)：

- 请求路由
- 身份验证
- 速率限制
- 响应缓存

**支持系统**：

- `AuthProvider.ts` \- 身份验证管理
- `RateLimiter.ts` \- 速率限制执行
- `RequestLogger.ts` \- 请求日志
- `ApiMonitor.ts` \- API 健康监控

### 7\. 核心平台 (`src/core/platform/CorePlatform.ts`)

中央初始化和生命周期管理。

#### 职责

- 初始化所有核心服务
- 管理平台生命周期
- 协调系统范围操作
- 健康监控和诊断

**初始化顺序**：

1.  数据转换系统
2.  插件通信系统
3.  插件系统
4.  状态管理
5.  全局事件处理器
6.  监控（如果启用）
7.  热重载（如果启用）

- - -
## 插件系统

### 插件架构

所有插件遵循一致的结构并扩展基类。

### 基类

#### BasePlugin (`src/plugins/base/BasePlugin.ts`)

**所有插件的基础类**。

**功能**：

- 生命周期管理
- 数据处理
- 事件通信
- 工具方法

**必需方法**：

```typescript
abstract initialize(context?, config?): Promise<void>
abstract render(container, data, config?): Promise<void>
abstract update(data, config?): Promise<void>
abstract destroy(): Promise<void>
```
**辅助方法**：

- `transformData()` \- 将原始数据转换为统一格式
- `validateData()` \- 验证数据质量
- `requestFromPlugin()` \- 从另一个插件请求
- `broadcastToPlugins()` \- 向所有插件广播
- `subscribeToBroadcasts()` \- 订阅广播
- `handleInteraction()` \- 发出交互事件
- `handleError()` \- 错误处理

#### BasePresentationPlugin (`src/plugins/presentation/BasePresentationPlugin.ts`)

**扩展 BasePlugin 用于呈现插件**（原为 BaseVisualizationPlugin）。

**附加方法**：

```typescript
abstract resize(): void
abstract setTheme(theme: string | object): void
```
### 插件注册

#### 插件列表文件 (`plugin-list.ts`)

**插件注册的必需文件**。

**结构**：

```typescript
export const pluginList: PluginListConfig = {
  id: 'my-plugin',
  name: '我的插件',
  category: 'visualization',
  type: 'chart',
  description: '描述',
  capabilities: ['render', 'update', 'resize'],
  configSchema: { ... }
};

export const pluginClass = MyPluginClass;
```
#### 插件索引 (`src/plugins/index.ts`)

**所有插件的中央注册表**。

**注册**：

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
### 插件生命周期

1.  **注册**：发现并注册插件
2.  **初始化**：使用上下文和配置调用 `initialize()`
3.  **渲染**：使用容器和数据调用 `render()`
4.  **更新**：当数据或配置更改时调用 `update()`
5.  **销毁**：调用 `destroy()` 进行清理

- - -
## 数据流架构

### 完整数据流程

```
1. 仪表板 JSON 配置
   ↓
2. 数据源插件（例如：HttpApiPlugin）
   ↓ (原始数据)
3. 数据转换器 → UnifiedDataSet
   ↓ (统一格式)
4. 数据适配器 → 图表特定格式
   ↓ (转换后的数据)
5. 呈现插件（例如：EChartsPlugin、AudioPlugin、Model3DPlugin）
   ↓ (渲染的 UI)
6. 用户交互
   ↓ (事件)
7. 事件总线 → 其他插件
```
### 数据流示例

**场景**：从 HTTP API 数据显示柱状图

1.  **仪表板配置**：

```json
{
  "plugins": [{
    "id": "chart-1",
    "pluginId": "echarts",
    "dataSource": {
      "pluginId": "http-api-plugin",
      "config": { "url": "/api/data" }
    }
  }]
}
```
2.  **数据源插件**获取数据：

```typescript
// HttpApiPlugin 从 /api/data 获取
const rawData = await fetch('/api/data');
```
3.  **数据转换器**转换为 UnifiedDataSet：

```typescript
const unifiedData = await DataTransformer.toUnifiedFormat(
  rawData,
  'json',
  { dataId: 'chart-1-data' }
);
```
4.  **数据适配器**映射到呈现特定格式：

```typescript
// ECharts 插件使用自己的适配器
import { UniversalDataMapper } from '@/plugins/presentation/echarts-plugin/src/adapters';

const presentationData = UniversalDataMapper.mapData(unifiedData, {
  chartType: 'bar', // ECharts 图表类型
  dataFormat: { xField: 'category', yField: 'value' }
});
```

> **注意**: 每个可视化插件（如 ECharts、3D Model、GIS 等）应该实现自己的数据适配器来处理特定格式的转换。
5.  **呈现插件**呈现数据：

```typescript
await echartsPlugin.render(container, presentationData, config);
// 或用于音频呈现：
await audioPlugin.present(audioData, config);
// 或用于 3D 模型呈现：
await model3dPlugin.render(container, modelData, config);
```
- - -
## 通信系统

### 三种通信模式

#### 1\. 请求/响应（插件到插件）

**用例**：特定插件之间的直接通信。

```typescript
// 从另一个插件请求
const result = await this.requestFromPlugin(
  'target-plugin-id',
  'getData',
  [parameters],
  { timeout: 5000 }
);
```
#### 2\. 广播/订阅（一对多）

**用例**：一个插件通知多个插件。

```typescript
// 发布者
this.broadcastToPlugins('data-refresh', payload, {
  scope: 'dashboard',
  priority: 'high'
});

// 订阅者
const unsubscribe = this.subscribeToBroadcasts(
  'data-refresh',
  (payload) => { ... }
);
```
#### 3\. 类型化事件（平台范围）

**用例**：具有类型安全性的平台范围事件。

```typescript
// 发出类型化事件
this.handleInteraction('click', elementId, data);

// 监听类型化事件
this.onTypedEvent('data:updated', (event) => {
  console.log('数据已更新：', event);
});
```
- - -
## 技术栈

### 前端技术

#### 核心框架

- **Vue 3** (v3.3.0) - 渐进式 JavaScript 框架
  - 组合式 API
  - 响应式系统
  - 基于组件的架构

#### 构建工具

- **Vite** (v4.4.0) - 下一代前端构建工具
  - 快速 HMR（热模块替换）
  - 优化的生产构建
  - 代码分割

#### UI 库

- **Naive UI** (v2.34.0) - Vue 3 组件库
  - 全面的组件集
  - TypeScript 支持
  - 主题自定义

#### 可视化库

- **ECharts** (v5.4.0) - Apache ECharts 图表库
  - 丰富的图表类型
  - 交互功能
  - Canvas/SVG 渲染
- **Cesium** (v1.107.0) - 3D 地球和地图
  - 3D 地形渲染
  - 地理可视化
  - 实体管理
- **Three.js** (v0.155.0) - 3D 图形库
  - WebGL 渲染
  - 3D 模型和动画
  - 场景管理
- **D3.js** (v7.8.0) - 数据可视化库
  - 数据操作
  - 自定义可视化
  - SVG 渲染

#### 状态管理

- **Pinia** (v2.1.0) - Vue 状态管理
  - TypeScript 支持
  - DevTools 集成
  - 插件系统

#### 工具库

- **Axios** (v1.5.0) - HTTP 客户端
- **date-fns** (v4.1.0) - 日期工具库
- **uuid** (v9.0.0) - UUID 生成
- **coordtransform** (v2.1.2) - 坐标转换
- **lru-cache** (v10.0.0) - LRU 缓存实现

### 后端技术

#### 运行时

- **Node.js** \- JavaScript 运行时
- **Express** (v4.18.2) - Web 框架

#### 安全

- **Helmet** (v7.0.0) - 安全头
- **CORS** (v2.8.5) - 跨域资源共享
- **bcryptjs** (v2.4.3) - 密码哈希
- **jsonwebtoken** (v9.0.2) - JWT 身份验证

#### 速率限制

- **express-rate-limit** (v8.1.0) - 速率限制中间件

#### 压缩

- **compression** (v1.7.4) - 响应压缩

### 开发工具

#### 语言

- **TypeScript** (v5.0.0) - 类型化 JavaScript
  - 完整类型安全
  - IDE 支持
  - 编译时错误检查

#### 测试

- **Jest** (v30.2.0) - JavaScript 测试框架
- **Vue Test Utils** (v2.4.6) - Vue 组件测试
- **Testing Library** (v8.1.0) - 测试工具
- **Vitest** (v3.2.4) - 快速单元测试框架

#### 构建工具

- **Babel** (v7.28.4) - JavaScript 编译器
- **Sass** (v1.93.2) - CSS 预处理器
- **tsx** (v4.20.6) - TypeScript 执行

#### 验证

- **AJV** (v8.17.1) - JSON Schema 验证器
- **ajv-formats** (v2.1.1) - 附加格式验证器

#### 开发工具

- **nodemon** (v3.0.1) - 自动重启服务器
- **concurrently** (v8.0.1) - 运行多个命令
- **cross-env** (v10.1.0) - 跨平台环境变量

- - -
## 平台功能

### 核心功能

#### 1\. 仪表板管理

- **仪表板加载**：从 JSON 配置加载仪表板
- **仪表板验证**：验证仪表板架构和结构
- **仪表板渲染**：渲染包含多个页面的完整仪表板
- **仪表板导航**：在仪表板页面之间导航
- **仪表板导出**：导出仪表板配置

#### 2\. 插件管理

- **插件发现**：从插件列表自动发现插件
- **插件注册**：通过验证注册插件
- **插件加载**：静态或动态加载插件
- **插件生命周期**：管理插件初始化、渲染、更新、销毁
- **插件通信**：启用插件间消息传递
- **插件验证**：验证插件清单和配置

#### 3\. 数据管理

- **数据获取**：从各种源获取数据（HTTP、静态、数据库）
- **数据转换**：将任何格式转换为 UnifiedDataSet
- **数据验证**：验证数据质量和结构
- **数据映射**：将 UnifiedDataSet 映射到呈现特定格式
- **数据缓存**：缓存数据以提高性能
- **数据轮询**：轮询数据源以获取实时更新

#### 4\. 渲染

- **插件渲染**：在容器中渲染插件
- **生命周期管理**：管理渲染生命周期状态
- **性能优化**：优化渲染性能
- **错误处理**：优雅处理渲染错误
- **调整大小处理**：处理容器调整大小事件
- **主题支持**：将主题应用于呈现

#### 5\. 通信

- **事件总线**：用于平台范围通信的全局事件系统
- **插件通信**：插件间请求/响应和广播
- **类型化事件**：类型安全的事件系统
- **事件历史**：跟踪事件历史以进行调试

#### 6\. API 管理

- **API 网关**：路由和管理 API 请求
- **身份验证**：处理 API 身份验证
- **速率限制**：限制 API 请求速率
- **缓存**：缓存 API 响应
- **监控**：监控 API 健康状态和性能

#### 7\. 开发工具

- **热重载**：开发时的热模块替换
- **插件验证器**：验证插件结构和配置
- **仪表板验证器**：验证仪表板 JSON 配置
- **插件创建器**：从模板创建新插件
- **类型检查**：TypeScript 类型检查

- - -
## 开发工作流

### 开始使用

1.  **安装依赖**：

```bash
yarn install
```
2.  **启动开发服务器**：

```bash
yarn dev:all  # 同时启动前端和后端
```
3.  **访问仪表板**：

```
http://localhost:3002
```
### 创建新插件

1.  **使用插件模板**：

```bash
yarn create-plugin
```
2.  **或手动创建**：
- 在 `src/plugins/visualization/` 中创建插件目录
- 创建 `plugin-list.ts` 文件
- 实现扩展 `BaseVisualizationPlugin` 的插件类
- 在 `src/plugins/index.ts` 中注册
3.  **测试插件**：
- 将插件添加到仪表板 JSON
- 在浏览器中加载仪表板
- 验证插件是否正确渲染

### 构建生产版本

1.  **验证**：

```bash
yarn validate-plugins
yarn validate-dashboard
```
2.  **构建**：

```bash
yarn build
```
3.  **预览**：

```bash
yarn preview
```
### 测试

1.  **运行测试**：

```bash
yarn test
```
2.  **监视模式**：

```bash
yarn test:watch
```
3.  **覆盖率**：

```bash
yarn test:coverage
```
- - -
## 结论

该平台为构建数据呈现应用程序提供了**强大、可扩展和高性能**的基础。四层架构（表示层 → 数据准备层 → 核心层 → 数据源层）确保了关注点的清晰分离，而插件系统使无需修改核心代码即可实现无限扩展。

该平台超越了传统的数据可视化，支持多样化的呈现模式，包括：

- **视觉呈现**：图表、表格、GIS、3D 模型
- **音频呈现**：声音化、音频反馈、语音数据
- **交互式呈现**：结合视觉、音频和交互元素的多模态体验
- **未来模式**：可扩展的架构支持新出现的呈现方法

第三方开发者可以轻松使用提供的模板和工具创建自定义呈现插件，而平台自动处理所有复杂的编排、数据转换和生命周期管理。

- - -
## 其他资源

- [插件开发手册](./PLUGIN_DEVELOPMENT_MANUAL_CN.md)
- [平台架构](./PLATFORM_ARCHITECTURE.md)
- [数据流架构](./DATA_FLOW_ARCHITECTURE.md)
- [四层架构完整流程关系](./FOUR_LAYER_ARCHITECTURE_WITH_FLOWS_CN.md) - **包含数据流、事件流、控制流、服务调用、插件注册和生命周期管理的完整流程关系**
- [API 网关文档](./API_GATEWAY.md)
- [仪表板架构](./../public/dashboard-schema.json)
