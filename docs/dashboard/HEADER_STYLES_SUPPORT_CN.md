# Header 样式支持

## 概述

仪表板 header 现在支持 `styles` 对象进行完整的 CSS 自定义，使其与其他仪表板元素（navigation、page、plugin、background）保持一致。

## 实现日期

2024 - 为 header 配置添加了 `styles` 支持

## 更改内容

### Schema 更新

在 `dashboard-schema.json` 的 `header` 对象中添加了 `styles` 属性：

```json
{
  "header": {
    "styles": {
      "type": "object",
      "description": "Custom CSS styles for the header container. Allows arbitrary CSS properties for advanced styling.",
      "additionalProperties": true
    }
  }
}
```

### 类型定义更新

在 `src/types/dashboard.ts` 的 `HeaderConfig` 接口中添加了 `styles` 属性：

```typescript
export interface HeaderConfig {
  // ... 其他属性
  /** 
   * Custom CSS styles for the header container. Allows arbitrary CSS properties for advanced styling.
   * Supports any CSS property for complete control over header appearance.
   */
  styles?: Record<string, any>;
}
```

### 实现更新

在 `src/composables/useDashboardHeader/styles.ts` 中添加了样式应用逻辑：

```typescript
// Apply custom styles from merged config (highest priority)
// This allows users to override any style property via dashboard JSON schema
if (merged.styles) {
  Object.assign(baseStyle, merged.styles);
}
```

## 使用方法

### 基本示例

```json
{
  "header": {
    "showTitle": true,
    "background": "#ffffff",
    "padding": "20px",
    "styles": {
      "backgroundColor": "rgba(255, 255, 255, 0.9)",
      "backdropFilter": "blur(10px)",
      "boxShadow": "0 2px 8px rgba(0, 0, 0, 0.1)",
      "borderRadius": "8px"
    }
  }
}
```

### 高级示例

```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "background": "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    "styles": {
      "backgroundColor": "rgba(102, 126, 234, 0.95)",
      "backdropFilter": "blur(20px) saturate(180%)",
      "boxShadow": "0 4px 16px rgba(0, 0, 0, 0.2)",
      "borderRadius": "0 0 16px 16px",
      "transition": "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
      "transform": "translateY(0)",
      "opacity": 1
    }
  }
}
```

## 优先级顺序

`styles` 对象具有**最高优先级**，会覆盖所有其他样式配置：

1. **Dashboard JSON `styles`** (最高优先级) ← **新增**
2. Dashboard JSON 其他属性（background、border、padding 等）
3. 内置主题样式
4. 默认值（最低优先级）

## 完整的仪表板元素样式支持

现在所有仪表板元素都支持 `styles` 配置：

| 元素 | 属性 | 状态 |
|------|------|------|
| Navigation | `navigation.styles` | ✅ 支持 |
| Header | `header.styles` | ✅ **新增** |
| Page | `pages[].styles` | ✅ 支持 |
| Plugin | `plugins[].styles` | ✅ 支持 |
| Global Background | `globalBackground.containerStyle` | ✅ 支持 |
| Background Config | `background.styles` | ✅ 支持 |

## 优势

1. **一致性**：Header 现在遵循与其他元素相同的样式模式
2. **灵活性**：通过 CSS 属性完全控制 header 外观
3. **优先级**：Styles 对象具有最高优先级，确保用户配置优先
4. **可扩展性**：通过 `additionalProperties: true` 支持任何 CSS 属性

## 相关文档

- [Dashboard JSON 自定义指南](./DASHBOARD_JSON_CUSTOMIZATION.md) - 完整的自定义指南
- [Header 结构指南](./HEADER_STRUCTURE_GUIDE_CN.md) - Header 结构和布局选项
- [样式系统架构](../core-mechanisms/STYLING_SYSTEM_CN.md) - 三层样式系统
