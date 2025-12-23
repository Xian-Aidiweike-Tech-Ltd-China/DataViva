# 插件主题贡献指南

本指南说明插件开发者如何贡献主题配置，这些配置会自动与内置主题合并。

## 概述

插件主题贡献允许插件开发者：
- 为插件提供默认样式
- 确保插件与内置主题配合良好
- 允许仪表板作者在需要时覆盖插件样式

**优先级顺序：**
1. 内置主题（最低优先级）
2. 插件主题贡献
3. 仪表板 JSON 模式（最高优先级）

## 工作原理

当主题应用于仪表板时：
1. 平台加载基础主题（内置或自定义）
2. 平台发现所有插件主题贡献
3. 插件贡献合并到基础主题中
4. 仪表板 JSON 仍可以覆盖所有内容

这意味着：
- 内置主题提供基础样式
- 插件可以在内置主题之上提供“插件自有”的默认样式/覆盖
- 仪表板作者依然拥有完全控制权

## 贡献隔离（Sandbox 模式）

插件主题贡献是隔离的：

- 插件只能写入自己的 `theme.commonStyles[themeKey]`
- `commonStyles` 下任何越界 key 都会被忽略，并在开发环境发出警告

`themeKey` 一般等于插件 ID，并有少量别名用于兼容：

- `echarts` -> `chart`
- `panel-plugin` -> `panel`

## 创建插件主题贡献

有两种方式可以从插件贡献主题：

### 方法 1：使用 `theme-contribution.ts`（推荐）

在插件的根目录创建 `theme-contribution.ts` 文件：

```typescript
// src/plugins/presentation/my-plugin/theme-contribution.ts
import type { ThemeConfig } from '@/types/dashboard';

const myPluginThemeContribution: Partial<ThemeConfig> = {
  commonStyles: {
    myPlugin: {
      // 插件的默认样式
      cardStyle: {
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        borderRadius: '8px',
        padding: '16px'
      },
      titleStyle: {
        fontSize: '18px',
        fontWeight: '600',
        color: '#333'
      }
    }
  }
};

export default myPluginThemeContribution;
```

**优势：**
- 类型安全（TypeScript）
- 可以使用导入和逻辑
- 易于维护

### 方法 2：通过 `themes/{themeId}.json|ts` 做“主题特定”贡献

如果你只想对某个内置主题（例如 `factory-dark`）贡献样式，可以在插件目录下为该主题增加一个文件：

```
my-plugin/
  ├── themes/
  │   ├── factory-dark.json
  │   └── factory-dark.ts
  └── ...
```

文件内容可以是：

- 带命名空间：`{ [themeKey]: { ... } }`
- 或不带命名空间：`{ ... }`（会被视为该插件自己的样式片段）

两种写法最终都会合并到 `theme.commonStyles[themeKey]`。

### 方法 3：使用 `theme/` 目录（Legacy / 可选）

在插件中创建 `theme/` 目录，包含 JSON 文件：

```
my-plugin/
  ├── theme/
  │   ├── theme-tokens.json
  │   ├── theme-common-styles.json
  │   └── theme-backgrounds.json
  └── ...
```

**theme-common-styles.json:**
```json
{
  "commonStyles": {
    "myPlugin": {
      "cardStyle": {
        "backgroundColor": "rgba(255, 255, 255, 0.9)",
        "borderRadius": "8px",
        "padding": "16px"
      }
    }
  }
}
```ts

**优势：**
- 简单的 JSON 格式
- 无需编译
- 易于编辑

## 主题贡献中的插件 ID

插件的主题贡献会自动与插件 ID 关联：

- 权威插件 ID 来自插件自己的 `plugin-list.ts`
- 文件夹目录名只作为 fallback

## 示例：ECharts 插件

ECharts 插件为图表样式提供主题贡献：

```typescript
// src/plugins/presentation/echarts-plugin/theme-contribution.ts
const echartsThemeContribution: Partial<ThemeConfig> = {
  commonStyles: {
    echarts: {
      options: {
        grid: {
          containLabel: true,
          backgroundColor: 'transparent'
        },
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' }
        }
      },
      theme: 'default',
      responsive: true
    }
  }
};
```

这确保了：
- ECharts 图表有合理的默认值
- 内置主题可以覆盖这些默认值
- 仪表板 JSON 仍可以自定义所有内容

## 主题贡献结构

