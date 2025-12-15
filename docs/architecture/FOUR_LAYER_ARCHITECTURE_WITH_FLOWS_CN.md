# 四层架构完整流程关系文档

## 概述

本文档提供了 DataViva 平台四层架构的完整视图，包括所有流程关系：数据流、事件流、控制流、服务调用、插件注册和生命周期管理。

## 四层架构图

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    第1层：表示层（插件）                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐                 │
│  │ ECharts      │  │ GIS          │  │ Table        │                 │
│  │ 插件         │  │ 插件         │  │ 插件         │                 │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘                 │
│         │                  │                  │                         │
│         └──────────────────┼──────────────────┘                         │
│                            │                                             │
│         ┌──────────────────▼──────────────────┐                        │
│         │   插件通信（事件）                    │                        │
│         └──────────────────┬──────────────────┘                        │
└────────────────────────────┼────────────────────────────────────────────┘
                             │ 数据流（准备好的 UnifiedDataSet）
                             │ 事件流（data:updated, interaction:*）
                             │ 控制流（render, update, destroy）
                             ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                   第2层：数据准备层（插件）                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐                 │
│  │ 清洗        │  │ 转换        │  │ 聚合        │                 │
│  │ 插件        │  │ 插件        │  │ 插件        │                 │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘                 │
│         │                  │                  │                         │
│         └──────────────────┼──────────────────┘                         │
│                            │                                             │
│         ┌──────────────────▼──────────────────┐                        │
│         │   DataPreparationPipeline            │                        │
│         │   （顺序执行）                        │                        │
│         └──────────────────┬──────────────────┘                        │
└────────────────────────────┼────────────────────────────────────────────┘
                             │ 数据流（UnifiedDataSet）
                             │ 服务调用（prepareData）
                             │ 控制流（pipeline.execute）
                             ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    第3层：核心层（内核）                                 │
│  ┌──────────────────────────────────────────────────────────────┐      │
│  │  DataPreparationManager                                      │      │
│  │  - prepareData()                                             │      │
│  │  - addPlugin()                                                │      │
│  └──────────────────────────────────────────────────────────────┘      │
│  ┌──────────────────────────────────────────────────────────────┐      │
│  │  DataSourceManager                                            │      │
│  │  - fetchData()                                                │      │
│  │  - getDataSourceInstance()                                    │      │
│  └──────────────────────────────────────────────────────────────┘      │
│  ┌──────────────────────────────────────────────────────────────┐      │
│  │  DataTransformer                                              │      │
│  │  - toUnifiedFormat()                                          │      │
│  │  - validateData()                                             │      │
│  └──────────────────────────────────────────────────────────────┘      │
│  ┌──────────────────────────────────────────────────────────────┐      │
│  │  RenderEngine                                                 │      │
│  │  - render()                                                   │      │
│  │  - update()                                                   │      │
│  │  - destroy()                                                  │      │
│  └──────────────────────────────────────────────────────────────┘      │
│  ┌──────────────────────────────────────────────────────────────┐      │
│  │  EventBus                                                     │      │
│  │  - emitTyped()                                                │      │
│  │  - onTyped()                                                  │      │
│  │  - offTyped()                                                 │      │
│  └──────────────────────────────────────────────────────────────┘      │
│  ┌──────────────────────────────────────────────────────────────┐      │
│  │  PluginSystem                                                 │      │
│  │  - register()                                                 │      │
│  │  - getPlugin()                                                │      │
│  │  - loadPlugin()                                               │      │
│  └──────────────────────────────────────────────────────────────┘      │
└────────────────────────────┼────────────────────────────────────────────┘
                             │ 数据流（原始数据 → UnifiedDataSet）
                             │ 事件流（所有事件通过）
                             │ 服务调用（所有服务调用）
                             │ 控制流（编排）
                             ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    第4层：数据源层（插件）                                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐                 │
