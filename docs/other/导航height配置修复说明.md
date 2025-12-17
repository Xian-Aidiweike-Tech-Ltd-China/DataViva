# 导航 Height 配置修复说明

## 📅 修改日期
2025-01-16

## 🐛 问题描述

当在导航配置中设置 `height` 时，对于 `left` 和 `right` 位置的导航，配置的 height 没有生效。

### 问题原因

在 `useDashboardNavigation.ts` 中：

1. **第 234-236 行**：先设置了配置的 height
   ```typescript
   if (merged.height !== undefined) {
     baseStyle.height = toPx(merged.height);
   }
   ```

2. **第 461 行和第 474 行**：对于 `left` 和 `right` 位置，代码强制设置了 `height: '100%'`，覆盖了配置的 height
   ```typescript
   baseStyle.height = '100%';  // ❌ 覆盖了配置的 height
   ```

3. **绝对定位冲突**：当同时设置 `top: 0` 和 `bottom: 0` 时，height 会被忽略，因为元素会被拉伸到填满 top 和 bottom 之间的空间。

## ✅ 修复内容

### 修改文件
`src/composables/useDashboardNavigation.ts`

### 修复逻辑

对于 `left` 和 `right` 位置：

1. **如果配置了 height**：
   - 使用配置的 height
   - 只设置 `top: 0`（不设置 `bottom`）
   - 这样 height 才能生效

2. **如果没有配置 height**：
   - 使用 `top: 0` 和 `bottom: 0` 来拉伸到全高
   - 设置 `height: '100%'` 作为备用

### 修复代码

```typescript
} else if (position === 'left') {
  // Left sidebar: Position on the left side
  baseStyle.left = '0';
  baseStyle.width = merged.width || '200px';
  
  // Height: use configured height if provided, otherwise use top/bottom to stretch
  if (merged.height !== undefined) {
    // If height is explicitly set, use it and set top (not bottom) to position from top
    baseStyle.height = toPx(merged.height);
    baseStyle.top = '0';
    // Don't set bottom when height is explicit
  } else {
    // If no height specified, stretch to full height using top and bottom
    baseStyle.top = '0';
    baseStyle.bottom = '0';
    baseStyle.height = '100%';
  }
  
  // Set display to flex column for vertical navigation items
  if (!baseStyle.display) {
    baseStyle.display = 'flex';
    baseStyle.flexDirection = 'column';
  }
}
```

## 📊 修复前后对比

### 修复前

```typescript
// ❌ 问题：强制设置 height: '100%'，覆盖配置
baseStyle.top = '0';
baseStyle.bottom = '0';
baseStyle.height = '100%';  // 总是 100%，配置的 height 无效
```

### 修复后

```typescript
// ✅ 正确：检查配置的 height
if (merged.height !== undefined) {
  baseStyle.height = toPx(merged.height);  // 使用配置的 height
  baseStyle.top = '0';
  // 不设置 bottom，让 height 生效
} else {
  baseStyle.top = '0';
  baseStyle.bottom = '0';
  baseStyle.height = '100%';  // 默认全高
}
```

## 🧪 测试场景

### 场景 1：左侧导航，设置固定高度
```json
{
  "navigation": {
    "type": "buttons",
    "position": "left",
    "height": "300px",
    "width": "200px"
  }
}
```

**预期效果**：
- 导航容器高度为 300px
- 从顶部开始（`top: 0`）
- 不设置 `bottom`，让 height 生效

### 场景 2：右侧导航，设置固定高度
```json
{
  "navigation": {
    "type": "buttons",
    "position": "right",
    "height": "400px",
    "width": "200px"
  }
}
```

**预期效果**：
- 导航容器高度为 400px
- 从顶部开始（`top: 0`）
- 不设置 `bottom`，让 height 生效

### 场景 3：左侧导航，不设置 height（默认全高）
```json
{
  "navigation": {
    "type": "buttons",
    "position": "left",
    "width": "200px"
  }
}
```

**预期效果**：
- 导航容器高度为 100%（全高）
- 使用 `top: 0` 和 `bottom: 0` 拉伸

### 场景 4：顶部导航，设置 height
```json
{
  "navigation": {
    "type": "buttons",
    "position": "top",
    "height": "60px"
  }
}
```

**预期效果**：
- 导航容器高度为 60px
- 这个位置在修复前就能正常工作（使用 `merged.height || 'auto'`）

## ⚠️ 注意事项

### 绝对定位的 height 行为

当使用 `position: absolute` 时：
- 如果同时设置了 `top` 和 `bottom`，height 会被忽略（元素会被拉伸）
- 如果只设置了 `top`（或 `bottom`），height 会生效

### 修复策略

- **配置了 height**：只设置 `top: 0`，不设置 `bottom`，让 height 生效
- **没有配置 height**：设置 `top: 0` 和 `bottom: 0`，让元素拉伸到全高

## ✅ 验证清单

- [x] 代码已修改
- [x] 逻辑正确：根据是否配置 height 来决定是否设置 bottom
- [x] 无 lint 错误
- [ ] 在浏览器中测试左侧导航 + `height: "300px"`
- [ ] 在浏览器中测试右侧导航 + `height: "400px"`
- [ ] 在浏览器中测试左侧导航（不设置 height，应该全高）

## 📝 总结

修复完成！现在当在导航配置中设置 `height` 时，对于 `left` 和 `right` 位置的导航，配置的 height 会正确生效。

**关键点**：
- 配置了 height 时，只设置 `top`，不设置 `bottom`
- 没有配置 height 时，使用 `top` 和 `bottom` 来拉伸到全高
