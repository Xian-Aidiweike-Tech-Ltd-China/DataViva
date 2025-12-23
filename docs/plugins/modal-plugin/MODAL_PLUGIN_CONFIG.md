# ModalPlugin 配置文档

> 另见通用规则：`docs/plugins/CONFIG_PRIORITY.md`

## 1. 业务配置项

- `modalId`（required）
- `open`：是否打开
- `title`
- `showHeader` / `showCloseButton`
- `mode`: fixed | draggable
- `position` / `size`
- `backdrop`（是否显示/颜色/点击关闭）
- `closeOnEsc` / `closable`
- `zIndex`
- `children[]`（子插件）
- `openEventName` / `closeEventName`

## 2. 样式配置（统一结构 + legacy）

### 2.1 统一结构（推荐）

- `styles.containerStyles` ↔ `containerStyle`
- `styles.headerStyles` ↔ `headerStyle`
- `styles.contentStyles` ↔ `contentStyle`
- `styles.footerStyles` ↔ `footerStyle`
- `styles.backdropStyles` ↔ `backdropStyle`

> 映射入口：`modal-plugin/src/utils/normalize.ts`（`normalizeModalConfig`，`bidirectional + onlyIfMissing`）。

### 2.2 legacy（兼容）

- `containerStyle/headerStyle/contentStyle/footerStyle/backdropStyle`

## 3. 覆盖规则

- 样式类字段遵循：Dashboard JSON > Theme > Defaults
- 如果同时配置了 `styles.xxxStyles` 与 legacy 字段：
  - normalizer 不会强行覆盖（onlyIfMissing）
  - 建议保持同值或仅写一处

## 4. 示例

```json
{
  "pluginId": "modal",
  "config": {
    "modalId": "help",
    "open": false,
    "title": "Help",
    "styles": {
      "containerStyles": { "width": "640px", "borderRadius": "12px" },
      "backdropStyles": { "backgroundColor": "rgba(0,0,0,0.5)" }
    }
  }
}
```
