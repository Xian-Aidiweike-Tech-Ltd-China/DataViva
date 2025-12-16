# DataViva 平台文件结构文档

本文档详细描述了 DataViva（凯诺）数据可视化平台的文件结构和目录组织方式。

## 📁 项目根目录结构

```
dataviva/
├── src/                    # 源代码目录（核心开发目录）
├── docs/                   # 项目文档目录
├── dist/                   # 构建输出目录
├── public/                 # 静态资源目录
├── server/                 # 后端服务器代码
├── scripts/                # 构建和部署脚本
├── tools/                  # 开发工具和工具脚本
├── mock-api/               # 模拟 API 服务器
├── examples/               # 示例文件
├── coverage/               # 测试覆盖率报告
├── schema-archive/         # Schema 归档文件
├── test-production/        # 生产环境测试
├── node_modules/           # 依赖包
├── package.json            # 项目配置文件
├── tsconfig.json           # TypeScript 配置
├── vite.config.ts          # Vite 构建配置
├── jest.config.js          # Jest 测试配置
├── babel.config.js         # Babel 配置
└── README.md               # 项目说明文档
```

## 📂 核心源代码目录 (`src/`)

### 1. 应用程序入口

```
src/
├── main.ts                 # Vue 应用入口文件
├── App.vue                 # 根组件
├── index.ts                # 模块导出入口
├── setupImportMeta.ts      # ImportMeta 环境变量设置
└── setupTests.ts           # 测试环境设置
```

### 2. 组件目录 (`components/`)

```
src/components/
├── DashboardViewer.vue           # 仪表板查看器组件
├── DashboardEditor.vue           # 仪表板编辑器组件
├── DashboardNavigation.vue       # 仪表板导航组件
├── DashboardPageContainer.vue    # 仪表板页面容器
├── DecorativePanelEditor.vue     # 装饰面板编辑器
├── PluginRenderer.vue            # 插件渲染器组件
└── layout/
    └── GridLayout.vue            # 网格布局组件
```

### 3. 核心系统 (`core/`)

核心系统采用三层架构设计，提供平台的基础服务能力。

#### 3.1 平台核心 (`core/platform/`)

```
core/platform/
├── CorePlatform.ts         # 核心平台类，统一管理所有核心服务
└── __tests__/
    └── CorePlatform.test.ts
```

#### 3.2 插件系统 (`core/plugin-system/`)

```
core/plugin-system/
├── index.ts                # 插件系统导出
├── interfaces.ts           # 插件接口定义
├── registry.ts             # 插件注册表
├── loader.ts               # 插件加载器
├── plugin-loader.ts        # 插件加载实现
├── plugin-registration-helper.ts  # 插件注册辅助工具
├── plugin-utils.ts         # 插件工具函数
├── communication.ts        # 插件通信机制
└── __tests__/              # 插件系统测试
```

#### 3.3 API 网关 (`core/api-gateway/`)

```
core/api-gateway/
├── ApiGateway.ts           # API 网关主类
├── RequestRouter.ts        # 请求路由器
├── AuthProvider.ts         # 认证提供者
├── RateLimiter.ts          # 速率限制器
├── RequestLogger.ts        # 请求日志记录器
├── ApiMonitor.ts           # API 监控器
├── index.ts                # 导出
└── __tests__/              # API 网关测试
```

#### 3.4 数据层 (`core/data/`)

```
core/data/
├── transformer.ts          # 数据转换器
├── transformations.ts      # 数据转换函数
├── built-in-transformations.ts  # 内置转换函数
├── transformation-registry.ts   # 转换注册表
├── expression-engine.ts    # 表达式引擎
└── __tests__/              # 数据层测试
```

#### 3.5 数据适配器 (`core/data-adapters/`)

```
core/data-adapters/
├── index.ts                # 数据适配器导出
├── UniversalDataMapper.ts  # 通用数据映射器
├── DataStructureAnalyzer.ts    # 数据结构分析器
├── DataPatternDetector.ts      # 数据模式检测器
├── ChartMappingStrategies.ts   # 图表映射策略
├── ChartConfigHelper.ts        # 图表配置辅助工具
└── __tests__/              # 数据适配器测试
```

#### 3.6 数据源管理 (`core/data-sources/`)

```
core/data-sources/
├── DataSourceManager.ts    # 数据源管理器
└── __tests__/
    └── DataSourceManager.test.ts
```

#### 3.7 数据准备 (`core/data-preparation/`)

