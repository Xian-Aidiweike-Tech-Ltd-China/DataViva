# Header Logo 宽度和高度问题分析

## 问题描述
在 `test-header-logo-split/header.json` 中配置了 logo 的宽度和高度，但没有生效。

## JSON 配置
```json
{
  "logo": {
    "width": 120,        // 顶层 width（备用）
    "height": 40,        // 顶层 height（备用）
    "style": {
      "width": 120,      // style.width（优先）
      "height": "auto"   // style.height（优先，但设置为 "auto"）
    }
  }
}
```

## 代码逻辑分析

### `getLogoStyle` 函数执行流程（第 449-489 行）：

1. **应用 logo.style 属性** (第 454-466 行)
   - `logoStyle.width !== undefined` → 设置 `style.width = "120px"` ✅
   - `logoStyle.height !== undefined` → 设置 `style.height = "auto"` ✅

2. **应用顶层 logo.width/height** (第 468-474 行)
   - `!style.width && merged.logo?.width` → 因为 style.width 已存在，不会执行 ❌
   - `!style.height && merged.logo?.height` → 因为 style.height 已存在（值为 "auto"），不会执行 ❌

## 问题根源

### 问题 1: `height: "auto"` 的行为
- 当 `height: "auto"` 时，图片高度会根据宽度和原始宽高比自动计算
- 如果图片加载失败或没有原始尺寸，高度可能为 0 或不确定
- **用户期望**: 固定高度 40px，但 JSON 中设置了 `height: "auto"`

### 问题 2: 优先级逻辑
- 当前逻辑：`logo.style.height` 优先于 `logo.height`
- 如果 `logo.style.height` 存在（即使是 `"auto"`），就不会使用 `logo.height: 40`
- **这符合预期行为**，但用户可能不理解

### 问题 3: 可能的原因
1. **图片加载问题**: 如果图片路径错误或加载失败，即使设置了宽度，高度也可能为 0
2. **CSS 覆盖**: 检查是否有全局 CSS 覆盖了 img 标签的样式
3. **容器限制**: `.header-logo-item` 容器可能有样式限制

## 修复方案

### ✅ 方案 1: 改进代码逻辑（已实现）
当 `logo.style.height === "auto"` 且 `logo.height` 存在时，使用 `logo.height`：
```typescript
if (logoStyle.height !== undefined) {
  if (logoStyle.height === 'auto' && merged.logo?.height) {
    // Use logo.height when style.height is "auto" and logo.height is defined
    style.height = typeof merged.logo.height === 'number' ? `${merged.logo.height}px` : merged.logo.height;
  } else {
    style.height = typeof logoStyle.height === 'number' ? `${logoStyle.height}px` : logoStyle.height;
  }
}
```

**优点**:
- 更智能：当用户设置 `height: "auto"` 但提供了 `logo.height` 时，使用 `logo.height`
- 向后兼容：如果 `logo.height` 不存在，仍然使用 `"auto"`

### 方案 2: 修改 JSON 配置（备选）
如果用户想要固定高度，也可以直接设置：
```json
{
  "logo": {
    "style": {
      "width": 120,
      "height": 40  // 直接设置为固定值
    }
  }
}
```

## 已实施的修复

✅ **代码改进**: 在 `getLogoStyle` 函数中添加了特殊处理逻辑
- 当 `logo.style.width === "auto"` 且 `logo.width` 存在时，使用 `logo.width`
- 当 `logo.style.height === "auto"` 且 `logo.height` 存在时，使用 `logo.height`
- 这样用户可以在 JSON 中同时设置 `logo.width/height` 和 `logo.style.width/height: "auto"`，系统会智能地使用 `logo.width/height`

## 测试建议

1. **测试场景 1**: `logo.style.height: "auto"` + `logo.height: 40` → 应该使用 40px
2. **测试场景 2**: `logo.style.height: "auto"` + 无 `logo.height` → 应该使用 "auto"
3. **测试场景 3**: `logo.style.height: 50` → 应该使用 50px（不受 logo.height 影响）