│  │ HTTP API     │  │ 静态数据     │  │ 数据库       │                 │
│  │ 插件         │  │ 插件         │  │ 插件         │                 │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘                 │
│         │                  │                  │                         │
│         └──────────────────┼──────────────────┘                         │
│                            │                                             │
│         ┌──────────────────▼──────────────────┐                        │
│         │   数据源实例                         │                        │
│         │   （轮询、缓存、更新）                │                        │
│         └──────────────────┬──────────────────┘                        │
└────────────────────────────┼────────────────────────────────────────────┘
                             │
                             ▼
                    外部数据源
                    （API、数据库、文件）
```

## 流程关系

### 1. 数据流（Data Flow）

数据在系统中单向流动：

```
外部数据源
    ↓ （原始数据）
数据源插件
    ↓ （原始数据）
DataSourceManager.fetchData()
    ↓ （原始数据）
DataTransformer.toUnifiedFormat()
    ↓ （UnifiedDataSet）
DataPreparationManager.prepareData()
    ↓ （UnifiedDataSet）
DataPreparationPipeline.execute()
    ↓ （UnifiedDataSet - 已准备）
插件适配器（如 EChartsAdapter）
    ↓ （展示特定格式）
表示插件.render()
    ↓ （渲染的 UI）
用户
```

#### 详细数据流步骤

**步骤 1：数据源获取**
```typescript
// 第4层 → 第3层
const rawData = await httpApiPlugin.fetchData(config);
// 返回：原始 JSON/CSV/XML 数据
```

**步骤 2：数据转换**
```typescript
// 第3层：核心转换
const unifiedData = await DataTransformer.toUnifiedFormat(
  rawData,
  'json',
  { dataId: 'chart-1', dataName: '图表数据' }
);
// 返回：UnifiedDataSet
```

**步骤 3：数据准备**
```typescript
// 第3层 → 第2层
const { dataPreparationManager } = await import('@/core/data-preparation/DataPreparationManager');
const preparedData = await dataPreparationManager.prepareData(unifiedData);
// 返回：UnifiedDataSet（已清洗、转换、验证）
```

**步骤 4：数据适配**
```typescript
// 第1层：插件特定适配
import { EChartsAdapterRegistry } from '@/plugins/presentation/echarts-plugin/src/adapters';
const adapter = EChartsAdapterRegistry.getAdapterForFormat('bar');
const chartOptions = adapter.adapt(preparedData, 'bar', config.dataFormat);
// 返回：ECharts 特定格式
```

**步骤 5：展示**
```typescript
// 第1层：渲染
await echartsPlugin.render(container, chartOptions, config);
// 结果：DOM 中渲染的图表
```

### 2. 事件流（Event Flow）

事件通过 EventBus 双向流动，实现解耦通信：

```
┌─────────────────────────────────────────────────────────────┐
│                    EventBus（核心层）                       │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  事件类型：                                           │  │
│  │  - data:updated                                       │  │
│  │  - data:requested                                     │  │
│  │  - data:error                                         │  │
│  │  - plugin:loaded                                      │  │
│  │  - plugin:error                                       │  │
│  │  - plugin:interaction                                 │  │
│  │  - plugin:resize                                      │  │
│  │  - dashboard:page-changed                             │  │
│  │  - dashboard:config-updated                            │  │
│  │  - system:error                                       │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
         ▲                    │                    ▲
         │                    │                    │
    ┌────┴────┐          ┌────┴────┐          ┌────┴────┐
    │ 第1层   │          │ 第2层   │          │ 第4层   │
    │（表示） │          │（准备） │          │（数据源）│
    └─────────┘          └─────────┘          └─────────┘
```

#### 事件流模式

**模式 1：数据更新事件（轮询）**
```
数据源插件（第4层）
    ↓ emitTyped('data:updated', { data, pluginId })
EventBus（第3层）
    ↓ 分发给订阅者
PluginRenderer（第1层）
    ↓ onTyped('data:updated', handler)
表示插件（第1层）
    ↓ update(data)
