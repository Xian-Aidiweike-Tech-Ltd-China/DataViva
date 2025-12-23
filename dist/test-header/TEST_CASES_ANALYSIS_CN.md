# Header 测试用例分析

## 概述

此目录包含 20 个测试用例，涵盖 header 配置的所有方面。所有测试都使用 split 模式（多个 JSON 文件）以便更好地组织。

## 测试用例摘要

### 基础测试（3 个用例）

#### 1. test-header-default-split
**目的**：测试默认 header（自动检测 sections 结构）
- **结构**：自动检测的 sections（未显式定义 sections）
- **内容**：标题、描述、Logo
- **布局**：默认 sections 结构
- **关键特性**：演示自动结构检测

#### 2. test-header-empty-split
**目的**：测试空 header 配置（使用所有默认值）
- **结构**：最小 sections（仅 center 带默认值）
- **内容**：未显式定义
- **布局**：默认 grid 布局
- **关键特性**：测试默认行为

#### 3. test-header-title-description-split
**目的**：测试基础标题和描述显示
- **结构**：带 grid 布局的 sections
- **内容**：带自定义样式的标题和描述
- **布局**：Grid（12 列，2 行）
- **关键特性**：基础内容显示

### Sections 结构测试（3 个用例）

#### 4. test-header-sections-split
**目的**：测试推荐的 sections 结构
- **结构**：显式 sections（left, center, right）
- **内容**：Logo（left）、标题/描述（center）、导航（right）
- **布局**：Flex（left/right）、Grid（center）
- **关键特性**：现代三部分结构，带样式

#### 5. test-header-sections-advanced-split
**目的**：测试高级 sections（多个插件）
- **结构**：带多个 children 的显式 sections
- **内容**：Logo 插件、标题/描述、用户菜单、通知、导航
- **布局**：Grid（center）、Flex（left/right）
- **关键特性**：每个 section 多个插件，渐变背景

#### 6. test-header-children-split
**目的**：测试 sections 中的 children 插件
- **结构**：带 children 插件的 sections
- **内容**：自定义 Logo、标题、描述、搜索、按钮（全部为插件）
- **布局**：Grid（center）、Flex（left/right）
- **关键特性**：所有内容来自插件，原生元素已禁用

### Logo 测试（1 个用例）

#### 7. test-header-logo-split
**目的**：测试 Logo 配置
- **结构**：带 Logo 的 sections
- **内容**：带自定义宽度/高度和样式的 Logo
- **布局**：Flex（left）、Grid（center）
- **关键特性**：Logo 样式和定位

### 定位测试（3 个用例）

#### 8. test-header-positioning-grid-split
**目的**：测试 grid 定位
- **结构**：带 grid 定位的 sections
- **内容**：标题、描述、Logo
- **布局**：Grid 定位（gridColumn, gridRow）
- **关键特性**：基于 grid 的定位

#### 9. test-header-positioning-absolute-split
**目的**：测试绝对定位
- **结构**：带绝对定位的 sections
- **内容**：标题、描述、Logo
- **布局**：绝对定位
- **关键特性**：带 z-index 的绝对定位

#### 10. test-header-string-positions-split
**目的**：测试基于字符串的定位关键字
- **结构**：带字符串位置的 sections
- **内容**：Logo（left）、标题（top-left）、描述（bottom-right）
- **布局**：字符串位置关键字
- **关键特性**：使用关键字的简化定位

### 标题/描述定位测试（4 个用例）

#### 11. test-header-title-positions-split
**目的**：测试标题定位和对齐
- **结构**：带标题对齐的 sections
- **内容**：标题居中（水平和垂直）
- **布局**：Flex column（center section）
- **关键特性**：标题对齐（horizontal: center, vertical: center）

#### 12. test-header-description-positions-split
**目的**：测试描述定位
- **结构**：带描述对齐的 sections
- **内容**：标题（left）、描述（right）
- **布局**：Grid（center section）
- **关键特性**：描述右对齐

#### 13. test-header-title-description-grid-split
**目的**：测试 grid 布局中的标题和描述
- **结构**：带 grid 布局的 sections
- **内容**：带 grid 定位的标题和描述
- **布局**：Grid（12 列，2 行）
- **关键特性**：基于 grid 的标题/描述定位

