# 主题文件拆分实现

## ✅ 实现完成

主题文件拆分功能已成功实现。仪表板加载器现在支持从单个文件或多个深度合并的文件加载主题配置。

## 📁 文件结构

### 之前
```
public/demo-dashboard-split/
  └── theme.json (104KB, 170行)
```

### 之后
```
public/demo-dashboard-split/
  └── theme/
      ├── theme-tokens.json (1.1KB) - 设计令牌（颜色、间距、字体）
      ├── theme-common-styles.json (102KB) - 组件样式（面板、头部、表格、图表等）
      └── theme-backgrounds.json (220B) - 背景图案
```

## 🔧 所做的更改

### 1. TypeScript 接口更新
**文件**: `src/utils/dashboard-loader.ts`

更新了 `SplitDashboardManifest` 接口以支持主题作为字符串或数组：
```typescript
theme?: string | string[]; // 单个文件或主题文件数组（深度合并）
```ts

### 2. 加载器逻辑增强
**文件**: `src/utils/dashboard-loader.ts`

- 添加了 `deepMerge()` 函数用于递归对象合并
- 更新了主题加载逻辑以处理数组
- 当提供多个主题文件时，它们会：
  - 并行加载
  - 深度合并，正确处理：
    - `name`（最后一个获胜）
    - `tokens`（深度合并）
    - `commonStyles`（深度合并）
    - `backgrounds`（深度合并）
    - 其他顶级属性

### 3. 清单更新
**文件**: `public/demo-dashboard-split/manifest.json`

从：
```json
"theme": "theme.json"
```

更改为：
```json
"theme": [
  "theme/theme-tokens.json",
  "theme/theme-common-styles.json",
  "theme/theme-backgrounds.json"
]
```ts

### 4. 主题文件拆分
创建了三个独立的主题文件：
- **theme-tokens.json**: 包含 `name` 和 `tokens`（颜色、间距、字体）
- **theme-common-styles.json**: 包含 `commonStyles`（所有组件样式）
- **theme-backgrounds.json**: 包含 `backgrounds`（背景图案）

## 🔄 向后兼容性

✅ **完全向后兼容**: 加载器仍然支持单个主题文件。如果 `theme` 是字符串，则按以前的方式加载。如果是数组，则深度合并文件。

单个文件使用示例（仍然有效）：
```json
{
  "files": {
    "theme": "theme.json"
  }
}
```

多个文件示例（新功能）：
```json
{
  "files": {
    "theme": [
      "theme/theme-tokens.json",
      "theme/theme-common-styles.json",
      "theme/theme-backgrounds.json"
    ]
  }
}
```ts

## 🎯 优势

1. **更好的组织**: 设计令牌、组件样式和背景之间的清晰分离
2. **更易于维护**: 更小、更专注的文件更容易编辑和审查
3. **团队协作**: 多个开发者可以同时处理不同的主题方面
4. **版本控制**: 更小的差异使更改更容易跟踪和审查
5. **一致性**: 匹配用于 `dataSources` 和 `pages` 的拆分文件架构模式

## 📝 用法

### 加载拆分的主题文件

加载器自动处理主题文件数组。只需在清单中指定它们：

```json
{
  "files": {
    "theme": [
      "theme/theme-tokens.json",
      "theme/theme-common-styles.json",
      "theme/theme-backgrounds.json"
    ]
  }
}
```

文件按顺序加载并深度合并，因此后面的文件可以覆盖前面的文件。

### 深度合并行为

- **嵌套对象**: 递归合并
- **数组**: 替换（不合并）
- **原始值**: 替换（最后一个值获胜）
- **缺失属性**: 从较早的文件中保留

## ✅ 测试

- ✅ TypeScript 编译成功
- ✅ 构建成功
- ✅ 向后兼容性保持
- ✅ 所有主题文件创建正确

## 📚 相关文档

- [主题拆分建议](./THEME_SPLITTING_RECOMMENDATION.zh-CN.md)
- [仪表板加载模式](./DASHBOARD_LOADING_MODES.md)