```

**模式 2：用户交互事件**
```
用户交互
    ↓ 点击/悬停/选择
表示插件（第1层）
    ↓ handleInteraction('click', elementId, data)
EventBus（第3层）
    ↓ emitTyped('plugin:interaction', event)
其他插件（第1层）
    ↓ onTyped('plugin:interaction', handler)
```

**模式 3：插件间通信**
```
插件 A（第1层）
    ↓ requestFromPlugin('plugin-b', 'getData', params)
插件通信系统（第3层）
    ↓ 路由请求
插件 B（第1层）
    ↓ 处理请求，返回响应
插件 A（第1层）
    ↓ 接收响应
```

### 3. 控制流（Control Flow）

控制流管理执行顺序和生命周期：

```
仪表板加载
    ↓
┌─────────────────────────────────────────────────────────┐
│ 1. 插件注册（核心层）                                    │
│    - 从 plugin-list.ts 自动发现插件                     │
│    - 在 PluginRegistry 中注册                          │
│    - 初始化插件实例                                      │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 2. 数据源初始化（第4层）                                 │
│    - DataSourceManager.getDataSourceInstance()          │
│    - Plugin.initialize(config)                           │
│    - 如果配置了轮询，则设置轮询                          │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 3. 数据准备设置（第2层）                                 │
│    - DataPreparationRegistry.enableAutoDiscovery()      │
│    - 注册准备插件                                        │
│    - 配置管道                                            │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 4. 表示插件初始化（第1层）                               │
│    - RenderEngine.render(pluginId, container, ...)      │
│    - Plugin.initialize(config)                          │
│    - 设置事件监听器                                      │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 5. 数据获取周期                                          │
│    - DataSourceManager.fetchData()                      │
│    - DataTransformer.toUnifiedFormat()                   │
│    - DataPreparationManager.prepareData()                │
│    - Plugin.render(data)                                │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 6. 运行时更新                                            │
│    - 轮询触发 data:updated 事件                         │
│    - 用户交互触发 plugin:interaction                    │
│    - 配置更改触发 plugin.update()                       │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 7. 清理                                                  │
│    - Plugin.destroy()                                   │
│    - 注销事件监听器                                      │
│    - 清理资源                                            │
└─────────────────────────────────────────────────────────┘
```

### 4. 服务调用关系（Service Call Relationships）

#### 第3层（核心）服务

**DataPreparationManager**
```typescript
// 被调用：DataSourceManager（第3层）
// 调用：DataPreparationPipeline, DataPreparationRegistry
// 提供：prepareData() 服务给第2层插件
```

**DataSourceManager**
```typescript
// 被调用：PluginRenderer, Dashboard 组件
// 调用：DataTransformer, DataPreparationManager
// 提供：fetchData() 服务给第4层插件
```

**RenderEngine**
```typescript
// 被调用：PluginRenderer
// 调用：插件实例（第1层）
// 提供：render(), update(), destroy() 生命周期管理
```

**EventBus**
```typescript
// 被调用：所有层
// 提供：emitTyped(), onTyped(), offTyped() 事件服务
```

**PluginSystem**
```typescript
// 被调用：PluginLoader, Dashboard
// 调用：插件实例（所有层）
// 提供：register(), getPlugin(), loadPlugin() 服务
```

#### 跨层服务调用

```
第1层（表示）
    ↓ 调用
第3层（核心服务）
    ↓ 调用
第2层（数据准备）或第4层（数据源）
    ↓ 返回
第3层（核心服务）
    ↓ 返回
第1层（表示）
```

### 5. 插件注册流程（Plugin Registration Flow）

```
应用启动
    ↓
