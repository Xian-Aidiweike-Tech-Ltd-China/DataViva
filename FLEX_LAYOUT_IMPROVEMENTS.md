# Flex 布局实现改进建议

## 当前问题分析

### 1. 最小尺寸硬编码
- 当前最小尺寸固定为 `200px`，不够灵活
- 应该从配置或默认值中读取

### 2. 代码重复
- `minHeight` 和 `minWidth` 的设置逻辑有重复
- 可以提取为辅助函数

### 3. 缺少配置选项
- 无法通过配置自定义最小尺寸
- 无法通过配置自定义 flex-basis

## 改进建议

### 建议 1: 使用配置化的最小尺寸

```typescript
// 从配置中读取最小尺寸，或使用默认值
const getMinSize = (direction: string, config?: any) => {
  const defaultMinSize = 200; // 默认最小尺寸
  const minSize = config?.minSize ?? defaultMinSize;
  
  if (direction === 'row' || direction === 'row-reverse') {
    return { minWidth: `${minSize}px` };
  } else {
    return { minHeight: `${minSize}px` };
  }
};
```

### 建议 2: 优化 flex-basis 设置

```typescript
// 根据内容类型设置更合理的 flex-basis
const getFlexBasis = (hasExplicitSize: boolean, direction: string) => {
  if (hasExplicitSize) {
    return undefined; // 不使用 flex，使用固定尺寸
  }
  
  // 对于没有明确尺寸的插件，使用 auto 而不是 0%
  // 这样可以让插件根据内容自适应，同时还能 flex grow/shrink
  return 'auto';
};
```

### 建议 3: 提取公共逻辑

```typescript
// 提取 flex 布局样式计算逻辑
const calculateFlexPluginStyle = (
  direction: string,
  width?: number | string,
  height?: number | string,
  minSize: number = 200
) => {
  const style: any = {
    position: 'relative',
  };
  
  if (width === undefined && height === undefined) {
    style.flex = '1 1 auto'; // 使用 auto 而不是 0%
    
    if (direction === 'row' || direction === 'row-reverse') {
      style.minWidth = `${minSize}px`;
    } else {
      style.minHeight = `${minSize}px`;
    }
  } else {
    if (width !== undefined) {
      style.width = typeof width === 'number' ? `${width}px` : width;
    }
    if (height !== undefined) {
      style.height = typeof height === 'number' ? `${height}px` : height;
    }
    style.flexShrink = 0;
    style.flexGrow = 0;
  }
  
  return style;
};
```

### 建议 4: 添加配置支持

在 `page-defaults.ts` 中添加：

```typescript
export const pageFlexDefaults = {
  minSize: 200, // 默认最小尺寸（px）
  flexBasis: 'auto', // 默认 flex-basis
  defaultDirection: 'row', // 默认方向
};
```

### 建议 5: 改进 margin 处理

当前 margin 处理只考虑了 gap，但没有考虑：
- 第一个/最后一个元素的特殊处理
- 不同方向的 margin 设置

建议：
```typescript
const calculateFlexMargin = (
  direction: string,
  gap: number | undefined,
  isFirst: boolean,
  isLast: boolean
) => {
  if (!gap || gap === 0) return {};
  
  const gapHalf = gap / 2;
  const style: any = {};
  
  if (direction === 'column' || direction === 'column-reverse') {
    if (!isFirst) style.marginTop = `${gapHalf}px`;
    if (!isLast) style.marginBottom = `${gapHalf}px`;
  } else {
    if (!isFirst) style.marginLeft = `${gapHalf}px`;
    if (!isLast) style.marginRight = `${gapHalf}px`;
  }
  
  return style;
};
```

## 优先级

1. **高优先级**: 建议 1 和 3（最小尺寸配置化和代码提取）
2. **中优先级**: 建议 2（flex-basis 优化）
3. **低优先级**: 建议 4 和 5（配置支持和 margin 改进）

## 实施步骤

1. 首先提取公共逻辑（建议 3）
2. 然后添加配置支持（建议 1 和 4）
3. 最后优化 flex-basis 和 margin 处理（建议 2 和 5）

