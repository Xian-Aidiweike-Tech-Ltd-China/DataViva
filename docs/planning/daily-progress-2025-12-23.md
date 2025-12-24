今日完成（2025-12-23）

总结
  1) card 插件测试完成（用例补齐 + 样式/背景链路验证通过）
  2) panel 插件测试完成（核心渲染/配置合并/样式覆盖优先级验证通过）
  3) theme 测试完成（统一 theme contribution 机制；验证 factory-dark 下多个插件样式覆盖；修复若干“未生效”原因）
  4) gis 插件测试已启动（Jest 测试用例跑通，开始进入功能覆盖扩展）

card 插件（测试完成）
  测试范围
    1) 基础渲染：title/subtitle/value/icon/description 渲染与空值场景
    2) 布局：vertical/horizontal/centered/custom
    3) 样式覆盖：cardStyle/titleStyle/subtitleStyle/valueStyle/descriptionStyle/iconStyle + styles 兼容
    4) 背景能力：background.type=image/svg，data URI 与 URL 场景
    5) theme 覆盖：theme.commonStyles.card 与实例 config 覆盖优先级验证
  结论
    1) 主要功能链路验证通过
    2) 输出：按测试过程记录关键结论与问题清单（如需可补充到 test-results 文档）

panel 插件（测试完成）
  测试范围
    1) 渲染容器：header/body 基础布局与样式
    2) 样式覆盖：panel/card 相关 style keys 在 theme 与实例 config 下的覆盖优先级
    3) 子插件承载：children 布局/嵌套渲染（按现有用例覆盖）
    4) theme 合并：确认 ThemeLoader 合并顺序下的最终样式结果
  结论
    1) 核心渲染与样式覆盖验证通过
    2) 已验证 theme contribution 能正确落入最终 theme.commonStyles 并被 BasePresentationPlugin 合并

theme（测试完成）
  测试范围
    1) 统一 theme contribution 入口：仅使用 theme-contribution.ts（registry + 自动发现），禁用 plugins/**/themes/{themeId} 文件夹机制
    2) 验证 factory-dark 对核心插件的覆盖效果：panel/card/table/echarts/button-group 等
    3) 复盘“未生效”原因：定位到合并顺序/浅合并覆盖等问题并修复
  关键修复与改进
    1) 禁用插件 themes 文件夹的主题加载
       a) 修改 src/utils/theme-loader.ts：不再加载/合并 plugins/**/themes/{themeId}.json|ts
       b) 统一仅保留 theme-contribution.ts（discover + registry）两条路径
    2) echarts factory-dark splitLine 透明度
       a) 将 splitLine 配置迁移到 echarts-plugin/theme-contribution.ts（写入 commonStyles.chart）
       b) 修复“没生效”：adapter 返回 dataOptions 与 chartOptions 采用浅合并导致 yAxis 被覆盖；改为 deep merge 保留 yAxis.splitLine

gis（开始测试）
  已完成
    1) 确认 Jest 基础设施可用
       a) jest.config.js：jsdom + setupTests.ts（ResizeObserver/IntersectionObserver/matchMedia 等 mock）
       b) yarn scripts：yarn test / yarn test:watch / yarn test:coverage
    2) 运行 gis-plugin 现有 Jest 用例并通过
       a) 位置：src/plugins/presentation/gis-plugin/tests/index.test.ts
       b) 覆盖：metadata、validateConfig、setConfig、terminate
       c) 说明：已 mock cesium 与 three loaders，确保在 Jest 环境稳定运行

明日计划（2025-12-24）

gis（测试完成）
  1) 补齐 gis 核心能力测试覆盖
     a) 初始化视角/坐标系配置（WGS84/GCJ02/BD09）
     b) entities 渲染与更新（点/线/面/模型等按现有能力分批覆盖）
     c) 关键交互（pick/click/事件派发）与异常场景（无数据/非法坐标）
  2) 形成测试结果记录
     a) 覆盖范围清单
     b) 发现的问题与修复建议

盲降设备
  1) 需求澄清与接口定义
     a) 数据源结构（设备状态、告警、位置、航向/高度等）
     b) 展示形态（地图/列表/卡片/趋势图）与交互（筛选、定位、联动）
  2) Demo 原型落地
     a) 最小可运行页面/仪表盘
     b) 关键组件/插件选型与数据联动
  3) 第一轮联调
     a) 对接数据源
     b) 记录问题清单与改进计划