┌─────────────────────────────────────────────────────────┐
│ 1. 静态插件发现                                          │
│    - 导入 plugin-list.ts 文件                          │
│    - 收集 pluginList 和 pluginClass                    │
│    - 构建插件注册表                                      │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 2. 插件注册                                              │
│    - PluginRegistry.register(plugin)                    │
│    - 验证插件清单                                        │
│    - 存储在插件映射中                                    │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 3. 数据准备插件自动发现                                  │
│    - DataPreparationRegistry.enableAutoDiscovery()      │
│    - 从插件层导入                                        │
│    - 注册准备插件                                        │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 4. 数据源类型映射                                        │
│    - DataSourceManager.autoRegisterTypeMappings()       │
│    - 映射 dataSourceType → pluginId                    │
│    - 启用基于类型的插件查找                              │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 5. 插件就绪                                              │
│    - 所有插件已注册                                      │
│    - 类型映射已配置                                      │
│    - 可以使用                                            │
└─────────────────────────────────────────────────────────┘
```

### 6. 生命周期管理流程（Lifecycle Management Flow）

#### 插件生命周期状态

```
未初始化
    ↓ initialize()
初始化中
    ↓ （成功）
已初始化
    ↓ render()
渲染中
    ↓ （成功）
已渲染
    ↓ update() / resize()
更新中
    ↓ （成功）
已渲染
    ↓ destroy()
销毁中
    ↓ （完成）
已销毁
```

#### 生命周期流程图

```
┌─────────────────────────────────────────────────────────┐
│ 表示插件生命周期                                         │
│                                                          │
│  1. initialize(config)                                 │
│     ↓                                                    │
│  2. render(container, data, config)                    │
│     ↓                                                    │
│  3. update(data, config) [数据/配置更改时]              │
│     ↓                                                    │
│  4. resize() [容器调整大小时]                           │
│     ↓                                                    │
│  5. destroy() [卸载时]                                  │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│ 数据源插件生命周期                                       │
│                                                          │
│  1. initialize(config)                                 │
│     ↓                                                    │
│  2. fetchData(config) [初始]                            │
│     ↓                                                    │
│  3. startPolling() [如果配置了]                         │
│     ↓                                                    │
│  4. fetchDataAndNotify() [周期性]                       │
│     ↓                                                    │
│  5. terminate() [清理时]                                │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│ 数据准备插件生命周期                                     │
│                                                          │
│  1. 在 DataPreparationRegistry 中注册                 │
│     ↓                                                    │
│  2. 添加到 DataPreparationPipeline                     │
│     ↓                                                    │
│  3. prepare(data, config) [管道执行时]                   │
│     ↓                                                    │
│  4. 返回 DataPreparationResult                          │
└─────────────────────────────────────────────────────────┘
```

## 完整流程示例：从 HTTP API 获取数据的柱状图

### 场景
显示一个从 HTTP API 获取数据、准备数据并渲染的柱状图。

### 逐步流程

```
1. 仪表板配置加载
   └─> 解析 Dashboard JSON
       └─> 提取插件配置

2. 插件注册（核心层）
   └─> 注册 EChartsPlugin
   └─> 注册 HttpApiPlugin
   └─> 注册数据准备插件

3. PluginRenderer 初始化（第1层）
   └─> RenderEngine.render('echarts', container, ...)
       └─> EChartsPlugin.initialize(config)

4. 数据源设置（第4层）
   └─> DataSourceManager.getDataSourceInstance(config)
       └─> HttpApiPlugin.initialize(config)
           └─> 如果配置了 refreshInterval，则设置轮询

5. 初始数据获取
   └─> DataSourceManager.fetchData(config)
       └─> HttpApiPlugin.fetchData(config)
           └─> fetch('/api/data') [HTTP 请求]
               └─> 原始 JSON 响应

6. 数据转换（第3层）
   └─> DataTransformer.toUnifiedFormat(rawData, 'json', ...)
       └─> 返回 UnifiedDataSet

7. 数据准备（第2层）
   └─> DataPreparationManager.prepareData(unifiedData)
       └─> DataPreparationPipeline.execute(unifiedData)
           ├─> DataCleaningPlugin.prepare(data) [如果启用]
           ├─> DataTransformationPlugin.prepare(data) [如果启用]
           ├─> DataAggregationPlugin.prepare(data) [如果启用]
           └─> DataValidationPlugin.prepare(data) [如果启用]
       └─> 返回准备好的 UnifiedDataSet

