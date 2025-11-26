# 主题扩展指南

本指南说明如何扩展内置主题并为仪表板创建自定义主题。

## 概述

仪表板平台支持主题继承，允许您：
- **扩展内置主题**：继承现有主题并覆盖特定属性
- **创建自定义主题**：从零开始构建全新主题
- **组合多个主题**：合并多个支持继承的主题文件

## 主题结构

主题由三个文件组成（或可以合并为一个）：

1. **theme-tokens.json**：设计令牌（颜色、间距、字体）
2. **theme-common-styles.json**：组件样式（面板、头部、导航、echarts 等）
3. **theme-backgrounds.json**：背景图案和配置

## 扩展内置主题

### 方法 1：使用 `extends` 属性

您可以通过在主题文件中添加 `extends` 属性来扩展内置主题：

```json
{
  "name": "我的自定义主题",
  "extends": "factory-dark",
  "tokens": {
    "colors": {
      "primary": "#10b981"
    }
  },
  "commonStyles": {
    "echarts": {
      "options": {
        "color": ["#10b981", "#3b82f6", "#f59e0b"]
      }
    }
  }
}
```

`extends` 属性可以是：
- 内置主题 ID（例如 `"factory-dark"`）
- 主题文件的 URL（例如 `"/themes/custom-base/theme-tokens.json"`）
- 主题 ID/URL 数组（按顺序扩展多个主题）

### 面向插件的编程式主题扩展

插件开发者现在可以在代码中调用 `src/utils/theme-loader.ts` 中的 `resolveThemeConfigInput`，直接加载并扩展内置主题。该工具会自动解析 `extends` 链并合并令牌、背景与通用样式：

```ts
import { resolveThemeConfigInput } from '@/utils/theme-loader';

const neonFactoryDark = await resolveThemeConfigInput({
  name: 'Factory Dark Neon',
  extends: 'factory-dark',
  tokens: {
    colors: {
      accent: '#39ff14'
    }
  }
});
```

仪表板加载器同样使用该解析器，因此无论是单文件仪表板还是拆分清单，`extends` 定义都会自动生效，无需额外处理。

### 插件自有的内置主题片段

现在每个插件都可以在自己的目录中定义内置主题的片段，而无需修改 `src/config/themes/*`：

- 在 `src/plugins/<category>/<plugin-id>/themes/{themeId}.json` 下创建 JSON 文件
- JSON 顶层写入插件需要的 `commonStyles` 片段（例如 `chart`、`table`、`button-group`）
- 构建与运行时平台会自动发现这些文件，并通过 `loadPluginThemeContributions` 把样式合并进对应的内置主题

示例（`src/plugins/presentation/echarts-plugin/themes/factory-dark.json`）：

```json
{
  "chart": {
    "grid": {
      "left": "12%",
      "right": "10%"
    },
    "axisLabel": {
      "color": "#e2e8f0"
    }
  }
}
```

该片段会自动合并到 `factory-dark` 主题的 `theme.commonStyles.chart` 中，无需额外注册或修改全局主题文件。

### 方法 2：在清单中使用多个主题文件

您还可以通过在仪表板清单中列出多个主题文件来扩展主题：

```json
{
  "files": {
    "theme": [
      "/themes/factory-dark/theme-tokens.json",
      "/themes/factory-dark/theme-common-styles.json",
      "/themes/factory-dark/theme-backgrounds.json",
      "themes/my-custom-overrides.json"
    ]
  }
}
```

文件按顺序合并，后面的文件会覆盖前面的文件。

## 创建自定义主题

### 完整的自定义主题

通过定义所有三个文件从头开始创建主题：

**theme-tokens.json**：
```json
{
  "name": "我的自定义主题",
  "tokens": {
    "colors": {
      "primary": "#10b981",
      "secondary": "#3b82f6",
      "background": "#0f172a",
      "surface": "#1e293b",
      "text": "#f1f5f9"
    },
    "spacing": {
      "xs": "4px",
      "sm": "8px",
      "md": "16px",
      "lg": "24px",
      "xl": "32px"
    },
    "typography": {
      "fontSizes": {
        "xs": "12px",
        "sm": "14px",
        "md": "16px",
        "lg": "20px",
        "xl": "24px"
      },
      "fontWeights": {
        "normal": 400,
        "medium": 500,
        "semibold": 600,
        "bold": 700
      }
    }
  }
}
```

**theme-common-styles.json**：
```json
{
  "commonStyles": {
    "panel": {
      "cardStyle": {
        "backgroundColor": "rgba(30, 41, 59, 0.8)",
        "borderRadius": "16px",
        "backdropFilter": "blur(20px)",
        "border": "1px solid rgba(16, 185, 129, 0.2)"
      }
    },
    "echarts": {
      "options": {
        "color": ["#10b981", "#3b82f6", "#f59e0b"],
        "grid": {
          "left": "10%",
          "right": "10%",
          "top": "15%",
          "bottom": "10%"
        }
      },
      "theme": "dark",
      "responsive": true
    },
    "header": {
      "background": "linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(59, 130, 246, 0.1) 100%)"
    }
  }
}
```

