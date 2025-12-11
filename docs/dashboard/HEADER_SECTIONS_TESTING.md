# Header Sections Title and Description Testing

## 测试概述

本文档说明如何测试不同section的title和description功能。

## 单元测试

### 基础功能测试

运行基础单元测试：

```bash
npm run test -- src/composables/__tests__/useDashboardHeaderSections.test.ts
```

测试覆盖：
- ✅ Left section显示title和description
- ✅ Right section显示title和description
- ✅ Center section默认显示title和description
- ✅ 多个section分别显示title和description

### 集成测试

运行集成测试：

```bash
npm run test -- src/composables/__tests__/useDashboardHeaderSections-integration.test.ts
```

测试覆盖：
- ✅ 所有section的组合配置
- ✅ 默认行为验证
- ✅ 边界情况处理
- ✅ 各种section组合

## JSON测试用例

### 测试用例列表

在 `/dashboard-test-json/test-header/` 目录下有4个专门的测试用例：

1. **test-header-title-description-section-left**
   - Title和Description都在left section
   - 配置：`titleSection: "left"`, `descriptionSection: "left"`

2. **test-header-title-description-section-right**
   - Title和Description都在right section
   - 配置：`titleSection: "right"`, `descriptionSection: "right"`

3. **test-header-title-description-section-mixed**
   - Title在left section，Description在right section
   - 配置：`titleSection: "left"`, `descriptionSection: "right"`

4. **test-header-title-description-section-default**
   - Title和Description都在center section（默认行为）
   - 配置：`titleSection: "center"`, `descriptionSection: "center"`

### 验证测试用例

运行验证脚本：

```bash
./scripts/test-header-sections.sh
```

该脚本会：
- 检查所有测试用例的JSON文件结构
- 验证配置的有效性
- 提供测试指导

## 手动测试步骤

### 1. 配置测试环境

在 `.env.local` 中取消注释要测试的用例：

```bash
# 测试 left section
VITE_DASHBOARD_URL=/test-header/test-header-title-description-section-left/manifest.json

# 测试 right section
# VITE_DASHBOARD_URL=/test-header/test-header-title-description-section-right/manifest.json

# 测试 mixed (title left, description right)
# VITE_DASHBOARD_URL=/test-header/test-header-title-description-section-mixed/manifest.json

# 测试 default (center)
# VITE_DASHBOARD_URL=/test-header/test-header-title-description-section-default/manifest.json
```

### 2. 启动开发服务器

```bash
npm run dev
```

### 3. 验证结果

在浏览器中检查：

#### Left Section测试
- ✅ Title应该显示在header的左侧
- ✅ Description应该显示在Title下方（左侧）
- ✅ 左对齐显示

#### Right Section测试
- ✅ Title应该显示在header的右侧
- ✅ Description应该显示在Title下方（右侧）
- ✅ 右对齐显示

#### Mixed测试
- ✅ Title应该显示在header的左侧
- ✅ Description应该显示在header的右侧
- ✅ Center section应该为空（除非有其他内容）

#### Default测试
- ✅ Title应该显示在header的中间
- ✅ Description应该显示在Title下方（中间）
- ✅ 居中对齐显示

## 测试检查清单

### 功能检查

- [ ] Title可以配置在left section
- [ ] Title可以配置在center section（默认）
- [ ] Title可以配置在right section
- [ ] Description可以配置在left section
- [ ] Description可以配置在center section（默认）
- [ ] Description可以配置在right section
- [ ] Title和Description可以分别配置在不同section
- [ ] 默认行为正确（都在center section）

### 边界情况检查

- [ ] 缺少metadata时不会渲染
- [ ] showTitle=false时不显示title
- [ ] showDescription=false时不显示description
- [ ] titleSection和descriptionSection为相同值时正确渲染

### 样式检查

- [ ] 左对齐样式正确（left section）
- [ ] 居中对齐样式正确（center section）
- [ ] 右对齐样式正确（right section）
- [ ] 垂直排列正确（flexDirection: column）

## 测试结果

### 单元测试结果

```bash
npm run test -- src/composables/__tests__/useDashboardHeaderSections.test.ts
```

**预期结果**：10/10 测试通过

### 集成测试结果

```bash
npm run test -- src/composables/__tests__/useDashboardHeaderSections-integration.test.ts
```

**预期结果**：11/11 测试通过

## 问题排查

### Title/Description不显示

1. 检查metadata中是否有title/description
2. 检查header配置中showTitle/showDescription是否为true
3. 检查titleSection/descriptionSection配置是否正确
4. 检查section的children中是否有id为'header-title'或'header-description'的插件（会覆盖原生显示）

### 显示在错误的section

1. 检查titleSection和descriptionSection的值
2. 确认默认值（未设置时默认为'center'）
3. 检查是否有其他配置覆盖了这些值

### 样式问题

1. 检查section的layout配置
2. 检查flexDirection是否正确（垂直排列需要'column'）
3. 检查alignItems和justifyContent配置

## 相关文档

- [Header Sections Title Description Support](./HEADER_SECTIONS_TITLE_DESCRIPTION.md)
- [Header Sections Title Description Support (CN)](./HEADER_SECTIONS_TITLE_DESCRIPTION_CN.md)
- [Header Title Description Section Config](./HEADER_TITLE_DESCRIPTION_SECTION_CONFIG.md)
