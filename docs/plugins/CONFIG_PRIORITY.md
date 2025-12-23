# 插件配置优先级与覆盖规则（通用）

本文档描述 **presentation 插件** 的通用配置合并/覆盖规则，作为各插件配置文档的基础。

## 1. 配置来源（从低到高）

- Plugin Defaults（插件默认值）
- Data Source Defaults（数据源默认值，如有）
- Theme（`theme.commonStyles[pluginKey]`）
- Dashboard JSON（页面/节点里的 `config`）
- Runtime Update（运行时 `update(config)` 传入的增量配置；实际优先级等同于 Dashboard JSON 的“最新一次输入”）

> 具体实现入口：`src/plugins/presentation/BasePresentationPlugin.ts`（`mergeThemeStyles` + `mergeConfig` 管线）。

## 2. 按字段类型区分合并策略

### 2.1 Style 类字段（`*Style` 结尾或 `styles` 对象）

- **优先级**：Dashboard JSON > Theme > Data Source Defaults > Plugin Defaults
- **合并方式**：
  - `*Style` 对象：以对象浅合并（等价于“字段级覆盖”）；在多个来源叠加时，后者覆盖前者同名 key。
  - `styles` 对象：同样会合并；并且 theme 层会将 `themeStyles.styles` 中的字段“提到”顶层（用于兼容）。

### 2.2 Business 类字段（业务语义字段）

- 典型字段：`title/icon/subtitle/data/columns/pagination/selection` 等
- **优先级**：Dashboard JSON > Plugin Defaults
- **Theme 不参与**：这些字段不会从 theme 合并进来。

### 2.3 Other 类字段（其它非 Style、非 Business）

- **优先级**：Dashboard JSON > Theme > Data Source Defaults > Plugin Defaults
- **合并方式**：一般是浅合并（后者覆盖前者）。

## 3. `styles.xxxStyles` 统一结构 vs legacy 字段（双向兼容）

为了统一样式配置结构，部分插件支持：

- 新结构：`config.styles.xxxStyles`（推荐）
- 旧结构：`config.xxxStyle` / `config.containerStyles` / `config.scrollbarTrackColor` 等（保留兼容）

一般通过 `createConfigNormalizer(..., { bidirectional: true, onlyIfMissing: true })` 实现：

- **onlyIfMissing**：只在目标字段缺失时才复制/补齐；避免“用户显式写了两处但互相覆盖”。
- **bidirectional**：两边任意一边有值，都能补齐到另一边（用于兼容旧配置/新配置）。

> 每个插件实际映射规则以各自的 `src/utils/normalize.ts` 为准。

## 4. 典型覆盖例子

- **Dashboard JSON** 显式配置 `headerStyle.color` 时，会覆盖 theme 的 `headerStyle.color`。
- 若 Dashboard JSON 同时写了 `headerStyle` 与 `styles.headerStyles`：
  - 由于 normalizer 使用 `onlyIfMissing`，一般不会互相覆盖；
  - 但渲染/组件读取时可能更偏向顶层字段（取决于组件实现），建议只保留一处为主，另一处仅用于兼容样例。

## 5. Panel 作为父容器的特殊说明

Panel 会将 `parent` 单独传递，用于 **样式继承**。

- Panel 的“容器语义字段”（例如 `title/showHeader/...`）不应该被子插件继承。
- 具体哪些字段被视为 panel-specific，见 `BasePresentationPlugin.PANEL_SPECIFIC_KEYS`。
