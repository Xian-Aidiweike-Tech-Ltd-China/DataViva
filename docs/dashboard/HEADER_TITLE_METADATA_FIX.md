# Header Title Metadata Validation Fix

## Bug描述

在header sections中渲染title时，缺少对`dashboard.metadata.title`存在性的检查，而description渲染正确地验证了`dashboard.metadata.description`。这导致即使没有title metadata，title DOM元素也会被渲染，创建不必要的DOM节点并可能导致视觉问题。

## 修复内容

在所有title渲染位置添加了`dashboard.metadata.title`检查，使其与description的验证逻辑保持一致。

### 修复的位置

1. **Left Section Title** (line 105)
   - 修复前：`v-if="(dashboard.header.titleSection ?? 'center') === 'left' && dashboard.header.showTitle !== false && !dashboard.header.sections?.left?.children?.some(c => c.id === 'header-title')"`
   - 修复后：`v-if="(dashboard.header.titleSection ?? 'center') === 'left' && dashboard.header.showTitle !== false && dashboard.metadata.title && !dashboard.header.sections?.left?.children?.some(c => c.id === 'header-title')"`

2. **Center Section Title** (line 246)
   - 修复前：`v-if="(dashboard.header.titleSection ?? 'center') === 'center' && dashboard.header.showTitle !== false && !getCenterSection(dashboard.header).children?.some(c => c.id === 'header-title')"`
   - 修复后：`v-if="(dashboard.header.titleSection ?? 'center') === 'center' && dashboard.header.showTitle !== false && dashboard.metadata.title && !getCenterSection(dashboard.header).children?.some(c => c.id === 'header-title')"`

3. **Right Section Title** (line 387)
   - 修复前：`v-if="(dashboard.header.titleSection ?? 'center') === 'right' && dashboard.header.showTitle !== false && !getRightSection(dashboard.header).children?.some(c => c.id === 'header-title')"`
   - 修复后：`v-if="(dashboard.header.titleSection ?? 'center') === 'right' && dashboard.header.showTitle !== false && dashboard.metadata.title && !getRightSection(dashboard.header).children?.some(c => c.id === 'header-title')"`

4. **Legacy Structure Title** (line 511)
   - 修复前：`v-if="dashboard.header.showTitle !== false"`
   - 修复后：`v-if="dashboard.header.showTitle !== false && dashboard.metadata.title"`

## 验证

修复后，所有title渲染位置都正确检查了`dashboard.metadata.title`的存在性，与description的验证逻辑保持一致：

- ✅ Left section title: 检查 `dashboard.metadata.title`
- ✅ Center section title: 检查 `dashboard.metadata.title`
- ✅ Right section title: 检查 `dashboard.metadata.title`
- ✅ Legacy structure title: 检查 `dashboard.metadata.title`
- ✅ 所有description位置：已正确检查 `dashboard.metadata.description`

## 影响

- **修复前**：即使没有title metadata，title DOM元素也会被渲染（显示为空）
- **修复后**：只有当title metadata存在时，title DOM元素才会被渲染
- **一致性**：title和description现在使用相同的验证逻辑

## 测试

所有相关测试通过：
- ✅ `useDashboardHeaderSections.test.ts`: 10/10 passed
- ✅ `useDashboardHeaderLogoSection.test.ts`: 5/5 passed
- ✅ `useDashboardHeaderSections-integration.test.ts`: 11/11 passed
