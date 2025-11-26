# 内置仪表板主题

平台包含可在所有仪表板中使用的内置主题。这些主题存储在 `public/themes/` 目录中，可以在仪表板配置中轻松引用。

## 概述

内置主题为仪表板提供一致、专业的外观，无需自定义主题定义。每个主题包括：

- **设计令牌**：颜色、间距、字体
- **组件样式**：面板、头部、表格、图表等的样式
- **背景图案**：可重用的背景图案

## 主题结构

内置主题存储在源代码中，采用拆分文件结构：

**源代码位置**（用于开发）：
```
src/config/themes/
  ├── themes.json                    # 所有可用主题的注册表
  ├── index.ts                       # 用于编程访问的 TypeScript 模块
  └── {theme-name}/
      ├── theme-tokens.json          # 设计令牌
      ├── theme-common-styles.json   # 组件样式
      └── theme-backgrounds.json     # 背景图案
```

**运行时位置**（构建时自动生成）：
```
public/themes/
  ├── themes.json                    # 注册表（从源代码复制）
  └── {theme-name}/
      ├── theme-tokens.json          # 设计令牌（从源代码复制）
      ├── theme-common-styles.json   # 组件样式（从源代码复制）
      └── theme-backgrounds.json     # 背景图案（从源代码复制）
```

主题在构建过程中通过 Vite 插件自动从 `src/config/themes/` 复制到 `public/themes/`，使其可通过 URL 访问，同时保持作为平台代码库的一部分。

## 使用内置主题

### 在拆分文件模式下

在仪表板清单中引用主题文件：

```json
{
  "$schema": "../dashboard-schema.json",
  "version": "2.0.0",
  "mode": "split",
  "files": {
    "theme": [
      "themes/factory-dark/theme-tokens.json",
      "themes/factory-dark/theme-common-styles.json",
      "themes/factory-dark/theme-backgrounds.json"
    ]
  }
}
```ts

### 在单文件模式下

您可以以编程方式加载主题文件并将其合并到仪表板配置中，或直接在仪表板 JSON 中包含主题数据。

## 可用主题

### Factory Dark

- **ID**: `factory-dark`
- **名称**: Factory Dark
- **类别**: 深色
- **描述**: 具有蓝色和紫色强调色的深色工业主题，具有玻璃态效果和渐变背景
- **主色**: `#3b82f6`
- **背景色**: `#0a0e1a`

**特性：**
- 带有微妙渐变的深色背景
- 具有背景模糊的玻璃态效果
- 蓝色和紫色强调色
- 针对数据可视化仪表板优化
- 包含插件主题贡献（从所有插件自动合并）

## 插件主题贡献

插件可以贡献默认样式，这些样式会自动与内置主题合并。当应用主题时，平台会：

1. 加载基础主题（内置或自定义）
2. 发现所有插件的主题贡献
3. 将插件贡献合并到基础主题中
4. 应用最终合并的主题

这确保了插件提供合理的默认值，同时仍允许主题和仪表板作者覆盖它们。

**优先级**：内置主题 < 插件贡献 < 仪表板 JSON

详细信息请参阅 [插件主题贡献指南](./PLUGIN_THEME_CONTRIBUTIONS.zh-CN.md)。

## 主题注册表

`themes.json` 文件作为所有可用内置主题的注册表。它包含每个主题的元数据：

```json
{
  "themes": [
    {
      "id": "factory-dark",
      "name": "Factory Dark",
      "description": "...",
      "category": "dark",
      "preview": {
        "primaryColor": "#3b82f6",
        "backgroundColor": "#0a0e1a"
      },
      "files": [
        "factory-dark/theme-tokens.json",
        "factory-dark/theme-common-styles.json",
        "factory-dark/theme-backgrounds.json"
      ]
    }
  ]
}
```

## 添加新的内置主题

要添加新的内置主题：

1. **创建主题目录**：在 `src/config/themes/` 下创建一个新目录，使用您的主题名称（例如 `src/config/themes/my-theme/`）

2. **创建主题文件**：添加三个必需的主题文件：
   - `theme-tokens.json` - 设计令牌（颜色、间距、字体）
   - `theme-common-styles.json` - 组件样式
   - `theme-backgrounds.json` - 背景图案

3. **注册主题**：
   - 在 `src/config/themes/themes.json` 中添加一个条目，包含主题元数据
   - 在 `src/config/themes/index.ts` 中导入并注册主题

4. **文档**：更新此文档，包含新主题的详细信息

主题将在构建过程中自动复制到 `public/themes/`。

## 主题文件格式

### theme-tokens.json

定义主题名称和设计令牌：

```json
{
  "name": "theme-name",
  "tokens": {
    "colors": {
      "primary": "#3b82f6",
      "background": "#0a0e1a",
      ...
    },
    "spacing": {
      "xs": "4px",
      "sm": "8px",
      ...
    },
    "typography": {
      "fontSizes": { ... },
      "fontWeights": { ... }
    }
  }
}
```

### theme-common-styles.json

定义组件特定样式：

```json
{
  "commonStyles": {
    "panel": {
      "headerStyle": { ... },
      "cardStyle": { ... },
      "contentStyle": { ... }
    },
    "table": {
      "headerStyle": { ... },
      "rowStyle": { ... },
      ...
    },
    "chart": { ... }
  }
}
```

### theme-backgrounds.json

定义背景图案：

```json
{
  "backgrounds": {
    "pattern-name": {
      "type": "pattern",
      "pattern": {
        "type": "grid",
        "color": "rgba(255,255,255,0.05)",
        "size": 30
      },
      "opacity": 0.9
    }
  }
}
```

## 最佳实践

1. **一致的命名**：主题 ID 和目录名称使用 kebab-case
2. **完整覆盖**：确保所有组件类型都有适当的样式
3. **可访问性**：保持足够的对比度以确保文本可读性
4. **性能**：保持主题文件优化，避免过度嵌套
5. **文档**：包含清晰的描述和预览信息

## 从仪表板特定主题迁移

如果您有一个仪表板中的主题想要使其成为内置主题：

1. 从仪表板的主题目录复制主题文件
2. 在 `public/themes/` 下创建一个新目录，使用适当的名称
3. 将三个主题文件复制到新目录
4. 在 `themes.json` 中注册主题
5. 更新仪表板清单以引用内置主题路径

