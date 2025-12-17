# 使用 toPx 函数重构说明

## 📅 修改日期
2025-01-16

## 🎯 修改目标

将所有直接使用 `${value}px` 的地方替换为使用 `toPx()` 函数，以保持代码一致性并正确处理各种边界情况（CSS 函数、已带单位的字符串等）。

## ✅ 已完成的修改

### 修改文件
`src/composables/useDashboardNavigation.ts`

### 替换的位置

1. **alignment.gap**（第 351-353 行）
   ```typescript
   // 修改前
   baseStyle.gap = typeof alignment.gap === 'number' 
     ? `${alignment.gap}px` 
     : alignment.gap;
   
   // 修改后
   baseStyle.gap = toPx(alignment.gap);
   ```

2. **border.radius**（第 679-683 行）
   ```typescript
   // 修改前
   baseStyle.borderRadius = typeof merged.border.radius === 'number' 
     ? `${merged.border.radius}px` 
     : merged.border.radius;
   
   // 修改后
   baseStyle.borderRadius = toPx(merged.border.radius);
   ```

3. **padding**（第 685-691 行）
   ```typescript
   // 修改前
   baseStyle.padding = typeof merged.padding === 'number'
     ? `${merged.padding}px`
     : merged.padding;
   
   // 修改后
   baseStyle.padding = toPx(merged.padding);
   ```

4. **buttonStyle.padding, fontSize, borderRadius**（第 752-767 行）
   ```typescript
   // 修改前
   if (buttonStyle.padding !== undefined) {
     style.padding = typeof buttonStyle.padding === 'number' 
       ? `${buttonStyle.padding}px` 
       : buttonStyle.padding;
   }
   
   // 修改后
   if (buttonStyle.padding !== undefined) {
     style.padding = toPx(buttonStyle.padding);
   }
   ```

5. **customButtons[].style.***（第 793-805 行）
   ```typescript
   // 修改前
   if (button.style.borderRadius !== undefined) {
     style.borderRadius = typeof button.style.borderRadius === 'number' 
       ? `${button.style.borderRadius}px` 
       : button.style.borderRadius;
   }
   
   // 修改后
   if (button.style.borderRadius !== undefined) {
     style.borderRadius = toPx(button.style.borderRadius);
   }
   ```

6. **buttonStyle fallback**（第 817-829 行）
   ```typescript
   // 修改前
   if (!style.borderRadius && buttonStyle.borderRadius !== undefined) {
     style.borderRadius = typeof buttonStyle.borderRadius === 'number' 
       ? `${buttonStyle.borderRadius}px` 
       : buttonStyle.borderRadius;
   }
   
   // 修改后
   if (!style.borderRadius && buttonStyle.borderRadius !== undefined) {
     style.borderRadius = toPx(buttonStyle.borderRadius);
   }
   ```

7. **tabStyle.padding, borderRadius**（第 864-871 行）
   ```typescript
   // 修改前
   if (tabStyle.borderRadius !== undefined) {
     style.borderRadius = typeof tabStyle.borderRadius === 'number' 
       ? `${tabStyle.borderRadius}px` 
       : tabStyle.borderRadius;
   }
   
   // 修改后
   if (tabStyle.borderRadius !== undefined) {
     style.borderRadius = toPx(tabStyle.borderRadius);
   }
   ```

8. **getCustomButtonStyleString**（第 922-945 行）
   ```typescript
   // 修改前
   const paddingValue = typeof buttonStyle.padding === 'number' 
     ? `${buttonStyle.padding}px` 
     : buttonStyle.padding;
   styles.push(`padding: ${paddingValue}`);
   
   // 修改后
   const paddingValue = toPx(buttonStyle.padding);
   if (paddingValue) styles.push(`padding: ${paddingValue}`);
   ```

9. **getCustomContainerStyleString - gap**（第 1032-1034 行）
   ```typescript
   // 修改前
   const gapValue = typeof alignment.gap === 'number' 
     ? `${alignment.gap}px` 
     : alignment.gap;
   styles.push(`gap: ${gapValue}`);
   
   // 修改后
   const gapValue = toPx(alignment.gap);
   if (gapValue) styles.push(`gap: ${gapValue}`);
   ```

10. **UnifiedPosition top/left/right/bottom**（第 297-306 行）
    ```typescript
    // 修改前
    if (pos.top !== undefined) {
      baseStyle.top = typeof pos.top === 'number' ? `${pos.top}px` : pos.top;
    }
    
    // 修改后
    if (pos.top !== undefined) {
      baseStyle.top = toPx(pos.top);
    }
    ```

## 🎯 toPx 函数的优势

### 1. 统一处理逻辑
- 所有数值转换都使用同一个函数
- 减少代码重复
- 更容易维护

### 2. 更好的边界情况处理
`toPx` 函数处理：
- ✅ 数字 → 添加 'px'
- ✅ 字符串（已带单位）→ 保持不变
- ✅ CSS 函数（calc, var, min, max, clamp）→ 保持不变
- ✅ 纯数字字符串 → 添加 'px'
- ✅ CSS 关键字（auto, inherit）→ 保持不变

### 3. 代码简洁性
```typescript
// 之前：需要手动判断类型
const value = typeof property === 'number' 
  ? `${property}px` 
  : property;

// 现在：一行搞定
const value = toPx(property);
```

## 📊 修改统计

- **替换位置数**: 10+ 处
- **代码行数减少**: ~30 行
- **一致性提升**: ✅ 所有数值转换都使用 toPx

## ⚠️ 注意事项

### blur 值处理
第 641 行的 `blur(${blur}px)` 保持不变，因为：
- blur 值本身就是数字（像素值）
- backdrop-filter 的 blur() 函数需要数字参数
- 这个处理是正确的，不需要修改

## ✅ 验证清单

- [x] 所有 `${value}px` 已替换为 `toPx(value)`
- [x] 代码通过 lint 检查
- [x] 保持向后兼容性
- [x] 正确处理 undefined 值（toPx 返回 undefined）
- [ ] 在浏览器中测试验证

## 📝 总结

重构完成！现在所有数值到 CSS 字符串的转换都使用 `toPx()` 函数，代码更简洁、更一致、更健壮。

**优势**：
- ✅ 代码更简洁
- ✅ 逻辑更统一
- ✅ 更好的边界情况处理
- ✅ 更容易维护