**theme-backgrounds.json**：
```json
{
  "backgrounds": {
    "default": {
      "type": "gradient",
      "config": {
        "type": "linear",
        "angle": 135,
        "colors": ["#0f172a", "#1e293b", "#334155"]
      }
    }
  }
}
```

### 在仪表板清单中使用

在仪表板清单中引用您的自定义主题：

```json
{
  "files": {
    "theme": [
      "themes/my-custom-theme/theme-tokens.json",
      "themes/my-custom-theme/theme-common-styles.json",
      "themes/my-custom-theme/theme-backgrounds.json"
    ]
  }
}
```

或使用单个合并的主题文件：

```json
{
  "files": {
    "theme": "themes/my-custom-theme.json"
  }
}
```

## 高级：扩展多个主题

您可以使用数组扩展多个主题：

```json
{
  "name": "多继承主题",
  "extends": [
    "factory-dark",
    "/themes/custom-base/theme-tokens.json"
  ],
  "tokens": {
    "colors": {
      "primary": "#10b981"
    }
  }
}
```

主题按顺序合并，您的自定义属性具有最高优先级。

## 主题合并优先级

平台实现了**三层样式系统**：

**优先级顺序（从高到低）：**
1. **仪表板 JSON 模式** - 用户配置（最高优先级，覆盖所有内容）
2. **内置主题** - 主题特定样式（`theme.commonStyles[pluginType]`）
3. **插件默认值** - 基础默认值（`src/config/defaults.ts`）

合并主题时，优先级为：

1. **插件默认值**（来自每个插件的 `src/config/defaults.ts`）
2. **基础主题**（来自 `extends` 数组，按顺序）
3. **当前主题文件**（您的自定义覆盖）
4. **仪表板 JSON 模式**（最高优先级 - 覆盖所有内容）

这确保了：
- 插件默认值提供基础层
- 内置主题提供主题特定样式
- 您的自定义主题覆盖特定属性
- 仪表板 JSON 仍可以为特定实例覆盖所有内容

详细信息请参阅[样式系统架构](../core-mechanisms/STYLING_SYSTEM_CN.md)。

## 示例

### 示例 1：使用自定义颜色扩展 Factory Dark

**theme-tokens.json**：
```json
{
  "name": "绿色 Factory Dark",
  "extends": "factory-dark",
  "tokens": {
    "colors": {
      "primary": "#10b981",
      "accent": "#34d399"
    }
  }
}
```

### 示例 2：扩展并覆盖 ECharts 配置

**theme-common-styles.json**：
```json
{
  "extends": "factory-dark",
  "commonStyles": {
    "echarts": {
      "options": {
        "color": ["#10b981", "#f59e0b", "#3b82f6"],
        "grid": {
          "left": "15%",
          "right": "15%"
        }
      }
    }
  }
}
```

### 示例 3：创建部分扩展的主题

您可以仅扩展特定文件：

```json
{
  "files": {
    "theme": [
      "/themes/factory-dark/theme-tokens.json",
      "/themes/factory-dark/theme-backgrounds.json",
      "themes/my-custom-styles.json"
    ]
  }
}
```

这使用 factory-dark 的令牌和背景，但使用您的自定义样式。

## 最佳实践

1. **从基础主题开始**：扩展内置主题而不是从头创建
2. **仅覆盖所需内容**：不要复制整个主题文件
3. **使用语义化命名**：清晰命名主题文件（例如 `green-factory-dark`）
4. **增量测试**：在添加覆盖时测试主题
5. **记录更改**：为自定义主题属性添加注释或文档

## 可用的内置主题

- **factory-dark**：带有蓝色和紫色强调色的深色工业主题

要查看所有可用的内置主题，请查看 `src/config/themes/themes.json`。

## 故障排除

### 主题未应用？

1. 检查主题文件是否可访问（清单中的路径正确）
2. 验证 JSON 语法是否有效
3. 检查浏览器控制台中的主题加载错误
4. 确保 `extends` 属性使用正确的主题 ID 或 URL

### 继承不工作？

1. 验证 `extends` 属性在主题文件的顶层
2. 检查扩展的主题 ID 是否存在或 URL 可访问
3. 确保主题文件按正确顺序加载（如果使用数组）

### 样式未覆盖？

记住优先级：仪表板 JSON > 内置主题 > 插件默认值

如果仪表板 JSON 有样式，它将覆盖您的主题。从仪表板 JSON 中删除它以使用主题样式。



