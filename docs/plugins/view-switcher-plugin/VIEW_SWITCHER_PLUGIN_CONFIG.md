# ViewSwitcherPlugin 配置文档

> 另见通用规则：`docs/plugins/CONFIG_PRIORITY.md`

## 1. 业务配置项

- `views[]`（required）
  - `id` / `label` / `icon` / `disabled` / `visible`
  - `plugins[]`：子插件列表（每个子插件包含 `id/pluginId/config` + 位置布局字段）
- `defaultView`
- `layout`：view 内子插件布局规则（grid/flex/absolute）
- `animation`
- `events`（如 onViewChange）

Schema：`view-switcher-plugin/src/schemas/ViewSwitcherPluginSchema.ts`

## 2. 样式配置

ViewSwitcher 的样式主要集中在：

- `buttonGroup.style`：按钮组容器样式
- `buttonGroup.buttonStyle`：按钮样式（含 hover/active 等）
- `containerStyle`：外层容器样式

> 该插件目前没有 `styles.xxxStyles` 的统一映射层（以 schema 为准）。

## 3. 覆盖规则

- `views` 属于业务字段：不从 theme 合并
- `containerStyle/buttonGroup.style/buttonGroup.buttonStyle` 属于样式字段：遵循通用 style 合并规则（见 `CONFIG_PRIORITY.md`）

## 4. 示例

```json
{
  "pluginId": "view-switcher",
  "config": {
    "defaultView": "v1",
    "views": [
      { "id": "v1", "label": "A", "plugins": [] },
      { "id": "v2", "label": "B", "plugins": [] }
    ],
    "buttonGroup": {
      "position": "top",
      "style": { "padding": "8px" },
      "buttonStyle": { "hoverColor": "rgba(59,130,246,0.1)" }
    }
  }
}
```
