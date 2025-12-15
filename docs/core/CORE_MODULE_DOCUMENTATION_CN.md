# Core 模块文档

## 概述

Core 模块是 DataViva 平台的核心服务层，提供了平台运行所需的基础设施和服务。它遵循**四层架构**设计原则，作为纯服务层，不包含任何 UI 渲染逻辑，也不包含插件实现，为上层插件提供统一的服务接口。

### 架构分层

- **Core层（服务层）**：提供管理器、管道、注册表、基类等纯服务
- **插件层（实现层）**：包含所有插件实现（Presentation、Data Source、Data Preparation）
- **清晰分离**：Core层稳定，插件层可独立演进，支持第三方扩展

## 架构设计原则

Core 模块遵循以下四个核心设计原则：

### 1. 松耦合 (Loose Coupling)
- 使用事件总线进行通信，避免直接依赖
- 实现良好定义的接口
- 避免插件之间的紧密耦合

### 2. 高内聚 (High Cohesion)
- 每个模块具有单一、明确的职责
- 将相关功能组织在一起
- 避免"上帝对象"

### 3. 集中式服务管理 (Centralized Service Management)
- 使用核心平台进行服务发现
- 由平台管理插件生命周期
- 使用集中式配置

### 4. 统一数据协议 (Unified Data Protocol)
- 始终将数据转换为统一格式
- 验证数据质量
- 使用一致的数据模式

## 核心模块

### 1. 平台核心 (Platform)

**位置**: `src/core/platform/`

**职责**: 平台初始化和生命周期管理

**主要类**:
- `CorePlatform`: 核心平台类，负责初始化所有服务

**功能**:
- 初始化数据转换系统
- 初始化插件通信系统
- 初始化插件系统
- 初始化状态管理
- 设置全局事件处理器
- 监控和健康检查
- 热重载支持

**使用示例**:
```typescript
import { corePlatform } from '@/core/platform/CorePlatform';

// 初始化平台
await corePlatform.initialize({
  enableHotReload: true,
  enableMonitoring: true,
  logLevel: 'info'
});

// 获取平台状态
const status = corePlatform.getStatus();
console.log('平台状态:', status);

// 关闭平台
await corePlatform.shutdown();
```

### 2. 事件总线 (Event Bus)

**位置**: `src/core/event-bus/`

**职责**: 提供类型安全的事件通信机制

**主要类**:
- `EventBus`: 事件总线类，提供发布-订阅机制

**功能**:
- 类型安全的事件系统
- 事件历史记录（用于调试和审计）
- 支持一次性事件监听
- 事件过滤和查询
- 向后兼容的遗留事件系统

**事件类型**:
- **数据事件**: `data:updated`, `data:requested`, `data:error`
- **插件事件**: `plugin:loaded`, `plugin:unloaded`, `plugin:error`
- **UI 事件**: `plugin:resize`, `plugin:interaction`
- **仪表板事件**: `dashboard:page-changed`, `dashboard:config-updated`
- **系统事件**: `system:error`, `system:warning`

**使用示例**:
```typescript
import { eventBus } from '@/core/event-bus';

// 订阅类型化事件
eventBus.onTyped('data:updated', (event) => {
  console.log('数据已更新:', event.data);
});

// 发送类型化事件
await eventBus.emitTyped({
  type: 'data:updated',
  timestamp: Date.now(),
  source: 'my-plugin',
  pluginId: 'my-plugin',
  data: unifiedDataSet
});

// 查询事件历史
const history = eventBus.getEventHistory({
  pluginId: 'my-plugin',
  timestampRange: { start: Date.now() - 60000, end: Date.now() }
});
```

### 3. 插件系统 (Plugin System)

**位置**: `src/core/plugin-system/`

**职责**: 插件注册、加载、生命周期管理

**主要类**:
- `PluginRegistry`: 插件注册表，管理所有已注册的插件
- `PluginLoader`: 插件加载器，负责加载插件
- `PluginCommunicator`: 插件通信器，处理插件间通信

**功能**:
- 插件注册和注销
- 插件依赖管理
- 插件生命周期管理
- 插件间通信（请求/响应、广播）
- 插件验证

