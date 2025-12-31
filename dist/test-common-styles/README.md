# test-common-styles

本目录用于验证「Panel 通用样式（global styles）」在当前 dashboard JSON 配置体系下的可行做法。

## cases

- case-no-common
  - 目的：对照组，两个 panel 都不配置 `styles`。
  - 预期：两个 panel 使用默认样式（取决于运行时默认值/主题）。

- case-duplicate-styles
  - 目的：通过 `theme.json`（由 `manifest.json -> files.theme` 引用）配置 `theme.commonStyles.panel` 全局 panel 样式（global styles），并在页面里对单个 panel 做局部 override。
  - 预期：
    - Panel A 使用全局样式
    - Panel B 在全局样式基础上，使用 instance `styles` 覆盖部分属性（验证优先级：theme < instance）

- case-theme-factory-dark
  - 目的：不写 `styles`，只在 `manifest.json` 指定 `"theme": "factory-dark"`，验证“通过主题统一样式”。
  - 预期：两个 panel 呈现 factory-dark 主题下的统一外观。
