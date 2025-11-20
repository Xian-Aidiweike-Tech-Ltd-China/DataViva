# Built-in Theme Usage Report

## 检查结果总结

### ✅ 已完全支持主题的元素

1. **Panel (面板)**
   - 使用方式: `BasePresentationPlugin.mergeThemeStyles()` → `theme.commonStyles.panel`
   - 状态: ✅ 完全支持
   - 主题配置: `panel.headerStyle`, `panel.cardStyle`, `panel.contentStyle`

2. **Header (头部)**
   - 使用方式: `DashboardViewer.getHeaderStyle()` → `theme.commonStyles.header`
   - 状态: ✅ 完全支持
   - 主题配置: `header.background`, `header.backdropFilter`, `header.borderBottom`, `header.borderImage`, `header.titleStyle`, `header.titleAlignment`

3. **Navigation (导航)**
   - 使用方式: `DashboardViewer.getNavigationStyle()` → `theme.commonStyles.navigation`
   - 状态: ✅ 完全支持
   - 主题配置: `navigation.buttonStyle`, `navigation.alignment`

4. **Table (表格)**
   - 使用方式: `TablePlugin.mergeThemeStyles()` → `theme.commonStyles.table`
   - 状态: ✅ 完全支持
   - 主题配置: `table.styles`, `table.headerStyle`, `table.rowStyle`, `table.backgroundColor`, etc.

5. **Page/Dashboard (页面/仪表板)**
   - 使用方式: `DashboardViewer` → `theme.commonStyles.page`, `theme.commonStyles.dashboard`
   - 状态: ✅ 完全支持
   - 主题配置: `page.innerShadow`, `dashboard.innerShadow`

### ⚠️ 部分支持或需要改进的元素

6. **Chart/ECharts (图表)**
   - 使用方式: `EchartsPlugin.mergeThemeStyles()` → `theme.commonStyles.chart` (但 plugin id 是 'echarts')
   - 状态: ⚠️ 部分支持
   - 问题: 
     - ECharts plugin 的 `metadata.id` 是 `'echarts'`，但主题中的配置是 `'chart'`
     - `mergeThemeStyles()` 使用 `metadata.id` 作为 key，所以会查找 `theme.commonStyles.echarts` 而不是 `theme.commonStyles.chart`
     - 主题中定义了 `chart` 配置（grid, axisLabel, legend），但可能没有被正确应用
   - 建议: 
     - 在主题中添加 `echarts` 配置，或
     - 修改 `mergeThemeStyles()` 支持 id 映射（'echarts' → 'chart'）

7. **Button Group (按钮组)**
   - 使用方式: `ButtonGroupPlugin.mergeThemeStyles()` → `theme.commonStyles.button-group`
   - 状态: ⚠️ 部分支持
   - 问题:
     - Button Group plugin 继承了 `BasePresentationPlugin`，理论上会使用主题
     - 但主题中没有 `button-group` 配置
     - 按钮样式（buttonStyle）在 dashboard JSON 中硬编码
   - 建议:
     - 在主题中添加 `button-group` 配置，包含默认的 `buttonStyle`
     - 或者创建通用的 `button` 主题配置供多个插件使用

8. **Content (内容区域)**
   - 使用方式: 未知
   - 状态: ❓ 未确认
   - 问题:
     - 主题中定义了 `content` 配置，但没有找到使用它的代码
   - 建议: 检查是否有组件需要使用 `theme.commonStyles.content`

### ❌ 未使用主题的元素

9. **Global Background (全局背景)**
   - 状态: ❌ 不使用主题
   - 说明: 全局背景通过 `globalBackground.json` 配置，不使用主题样式

10. **Layout (布局)**
    - 状态: ❌ 不使用主题
    - 说明: 布局配置（grid columns, rows, gap）是结构性的，不使用主题样式

## 当前主题配置结构

```json
{
  "commonStyles": {
    "panel": { ... },        // ✅ 使用中
    "header": { ... },       // ✅ 使用中
    "navigation": { ... },   // ✅ 使用中
    "table": { ... },        // ✅ 使用中
    "chart": { ... },        // ⚠️ 部分使用（需要映射到 'echarts'）
    "content": { ... },      // ❓ 未确认使用
    "dashboard": { ... },    // ✅ 使用中（innerShadow）
    "page": { ... }          // ✅ 使用中（innerShadow）
  }
}
```

## 建议改进

1. **修复 ECharts 主题映射**
   - 在主题中添加 `echarts` 配置，或
   - 修改 `mergeThemeStyles()` 支持 id 映射

2. **添加 Button Group 主题支持**
   - 在主题中添加 `button-group` 配置
   - 包含默认的 `buttonStyle` 配置

3. **检查 Content 主题使用**
   - 确认是否有组件需要使用 `theme.commonStyles.content`
   - 如果没有，可以考虑移除或文档化其用途

4. **清理硬编码样式**
   - 检查 `pages/*.json` 中的硬编码样式
   - 将可主题化的样式移到主题配置中

## Dashboard 配置文件检查

### ✅ 已清理的配置
- `header.json` - 已移除所有可主题化的样式，只保留布局配置

### ⚠️ 需要检查的配置
- `pages/overview.json` - 包含硬编码的 `buttonStyle`
- `pages/overview-2.json` - 包含硬编码的 `buttonStyle`
- `pages/monitoring.json` - 需要检查是否有硬编码样式

## 总结

**支持度**: 约 80%
- ✅ 5 个元素完全支持主题
- ⚠️ 3 个元素部分支持或需要改进
- ❌ 2 个元素不使用主题（结构性的，不需要）

**主要问题**:
1. ECharts plugin 的 id 与主题 key 不匹配
2. Button Group 缺少主题配置
3. 页面配置中有硬编码的按钮样式

