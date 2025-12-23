今日完成（2025-12-22）

总结
  1) table 插件测试完成（覆盖核心功能与配置项，结论通过）
  2) card 插件测试完成（补齐背景/样式统一化能力，整理并补充 test-card 用例，修复若干问题）

table 插件（测试完成）
  测试范围
    1) 基础渲染：列定义、数据渲染、空数据
    2) 交互能力：排序、过滤、分页、行选择（如有）
    3) 样式与主题：默认样式、主题覆盖、实例配置覆盖
    4) 数据输入：dataSource 绑定与静态配置
  结论
    1) 主要功能链路验证通过
    2) 产出：docs/test-results/table-plugin-test-results.md

card 插件（测试完成）
  测试范围
    1) 布局：vertical/horizontal/centered/custom
    2) 样式：card/title/subtitle/value/icon/description 样式覆盖
    3) 数据：dataSource + dataFormat/valueFormat
    4) Tooltip：hover/click/focus、截断场景
    5) 背景：background.type=image/svg
  关键修复与改进
    1) 修复 Plugin "" not found：test-card manifests 移除了对 globalBackground.json 的引用，避免空 pluginId 被渲染
    2) case-layout row 布局居中：horizontal card 通过 cardStyle.justifyContent = center 让 row 居中展示
    3) 标题默认颜色修正：title 默认色不再写死白色，改为 var(--dv-text-primary, #111827)
  defaults / 配置统一化（对齐 echarts/table）
    1) defaults 独立文件：新增 card-plugin/src/config/defaults.ts
       a) cardDefaults
       b) 默认样式函数（title/value/subtitle/icon/description）
       c) 背景默认值常量（size/position/repeat）
    2) Card.vue 默认样式/默认背景值引用 defaults（组件只负责应用，不内置默认常量）
  背景能力
    1) 支持 background.type=image 与 background.type=svg
    2) 支持 src（URL 或 data URI）与 svg（内联字符串）
    3) 修复 data URI 不渲染问题：CSS url() 值加引号
    4) 默认 background-size：未配置时为 100% 100%
  styles 统一入口（兼容旧字段）
    1) 新增 styles 对象（styles.card/title/titleWrapper/subtitle/value/description/icon）
    2) 与旧字段兼容：cardStyle/titleStyle/... 仍可用，且优先级为旧字段覆盖 styles
  test-card 用例补充与修复
    1) 新增：
       a) test-card/case-background-image
       b) test-card/case-background-svg
    2) 更新 .env.local：新增两条 VITE_DASHBOARD_URL 切换项
    3) 修复 schema 校验报错：移除多个 case 中 pages[].plugins[].data（schema 不允许），改为使用 config.value / tooltip.content 等合法字段
  产出
    1) 新增/更新 test cases：dashboard-test-json/test-card/*
    2) .env.local 增加 background cases 切换

明日计划（2025-12-23）

panel
  1) 完成 panel 插件测试用例补齐
  2) 核对配置项与样式覆盖优先级（theme vs 实例 config）
  3) 补充 test-results 文档输出

theme
  1) 统一主题变量命名与覆盖策略（commonStyles、CSS vars）
  2) 验证 theme 对核心插件（table/card/panel/echarts）的覆盖效果
  3) 输出 theme 测试结果文档

gis
  1) 梳理 gis 插件现有能力与配置
  2) 建立最小可复现用例（数据源、交互、样式）
  3) 开始做盲降设备 demo
  4) 完成第一轮功能/稳定性验证并记录问题清单
