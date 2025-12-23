# PanelPlugin 配置文档

> 另见通用规则：`docs/plugins/CONFIG_PRIORITY.md`

## 1. Panel 的角色

Panel 是容器插件：
- 负责承载 `children` 子插件
- 负责容器布局/背景/边框/标题栏等
- 负责将父容器样式通过 `parent` 传递给子插件（但不应传递 panel 的业务字段）

## 2. 业务配置项

- `title`（required）
- `showHeader`
- `layout`
- `children[]`
- `events` / `interactions`

## 3. 样式配置（统一结构 + legacy）

### 3.1 统一结构（推荐）

- `styles.cardStyles` ↔ `cardStyle`
- `styles.headerStyles` ↔ `headerStyle`
- `styles.contentStyles` ↔ `contentStyle`

> 映射入口：`panel-plugin/src/utils/normalize.ts`（`normalizePanelConfig`）。

### 3.2 styles 基础项

- `styles.padding/margin/borderRadius/border/boxShadow/zIndex` 等

## 4. 覆盖/继承注意事项

- Panel 的 `title/showHeader/layout/children/...` 不应被子插件继承。
- 子插件若需要继承容器样式，应通过 `parent` 合并（具体行为以各子插件实现为准）。

## 5. 示例

```json
{
  "pluginId": "panel",
  "config": {
    "title": "My Panel",
    "styles": {
      "cardStyles": { "padding": "16px", "borderRadius": "12px" },
      "headerStyles": { "padding": "12px 16px" },
      "contentStyles": { "padding": "16px" }
    },
    "cardStyle": { "padding": "16px", "borderRadius": "12px" }
  }
}
```