8. 数据适配（第1层）
   └─> EChartsAdapter.adapt(preparedData, 'bar', config.dataFormat)
       └─> 返回 ECharts 图表选项

9. 渲染（第1层）
   └─> EChartsPlugin.render(container, chartOptions, config)
       └─> echartsInstance.setOption(chartOptions)
           └─> 图表在 DOM 中渲染

10. 事件监听器设置
    └─> PluginRenderer 设置事件监听器
        └─> eventBus.onTyped('data:updated', handleDataUpdate)

11. 轮询周期（如果配置了）
    └─> HttpApiPlugin.fetchDataAndNotify() [周期性]
        └─> fetch('/api/data')
            └─> DataTransformer.toUnifiedFormat()
                └─> eventBus.emitTyped('data:updated', { data, pluginId })
                    └─> PluginRenderer.handleDataUpdate()
                        └─> EChartsPlugin.update(newData)
                            └─> 图表更新

12. 用户交互
    └─> 用户点击图表元素
        └─> EChartsPlugin.handleInteraction('click', elementId, data)
            └─> eventBus.emitTyped('plugin:interaction', event)
                └─> 其他插件接收交互事件
```

## 流程汇总表

### 数据流汇总

| 从层 | 到层 | 数据类型 | 服务/方法 | 方向 |
|------|------|----------|-----------|------|
| 第4层 | 第3层 | 原始数据 | `DataSourceManager.fetchData()` | ↓ |
| 第3层 | 第3层 | UnifiedDataSet | `DataTransformer.toUnifiedFormat()` | → |
| 第3层 | 第2层 | UnifiedDataSet | `DataPreparationManager.prepareData()` | ↓ |
| 第2层 | 第3层 | UnifiedDataSet | `DataPreparationPipeline.execute()` | ↑ |
| 第3层 | 第1层 | UnifiedDataSet | `RenderEngine.render()` | ↑ |
| 第1层 | 第1层 | 展示格式 | 插件特定适配器 | → |
| 第1层 | 用户 | 渲染的 UI | DOM 渲染 | ↑ |

### 事件流汇总

| 事件类型 | 发出层 | 接收层 | 目的 |
|----------|--------|--------|------|
| `data:updated` | 第4层 | 第1层 | 通知数据刷新 |
| `data:requested` | 第1层 | 第4层 | 请求数据 |
| `data:error` | 第4层 | 第1层 | 报告数据错误 |
| `plugin:loaded` | 第3层 | 所有 | 插件注册 |
| `plugin:error` | 所有 | 第3层 | 错误报告 |
| `plugin:interaction` | 第1层 | 第1层 | 用户交互 |
| `plugin:resize` | 第1层 | 第1层 | 容器调整大小 |
| `dashboard:page-changed` | 第3层 | 所有 | 页面导航 |
| `dashboard:config-updated` | 第3层 | 所有 | 配置更改 |
| `system:error` | 所有 | 第3层 | 系统错误 |

### 服务调用汇总

| 服务 | 层 | 被调用 | 调用 |
|------|-----|--------|------|
| `DataSourceManager` | 3 | 第1层、组件 | 第4层、`DataTransformer`、`DataPreparationManager` |
| `DataPreparationManager` | 3 | `DataSourceManager` | 第2层、`DataPreparationPipeline` |
| `DataPreparationPipeline` | 3 | `DataPreparationManager` | 第2层插件 |
| `RenderEngine` | 3 | `PluginRenderer` | 第1层插件 |
| `EventBus` | 3 | 所有层 | 无（事件分发） |
| `PluginSystem` | 3 | 所有层 | 所有层插件 |
| `DataTransformer` | 3 | `DataSourceManager` | 无（纯转换） |

## 通信模式

### 1. 直接服务调用（同步服务调用）

**使用场景**：初始数据加载、显式操作
```typescript
// 第1层 → 第3层 → 第4层
const data = await dataSourceManager.fetchData(config);
const prepared = await dataPreparationManager.prepareData(data);
await renderEngine.render(pluginId, container, prepared);
```

### 2. 基于事件的通信（事件通信）

**使用场景**：异步更新、跨插件通信
```typescript
// 第4层发出事件
eventBus.emitTyped({
  type: 'data:updated',
  pluginId: 'data-source-1',
  data: unifiedData
});

