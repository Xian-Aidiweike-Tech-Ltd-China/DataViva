# Dashboard Pages 测试用例

本目录包含 dashboard pages 功能的全面测试用例，涵盖页面配置、布局、切换、权限等各个方面。

## 测试用例概览

**总计：34 个测试用例，涵盖所有 dashboard pages 功能**

### 1. 页面配置验证

#### `test-page-required-fields`
- 测试仅包含必需字段的页面（id, title, layout）
- 验证基本页面结构

#### `test-page-optional-fields`
- 测试包含所有可选字段的页面
- 包括：description, icon, order, hidden, roles, plugins, background, styles

#### `test-page-with-plugins`
- 测试包含多个插件的页面
- 包括不同图表类型的 ECharts 插件

#### `test-page-with-data-sources`
- 测试包含数据源配置的页面
- 验证数据源结构

### 2. 页面切换

#### `test-page-switching`
- 测试多个页面之间的切换
- 包含 3 个页面用于导航测试

#### `test-page-order`
- 测试页面排序功能
- 包含不同 order 值的页面（1, 2, 3）

#### `test-page-hidden`
- 测试隐藏页面功能
- 混合可见和隐藏页面

### 3. 页面布局

#### `test-page-grid-layout`
- 测试基本网格布局
- 12 列，16px 间距

#### `test-page-flex-layout`
- 测试弹性布局
- 基本 flex 配置

#### `test-page-freeform-layout`
- 测试自由布局（绝对定位）
- 用于绝对定位

#### `test-page-grid-custom`
- 测试自定义列数和行数的网格
- 16 列，10 行，20px 间距

#### `test-page-grid-lines`
- 测试启用 showGrid 的网格
- 自定义网格颜色

#### `test-page-grid-inherit`
- 测试从 dashboard layout 继承网格配置
- 页面未指定 gridColumns

#### `test-page-flex-direction`
- 测试带方向和换行的 flex 布局
- 列方向，居中对齐

#### `test-page-flex-zero-gap`
- 测试零间距的 flex 布局
- 边界情况处理

### 4. 页面背景

#### `test-page-background-string`
- 测试字符串背景颜色
- 简单颜色值

#### `test-page-background-config`
- 测试 BackgroundConfig 对象
- 带容器样式的纯色

#### `test-page-background-svg`
- 测试 SVG 背景
- Data URI 格式

### 5. 页面数据源

#### `test-page-data-sources-dashboard`
- 测试 dashboard 级别的数据源
- 数据源解析

### 6. 页面插件

#### `test-page-empty`
- 测试无插件的页面
- 空插件数组

#### `test-page-plugin-grid`
- 测试网格定位的插件样式
- 基于网格的定位

#### `test-page-plugin-freeform`
- 测试绝对定位的插件样式
- 自由布局定位

### 7. 页面权限

#### `test-page-permissions`
- 测试基于角色的页面权限
- 公开、仅管理员和无角色页面

### 8. 页面过渡和缓存

#### `test-page-transition`
- 测试页面过渡配置
- 淡入淡出效果和持续时间

#### `test-page-cache`
- 测试页面缓存配置
- 启用的缓存，包含 maxAge 和策略

### 9. 网格单元格

#### `test-page-grid-cells`
- 测试网格单元格生成
- 12 列 × 8 行网格

#### `test-page-grid-show`
- 测试网格显示功能
- 启用 showGrid

### 10. Dashboard 容器

#### `test-dashboard-container`
- 测试 dashboard 容器样式
- 容器配置

#### `test-dashboard-grid-style`
- 测试 dashboard 网格样式计算
- 全局网格配置

### 11. 页面初始化

#### `test-page-init-default`
- 测试使用第一页初始化
- 默认页面选择

#### `test-page-init-navigation`
- 测试使用 navigation defaultPage 初始化
- 自定义默认页面

### 12. 复杂场景

#### `test-page-complete`
- 测试包含所有可选字段的页面
- 完整功能集，包括：
  - 所有布局选项
  - 插件
  - 背景（渐变）
  - 页眉
  - 数据源
  - 交互
  - 样式
  - 过渡
  - 缓存
  - 内阴影

#### `test-page-multiple-layouts`
- 测试具有不同布局的多个页面
- 网格、flex 和自由布局

### 13. 主题集成

#### `test-page-theme-integration`
- 测试主题样式与页面配置的合并
- 主题 commonStyles.page 配置

### 14. 边界情况

#### `test-dashboard-empty`
- 测试无页面的 dashboard
- 空页面数组

## 文件结构

每个测试用例遵循以下结构：

```
test-case-name/
├── manifest.json          # Dashboard 清单
├── metadata.json          # Dashboard 元数据
├── navigation.json        # 导航配置
├── dataSources.json       # 数据源（如需要）
├── theme.json            # 主题配置（如需要）
└── pages/
    ├── page1.json        # 页面配置
    └── page2.json        # （如需要多个页面）
```

## 使用方法

要测试特定用例，更新 `.env.local`：

```bash
VITE_DASHBOARD_URL=/test-dasboard-pages/test-case-name/manifest.json
```

或使用 dashboard 切换器：

```bash
npm run switch-dashboard test-dasboard-pages/test-case-name
```

## 测试覆盖

这些测试用例涵盖：
- ✅ 页面配置验证
- ✅ 页面切换逻辑
- ✅ 页面布局计算（grid, flex, freeform）
- ✅ 页面背景处理
- ✅ 数据源解析
- ✅ 插件管理
- ✅ 权限过滤
- ✅ 页面过渡
- ✅ 页面缓存
- ✅ 网格单元格生成
- ✅ 主题集成
- ✅ 边界情况

## 注意事项

- 所有测试用例使用拆分文件模式（`mode: "split"`）
- 导航使用 `defaultPage` 而不是 `items`
- 布局类型：`grid`, `flex`, `freeform`（不是 `absolute`）
- 背景类型：`solid`, `gradient`, `image`, `video`, `map`
- 过渡使用 `effect` 和 `duration`（不是 `type`）
- 缓存使用 `maxAge` 和 `strategy`（不是 `ttl`）