```
core/data-preparation/
├── DataPreparationManager.ts    # 数据准备管理器
├── registry.ts                  # 数据准备插件注册表
├── index.ts                     # 导出
├── base/
│   └── BaseDataPreparationPlugin.ts  # 数据准备插件基类
├── pipeline/
│   └── DataPreparationPipeline.ts    # 数据准备管道
└── __tests__/                  # 数据准备测试
```

#### 3.8 事件总线 (`core/event-bus/`)

```
core/event-bus/
├── index.ts                # 事件总线导出
├── typed-events.ts         # 类型化事件定义
└── __tests__/
    └── event-bus.test.ts
```

#### 3.9 布局管理 (`core/layout/`)

```
core/layout/
├── LayoutManager.ts        # 布局管理器
├── index.ts                # 导出
├── types/
│   └── layout-types.ts     # 布局类型定义
├── managers/
│   ├── GridLayoutManager.ts      # 网格布局管理器
│   ├── FlexLayoutManager.ts      # 弹性布局管理器
│   └── AbsoluteLayoutManager.ts  # 绝对布局管理器
├── utils/
│   ├── layout-calculator.ts      # 布局计算器
│   ├── position-converter.ts     # 位置转换器
│   └── responsive-handler.ts     # 响应式处理器
└── __tests__/
    └── LayoutManager.test.ts
```

#### 3.10 渲染引擎 (`core/render-engine/`)

```
core/render-engine/
├── RenderEngine.ts         # 渲染引擎主类
├── types.ts                # 渲染引擎类型定义
├── index.ts                # 导出
├── strategies/
│   ├── index.ts
│   └── StandardRenderStrategy.ts  # 标准渲染策略
├── README.md               # 渲染引擎文档
└── __tests__/
    └── RenderEngine.test.ts
```

#### 3.11 交互处理 (`core/interaction/`)

```
core/interaction/
├── PluginInteractionHandler.ts  # 插件交互处理器
├── index.ts                     # 导出
└── __tests__/
    └── PluginInteractionHandler.test.ts
```

#### 3.12 热重载 (`core/hot-reload/`)

```
core/hot-reload/
├── HotReloader.ts          # 热重载器
└── __tests__/
    └── HotReloader.test.ts
```

#### 3.13 Schema 定义 (`core/schemas/`)

```
core/schemas/
├── EnhancedDashboardSchema.ts  # 增强仪表板 Schema
└── DataSourceSchema.ts          # 数据源 Schema
```

#### 3.14 工具函数 (`core/utils/`)

```
core/utils/
├── data-chunking.ts        # 数据分块工具
├── memory-monitor.ts        # 内存监控工具
└── __tests__/              # 工具函数测试
```

### 4. 插件系统 (`plugins/`)

插件系统是平台的核心扩展机制，支持三种类型的插件：

#### 4.1 插件基类 (`plugins/base/`)

```
plugins/base/
├── BasePlugin.ts           # 插件基类
└── __tests__/
    └── BasePlugin.test.ts
```

#### 4.2 展示层插件 (`plugins/presentation/`)

展示层插件负责数据可视化展示。

```
plugins/presentation/
├── BasePresentationPlugin.ts    # 展示插件基类
├── index.ts                     # 导出
├── helpers/                     # 展示插件辅助工具
│   ├── ConfigManager.ts         # 配置管理器
│   ├── ContainerManager.ts      # 容器管理器
│   ├── DataAccessUtils.ts       # 数据访问工具
│   ├── DataExtractor.ts         # 数据提取器
│   ├── LifecycleManager.ts      # 生命周期管理器
│   ├── PluginDataTransformer.ts # 插件数据转换器
│   ├── ReactiveStateManager.ts  # 响应式状态管理器
│   └── index.ts
│
├── echarts-plugin/              # ECharts 图表插件
│   ├── src/                     # 插件源代码
│   ├── manifest.json            # 插件清单
│   ├── package.json             # 插件包配置
│   ├── plugin-list.ts           # 插件列表导出
│   ├── theme-contribution.ts    # 主题贡献
│   └── README.md
│
├── table-plugin/                # 表格插件
├── card-plugin/                 # 卡片插件
├── panel-plugin/                # 面板插件
├── button-group-plugin/          # 按钮组插件
├── modal-plugin/                # 模态框插件
├── view-switcher-plugin/         # 视图切换插件
└── gis-plugin/                  # GIS 地理信息插件
    ├── src/                     # 插件源代码（55个文件）
    ├── examples/                # 示例文件
    ├── docs/                    # 插件文档
    ├── tests/                   # 插件测试
    └── utils/                   # 工具函数
```

#### 4.3 数据源插件 (`plugins/data-source/`)

数据源插件负责从各种数据源获取数据。

