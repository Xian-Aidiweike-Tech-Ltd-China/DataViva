# Naive UI DataTable 样式属性分析

## 概述
本文档分析了 Naive UI DataTable 中用于自定义样式的属性，以及如何响应式地应用它们。

## 直接样式属性（当前已使用）

### 1. **`bordered`** ✅ 已使用
- **类型**: `boolean | undefined`
- **默认值**: `undefined`
- **用途**: 为表格添加边框
- **用法**: `:bordered="styles.bordered"`
- **响应式**: ✅ 是（计算属性）

### 2. **`striped`** ✅ 已使用
- **类型**: `boolean`
- **默认值**: `false`
- **用途**: 交替行背景颜色
- **用法**: `:striped="styles.striped"`
- **响应式**: ✅ 是（计算属性）

### 3. **`size`** ✅ 已使用
- **类型**: `"small" | "medium" | "large"`
- **默认值**: `"medium"`
- **用途**: 控制表格单元格内边距和字体大小
- **用法**: `:size="styles.size"`（从 `compact` 映射到 `"small"`）
- **响应式**: ✅ 是（计算属性）

### 4. **`height`** ✅ 已使用
- **类型**: `string | number`
- **用途**: 固定表格高度
- **用法**: `:height="styles.height"`
- **响应式**: ✅ 是（计算属性）

### 5. **`max-height`** ✅ 已使用
- **类型**: `string | number`
- **用途**: 最大表格高度（启用滚动）
- **用法**: `:max-height="styles.maxHeight"`
- **响应式**: ✅ 是（计算属性）

### 6. **`loading`** ✅ 已使用
- **类型**: `boolean`
- **用途**: 显示加载 spinner
- **用法**: `:loading="styles.loading"`
- **响应式**: ✅ 是（计算属性）

## 基于函数的样式属性（当前已使用）

### 7. **`row-class-name`** ✅ 已使用
- **类型**: `string | CreateRowClassName<T>`
- **类型定义**: `(row: T, index: number) => string`
- **用途**: 为表格行添加 CSS 类
- **用法**: `:row-class-name="getRowClassName"`（返回函数的计算属性）
- **响应式**: ✅ 是（返回函数的计算属性）
- **当前实现**: 为条纹行返回类 `'custom-striped-row'`

### 8. **`row-props`** ✅ 已使用
- **类型**: `CreateRowProps<T>`
- **类型定义**: `(row: T, index: number) => HTMLAttributes`
- **用途**: 为表格行应用 HTML 属性（包括内联样式）
- **用法**: `:row-props="getRowProps"`（返回函数的计算属性）
- **响应式**: ✅ 是（返回函数的计算属性）
- **当前实现**: 应用：
  - `rowStyle.color`
  - `rowStyle.fontSize`
  - `rowStyle.backgroundColor`
  - `stripedBackgroundColor`（用于条纹行）
  - CSS 变量 `--hover-bg-color`（用于悬停效果）

### 9. **`header-cell-style`** ⚠️ 已使用（可能不是标准属性）
- **类型**: 函数（在官方接口中未找到）
- **用途**: 为表头单元格应用样式
- **用法**: `:header-cell-style="getHeaderCellStyle"`（返回函数的计算属性）
- **响应式**: ✅ 是（返回函数的计算属性）
- **当前实现**: 应用：
  - `headerStyle.backgroundColor`
  - `headerStyle.color`
  - `headerStyle.fontSize`
  - `headerStyle.fontWeight`
  - `headerStyle.padding`
  - `headerStyle.textAlign`
  - `headerStyle.letterSpacing`
  - `headerStyle.borderBottom`
  - `headerStyle.borderImage`
- **注意**: 此属性可能不是标准的 Naive UI 属性。考虑使用列级样式代替。

## 标准 HTML 属性（当前已使用）

### 10. **`class-name`** ✅ 已使用
- **类型**: `string`
- **用途**: 为表格元素添加 CSS 类
- **用法**: `:class-name="tableClassName"`（计算属性）
- **响应式**: ✅ 是（计算属性）
- **当前实现**: 如果设置了 `backgroundColor`，返回 `'has-custom-bg'`

### 11. **`style`** ✅ 已使用
- **类型**: `CSSProperties | string`
- **用途**: 表格元素的内联样式
- **用法**: `:style="tableStyle"`（计算属性）
- **响应式**: ✅ 是（计算属性）
- **当前实现**: 将 `backgroundColor` 应用到表格容器

## 列级样式属性（可用但当前未使用）