#### 14. test-header-title-description-absolute-split
**目的**：测试绝对定位的标题和描述
- **结构**：带绝对布局的 sections
- **内容**：绝对定位的标题和描述
- **布局**：绝对定位
- **关键特性**：标题/描述的绝对定位

### 样式测试（4 个用例）

#### 15. test-header-styles-split
**目的**：测试 header 样式配置及 `header.styles` 覆盖优先级
- **结构**：带样式的 sections
- **内容**：标题、描述、Logo
- **布局**：默认 sections
- **关键特性**：
  - 使用语义字段配置基础样式（`background`、`border`、`padding` 等）
  - 通过 `header.styles` 指定补充/覆盖样式（如 `backgroundColor`、`color`、`borderBottom`、`padding`、`letterSpacing`）
  - 验证 `styles` 对基础字段的覆盖优先级

#### 16. test-header-background-complex-split
**目的**：测试复杂背景配置
- **结构**：带复杂背景的 sections
- **内容**：标题、描述、Logo
- **布局**：默认 sections
- **关键特性**：渐变、图片、图案、模糊、透明度

#### 17. test-header-custom-fonts-split
**目的**：测试标题和描述的自定义字体
- **结构**：带自定义字体的 sections
- **内容**：标题（Inter 字体）、描述（Roboto Mono 字体）
- **布局**：Grid（center）
- **关键特性**：自定义字体族

#### 18. test-header-custom-fonts-explicit-split
**目的**：测试显式自定义字体
- **结构**：带显式字体的 sections
- **内容**：标题（Poppins 字体）、描述（Montserrat 字体）
- **布局**：Grid（center）
- **关键特性**：显式字体族定义

### 布局测试（1 个用例）

#### 19. test-header-flex-layout-split
**目的**：测试 flex 布局配置
- **结构**：带 flex 布局的 sections
- **内容**：标题和描述
- **布局**：Flex column（center section）
- **关键特性**：center section 的 flex 布局

### 高级测试（1 个用例）

#### 20. test-header-override-title-description-split
**目的**：测试覆盖标题和描述
- **结构**：带覆盖内容的 sections
- **内容**：自定义标题和描述（覆盖 metadata）
- **布局**：Flex column（center）
- **关键特性**：Header 级别的标题/描述覆盖

## 测试分类

### 按结构类型
- **自动检测 Sections**：1, 2
- **显式 Sections**：4, 5, 6
- **传统结构**：无（全部转换为 sections）

### 按布局类型
- **Grid 布局**：1, 2, 3, 4, 5, 6, 7, 13, 15, 16, 17, 18
- **Flex 布局**：11, 19, 20
- **Absolute 布局**：9, 14

### 按功能
- **定位**：8, 9, 10, 11, 12, 13, 14
- **样式**：15, 16, 17, 18
- **插件**：5, 6
- **自动检测**：1, 2

## 在 .env.local 中的使用

所有测试路径都在 `.env.local` 中按类别记录：

```bash
# 基础测试
VITE_DASHBOARD_URL=/test-header/test-header-default-split/manifest.json
VITE_DASHBOARD_URL=/test-header/test-header-empty-split/manifest.json
VITE_DASHBOARD_URL=/test-header/test-header-title-description-split/manifest.json

# Sections 结构测试
VITE_DASHBOARD_URL=/test-header/test-header-sections-split/manifest.json
VITE_DASHBOARD_URL=/test-header/test-header-sections-advanced-split/manifest.json
VITE_DASHBOARD_URL=/test-header/test-header-children-split/manifest.json

# ... 还有 14 个测试用例
```

## 测试策略

1. **从基础测试开始**（1-3）了解默认行为
2. **测试 sections 结构**（4-6）查看推荐模式
3. **测试定位**（8-14）了解布局选项
4. **测试样式**（15-18）查看视觉自定义
5. **测试高级功能**（20）查看边缘情况

## 注意事项

- 所有测试使用 split 模式以便更好地组织
- 每个测试都有明确、单一的目的
- 测试按功能类别组织
- 所有测试已更新为使用 sections 结构
- 自动检测在 test-header-default-split 中测试