```
plugins/data-source/
├── BaseDataSourcePlugin.ts      # 数据源插件基类
├── http-api-plugin/             # HTTP API 数据源插件
│   ├── src/                     # 插件源代码
│   ├── manifest.json            # 插件清单
│   ├── package.json             # 插件包配置
│   ├── plugin-list.ts           # 插件列表导出
│   └── README.md
│
└── static-data-plugin/          # 静态数据插件
    ├── src/
    ├── manifest.json
    ├── package.json
    ├── plugin-list.ts
    └── README.md
```

#### 4.4 数据准备插件 (`plugins/data-preparation/`)

数据准备插件负责数据的清洗、转换、验证等预处理工作。

```
plugins/data-preparation/
├── BaseDataPreparationPlugin.ts # 数据准备插件基类
├── aggregation-plugin/          # 聚合插件
├── caching-plugin/              # 缓存插件
├── cleaning-plugin/              # 数据清洗插件
├── transformation-plugin/        # 转换插件
└── validation-plugin/            # 验证插件
```

每个数据准备插件包含：
- `src/index.ts` - 插件主文件
- `src/metadata.ts` - 插件元数据
- `package.json` - 插件包配置
- `plugin-list.ts` - 插件列表导出
- `README.md` - 插件文档

#### 4.5 插件模板 (`plugins/templates/`)

插件模板用于快速创建新插件。

```
plugins/templates/
├── presentation-plugin-template/    # 展示插件模板
├── data-source-plugin-template/     # 数据源插件模板
├── data-preparation-plugin-template/# 数据准备插件模板
├── extension-plugin-template/       # 扩展插件模板
├── theme-plugin-template/           # 主题插件模板
├── utility-plugin-template/         # 工具插件模板
├── visualization-plugin-template/   # 可视化插件模板
├── README.md                        # 模板使用说明
└── README_CN.md                     # 模板使用说明（中文）
```

#### 4.6 插件示例 (`plugins/examples/`)

```
plugins/examples/
├── chart-vue-plugin/           # Vue 图表插件示例
├── simple-counter-plugin/      # 简单计数器插件示例
└── ...
```

#### 4.7 插件注册 (`plugins/index.ts`)

所有插件必须在此文件中注册。

### 5. 配置系统 (`config/`)

```
src/config/
├── index.ts                    # 配置导出
├── types.ts                     # 配置类型定义
├── plugin-registry.ts          # 插件注册表配置
├── plugin-examples.ts           # 插件示例配置
├── README.md                    # 配置说明文档
│
├── defaults/                    # 默认配置
│   ├── index.ts
│   ├── defaults.ts              # 通用默认配置
│   ├── dashboard-container-defaults.ts  # 仪表板容器默认配置
│   ├── page-defaults.ts        # 页面默认配置
│   ├── panel-defaults.ts       # 面板默认配置
│   ├── plugin-defaults.ts      # 插件默认配置
│   ├── header-defaults.ts      # 头部默认配置
│   ├── navigation-defaults.ts  # 导航默认配置
│   ├── echarts-defaults.ts     # ECharts 默认配置
│   ├── table-defaults.ts        # 表格默认配置
│   ├── global-background-defaults.ts   # 全局背景默认配置
│   └── page-background-defaults.ts     # 页面背景默认配置
│
└── themes/                      # 主题配置
    ├── index.ts
    ├── themes.json              # 主题列表
    ├── plugin-contributions.ts  # 插件主题贡献
    ├── README.md                # 主题说明文档
    └── factory-dark/            # 工厂暗色主题
        ├── theme-tokens.json    # 主题令牌
        ├── theme-common-styles.json  # 通用样式
        └── theme-backgrounds.json    # 背景配置
```

### 6. Composables (`composables/`)

Vue 3 Composition API 的组合式函数。

```
src/composables/
├── useDashboardBackground.ts      # 仪表板背景管理
├── useDashboardHeader/            # 仪表板头部管理
│   ├── index.ts
│   ├── config.ts                  # 头部配置
│   ├── helpers.ts                 # 头部辅助函数
│   ├── layout.ts                  # 头部布局
│   ├── positioning.ts             # 头部定位
│   ├── sections.ts                # 头部区域
│   └── styles.ts                  # 头部样式
├── useDashboardNavigation.ts      # 仪表板导航管理
├── useDashboardPages.ts           # 仪表板页面管理
├── useDashboardStyles.ts          # 仪表板样式管理
├── usePluginCache.ts              # 插件缓存管理
├── useServerTable.ts              # 服务器表格管理
└── __tests__/                     # Composables 测试
```

### 7. 状态管理 (`stores/`)

```
src/stores/
├── dashboard.ts              # 仪表板状态管理
└── plugin.ts                 # 插件状态管理
```