### 12. **`cellProps`**（在 `CommonColumnInfo` 中）⚠️ 未使用
- **类型**: `(rowData: T, rowIndex: number) => HTMLAttributes`
- **用途**: 为列中的单个单元格应用 HTML 属性
- **用法**: 在 `columns` 数组中为每列定义
- **潜在用途**: 可用于列特定的单元格样式
- **响应式**: 需要在列处理中处理

### 13. **`className`**（在 `CommonColumnInfo` 中）⚠️ 未使用
- **类型**: `string`
- **用途**: 为列单元格添加 CSS 类
- **用法**: 在 `columns` 数组中为每列定义
- **潜在用途**: 可用于列特定的样式
- **响应式**: 需要在列处理中处理

## 其他样式属性（当前未使用）

### 14. **`bottom-bordered`** ⚠️ 未使用
- **类型**: `boolean | undefined`
- **默认值**: `undefined`
- **用途**: 在表格底部添加边框
- **潜在用途**: 可用于表格底部边框样式

### 15. **`single-line`** ⚠️ 未使用
- **类型**: `boolean`
- **默认值**: `true`
- **用途**: 防止单元格中的文本换行
- **潜在用途**: 可用于文本溢出控制

## 基于 CSS 的样式（当前已使用）

### 容器样式（通过 `:style` 绑定）
- **`customContainerStyle`**: CSS 变量用于：
  - `--hover-bg-color`: 行悬停背景
  - `--scrollbar-track-color`: 滚动条轨道颜色
  - `--scrollbar-thumb-color`: 滚动条滑块颜色
  - `--scrollbar-thumb-hover-color`: 滚动条滑块悬停颜色
  - `--header-bg-color`: 表头背景（用于粘性定位）

### 深度选择器（通过 `<style>` 中的 `:deep()`）
- `.n-data-table`: 表格容器
- `.n-data-table-thead`: 表格表头
- `.n-data-table-base-table-header`: 基础表格表头
- `.n-data-table-td`: 表格数据单元格
- `.n-data-table-th`: 表格表头单元格
- `.n-data-table-tbody .n-data-table-tr`: 表格主体行
- `.n-data-table-tbody .n-data-table-tr:hover`: 悬停状态
- `.n-data-table-wrapper`: 可滚动包装器
- `.n-data-table-wrapper::-webkit-scrollbar`: 滚动条样式

## 响应式模式

所有样式属性都包装在**计算属性**中，以确保 Vue 响应式：

1. **直接属性**: 在计算属性中访问 `props.config` 和 `props.config.styles`
2. **函数属性**: 返回函数的计算属性，在内部访问响应式配置
3. **模板绑定**: Vue 在模板绑定中自动解包计算属性

### 示例模式：
```typescript
// 直接属性
const styles = computed(() => {
  const config = props.config as any;
  return {
    striped: config.striped || config.styles?.striped,
    // ... 其他样式
  };
});

// 函数属性
const getRowProps = computed(() => {
  const config = props.config as any;
  const rowStyle = config.rowStyle || config.styles?.rowStyle || {};
  
  return (_row: any, index: number) => {
    return {
      style: {
        color: rowStyle.color,
        // ... 其他样式
      }
    };
  };
});
```

## 建议

### 1. **验证 `header-cell-style` 属性**
- 检查 `header-cell-style` 是否是有效的 Naive UI 属性
- 如果不是，考虑使用列级 `cellProps` 或 CSS 深度选择器进行表头样式设置

### 2. **考虑列级样式**
- 在列定义中使用 `cellProps` 进行列特定的单元格样式设置
- 在列定义中使用 `className` 进行列特定的 CSS 类设置

### 3. **考虑的其他属性**
- `bottom-bordered`: 用于表格底部边框
- `single-line`: 用于文本溢出控制
- 列级 `align` 和 `titleAlign`: 用于文本对齐

### 4. **CSS 变量模式**
- 继续使用 CSS 变量处理无法通过属性设置的样式（悬停、滚动条）
- 确保 CSS 变量在容器元素上设置，以便正确作用域

## 总结

**当前使用的样式属性：**
- ✅ `bordered`, `striped`, `size`, `height`, `max-height`, `loading`（直接属性）
- ✅ `row-class-name`, `row-props`, `header-cell-style`（函数属性）
- ✅ `class-name`, `style`（HTML 属性）
- ✅ CSS 变量和深度选择器（基于 CSS）

**所有样式属性都是响应式的**，通过计算属性确保配置更改时自动更新。

