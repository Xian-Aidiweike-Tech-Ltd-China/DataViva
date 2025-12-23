# EChartsPlugin 配置文档

> 另见通用规则：`docs/plugins/CONFIG_PRIORITY.md`

## 1. 配置结构

- `pluginId: "echarts"`
- `config.options`: **必填**，标准 ECharts option（透传，允许任意字段）

Schema：`src/plugins/presentation/echarts-plugin/src/schemas/EChartsPluginSchema.ts`

## 2. 核心配置项

- `options`: ECharts option（title/tooltip/legend/grid/xAxis/yAxis/series/...）
- `theme`: 主题名（default/dark/light/...）
- `renderer`: canvas | svg
- `responsive`: boolean
- `width` / `height`: number（通常不建议显式设置，让容器自适应）
- `events`: 事件处理器映射
- `notMerge` / `lazyUpdate`: setOption 行为控制

## 3. 优先级与合并规则

EChartsPlugin 的合并往往分为两层：

1) Plugin-level config（如 `theme/renderer/notMerge/...`）
2) `options` 内部（ECharts 原生 option）

具体合并函数在插件内部实现（另见 `docs/plugins/echarts-plugin/CONFIGURATION_PRIORITY.md`）。

一般经验：
- Dashboard JSON 的 `options` 最终应覆盖 theme/default 的同名字段
- `series` 合并策略可能是“按 index 合并”或“覆盖”，以插件实现为准

## 4. 示例

```json
{
  "pluginId": "echarts",
  "config": {
    "theme": "dark",
    "renderer": "canvas",
    "options": {
      "title": { "text": "Sales" },
      "xAxis": { "type": "category", "data": ["Mon","Tue"] },
      "yAxis": { "type": "value" },
      "series": [{ "type": "bar", "data": [120, 200] }]
    }
  }
}
```