### 8. 类型定义 (`types/`)

```
src/types/
├── dashboard.ts              # 仪表板类型定义
├── plugin.ts                 # 插件类型定义
├── plugin-manifest.ts        # 插件清单类型
├── plugin-list.ts            # 插件列表类型
├── plugin-context.ts         # 插件上下文类型
├── data.ts                   # 数据类型定义
├── data-protocol.ts          # 数据协议类型
├── event-bus.ts              # 事件总线类型
├── coordtransform.d.ts       # 坐标转换类型
└── vue-shims.d.ts            # Vue 类型补充
```

### 9. 工具函数 (`utils/`)

```
src/utils/
├── dashboard-loader.ts       # 仪表板加载器
├── dashboard-validator.ts    # 仪表板验证器
├── dashboard-hot-reload.ts   # 仪表板热重载
├── font-loader.ts            # 字体加载器
├── theme-loader.ts           # 主题加载器
├── plugin-theme-loader.ts    # 插件主题加载器
├── export.ts                 # 导出工具
└── __tests__/                # 工具函数测试
```

### 10. 资源文件 (`assets/`)

```
src/assets/
└── styles/
    ├── main.scss             # 主样式文件
    └── _variables.scss       # SCSS 变量定义
```

### 11. 测试文件 (`__tests__/`)

```
src/__tests__/
├── components/
│   └── DashboardViewer.spec.ts
├── dashboard.spec.ts
├── dashboard-pages.test.ts
└── useDashboardHeader.spec.ts
```

## 📂 文档目录 (`docs/`)

```
docs/
├── README.md                 # 文档索引
├── architecture/             # 架构文档（16个文件）
├── core/                     # 核心系统文档（7个文件）
├── core-mechanisms/          # 核心机制文档（13个文件）
├── dashboard/                # 仪表板文档（34个文件）
├── data/                     # 数据相关文档（15个文件）
├── deployment/               # 部署文档（4个文件）
├── json-schema/              # JSON Schema 文档（34个文件）
├── optimization/             # 优化文档（8个文件）
├── plugin-development/       # 插件开发文档（22个文件）
├── plugin-management/        # 插件管理文档（16个文件）
├── plugins/                  # 插件文档（17个文件）
├── themes/                   # 主题文档（8个文件）
├── test-results/             # 测试结果（32个文件）
├── fonts/                    # 字体文档（3个文件）
└── other/                    # 其他文档（17个文件）
```

## 📂 服务器代码 (`server/`)

```
server/
├── index.ts                  # 服务器入口文件
├── package.json              # 服务器依赖配置
├── api/                      # API 路由
│   └── [API文件]
└── config/                   # 服务器配置
    └── [配置文件]
```

## 📂 脚本目录 (`scripts/`)

```
scripts/
├── build-all.sh/.bat/.ps1    # 构建所有插件和项目
├── install-plugin.sh/.bat/.ps1           # 安装插件
├── install-plugin-remote.sh/.bat/.ps1    # 远程安装插件
├── update-plugin.sh/.bat/.ps1            # 更新插件
├── create-plugin.sh          # 创建插件脚本
├── test-all.sh/.bat          # 运行所有测试
├── test-plugins.sh           # 测试插件
├── test-integration.sh       # 集成测试
├── test-gis-features.sh      # GIS 功能测试
├── test-header-sections.sh   # 头部区域测试
├── test-tools.sh             # 工具测试
├── test-symlink.js           # 符号链接测试
├── switch-dashboard.js       # 切换仪表板
├── backup-dashboard.sh       # 备份仪表板
├── auto-fix.sh               # 自动修复
├── pre-commit.sh             # Git 提交前钩子
├── README.md                 # 脚本说明文档
└── README_CN.md              # 脚本说明文档（中文）
```

## 📂 工具目录 (`tools/`)

```
tools/
├── create-plugin.ts              # 创建插件工具
├── create-plugin-interactive.ts  # 交互式创建插件
├── build-plugin.ts               # 构建插件工具
├── install-plugin.ts             # 安装插件工具
├── install-plugin-remote.ts      # 远程安装插件工具
├── install-from-archive.ts      # 从归档安装插件
├── update-plugin.ts              # 更新插件工具
├── plugin-validator.ts           # 插件验证器
├── dashboard-validator.ts        # 仪表板验证器
├── schema-infer.ts               # Schema 推断工具
├── schema-simplify.ts            # Schema 简化工具
├── schema-template.ts            # Schema 模板工具
├── optimize-dashboard.py         # 仪表板优化工具（Python）
├── optimize-structure.py         # 结构优化工具（Python）
├── split-dashboard.py            # 仪表板分割工具（Python）
├── test-all-plugins-data-transformation.ts  # 测试所有插件数据转换
├── test-data-transformation.ts   # 测试数据转换
├── test-plugin-creator.ts        # 测试插件创建器
├── verify-plugin-data-transformation.ts     # 验证插件数据转换
├── PLUGIN_CREATOR_README.md      # 插件创建器文档
├── PLUGIN_MANAGEMENT.md          # 插件管理文档
└── PLUGIN_MANAGEMENT_CN.md       # 插件管理文档（中文）
```

