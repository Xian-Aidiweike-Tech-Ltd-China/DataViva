# 样式系统架构

## 概述

样式系统提供了一个三层配置架构，确保所有插件属性和样式都可以通过 dashboard JSON 完全自定义，同时保持合理的默认值和主题支持。

## 核心原则

1. **所有属性和样式都可以通过 dashboard JSON schema 配置**
   - 每个样式属性都支持 JSON 配置
   - 对可自定义内容没有限制
   - 完全控制插件的外观和行为

2. **所有属性和样式都有在独立文件中的默认值**
   - 每个插件在 `src/config/defaults.ts` 中维护默认值
   - 默认值包含在每个插件目录中
   - 易于扩展和修改插件默认值

3. **优先级顺序：Dashboard JSON > 内置主题 > 默认值**
   - Dashboard JSON schema 具有最高优先级（覆盖所有内容）
   - 内置主题覆盖默认值
   - 默认值提供基础层

## 架构

### 三层系统

```
┌─────────────────────────────────────┐
│  Dashboard JSON Schema              │ ← 最高优先级
│  (用户配置)                         │
└─────────────────────────────────────┘
           ↓ 覆盖
┌─────────────────────────────────────┐
│  内置主题                           │
│  (theme.commonStyles[pluginType])   │
└─────────────────────────────────────┘
           ↓ 覆盖
┌─────────────────────────────────────┐
│  插件默认值                         │ ← 最低优先级
│  (src/config/defaults.ts)          │
└─────────────────────────────────────┘
```

### 配置流程

1. **插件默认值** (`getPluginDefaults()`)
   - 具有合理默认值的基础层
   - 在 `src/config/defaults.ts` 中定义
   - 为所有属性提供后备值

2. **数据源默认值**
   - 从数据源 `dataMapping` 合并
   - 覆盖插件默认值
   - 提供数据特定配置

3. **内置主题** (`theme.commonStyles[pluginType]`)
   - 主题特定样式
   - 覆盖默认值和数据源默认值
   - 通过 `mergeThemeStyles()` 应用

4. **Dashboard JSON Schema**
   - 用户提供的配置
   - 最高优先级 - 覆盖所有内容
   - 完全控制最终外观

## 实现

### BasePresentationPlugin.mergeConfig()

基类自动处理所有合并：

```typescript
protected mergeConfig(config?: any): any {
  // 步骤 1: 从插件默认值开始（最低优先级）
  const pluginDefaults = this.getPluginDefaults();
  let merged: any = { ...pluginDefaults };
  
  // 步骤 2: 与数据源默认值合并
  const dataSourceDefaults = ConfigManager.mergeWithDataSourceDefaults({});
  merged = this.deepMerge(merged, dataSourceDefaults);
  
  // 步骤 3: 与内置主题样式合并
  if (this.theme && this.metadata?.id) {
    merged = this.mergeThemeStyles(merged, this.metadata.id);
  }
  
  // 步骤 4: 最后，合并实例配置（dashboard JSON）- 最高优先级
  const instanceConfig = config || {};
  merged = this.deepMerge(merged, instanceConfig);
  
  return merged;
}
```

### 插件实现

插件覆盖 `getPluginDefaults()` 以提供其默认值：

```typescript
export default class MyPlugin extends BasePresentationPlugin {
  /**
   * 获取插件特定的默认值
   * 
   * 优先级顺序：
   * 1. Dashboard JSON schema（最高优先级）
   * 2. 内置主题（theme.commonStyles.myPlugin）
   * 3. 插件默认值（最低优先级，此方法）
   */
  protected getPluginDefaults(): any {
    return { ...myPluginDefaults };
  }
}
```

## 默认值位置

每个插件在其自己的目录中维护默认值：

```
my-plugin/
├── src/
│   ├── config/
│   │   └── defaults.ts      ← 插件默认值在这里
│   └── index.ts
└── ...
```

**优势：**
- 自包含：所有插件代码在一个地方
- 易于扩展：所有内容都在插件目录中
- 更适合第三方开发者：无跨目录依赖
- 一致的模式：所有插件遵循相同的结构

## 示例：Panel 插件

### 默认值文件

```typescript
// src/plugins/presentation/panel-plugin/src/config/defaults.ts
export const panelDefaults: Partial<PanelConfig> = {
  title: 'Panel',
  showHeader: true,
  layout: {
    type: 'flex' as const,
    direction: 'column' as const,
    gap: 16,
  },
  cardStyle: {
    borderRadius: '4px',
    border: 'none',
    padding: '0',
  },
  headerStyle: {
    padding: '12px 16px',
    fontWeight: '600',
    fontSize: '14px',
  },
  contentStyle: {
    padding: '20px',
  }
};
```

### 插件实现

```typescript
// src/plugins/presentation/panel-plugin/src/index.ts
import { panelDefaults } from './config/defaults';

export default class PanelPlugin extends BasePresentationPlugin {
  protected getPluginDefaults(): any {
    return { ...panelDefaults };
  }
  
  // BasePresentationPlugin.mergeConfig() 自动处理所有合并
}
```

