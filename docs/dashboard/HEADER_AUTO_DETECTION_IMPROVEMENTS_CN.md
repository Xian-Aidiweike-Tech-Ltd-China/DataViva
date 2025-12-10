# Header 自动检测改进

## 概述

Header 结构已增强自动检测功能，简化常见用例的配置，同时保持复杂场景的完全灵活性。

## 主要改进

### 1. 自动结构检测

**问题**：简单 header（仅标题/描述/Logo）需要显式配置 `sections`，增加了不必要的复杂性。

**解决方案**：系统现在自动为简单场景使用 sections 结构，无需显式定义 `sections`。

**何时自动检测**：
- Header 启用了 `showTitle`、`showDescription` 或 `showLogo`
- 没有复杂定位（`titlePosition`、`descriptionPosition`、`children`、`gridColumns`/`gridRows`）
- 系统自动创建 sections 结构，并提供合理的默认值

**何时显式定义 Sections**：
- 需要为每个 section 自定义布局
- 想要在特定 section 中添加插件
- 需要对 section 样式进行精细控制

### 2. 条件性 Section 渲染

**之前**：Center section 始终渲染，即使为空。

**之后**：Sections 仅在具有内容时渲染：
- **Left section**：Logo 启用或有 children 时渲染
- **Center section**：标题/描述启用或有 children 时渲染
- **Right section**：有 children 时渲染

### 3. 默认 Section 创建

当自动检测激活时，自动创建默认 sections：

- **Left section**：Flex 布局，`justifyContent: flex-start`
- **Center section**：Grid 布局（12 列，2 行，4px 间距）
- **Right section**：Flex 布局，`justifyContent: flex-end`

## 代码变更

### `usesSections()` 函数

现在自动检测简单场景：

```typescript
const usesSections = (headerConfig: HeaderConfig | undefined): boolean => {
  // 显式定义的 sections - 始终使用 sections 结构
  if (headerConfig.sections) {
    return true;
  }
  
  // 自动检测简单场景
  const hasSimpleContent = 
    (headerConfig.showTitle !== false) ||
    (headerConfig.showDescription !== false) ||
    (headerConfig.showLogo !== false && headerConfig.logo?.src);
  
  const hasComplexPositioning = 
    headerConfig.titlePosition !== undefined ||
    headerConfig.descriptionPosition !== undefined ||
    (headerConfig.children && headerConfig.children.length > 0) ||
    (headerConfig.gridColumns !== undefined || headerConfig.gridRows !== undefined);
  
  // 为简单场景自动使用 sections 结构
  if (hasSimpleContent && !hasComplexPositioning) {
    return true;
  }
  
  return false;
};
```

### `getCenterSection()` 函数

为简单场景自动创建默认 center section：

```typescript
const getCenterSection = (headerConfig: HeaderConfig | undefined): HeaderSection => {
  // 如果显式定义了 sections，使用它们
  if (headerConfig.sections?.center) {
    return headerConfig.sections.center;
  }
  
  // 为简单场景自动创建默认 center section
  if (hasSimpleContent && !hasComplexPositioning && !headerConfig.sections) {
    return {
      layout: 'grid',
      gridColumns: 12,
      gridRows: 2,
      gap: '4px'
    };
  }
  
  return {};
};
```

### `shouldRenderCenterSection()` 函数

仅在具有内容时渲染：

```typescript
const shouldRenderCenterSection = (headerConfig: HeaderConfig | undefined): boolean => {
  // 检查 center section 是否有显式内容
  const hasContent = hasSectionContent(headerConfig.sections?.center);
  
  // 检查是否应显示标题或描述
  const shouldShowTitle = headerConfig.showTitle !== false;
  const shouldShowDescription = headerConfig.showDescription !== false;
  
  return hasContent || shouldShowTitle || shouldShowDescription;
};
```

## 示例

### 简单配置（自动检测）

```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "showLogo": true,
    "logo": {
      "src": "/logo.png"
    }
  }
}
```

**结果**：自动使用 sections 结构和默认值。

### 显式 Sections（用于自定义）

```json
{
  "header": {
    "showTitle": true,
    "sections": {
      "left": {
        "layout": "flex",
        "alignItems": "center"
      },
      "center": {
        "layout": "grid",
        "gridColumns": 12,
        "gridRows": 2
      },
      "right": {
        "layout": "flex",
        "children": [
          {
            "id": "header-nav",
            "type": "navigation",
            "pluginId": "navigation"
          }
        ]
      }
    }
  }
}
```

### 传统结构（用于复杂定位）

```json
{
  "header": {
    "showTitle": true,
    "titlePosition": {
      "gridColumn": { "start": 1, "span": 8 }
    },
    "gridColumns": 12,
    "gridRows": 2,
    "children": [
      {
        "id": "custom-widget",
        "type": "control",
        "pluginId": "custom"
      }
    ]
  }
}
```

## 优势

1. **简化配置**：基本 header 无需定义 `sections`
2. **更好性能**：Sections 仅在需要时渲染
3. **向后兼容**：传统结构仍然完全支持
4. **灵活**：仍可显式定义 sections 进行自定义
5. **直观**：系统自动选择最佳结构

## 迁移指南

### 对于简单 Header

**之前**：
```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "sections": {
      "center": {
        "layout": "grid",
        "gridColumns": 12,
        "gridRows": 2
      }
    }
  }
}
```

**之后**（可选 - 可以省略 sections）：
```json
{
  "header": {
    "showTitle": true,
    "showDescription": true
  }
}
```

### 对于复杂 Header

无需更改 - 继续使用显式 `sections` 或传统结构。

## 测试

所有测试用例已更新以验证：
- 简单场景的自动检测
- 条件性 section 渲染
- 默认 section 创建
- 与传统结构的向后兼容性
