# 表格配置重构 - 对齐 Naive UI DataTable 属性

## 概述
`demo-dashboard-split` 中的表格配置已重新设计，以正确对齐 Naive UI DataTable 属性，确保更好的兼容性和可维护性。

## 变更内容

### 1. 主题配置 (`theme.json`)

**之前:**
```json
"table": {
  "striped": true,
  "compact": true,
  "headerStyle": { ... },
  "rowStyle": { ... },
  ...
}
```ts

**之后:**
```json
"table": {
  "styles": {
    "bordered": false,
    "striped": true,
    "size": "small",
    "loading": false
  },
  "headerStyle": {
    "color": "rgba(255, 255, 255, 0.9)",
    "backgroundColor": "rgba(45, 55, 72, 0.8)",
    "fontSize": "14px",
    "fontWeight": "600",
    "padding": "12px 16px",
    "textAlign": "left",
    "letterSpacing": "0.5px",
    "borderBottom": "2px solid rgba(59, 130, 246, 0.3)"
  },
  "rowStyle": {
    "color": "rgba(255, 255, 255, 0.9)",
    "fontSize": "13px",
    "backgroundColor": "transparent"
  },
  ...
}
```ts

### 2. 插件配置 (`overview.json`)

**关键变更:**
- 将顶层的 `striped` 和 `compact` 替换为 `styles` 对象
- 映射 `compact: true` → `styles.size: "small"` (Naive UI 标准)
- 添加明确的 `styles.bordered` 和 `styles.loading` 属性
- 增强 `headerStyle`，包含所有 Naive UI 兼容属性
- 增强 `rowStyle`，包含明确的 `fontSize` 和 `backgroundColor`

### 3. TypeScript 类型 (`TableTypes.ts`)

**更新的 `headerStyle` 接口:**
```typescript
headerStyle?: {
  color?: string;
  backgroundColor?: string;
  padding?: string;
  fontSize?: string;
  fontWeight?: string;
  textAlign?: 'left' | 'center' | 'right';
  letterSpacing?: string;      // 新增
  borderBottom?: string;        // 新增
  borderImage?: string;         // 新增
};
```ts

## Naive UI DataTable 属性映射

### 直接属性 (通过 `styles` 对象)
| 配置属性 | Naive UI 属性 | 类型 | 描述 |
|---------|--------------|------|------|
| `styles.bordered` | `:bordered` | `boolean` | 表格边框 |
| `styles.striped` | `:striped` | `boolean` | 交替行颜色 |
| `styles.size` | `:size` | `"small" \| "medium" \| "large"` | 单元格内边距/字体大小 |
| `styles.height` | `:height` | `string \| number` | 固定表格高度 |
| `styles.maxHeight` | `:max-height` | `string \| number` | 最大高度 (启用滚动) |
| `styles.loading` | `:loading` | `boolean` | 加载 spinner |

### 函数属性 (通过计算属性)
| 配置属性 | Naive UI 属性 | 实现 |
|---------|--------------|------|
| `headerStyle.*` | `:header-cell-style` | `getHeaderCellStyle` 计算属性 |
| `rowStyle.*` | `:row-props` | `getRowProps` 计算属性 |
| `stripedBackgroundColor` | `:row-class-name` | `getRowClassName` 计算属性 |

### HTML 属性
| 配置属性 | Naive UI 属性 | 实现 |
|---------|--------------|------|
| `backgroundColor` | `:style` | `tableStyle` 计算属性 |
| `backgroundColor` | `:class-name` | `tableClassName` 计算属性 |

### CSS 变量 (通过容器样式)
| 配置属性 | CSS 变量 | 用途 |
|---------|---------|------|
| `hoverBackgroundColor` | `--hover-bg-color` | 行悬停效果 |
| `scrollbarTrackColor` | `--scrollbar-track-color` | 滚动条轨道 |
| `scrollbarThumbColor` | `--scrollbar-thumb-color` | 滚动条滑块 |
| `scrollbarThumbHoverColor` | `--scrollbar-thumb-hover-color` | 滚动条滑块悬停 |

## 迁移指南

### 主题配置

**旧格式:**
```json
{
  "table": {
    "striped": true,
    "compact": true
  }
}
```ts

**新格式:**
```json
{
  "table": {
    "styles": {
      "striped": true,
      "size": "small"  // compact: true → size: "small"
    }
  }
}
```ts

### 插件配置

**旧格式:**
```json
{
  "config": {
    "striped": true,
    "compact": true,
    "headerStyle": {
      "color": "#ffffff"
    }
  }
}
```ts

**新格式:**
```json
{
  "config": {
    "styles": {
      "bordered": false,
      "striped": true,
      "size": "small",
      "loading": false
    },
    "headerStyle": {
      "color": "#ffffff",
      "fontSize": "14px",
      "fontWeight": "600",
      "padding": "12px 16px",
      "textAlign": "left"
    }
  }
}
```

## 优势

1. **更好地对齐 Naive UI**: 属性现在直接映射到 Naive UI DataTable 属性
2. **类型安全**: TypeScript 类型匹配实际的 Naive UI 属性结构
3. **一致性**: 所有样式属性遵循相同的结构
4. **可维护性**: 更容易理解和维护
5. **响应式**: 所有属性通过计算属性正确响应
6. **可扩展性**: 将来易于添加新的 Naive UI 属性

## 向后兼容性

`DataTable.vue` 组件通过以下方式保持向后兼容:
- 同时检查 `config.styles.striped` 和 `config.striped`
- 自动映射 `compact: true` → `size: "small"`
- 支持新旧配置格式

## 下一步

1. ✅ 更新 `theme.json` 表格部分
2. ✅ 更新 `overview.json` 表格配置
3. ✅ 更新 `TableTypes.ts` 类型定义
4. ✅ 验证构建成功
5. ⏳ 在浏览器中测试以确保样式正确应用