// 第1层监听
eventBus.onTyped('data:updated', (event) => {
  if (event.pluginId === myDataSourceId) {
    updatePlugin(event.data);
  }
});
```

### 3. 插件间通信（插件间通信）

**使用场景**：直接插件交互
```typescript
// 第1层 → 第1层（通过核心）
const result = await this.requestFromPlugin(
  'target-plugin-id',
  'getData',
  [params]
);
```

### 4. 广播/订阅（广播/订阅）

**使用场景**：一对多通知
```typescript
// 发布者（第1层）
this.broadcastToPlugins('data-refresh', payload, {
  scope: 'dashboard'
});

// 订阅者（第1层）
this.subscribeToBroadcasts('data-refresh', (payload) => {
  // 处理刷新
});
```

## 错误处理流程

```
错误发生
    ↓
┌─────────────────────────────────────────────────────────┐
│ 1. 错误检测                                              │
│    - Try-catch 块                                        │
│    - Promise 拒绝处理器                                  │
│    - 错误边界                                            │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 2. 错误报告                                              │
│    - eventBus.emitTyped('plugin:error', { ... })        │
│    - eventBus.emitTyped('system:error', { ... })        │
│    - 控制台日志                                          │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 3. 错误恢复                                              │
│    - 回退到缓存数据                                      │
│    - 指数退避重试                                        │
│    - 显示错误 UI                                         │
│    - 以降级功能继续                                      │
└─────────────────────────────────────────────────────────┘
```

## 性能优化流程

### 缓存流程

```
数据请求
    ↓
┌─────────────────────────────────────────────────────────┐
│ 检查缓存（DataCachePlugin - 第2层）                     │
│    - 内存缓存查找                                        │
│    - TTL 验证                                            │
└─────────────────────────────────────────────────────────┘
    ↓ （缓存未命中）
┌─────────────────────────────────────────────────────────┐
│ 获取数据                                                 │
│    - DataSourceManager.fetchData()                      │
│    - DataPreparationManager.prepareData()               │
└─────────────────────────────────────────────────────────┘
    ↓
┌─────────────────────────────────────────────────────────┐
│ 存储在缓存中                                             │
│    - DataCachePlugin.cache(data)                       │
└─────────────────────────────────────────────────────────┘
```

### 防抖流程

```
多个更新请求
    ↓
┌─────────────────────────────────────────────────────────┐
│ 防抖队列（RenderEngine - 第3层）                        │
│    - 在时间窗口内收集更新                                │
│    - 合并更新请求                                        │
└─────────────────────────────────────────────────────────┘
    ↓ （防抖期后）
┌─────────────────────────────────────────────────────────┐
│ 执行单个更新                                             │
│    - Plugin.update(mergedData)                          │
└─────────────────────────────────────────────────────────┘
```

## 总结

四层架构提供：

1. **清晰分离**：每层都有明确的职责
2. **单向数据流**：数据从第4层 → 第3层 → 第2层 → 第1层流动
3. **双向事件流**：事件通过 EventBus 流动，实现解耦通信
4. **集中控制**：核心层编排所有操作
5. **服务抽象**：层通过定义良好的服务接口交互
6. **插件独立性**：插件可以独立开发，无需修改核心

这种架构确保了可扩展性、可维护性和可扩展性，同时为调试和理解系统提供了清晰的流程关系。
