# 插件不可见问题排查指南

## 快速检查清单

### 1. 检查页面是否激活
- 确认当前页面是激活状态（`isActive: true`）
- 检查浏览器控制台是否有错误信息
- 检查页面容器的 `opacity` 和 `visibility` 样式

### 2. 检查插件配置
- 确认插件配置中有 `pluginId` 字段
- 确认插件配置中有 `id` 字段
- 确认插件有正确的位置配置（`position`）

### 3. 检查布局配置
- 确认页面布局类型正确（grid/flex/freeform）
- 对于 grid 布局，确认插件有 `gridColumn` 和 `gridRow` 配置
- 对于 flex 布局，确认插件有正确的 flex 属性

### 4. 检查样式问题
在浏览器开发者工具中检查：
- `.grid-item` 元素是否有 `height: 0` 或 `width: 0`
- `.grid-item` 元素是否有 `display: none`
- `.grid-item` 元素是否有 `opacity: 0` 或 `visibility: hidden`
- `.plugin-renderer` 元素是否存在且可见

### 5. 检查 z-index 问题
- 确认插件没有被其他元素遮挡
- 检查 `.grid-item` 的 `z-index` 值

### 6. 检查数据源
- 确认插件的数据源配置正确
- 检查数据源是否返回了数据
- 检查浏览器控制台是否有数据源错误

## 常见问题

### 问题1: 插件高度为0
**原因**: Grid 布局中，如果插件没有正确配置 `gridRow`，可能导致高度为0

**解决**: 
- 确保插件有 `position.gridRow` 配置
- 或者确保 grid 容器有正确的 `gridTemplateRows` 配置

### 问题2: 插件被遮挡
**原因**: z-index 设置不当或父元素有 `pointer-events: none`

**解决**: 
- 检查 `.page-grid` 的 `pointer-events` 设置
- 确认 `.grid-item` 有 `pointer-events: auto`

### 问题3: 页面未激活
**原因**: 当前页面不是激活状态

**解决**: 
- 检查 `currentPageId` 是否匹配
- 确认页面切换逻辑正确

### 问题4: 插件渲染失败
**原因**: 插件加载或渲染出错

**解决**: 
- 检查浏览器控制台的错误信息
- 检查 `PluginRenderer` 组件的 `hasError` 状态
- 检查插件是否正确注册

## 调试命令

在浏览器控制台运行以下命令来检查：

```javascript
// 检查所有插件元素
document.querySelectorAll('.grid-item').forEach((el, i) => {
  console.log(`Plugin ${i}:`, {
    visible: el.offsetWidth > 0 && el.offsetHeight > 0,
    display: window.getComputedStyle(el).display,
    opacity: window.getComputedStyle(el).opacity,
    visibility: window.getComputedStyle(el).visibility,
    height: el.offsetHeight,
    width: el.offsetWidth
  });
});

// 检查页面容器
const pageContainer = document.querySelector('.page-container');
if (pageContainer) {
  console.log('Page container:', {
    visible: window.getComputedStyle(pageContainer).visibility,
    opacity: window.getComputedStyle(pageContainer).opacity,
    hasActiveClass: pageContainer.classList.contains('page-visible')
  });
}
```

## 检查代码中的关键点

1. **DashboardPageContainer.vue**:
   - `isActive` prop 是否正确传递
   - `page.plugins` 数组是否存在且不为空

2. **useDashboardPages.ts**:
   - `getPluginStyle` 返回的样式是否正确
   - 插件位置计算是否正确

3. **PluginRenderer.vue**:
   - 插件是否正确加载
   - 是否有错误信息显示