## 📂 静态资源目录 (`public/`)

```
public/
├── dashboard-schema.json         # 仪表板 Schema
├── demo-dashboard-single.json    # 单页仪表板示例
├── demo-dashboard-split/         # 分页仪表板示例
├── themes/                       # 主题文件
├── models/                        # 3D 模型文件
├── favicon.ico                   # 网站图标
├── favicon.png                   # 网站图标（PNG）
└── logo.png                      # Logo 图片
```

## 📂 构建输出目录 (`dist/`)

```
dist/
├── index.html                    # 构建后的 HTML
├── assets/                       # 构建后的资源文件
│   ├── *.js                      # JavaScript 文件
│   ├── *.css                     # CSS 文件
│   └── *.map                     # Source Map 文件
├── cesium/                       # Cesium 库文件
├── themes/                       # 主题文件
├── models/                       # 3D 模型文件
└── [其他构建产物]
```

## 📂 Mock API (`mock-api/`)

```
mock-api/
├── server.js                     # Mock 服务器
├── package.json                  # Mock API 依赖
├── README.md                     # Mock API 说明
├── echarts-background.json       # ECharts 背景数据
├── maintenance-data.json         # 维护数据
├── runway-status.json            # 跑道状态数据
└── runway-usage.json             # 跑道使用数据
```

## 📂 配置文件

### 根目录配置文件

- `package.json` - 项目依赖和脚本配置
- `tsconfig.json` - TypeScript 编译配置
- `tsconfig.server.json` - 服务器 TypeScript 配置
- `vite.config.ts` - Vite 构建工具配置
- `jest.config.js` - Jest 测试框架配置
- `babel.config.js` - Babel 转译配置

## 🏗️ 架构说明

### 三层架构

1. **核心层 (`src/core/`)** - 提供平台基础服务
   - 不包含 UI 渲染代码
   - 纯服务层，提供 API 接口
   - 插件通过事件总线通信

2. **展示层 (`src/plugins/presentation/`)** - 数据可视化展示
   - 仅包含 UI 组件
   - 继承自 `BasePresentationPlugin`
   - 通过事件总线接收数据

3. **数据源层 (`src/plugins/data-source/`)** - 数据获取和转换
   - 仅包含数据获取逻辑
   - 继承自 `BaseDataSourcePlugin`
   - 通过事件总线发送数据

### 插件系统

- **插件注册**: 所有插件必须在 `src/plugins/index.ts` 中注册
- **插件清单**: 每个插件需要 `manifest.json` 和 `plugin-list.ts`
- **插件结构**: `src/`, `manifest.json`, `package.json`, `README.md`
- **插件模板**: 使用 `plugins/templates/` 中的模板快速创建

### 数据流

1. 数据源插件获取数据 → 事件总线
2. 数据准备插件处理数据 → 事件总线
3. 展示插件接收数据 → 渲染 UI

## 📝 文件命名规范

- **组件文件**: PascalCase，如 `DashboardViewer.vue`
- **工具文件**: kebab-case，如 `dashboard-loader.ts`
- **类型文件**: kebab-case，如 `plugin-types.ts`
- **测试文件**: `*.spec.ts` 或 `*.test.ts`
- **配置文件**: kebab-case，如 `plugin-registry.ts`

## 🔍 关键文件说明

### 入口文件

- `src/main.ts` - Vue 应用入口
- `src/index.ts` - 模块导出入口
- `server/index.ts` - 服务器入口

### 核心文件

- `src/core/platform/CorePlatform.ts` - 核心平台类
- `src/core/plugin-system/registry.ts` - 插件注册表
- `src/core/event-bus/index.ts` - 事件总线

### 配置文件

- `src/config/plugin-registry.ts` - 插件注册配置
- `src/config/defaults/` - 默认配置
- `src/config/themes/` - 主题配置

## 📚 相关文档

- [插件开发指南](../plugin-development/)
- [架构文档](../architecture/)
- [核心机制文档](../core-mechanisms/)
- [仪表板文档](../dashboard/)

---

**最后更新**: 2024年12月