### 主题配置

```json
{
  "commonStyles": {
    "panel": {
      "cardStyle": {
        "backgroundColor": "rgba(255, 255, 255, 0.05)",
        "borderRadius": "8px"
      },
      "headerStyle": {
        "color": "#e2e8f0"
      }
    }
  }
}
```

### Dashboard JSON 覆盖

```json
{
  "id": "my-panel",
  "pluginId": "panel-plugin",
  "config": {
    "title": "自定义面板",
    "cardStyle": {
      "backgroundColor": "#1a1a1a",
      "borderRadius": "12px"
    },
    "headerStyle": {
      "color": "#ffffff",
      "fontSize": "16px"
    }
  }
}
```ts

**结果：**
- `title`: "自定义面板"（来自 dashboard JSON）
- `cardStyle.backgroundColor`: "#1a1a1a"（来自 dashboard JSON，覆盖主题）
- `cardStyle.borderRadius`: "12px"（来自 dashboard JSON，覆盖主题和默认值）
- `headerStyle.color`: "#ffffff"（来自 dashboard JSON，覆盖主题）
- `headerStyle.fontSize`: "16px"（来自 dashboard JSON，覆盖主题）
- `headerStyle.padding`: "12px 16px"（来自默认值，未被覆盖）
- `layout.type`: "flex"（来自默认值，未被覆盖）

## 深度合并

系统对嵌套对象使用深度合并：

```typescript
// 默认值
{
  cardStyle: {
    backgroundColor: 'transparent',
    borderRadius: '4px',
    padding: '0'
  }
}

// 主题
{
  cardStyle: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: '8px'
  }
}

// Dashboard JSON
{
  cardStyle: {
    borderRadius: '12px'
  }
}

// 最终结果
{
  cardStyle: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',  // 来自主题
    borderRadius: '12px',                          // 来自 dashboard JSON
    padding: '0'                                    // 来自默认值
  }
}
```

## 样式键

特殊的样式对象会被深度合并：

- `headerStyle`
- `rowStyle`
- `cardStyle`
- `titleStyle`
- `subtitleStyle`
- `valueStyle`
- `iconStyle`
- `descriptionStyle`
- `containerStyle`
- `buttonStyle`

这些会被深度合并，允许部分覆盖：

```json
{
  "config": {
    "cardStyle": {
      "borderRadius": "12px"
    }
  }
}
```

这只会覆盖 `borderRadius`，保留主题/默认值中的其他 `cardStyle` 属性。

## 排除的键

某些键永远不会从主题/默认值合并，只来自 dashboard JSON：

- `columns`
- `data`
- `pagination`
- `selection`
- `id`
- `type`
- `title`
- `icon`
- `subtitle`

这确保 dashboard JSON 始终对插件特定属性具有完全控制权。

## 优势

1. **完全自定义**
   - 每个属性都可以通过 JSON 配置
   - 样式没有限制
   - 完全控制插件外观

2. **合理的默认值**
   - 插件提供可用的默认值
   - 无需配置所有内容
   - 良好的开箱即用体验

3. **主题支持**
   - 主题可以覆盖默认值
   - 跨插件的一致样式
   - 易于主题自定义

4. **清晰的优先级**
   - 可预测的合并行为
   - 易于理解什么覆盖什么
   - 没有意外

5. **自包含插件**
   - 默认值与插件代码一起存在
   - 易于扩展和修改
   - 更适合第三方开发者

## 迁移指南

### 对于插件开发者

1. **将默认值移动到插件目录：**
   ```bash
   # 创建 config 目录
   mkdir -p src/config
   
   # 移动默认值文件
   mv src/config/defaults.ts src/config/defaults.ts
   ```

2. **覆盖 `getPluginDefaults()`：**
   ```typescript
   import { myPluginDefaults } from './config/defaults';
   
   protected getPluginDefaults(): any {
     return { ...myPluginDefaults };
   }
   ```

3. **移除自定义合并逻辑：**
   - 基类处理所有合并
   - 不需要自定义 `mergeXxxConfig()` 方法
   - 简化插件代码

### 对于 Dashboard 作者

无需更改！系统向后兼容。所有现有的 dashboard JSON 配置继续工作。

## 相关文档

- [BasePresentationPlugin](./BASE_PRESENTATION_PLUGIN.md) - 基类实现
- [Config Manager](./CONFIG_MANAGER.md) - 配置合并工具
- [Dashboard JSON 自定义](../dashboard/DASHBOARD_JSON_CUSTOMIZATION.md) - JSON 配置指南
- [主题扩展](../themes/THEME_EXTENSION.md) - 主题自定义指南
- [插件开发](../plugin-development/PLUGIN_DEVELOPMENT_MANUAL_CN.md) - 插件开发指南

