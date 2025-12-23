# TablePlugin 配置文档

> 另见通用规则：`docs/plugins/CONFIG_PRIORITY.md`

## 1. 配置结构

插件节点：

- `pluginId: "table"`
- `config: TablePluginConfig`

## 2. 核心配置项（业务字段）

- `columns`：列定义数组
- `data`：表格数据数组（或由数据源注入）
- `pagination`：分页配置
- `sorting`：排序配置
- `filtering`：过滤配置
- `selection`：行选择配置

### 业务字段优先级

- Dashboard JSON > Plugin Defaults
- Theme 不会注入 `columns/data/...` 等业务字段

## 3. 样式配置（推荐 `styles`）

### 3.1 `styles` 基础项

- `styles.size`: small/medium/large
- `styles.bordered`: boolean
- `styles.striped`: boolean
- `styles.compact`: boolean
- `styles.height` / `styles.maxHeight`: number
- `styles.hoverBackgroundColor`: string（hover 背景色）
- `styles.stripedBackgroundColor`: string（条纹行背景色）

> 兼容：也支持顶层 `hoverBackgroundColor/stripedBackgroundColor`。

### 3.2 `styles.xxxStyles`（统一结构）

- `styles.headerStyles` ↔ legacy `headerStyle`
- `styles.rowStyles` ↔ legacy `rowStyle`
- `styles.cellStyles` ↔ legacy `cellStyle`
- `styles.contentStyles` ↔ legacy `contentStyle`
- `styles.containerStyles` ↔ legacy `containerStyles`
- `styles.hoverRowStyles` ↔ legacy `hoverRowStyle`

> 映射实现：`src/utils/normalize.ts`（`bidirectional + onlyIfMissing`）。

### 3.3 滚动条样式（`styles.scrollbarStyles`）

推荐写法：

- `styles.scrollbarStyles.trackColor`
- `styles.scrollbarStyles.thumbColor`
- `styles.scrollbarStyles.thumbHoverColor`

兼容旧写法（仍然生效）：

- `scrollbarTrackColor`
- `scrollbarThumbColor`
- `scrollbarThumbHoverColor`

## 4. 特殊覆盖/合并规则

### 4.1 `containerStyles` 覆盖 `cardStyle`

`normalizeTableConfig` 会合并：

- `cfg.containerStyles = { ...cardStyle, ...containerStyles }`

即：
- 同名 key 下，`containerStyles` 优先级更高

### 4.2 `styles` vs legacy 同时存在时

由于 normalizer 使用 `onlyIfMissing`：
- 不会强行互相覆盖
- 渲染取值优先级取决于组件读取方式（部分地方用 `extractStyleValue` 同时看顶层与 `styles`）

建议：
- 生产配置只写一处
- 测试样例为了兼容可两处都写（保持同值）

## 5. 示例

```json
{
  "pluginId": "table",
  "config": {
    "pagination": { "enabled": false },
    "sorting": { "enabled": true },
    "styles": {
      "striped": true,
      "bordered": true,
      "hoverBackgroundColor": "rgba(59,130,246,0.12)",
      "stripedBackgroundColor": "rgba(59,130,246,0.06)",
      "scrollbarStyles": {
        "trackColor": "rgba(148,163,184,0.25)",
        "thumbColor": "rgba(100,116,139,0.55)",
        "thumbHoverColor": "rgba(100,116,139,0.85)"
      },
      "headerStyles": { "backgroundColor": "#111827", "color": "#fff" }
    }
  }
}
```
