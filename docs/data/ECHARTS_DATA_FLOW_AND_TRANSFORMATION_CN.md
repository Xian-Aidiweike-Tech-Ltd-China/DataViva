# ECharts 插件数据流和转换

本文档描述了数据从数据源到 ECharts 可视化的流程，包括格式检测、转换和渲染。

## 概述

ECharts 插件接收各种格式的数据，并将其转换为 ECharts 图表配置进行渲染。转换过程使用模式检测和映射系统自动处理不同的数据结构。

## 数据流架构

```
数据源 (HTTP API 等)
    ↓
DataSourceManager.fetchData()
    ↓
UnifiedDataSet 格式
    ↓
Panel 插件 / PluginRenderer
    ↓
ECharts 插件 (render/update)
    ↓
格式检测
    ↓
数据适配器 (EChartsAdapter)
    ↓
模式检测 (DataPatternDetector)
    ↓
映射策略 (ChartMappingStrategies)
    ↓
ECharts 图表配置
    ↓
ECharts.setOption()
    ↓
渲染的图表
```

## 入口点

### 1. 初始渲染
- **方法**: `render(container, data, config)`
- **时机**: 插件首次渲染时
- **数据**: 可以是 UnifiedDataSet 或原始格式

### 2. 数据更新
- **方法**: `update(data, config)`
- **时机**: 数据变化时（轮询、事件）
- **数据**: 更新的 UnifiedDataSet 或原始格式

## UnifiedDataSet 格式检测

插件检查传入数据是否匹配 UnifiedDataSet 结构：

**必需字段:**
- `id`: string (唯一标识符)
- `name`: string (数据集名称)
- `type`: string (数据类型)
- `data`: UnifiedDataPoint[] (数据点数组)
- `schema`: object (包含字段的数据模式)
- `metadata`: object (来源、时间戳、版本)

**检测逻辑:**
- 检查 `data` 数组
- 验证 `schema` 存在
- 验证 `metadata` 存在
- 验证 `id` 是字符串

## 转换过程

### 步骤 1: 获取数据适配器
- 从 `EChartsAdapterRegistry`（插件内部）获取适配器
- 使用图表类型（bar, line, pie 等）选择适配器
- 默认：标准图表类型使用 `EChartsAdapter`

### 步骤 2: 模式检测
`DataPatternDetector` 分析数据结构并识别模式：

**模式类型:**
1. **PAIRED_ARRAYS**: `{x: [...], y: [...]}` - 简单时间序列
2. **MULTI_SERIES**: `{x: [...], series: [{name, data: [...]}]}` - 多个数据系列
3. **KEY_VALUE_OBJECT**: `{key1: value1, key2: value2}` - 饼图数据
4. **OBJECT_ARRAY**: `[{field1: val1, field2: val2}]` - 表格/漏斗数据
5. **COORDINATE_ARRAY**: `[[x1, y1], [x2, y2]]` - 散点图数据

### 步骤 3: 映射策略选择
根据检测到的模式和图表类型，选择适当的映射策略：

- `direct_array_pairing` - 用于配对数组
- `multi_series_extraction` - 用于多系列数据
- `object_to_name_value_pairs` - 用于饼图
- `direct_object_array` - 用于表格/漏斗
- `direct_coordinate_array` - 用于散点图

### 步骤 4: 数据转换
选定的策略将 UnifiedDataSet 转换为 ECharts 配置：

**示例: 多系列折线图**

**输入 (UnifiedDataSet):**
```json
{
  "id": "chart-1",
  "data": [{
    "value": {
      "dates": ["2.02", "2.03", "2.04"],
      "materials": [
        {"name": "物料1", "data": [131, 127, 118]},
        {"name": "物料2", "data": [269, 190, 241]}
      ]
    }
  }]
}
```

**输出 (ECharts 配置):**
```json
{
  "xAxis": {
    "type": "category",
    "data": ["2.02", "2.03", "2.04"]
  },
  "yAxis": {
    "type": "value"
  },
  "series": [
    {"name": "物料1", "type": "line", "data": [131, 127, 118]},
    {"name": "物料2", "type": "line", "data": [269, 190, 241]}
  ]
}
```