**使用示例**:
```typescript
import { pluginRegistry } from '@/core/plugin-system';
import { pluginCommunicator } from '@/core/plugin-system/communication';

// 注册插件
await pluginRegistry.register(manifest, async () => {
  return new MyPlugin();
});

// 获取插件
const plugin = pluginRegistry.getPlugin('my-plugin');

// 插件间通信
const result = await pluginCommunicator.request(
  'target-plugin-id',
  'getData',
  [parameters],
  { timeout: 5000 }
);

// 广播消息
pluginCommunicator.broadcast('data:refresh', payload, {
  scope: 'dashboard',
  priority: 'high'
});
```

### 4. 数据转换 (Data Transformation)

**位置**: `src/core/data/`

**职责**: 数据格式转换和验证

**主要类**:
- `DataTransformer`: 数据转换器，将各种数据源转换为统一格式
- `TransformationRegistry`: 转换注册表，管理所有转换器
- `ExpressionEngine`: 表达式引擎，支持数据表达式计算

**功能**:
- 将各种数据源转换为统一数据协议格式
- 数据验证和质量检查
- 表达式计算
- 内置转换器（CSV、JSON、时间序列、地理空间等）

**使用示例**:
```typescript
import { DataTransformer } from '@/core/data/transformer';

// 转换为统一格式
const unifiedData = await DataTransformer.toUnifiedFormat(
  rawData, 
  'csv', 
  { dataId: 'my-data', dataName: '我的数据集' }
);

// 验证数据质量
const validation = DataTransformer.validateData(unifiedData);
if (!validation.isValid) {
  console.error('数据验证失败:', validation.errors);
}
```

### 5. 数据准备 (Data Preparation)

**位置**: `src/core/data-preparation/`

**职责**: 数据预处理管道管理（纯服务层）

**架构说明**:
- **Core层**：提供服务和基类（Manager、Pipeline、Registry、Base类）
- **插件层**：实现具体的数据准备插件（`src/plugins/data-preparation/`）
- 遵循四层架构原则，插件实现与Core服务分离

**主要类**:
- `DataPreparationManager`: 数据准备管理器（服务）
- `DataPreparationPipeline`: 数据准备管道（服务）
- `DataPreparationRegistry`: 数据准备插件注册表（服务）
- `BaseDataPreparationPlugin`: 数据准备插件基类（供插件层使用）

**插件位置**:
所有数据准备插件位于插件层：`src/plugins/data-preparation/`

**可用插件**（从插件层自动发现）:
- `DataCleaningPlugin`: 数据清洗（位于 `src/plugins/data-preparation/cleaning-plugin/`）
- `DataTransformationPlugin`: 数据转换（可迁移到插件层）
- `DataAggregationPlugin`: 数据聚合（可迁移到插件层）
- `DataValidationPlugin`: 数据验证（可迁移到插件层）
- `DataCachePlugin`: 数据缓存（可迁移到插件层）

**功能**:
- 可配置的数据处理管道
- 插件化的数据处理步骤
- 自动发现和注册插件层的数据准备插件
- 支持第三方开发者创建自定义数据准备插件
- 数据缓存支持
- 数据清洗和验证

**使用示例**:
```typescript
import { dataPreparationManager } from '@/core/data-preparation';

// 准备数据（插件自动发现和注册）
const preparedData = await dataPreparationManager.prepareData(unifiedData, {
  plugins: ['data-cleaning'],
  pluginConfigs: {
    'data-cleaning': {
      missingValueStrategy: 'fill',
      fillValue: 0
    }
  }
});

// 添加自定义插件（从插件层）
import MyCustomPlugin from '@/plugins/data-preparation/my-plugin/src/index';
dataPreparationManager.addPlugin(new MyCustomPlugin(), { config: 'value' });

// 获取管道信息
const info = dataPreparationManager.getPipelineInfo();

// 获取所有可用插件
const availablePlugins = dataPreparationManager.getAvailablePlugins();
```

**第三方开发**:
第三方开发者可以创建自定义数据准备插件：
1. 使用模板：`src/plugins/templates/data-preparation-plugin-template/`
2. 或使用创建脚本：`npm run create-plugin --type data-preparation`
3. 实现 `BaseDataPreparationPlugin`（从 `@/plugins/data-preparation/BaseDataPreparationPlugin` 导入）
4. 通过 `plugin-list.ts` 自动注册
5. 无需修改Core层代码

