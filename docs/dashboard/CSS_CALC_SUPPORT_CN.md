# CSS calc() 支持 - Width、Height 及相关属性

## 概述

所有 width、height 及相关 CSS 长度属性现在都支持 CSS `calc()` 表达式和其他 CSS 函数（如 `var()`、`min()`、`max()`、`clamp()`）。这允许基于视口大小、容器尺寸或 CSS 变量进行动态计算尺寸。

## 支持的属性

以下属性支持 `calc()` 和其他 CSS 函数：

### Header 配置 (`HeaderConfig`)
- `width` - Header 容器宽度
- `height` - Header 容器高度
- `margin` - Header 外边距（所有边）
- `marginTop` - 上外边距
- `marginLeft` - 左外边距
- `marginRight` - 右外边距
- `marginBottom` - 下外边距
- `padding` - Header 内边距
- `logo.width` - Logo 宽度
- `logo.height` - Logo 高度
- `logo.style.width` - Logo 样式宽度
- `logo.style.height` - Logo 样式高度
- `logo.style.maxWidth` - Logo 最大宽度
- `logo.style.maxHeight` - Logo 最大高度
- `border.width` - 边框宽度
- `position.width` - 位置宽度 (UnifiedPosition)
- `position.height` - 位置高度 (UnifiedPosition)

### Header Sections (`HeaderSection`)
- `width` - Section 宽度
- `height` - Section 高度
- `margin` - Section 外边距
- `marginTop`, `marginLeft`, `marginRight`, `marginBottom` - 单独的外边距
- `padding` - Section 内边距
- `border.width` - Section 边框宽度

### Page 配置 (`PageConfig`)
- `width` - Page 宽度
- `height` - Page 高度
- `border.width` - Page 边框宽度

### Navigation 配置 (`NavigationConfig`)
- `position.width` - Navigation 位置宽度
- `position.height` - Navigation 位置高度
- `border.width` - Navigation 边框宽度

## 实现

`src/composables/useDashboardHeader/helpers.ts` 中的 `toPx()` 辅助函数处理转换：

```typescript
export function toPx(value: string | number | undefined): string | undefined {
  if (value === undefined || value === null) return undefined;
  
  if (typeof value === 'number') {
    return `${value}px`;  // 数字转换为 px
  }
  
  if (typeof value === 'string') {
    const trimmed = value.trim();
    // CSS 函数（calc、var 等）原样保留
    if (trimmed.startsWith('calc(') || 
        trimmed.startsWith('var(') || 
        trimmed.startsWith('min(') ||
        trimmed.startsWith('max(') ||
        trimmed.startsWith('clamp(') ||
        /^-?\d*\.?\d+(px|em|rem|%|vh|vw|vmin|vmax|ch|ex|cm|mm|in|pt|pc)$/i.test(trimmed)) {
      return trimmed;  // 已有单位或是 CSS 函数
    }
    // 纯数字字符串添加 px
    if (/^-?\d*\.?\d+$/.test(trimmed)) {
      return `${trimmed}px`;
    }
    // 其他值（auto、inherit 等）原样使用
    return trimmed;
  }
  
  return String(value);
}
```

## 使用示例

### Header 宽度使用 calc()

```json
{
  "header": {
    "width": "calc(100% - 40px)"
  }
}
```

### Header 高度使用视口单位

```json
{
  "header": {
    "height": "calc(10vh - 20px)"
  }
}
```

### Logo 宽度使用 CSS 变量

```json
{
  "header": {
    "logo": {
      "width": "var(--logo-width, 120px)"
    }
  }
}
```

### Section 宽度使用 calc()

```json
{
  "header": {
    "sections": {
      "left": {
        "width": "calc(25% - 10px)"
      },
      "center": {
        "width": "calc(50% - 20px)"
      },
      "right": {
        "width": "calc(25% - 10px)"
      }
    }
  }
}
```

### 边框宽度使用 calc()

```json
{
  "header": {
    "border": {
      "width": "calc(2px + 0.1vw)"
    }
  }
}
```

### 外边距使用 calc()

```json
{
  "header": {
    "marginTop": "calc(20px + 2vh)",
    "marginLeft": "calc(5% + 10px)",
    "marginRight": "calc(5% + 10px)"
  }
}
```

## 支持的 CSS 函数

- `calc()` - 数学计算
- `var()` - CSS 自定义属性（变量）
- `min()` - 最小值
- `max()` - 最大值
- `clamp()` - 在最小值和最大值之间限制值

## 值类型

系统支持三种类型的值：

1. **数字**：自动转换为像素
   - `100` → `"100px"`
   - `50` → `"50px"`

2. **带单位的字符串**：原样使用
   - `"100px"` → `"100px"`
   - `"50%"` → `"50%"`
   - `"2em"` → `"2em"`

3. **CSS 函数**：原样保留
   - `"calc(100% - 20px)"` → `"calc(100% - 20px)"`
   - `"var(--width)"` → `"var(--width)"`
   - `"min(100px, 50%)"` → `"min(100px, 50%)"`

4. **CSS 关键字**：原样使用
   - `"auto"` → `"auto"`
   - `"inherit"` → `"inherit"`
   - `"initial"` → `"initial"`

## 修改的文件

- `src/composables/useDashboardHeader/helpers.ts` - 更新了 `toPx()` 函数
- `src/composables/useDashboardHeader/styles.ts` - 更新了所有 width/height 处理
- `src/composables/useDashboardHeader/sections.ts` - 更新了 section width/height 处理
- `src/composables/useDashboardHeader/positioning.ts` - 更新了 position width/height 处理
- `src/composables/useDashboardPages.ts` - 更新了 page width/height 处理
- `src/composables/useDashboardNavigation.ts` - 更新了 navigation width/height 处理

## 测试

所有现有测试在新 `calc()` 支持下通过。实现向后兼容：
- 数字仍然像以前一样工作（转换为 px）
- 现有的带单位字符串值继续工作
- 现在支持新的 `calc()` 表达式
