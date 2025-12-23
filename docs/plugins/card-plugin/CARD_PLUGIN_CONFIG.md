# CardPlugin 配置文档

> 另见通用规则：`docs/plugins/CONFIG_PRIORITY.md`

## 1. 业务配置项

- `title` / `subtitle`
- `value`（或由数据源注入）
- `icon`
- 数值格式化相关配置（以 schema/types 为准）

> 注意：`title/icon/subtitle` 不从 theme 合并（只来自 Dashboard JSON 或 defaults）。

## 2. 样式配置

CardPlugin 支持 legacy 样式字段以及统一的 `styles.xxxStyles`。

- `styles.cardStyles` ↔ `cardStyle`
- 其它细分样式（如 `titleStyle/subtitleStyle/valueStyle/iconStyle/descriptionStyle`）如果在 schema 中存在，按字段名直接配置；theme 合并规则见通用文档。

## 3. 优先级与覆盖规则

- Style 类字段：Dashboard JSON > Theme > Data Source Defaults > Plugin Defaults
- Business 类字段：Dashboard JSON > Plugin Defaults

## 4. 示例

```json
{
  "pluginId": "card",
  "config": {
    "title": "Revenue",
    "styles": {
      "cardStyles": {
        "backgroundColor": "rgba(255,255,255,0.92)",
        "borderRadius": "18px",
        "padding": "20px"
      }
    },
    "cardStyle": {
      "backgroundColor": "rgba(255,255,255,0.92)",
      "borderRadius": "18px",
      "padding": "20px"
    }
  }
}
```
