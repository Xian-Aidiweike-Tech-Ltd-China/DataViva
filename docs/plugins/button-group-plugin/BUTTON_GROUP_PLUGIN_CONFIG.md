# ButtonGroupPlugin 配置文档

> 另见通用规则：`docs/plugins/CONFIG_PRIORITY.md`

## 1. 业务配置项

- `buttons[]`
  - `id` / `label` / `icon`
  - `action`（event / navigate / custom / callback）
  - `eventName` / `target` / `customHandler`
  - `disabled` / `visible` / `tooltip`

## 2. 样式配置

### 2.1 legacy

- `containerStyle`
- `buttonStyle`（按钮样式）

### 2.2 统一结构（推荐）

- `styles.containerStyles` ↔ `containerStyle`

> 映射入口：`button-group-plugin/src/utils/index.ts` 的 `normalizeButtonGroupConfig`。

## 3. 优先级与覆盖规则

- `containerStyle` / `styles.containerStyles`：按 Style 类字段规则合并（见通用文档）
- `buttons`：Business 类字段，不从 theme 合并

## 4. 示例

```json
{
  "pluginId": "button-group",
  "config": {
    "styles": {
      "containerStyles": { "gap": "8px" }
    },
    "buttons": [
      { "id": "refresh", "label": "Refresh", "action": "event", "eventName": "refresh" }
    ]
  }
}
```