插件主题贡献遵循与常规主题相同的结构：

```typescript
{
  name?: string;              // 可选：主题名称
  tokens?: {                  // 设计令牌
    colors?: { ... },
    spacing?: { ... },
    typography?: { ... }
  },
  commonStyles?: {            // 组件样式
    [pluginId]: {             // 使用插件 ID 作为键
      // 插件的样式
    },
    // 注意：贡献是隔离的，插件只能写自己的 key
  },
  backgrounds?: { ... }       // 背景配置
}
```

## 最佳实践

### 1. 使用插件 ID

始终在 `commonStyles` 中使用插件 ID 作为键：

```typescript
commonStyles: {
  myPlugin: {  // ✅ 使用插件 ID
    // 样式
  }
}
```

### 2. 提供合理的默认值

提供在大多数场景下都能良好工作的默认值：

```typescript
commonStyles: {
  myPlugin: {
    cardStyle: {
      backgroundColor: 'rgba(255, 255, 255, 0.9)',  // ✅ 在浅色主题中工作良好
      borderRadius: '8px',
      padding: '16px'
    }
  }
}
```

### 3. 不要覆盖所有内容

只贡献必要的内容。让主题和仪表板作者自定义其余部分：

```typescript
// ✅ 好：只有必要的默认值
commonStyles: {
  myPlugin: {
    minHeight: '200px',
    defaultAnimation: 'fade'
  }
}

// ❌ 不好：太多覆盖
commonStyles: {
  myPlugin: {
    backgroundColor: '#fff',
    color: '#000',
    fontSize: '14px',
    fontWeight: '400',
    padding: '16px',
    margin: '8px',
    // ... 太多特定值
  }
}
```

### 4. 考虑主题兼容性

提供在浅色和深色主题中都能工作的默认值：

```typescript
// ✅ 好：使用透明度和相对颜色
commonStyles: {
  myPlugin: {
    cardStyle: {
      backgroundColor: 'rgba(255, 255, 255, 0.9)',  // 在浅色主题中工作
      border: '1px solid rgba(0, 0, 0, 0.1)'        // 微妙的边框
    }
  }
}

// 或提供主题感知的默认值
commonStyles: {
  myPlugin: {
    cardStyle: {
      // 这些将被主题特定样式覆盖
      backgroundColor: 'var(--theme-surface, rgba(255, 255, 255, 0.9))'
    }
  }
}
```

### 5. 记录贡献

添加注释说明主题贡献的作用：

```typescript
/**
 * 我的插件主题贡献
 * 
 * 为我的插件提供默认样式，与大多数主题配合良好。
 * 仪表板作者可以在仪表板 JSON 中覆盖这些。
 */
const myPluginThemeContribution: Partial<ThemeConfig> = {
  // ...
};
```

## 测试主题贡献

1. **创建主题贡献**（使用上述任一方法）
2. **构建插件**以确保编译通过
3. **加载带有内置主题的仪表板**
4. **检查浏览器控制台**是否有主题加载错误
5. **验证样式已应用**到插件实例

## 故障排除

### 主题贡献未应用？

1. **检查文件位置**：确保 `theme-contribution.ts` 在插件根目录中
2. **检查插件 ID**：确保插件 ID 与目录名称匹配
3. **检查 JSON 语法**：如果使用 JSON 文件，确保它们有效
4. **检查控制台**：在浏览器控制台中查找主题加载错误

### 样式被覆盖？

记住优先级：内置主题 < 插件贡献 < 仪表板 JSON

如果仪表板 JSON 有样式，它们将覆盖您的贡献。这是设计如此 - 仪表板作者拥有完全控制权。

### 多个插件贡献到同一个键？

如果多个贡献目标是同一个 `themeKey`（例如同一插件多个文件、或多个合并阶段），它们会按发现顺序合并；后者覆盖前者的冲突属性。

## 示例

查看 ECharts 插件以获取完整示例：
- `src/plugins/presentation/echarts-plugin/theme-contribution.ts`
- `src/plugins/presentation/echarts-plugin/theme/theme-common-styles.json`

## 总结

插件主题贡献允许您：
- ✅ 为插件提供合理的默认值
- ✅ 确保插件与内置主题配合良好
- ✅ 允许仪表板作者覆盖所有内容
- ✅ 保持插件自包含

平台自动发现并合并您的贡献 - 无需手动注册！

