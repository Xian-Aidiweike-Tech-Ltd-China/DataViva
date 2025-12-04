# 数据准备层

## 概述

数据准备层是 DataViva 平台中的新架构层，负责在数据到达呈现插件之前进行数据预处理、清洗、转换、聚合和验证。该层提供了清晰的关注点分离，并支持复杂的数据准备工作流。

## 架构

```
┌─────────────────────────────────────────┐
│     呈现层 (插件)                        │
│  ECharts | GIS | Table | Panel | ...   │
└──────────────────┬──────────────────────┘
                    │
┌──────────────────▼──────────────────────┐
│      数据准备层 (新增)                    │
│  清洗 | 转换 | 聚合 | 验证 | 缓存         │
└──────────────────┬──────────────────────┘
                    │
┌──────────────────▼──────────────────────┐
│         核心层 (内核)                     │
│  插件系统 | 事件总线 | 渲染引擎           │
│  API 网关 | 通信系统                      │
└──────────────────┬──────────────────────┘
                    │
┌──────────────────▼──────────────────────┐
│      数据源层 (插件)                      │
│  HTTP API | 静态数据 | 数据库             │
└─────────────────────────────────────────┘
```

## 组件

### 1. 基础类

#### BaseDataPreparationPlugin

所有数据准备插件的基础类。

```typescript
import { BaseDataPreparationPlugin } from '@/core/data-preparation';

class MyPreparationPlugin extends BaseDataPreparationPlugin {
  readonly metadata = {
    id: 'my-plugin',
    name: '我的准备插件',
    version: '1.0.0',
    description: '描述',
    category: 'cleaning' // 或 'transformation', 'aggregation', 'validation', 'caching'
  };
  
  async prepare(data: UnifiedDataSet, config?: DataPreparationConfig): Promise<DataPreparationResult> {
    // 实现
  }
}
```

### 2. 内置插件

#### DataCleaningPlugin

处理数据清洗操作：
- 缺失值处理（删除、填充、插值）
- 异常值检测和移除（IQR、Z-score）
- 去重
- 数据标准化（min-max、z-score、decimal-scaling）

#### DataTransformationPlugin

处理数据转换：
- 类型转换
- 单位转换（温度、长度、重量）
- 格式转换（日期、数字、货币）
- 表达式计算（JSONata）

#### DataAggregationPlugin

处理数据聚合：
- 时间序列聚合
- 分组聚合
- 窗口函数（滚动均值、求和、最小值、最大值、标准差）

#### DataValidationPlugin

处理数据验证：
- 模式验证
- 业务规则验证
- 数据质量评估

#### DataCachePlugin

处理智能数据缓存：
- 内存缓存
- 缓存 TTL 管理
- 缓存失效策略

### 3. 数据准备管道

管道按顺序编排多个准备插件。

```typescript
import {
  DataPreparationPipeline,
  DataCleaningPlugin,
  DataTransformationPlugin,
  DataAggregationPlugin
} from '@/core/data-preparation';

const pipeline = new DataPreparationPipeline({
  stopOnError: false,
  continueOnError: true,
  validateBetweenSteps: true
});

pipeline
  .addPlugin(new DataCleaningPlugin(), { priority: 10 })
  .addPlugin(new DataTransformationPlugin(), { priority: 20 })
  .addPlugin(new DataAggregationPlugin(), { priority: 30 });

const result = await pipeline.execute(data);
```

### 4. 数据准备管理器

管理器提供数据准备的高级接口。

```typescript
import { dataPreparationManager } from '@/core/data-preparation';

// 使用配置初始化
await dataPreparationManager.initialize();

// 准备数据（自动使用配置的管道）
const preparedData = await dataPreparationManager.prepareData(data);

// 获取可用插件
const plugins = dataPreparationManager.getAvailablePlugins();

// 按类别获取插件
const cleaningPlugins = dataPreparationManager.getPluginsByCategory('cleaning');
```

## 与数据流的集成

数据准备层自动集成到数据流中：

```
数据源 → 统一格式 → 数据准备 → 呈现
```

`DataSourceManager` 在将数据转换为统一格式后自动应用数据准备。

## 配置

### 全局配置

在应用程序中配置数据准备管理器：

```typescript
import { DataPreparationManager } from '@/core/data-preparation';

const manager = DataPreparationManager.getInstance({
  enabled: true,
  autoRegisterBuiltIn: true,
  plugins: ['data-cache', 'data-cleaning', 'data-transformation'],
  pluginConfigs: {
    'data-cache': {
      ttl: 10 * 60 * 1000, // 10 分钟
      maxSize: 200
    },
    'data-cleaning': {
      missingValueStrategy: 'fill',
      fillValue: 0
    }
  }
});
```

## 创建自定义插件

### 示例：自定义清洗插件

```typescript
import { BaseDataPreparationPlugin, DataPreparationConfig, DataPreparationResult } from '@/core/data-preparation';
import { UnifiedDataSet } from '@/types/data-protocol';

export class CustomCleaningPlugin extends BaseDataPreparationPlugin {
  readonly metadata = {
    id: 'custom-cleaning',
    name: '自定义清洗插件',
    version: '1.0.0',
    description: '自定义数据清洗逻辑',
    category: 'cleaning' as const
  };
  
  protected defaultConfig: DataPreparationConfig = {
    enabled: true,
    priority: 15,
    continueOnError: false
  };
  
  async prepare(data: UnifiedDataSet, config?: DataPreparationConfig): Promise<DataPreparationResult> {
    if (!this.isEnabled(config)) {
      return this.createSuccessResult(data);
    }
    
    const startTime = Date.now();
    const processedData = this.cloneDataSet(data);
    
    // 您的自定义清洗逻辑
    processedData.data = processedData.data.filter(point => {
      // 自定义过滤逻辑
      return true;
    });
    
    return this.createSuccessResult(processedData, {
      processingTime: Date.now() - startTime,
      recordsProcessed: processedData.data.length,
      recordsModified: data.data.length - processedData.data.length
    });
  }
}

// 注册插件
import { DataPreparationRegistry } from '@/core/data-preparation';
DataPreparationRegistry.register(new CustomCleaningPlugin());
```

## 最佳实践

1. **插件优先级**：为插件设置适当的优先级：
   - 缓存：0（最高优先级）
   - 清洗：10-20
   - 转换：20-30
   - 聚合：30-40
   - 验证：40-50

2. **错误处理**：适当使用 `continueOnError`：
   - 对于非关键操作（缓存、可选清洗）设置为 `true`
   - 对于关键操作（验证）设置为 `false`

3. **性能**：
   - 对频繁访问的数据使用缓存
   - 尽早应用聚合以减少数据量
   - 谨慎使用窗口函数（计算成本高）

4. **数据质量**：
   - 准备后始终验证数据
   - 计算质量指标以监控数据健康
   - 尽可能标记无效记录而不是删除它们

## 迁移指南

### 从旧架构迁移

旧架构的数据转换分散在：
- 核心层的 `DataTransformer`
- 数据源插件中的转换逻辑
- 呈现插件中的验证

**新方法：**
1. 数据转换现在集中在数据准备层
2. 所有数据准备在一个地方完成
3. 无需修改现有代码即可轻松添加新的准备步骤

## 未来增强

- [ ] Web Worker 支持，用于重型计算
- [ ] 大数据集的流式数据处理
- [ ] 机器学习特征工程插件
- [ ] 实时数据准备管道
- [ ] 分布式数据准备（用于大规模部署）