### 步骤 5: 配置合并
- 将转换后的数据配置与用户配置合并
- 保留用户设置（标题、网格、图例等）
- 用户配置优先于适配器默认值

### 步骤 6: 图表渲染
- 清理配置（移除未定义值）
- 使用 `chart.setOption()` 设置图表配置
- 启用动画以实现平滑过渡

## 回退机制

如果数据不是 UnifiedDataSet 格式，插件使用回退处理：

1. **UnifiedDataPoint 数组**: 包装为 UnifiedDataSet 结构
2. **普通数组**: 提取值并处理
3. **直接 ECharts 格式**: 如果已经是 ECharts 格式则直接使用
4. **旧格式**: 处理旧数据格式

## 更新流程

当数据更新时（轮询、事件）：

1. 在 `update()` 方法中接收更新数据
2. 检查格式（UnifiedDataSet 或原始格式）
3. 使用相同的适配器过程转换
4. 与现有图表配置合并（保留配置）
5. 应用平滑动画

## 关键组件

| 组件 | 位置 | 职责 |
|------|------|------|
| **EChartsPlugin** | `src/plugins/presentation/echarts-plugin/src/index.ts` | 主插件，接收数据，渲染图表 |
| **EChartsAdapter** | `src/plugins/presentation/echarts-plugin/src/adapters/EChartsAdapter.ts` | 将 UnifiedDataSet 转换为 ECharts 配置 |
| **DataPatternDetector** | `src/plugins/presentation/echarts-plugin/src/adapters/DataPatternDetector.ts` | 检测数据模式 |
| **ChartMappingStrategies** | `src/plugins/presentation/echarts-plugin/src/adapters/ChartMappingStrategies.ts` | 应用映射策略 |
| **UniversalDataMapper** | `src/plugins/presentation/echarts-plugin/src/adapters/UniversalDataMapper.ts` | 通用数据映射引擎 |
| **EChartsAdapterRegistry** | `src/plugins/presentation/echarts-plugin/src/adapters/index.ts` | 管理 ECharts 特定的数据适配器 |

> **注意**: ECharts 特定的数据适配器已从核心层移动到 ECharts 插件内部，以实现更好的插件封装和架构合规性。核心层现在仅提供通用接口（`IDataAdapter`、`BaseDataAdapter`），可供任何插件使用。

## 常见数据模式

### 模式 1: 配对数组（简单时间序列）
```json
{
  "dates": ["2.03", "2.04", "2.05"],
  "values": [100, 150, 200]
}
```
**结果**: 单系列折线/柱状图

### 模式 2: 多系列（复杂时间序列）
```json
{
  "dates": ["2.02", "2.03", "2.04"],
  "materials": [
    {"name": "物料1", "data": [131, 127, 118]},
    {"name": "物料2", "data": [269, 190, 241]}
  ]
}
```
**结果**: 多系列折线/柱状图，带图例

### 模式 3: 键值对象（饼图）
```json
{
  "online": 123,
  "offline": 67,
  "fault": 18
}
```
**结果**: 饼图，包含名称-值对

## 故障排除

### 问题: 数据未显示
**检查:**
1. 数据是否为 UnifiedDataSet 格式？（检查 `id`, `data`, `schema`, `metadata`）
2. 模式是否正确检测？（检查控制台日志）
3. 字段名称是否正确？（dates, materials 等）
4. 图表类型是否匹配数据模式？

### 问题: 多系列不工作
**检查:**
1. 数据是否有包含 `name` 和 `data` 属性的对象数组？
2. xField 是否正确识别？（应包含 "date", "time" 或 "label"）
3. seriesField 是否正确识别？（应为对象数组）

### 问题: 图表类型错误
**检查:**
1. 配置中的 `chartType` 是否正确？
2. 数据模式是否匹配图表类型？
3. 是否有此组合的映射策略？

## 相关文档

- [图表映射系统](./CHART_MAPPING_SYSTEM.md) - 详细映射策略
- [通用数据映射](./UNIVERSAL_DATA_MAPPING.md) - 通用映射系统
- [数据流架构](../architecture/DATA_FLOW_ARCHITECTURE.md) - 整体数据流
- [HTTP API 到 ECharts 流程](./HTTP_API_TO_ECHARTS_DATA_FLOW.md) - 从 API 到图表的完整流程