### 6. 数据适配器 (Data Adapters)

**位置**: `src/core/data-adapters/`

**职责**: 提供通用的数据适配器接口和基础类，供插件实现自己的适配器

**主要接口和类**:
- `IDataAdapter`: 数据适配器接口
- `BaseDataAdapter`: 基础数据适配器抽象类（提供通用工具方法）

**功能**:
- 定义通用的数据适配器接口
- 提供基础工具方法（字段提取、数据转换等）
- 支持插件实现自己的数据适配器

> **注意**: ECharts 特定的数据适配器（`EChartsAdapter`、`UniversalDataMapper`、`DataPatternDetector`、`ChartMappingStrategies`）已移动到 `src/plugins/presentation/echarts-plugin/src/adapters/`，以实现更好的插件封装和架构合规性。每个插件应该实现自己的数据适配器来处理特定可视化库的数据格式转换。

**使用示例**:
```typescript
import { IDataAdapter, BaseDataAdapter } from '@/core/data-adapters';
import { UnifiedDataSet } from '@/types/data-protocol';

// 插件实现自己的适配器
class MyPluginAdapter extends BaseDataAdapter {
  canHandle(targetFormat: string): boolean {
    return ['my-chart-type'].includes(targetFormat);
  }

  adapt(unifiedData: UnifiedDataSet, targetFormat: string, options?: any): any {
    // 实现插件特定的数据转换逻辑
    return transformedData;
  }
}
```

### 7. 渲染引擎 (Render Engine)

**位置**: `src/core/render-engine/`

**职责**: 集中式插件渲染管理

**主要类**:
- `RenderEngine`: 渲染引擎类
- `IRenderStrategy`: 渲染策略接口
- `StandardRenderStrategy`: 标准渲染策略

**功能**:
- 统一的插件渲染接口
- 生命周期管理（初始化、渲染、更新、销毁）
- 性能监控和跟踪
- 错误恢复和重试机制
- 调整大小防抖

**生命周期状态**:
- `INITIALIZING`: 插件正在加载和初始化
- `RENDERING`: 插件正在渲染
- `RENDERED`: 插件已成功渲染
- `UPDATING`: 插件配置或数据正在更新
- `ERROR`: 渲染失败
- `DESTROYED`: 插件已销毁和清理

**使用示例**:
```typescript
import { renderEngine } from '@/core/render-engine';

// 渲染插件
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
  console.log(`插件渲染耗时 ${result.duration}ms`);
}

// 更新插件
await renderEngine.update('echarts', newData, newConfig);

// 调整大小
await renderEngine.resize('echarts', { width: 800, height: 600 });

// 销毁插件
await renderEngine.destroy('echarts');
```

### 8. 布局管理 (Layout Manager)

**位置**: `src/core/layout/`

**职责**: 布局计算和管理（纯服务层，不涉及 DOM 操作）

**主要类**:
- `LayoutManager`: 布局管理器
- `GridLayoutManager`: 网格布局管理器
- `FlexLayoutManager`: 弹性布局管理器
- `AbsoluteLayoutManager`: 绝对定位布局管理器

**功能**:
- 多种布局类型支持（网格、弹性、绝对定位）
- 响应式布局计算
- 布局验证和调整
- 位置转换工具

**使用示例**:
```typescript
import { layoutManager } from '@/core/layout';

// 计算网格布局
const gridResult = layoutManager.calculateGridLayout({
  columns: 12,
  gap: 16,
  items: [
    { id: '1', columnSpan: 6, rowSpan: 2 },
    { id: '2', columnSpan: 6, rowSpan: 2 }
  ]
});

// 计算弹性布局
const flexResult = layoutManager.calculateFlexLayout({
  direction: 'row',
  wrap: true,
  gap: 16,
  items: [...]
});

// 验证布局
const validation = layoutManager.validateLayout(layoutConfig);
```

### 9. API 网关 (API Gateway)

**位置**: `src/core/api-gateway/`

**职责**: 集中式 API 网关服务

