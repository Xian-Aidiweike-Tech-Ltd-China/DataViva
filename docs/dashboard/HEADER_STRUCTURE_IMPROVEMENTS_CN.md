# Header 结构改进

## 总结

本文档描述了 header 结构系统的改进，以简化配置并优化性能。

## 已实现的改进

### 1. 自动结构检测 ✅

**问题**：简单场景（仅标题/描述/Logo）需要显式配置 `sections`，配置冗长。

**解决方案**：系统现在自动检测简单场景并在内部使用 sections 结构。

**工作原理**：
- 当 header 启用了 `showTitle`、`showDescription` 或 `showLogo`
- 且没有复杂定位（`titlePosition`、`descriptionPosition`、`children`、`gridColumns`/`gridRows`）
- 系统自动使用 sections 结构，并提供合理的默认值

**示例 - 之前**：
```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "showLogo": true,
    "sections": {
      "left": { "layout": "flex" },
      "center": { "layout": "grid", "gridColumns": 12, "gridRows": 2 },
      "right": { "layout": "flex" }
    }
  }
}
```

**示例 - 之后（自动检测）**：
```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "showLogo": true
  }
}
```

系统会在内部自动创建 sections 结构。

### 2. 性能优化 ✅

**问题**：Center section 即使为空也会渲染，导致不必要的 DOM 元素。

**解决方案**：Center section 现在仅在有内容时渲染（标题、描述或 children）。

**实现**：
- `shouldRenderCenterSection()` 现在检查实际内容
- 当没有标题、描述或 children 时返回 `false`
- 减少空 header 的 DOM 元素

### 3. 自动生成默认 Sections ✅

**问题**：当 sections 被自动检测时，需要创建默认 sections。

**解决方案**：
- `getCenterSection()` 为自动检测场景自动创建默认 center section（grid 布局）
- `getHeaderSectionStyle()` 在需要时自动创建默认 left/right sections（flex 布局）
- 默认值合理且符合常见用例

**默认 Sections**：
- **Center**：Grid 布局（12 列，2 行，4px 间距）- 用于标题和描述
- **Left/Right**：Flex 布局（行方向，适当对齐）- 用于 Logo 和插件

### 4. 增强文档 ✅

**添加内容**：
- 明确说明何时自动检测 sections
- 何时使用 sections vs 传统结构
- 更多示例，包括自动检测场景
- 性能考虑
- 更新的最佳实践

**更新的文件**：
- `docs/dashboard/HEADER_STRUCTURE_GUIDE.md`（英文）
- `docs/dashboard/HEADER_STRUCTURE_GUIDE_CN.md`（中文）
- `public/demo-dashboard-split/header-examples.json`（示例）

### 5. 更新测试 ✅

**添加**：
- 自动检测逻辑的测试
- 条件性 center section 渲染的测试
- 传统结构检测的测试
- 复杂定位场景的测试

## 优势

### 对开发者

1. **更简单的配置**：基本 header 无需定义 sections
2. **更好的性能**：空 sections 不渲染
3. **更清晰的意图**：自动检测使简单情况显而易见
4. **向后兼容**：传统结构仍然有效

### 对用户

1. **更易使用**：常见情况需要更少的配置
2. **更好的性能**：更少的 DOM 元素
3. **更灵活**：需要时仍可使用显式 sections

## 迁移指南

### 从传统结构到自动检测

**之前**（传统）：
```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "titlePosition": { "gridColumn": { "start": 1, "span": 8 } },
    "descriptionPosition": { "gridColumn": { "start": 1, "span": 8 } }
  }
}
```

**之后**（自动检测 - 推荐）：
```json
{
  "header": {
    "showTitle": true,
    "showDescription": true
  }
}
```

**注意**：如果需要自定义定位，继续使用 `titlePosition`/`descriptionPosition`（传统结构）或显式定义 `sections`。

### 从显式 Sections 到自动检测

**之前**：
```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "sections": {
      "center": { "layout": "grid", "gridColumns": 12, "gridRows": 2 }
    }
  }
}
```

**之后**（可以简化）：
```json
{
  "header": {
    "showTitle": true,
    "showDescription": true
  }
}
```

**注意**：如果需要自定义 section 配置，保留显式 sections。

## 代码变更

### 修改的文件

1. `src/composables/useDashboardHeader/sections.ts`
   - 更新 `usesSections()` - 自动检测逻辑
   - 更新 `shouldRenderCenterSection()` - 条件渲染
   - 更新 `getCenterSection()` - 自动创建默认 section
   - 更新 `getHeaderSectionStyle()` - 自动创建 left/right sections

2. `src/components/DashboardViewer.vue`
   - 更新 section 访问以使用可选链（`sections?.left`）

3. `src/__tests__/useDashboardHeader.spec.ts`
   - 添加自动检测测试
   - 添加条件渲染测试

4. 文档文件
   - 更新指南，包含自动检测信息
   - 添加更多示例

## 测试

所有现有测试通过。新增测试包括：
- 简单场景的自动检测
- 条件性 center section 渲染
- 传统结构检测
- 复杂定位场景

## 向后兼容性

✅ **完全向后兼容**：
- 传统结构（`titlePosition`、`descriptionPosition`、`children`）仍然有效
- 显式 `sections` 配置仍然有效
- 现有配置继续工作

## 未来考虑

1. **迁移工具**：可以创建工具自动将传统配置转换为 sections
2. **验证**：可以为已弃用模式添加验证警告
3. **性能指标**：可以添加指标来跟踪 section 渲染性能