**主要类**:
- `ApiGateway`: API 网关类
- `AuthProvider`: 认证提供者
- `RateLimiter`: 速率限制器
- `RequestRouter`: 请求路由器
- `ApiMonitor`: API 监控器
- `RequestLogger`: 请求日志记录器

**功能**:
- 请求路由和负载均衡
- 身份验证和授权
- 速率限制
- 请求/响应转换
- API 监控和日志记录
- 安全中间件（Helmet、CORS、压缩等）

**使用示例**:
```typescript
import { ApiGateway } from '@/core/api-gateway/ApiGateway';

const gateway = new ApiGateway({
  port: 3000,
  cors: {
    origin: '*',
    credentials: true
  },
  auth: {
    enabled: true,
    jwtSecret: 'secret',
    providers: ['jwt']
  },
  rateLimit: {
    enabled: true,
    windowMs: 60000,
    maxRequests: 100
  },
  routing: {
    services: [
      {
        name: 'data-service',
        baseUrl: 'http://localhost:4000',
        routes: ['/api/data/*']
      }
    ],
    loadBalancing: 'round-robin'
  }
});

await gateway.start();
```

### 10. 数据源管理 (Data Sources)

**位置**: `src/core/data-sources/`

**职责**: 数据源管理和类型映射

**主要类**:
- `DataSourceManager`: 数据源管理器

**功能**:
- 数据源类型注册
- 自动发现数据源插件
- 数据源类型映射
- 数据源配置管理

### 11. 热重载 (Hot Reload)

**位置**: `src/core/hot-reload/`

**职责**: 开发环境下的热重载支持

**主要类**:
- `HotReloader`: 热重载器

**功能**:
- 文件变更监听
- 自动重新加载插件
- 状态保持
- 错误恢复

### 12. 工具类 (Utils)

**位置**: `src/core/utils/`

**职责**: 通用工具函数

**主要类**:
- `DataChunking`: 数据分块工具
- `MemoryMonitor`: 内存监控工具

**功能**:
- 大数据集分块处理
- 内存使用监控
- 性能优化工具

### 13. 模式定义 (Schemas)

**位置**: `src/core/schemas/`

**职责**: 数据模式定义和验证

**主要类**:
- `DataSourceSchema`: 数据源模式
- `EnhancedDashboardSchema`: 增强仪表板模式

**功能**:
- 数据模式定义
- 模式验证
- 类型安全

## 统一数据协议

所有在系统中流动的数据必须符合 `UnifiedDataSet` 接口：

```typescript
interface UnifiedDataSet {
  id: string;
  name: string;
  type: 'time-series' | 'categorical' | 'geospatial' | 'tabular' | 'mixed';
  data: UnifiedDataPoint[];
  schema: {
    fields: Array<{
      name: string;
      type: 'number' | 'string' | 'boolean' | 'date' | 'object' | 'array';
      required: boolean;
      description?: string;
      constraints?: {
        min?: number;
        max?: number;
        pattern?: string;
        enum?: any[];
      };
    }>;
  };
  metadata: {
    source: string;
    lastUpdated: number;
    version: string;
    description?: string;
    tags?: string[];
  };
}
```

## 最佳实践

### 1. 使用事件总线进行通信

```typescript
// ✅ 好的做法：使用事件总线
eventBus.emitTyped({
  type: 'data:updated',
  data: unifiedData
});

// ❌ 不好的做法：直接调用
pluginA.directMethod(pluginB);
```

### 2. 始终转换数据为统一格式

```typescript
// ✅ 好的做法：转换数据
const unifiedData = await DataTransformer.toUnifiedFormat(rawData, 'api');

// ❌ 不好的做法：直接使用原始数据
renderPlugin(rawData);
```

### 3. 使用核心平台管理服务

```typescript
// ✅ 好的做法：通过平台获取服务
const service = corePlatform.getService('data-transformer');

// ❌ 不好的做法：直接实例化
const service = new DataTransformer();
```

### 4. 清理事件监听器

```typescript
class MyPlugin extends BasePlugin {
  async initialize() {
    // 订阅事件
    this.onTypedEvent('data:updated', this.handleDataUpdate);
  }

  async destroy() {
    // ✅ 清理事件监听器
    this.offTypedEvent('data:updated', this.handleDataUpdate);
  }
}
```

## 性能考虑

- 使用 `debounce()` 和 `throttle()` 处理频繁操作
- 清理事件监听器防止内存泄漏
- 对大型数据集谨慎使用数据验证
- 考虑使用 `broadcastToPlugins()` 进行一对多通信
- 使用数据缓存减少重复计算

## 安全考虑

- 验证所有传入数据
- 清理用户输入
- 使用关联 ID 进行请求跟踪
- 实施适当的错误处理
- 使用速率限制防止滥用

## 调试

### 查看事件历史

```typescript
const history = eventBus.getEventHistory({
  pluginId: 'my-plugin',
  timestampRange: { start: Date.now() - 60000, end: Date.now() }
});
console.log('最近的事件:', history);
```

### 查看所有注册的事件

```typescript
const allEvents = eventBus.getAllRegisteredEvents();
console.log('注册的事件:', allEvents);
```

### 查看平台状态

```typescript
const status = corePlatform.getStatus();
console.log('平台状态:', status);
```

## 模块依赖关系

```
CorePlatform
├── EventBus (事件总线)
├── PluginSystem (插件系统)
│   ├── PluginRegistry (插件注册表)
│   ├── PluginLoader (插件加载器)
│   └── PluginCommunicator (插件通信器)
├── DataTransformation (数据转换)
│   ├── DataTransformer (数据转换器)
│   └── TransformationRegistry (转换注册表)
├── DataPreparation (数据准备 - 服务层)
│   ├── DataPreparationManager (数据准备管理器 - 服务)
│   ├── DataPreparationPipeline (数据准备管道 - 服务)
│   ├── DataPreparationRegistry (插件注册表 - 服务)
│   └── BaseDataPreparationPlugin (插件基类 - 供插件层使用)
│   └── [插件实现位于插件层: src/plugins/data-preparation/]
├── DataAdapters (数据适配器)
├── RenderEngine (渲染引擎)
├── LayoutManager (布局管理器)
├── ApiGateway (API 网关)
├── DataSources (数据源管理)
└── HotReload (热重载)
```

## 架构分层说明

### Core层（服务层）
Core层提供**纯服务**，不包含具体实现：
- ✅ 管理器（Manager）
- ✅ 管道（Pipeline）
- ✅ 注册表（Registry）
- ✅ 基类（Base Classes）
- ❌ 不包含插件实现

### 插件层（实现层）
插件层包含**具体实现**：
- ✅ Presentation插件：`src/plugins/presentation/`
- ✅ Data Source插件：`src/plugins/data-source/`
- ✅ Data Preparation插件：`src/plugins/data-preparation/` ← 新增
- ✅ 插件模板：`src/plugins/templates/`

### 架构优势
1. **清晰的职责分离**：Core提供服务，插件实现功能
2. **第三方可扩展**：开发者可以创建插件，无需修改Core
3. **架构一致性**：所有插件类型（Presentation、Data Source、Data Preparation）遵循相同架构
4. **易于维护**：Core层稳定，插件层可独立演进

## 总结

Core 模块是 DataViva 平台的基础设施层，提供了：

1. **统一的服务接口**: 所有核心服务通过统一的接口提供
2. **类型安全**: 使用 TypeScript 确保类型安全
3. **可扩展性**: 插件化架构支持轻松扩展
4. **高性能**: 优化的数据处理和渲染机制
5. **可维护性**: 清晰的模块划分和职责分离
6. **架构一致性**: 所有插件类型（Presentation、Data Source、Data Preparation）遵循相同的四层架构

### Core层职责

Core层作为**纯服务层**，提供：
- ✅ 管理器和服务类
- ✅ 管道和注册表
- ✅ 基类和接口定义
- ✅ 统一的数据协议
- ❌ **不包含**插件实现（插件实现位于插件层）

### 插件层职责

插件层作为**实现层**，包含：
- ✅ Presentation插件实现
- ✅ Data Source插件实现
- ✅ Data Preparation插件实现
- ✅ 第三方开发者创建的插件

通过遵循这些设计原则和最佳实践，可以确保平台的可维护性、可扩展性，并遵循插件系统的最佳实践。Core层保持稳定，插件层可以独立演进，支持第三方开发者扩展功能。



