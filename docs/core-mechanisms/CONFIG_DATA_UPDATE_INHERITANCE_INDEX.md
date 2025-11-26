# 配置合并、数据更新和遗传机制文档索引

## 概述
本文档索引列出了所有与配置合并、数据更新、配置更新、数据遗传和配置遗传相关的详细文档。

---

## 📋 文档列表

### 1. 配置合并相关

#### 1.1 ConfigManager
**文件：** `docs/core-mechanisms/CONFIG_MANAGER.md`  
**源代码：** `src/plugins/presentation/helpers/ConfigManager.ts`

**功能：**
- 合并数据源默认值
- 深度合并样式对象
- 带样式保留的配置合并
- 检查是否应保留配置

**关键方法：**
- `mergeWithDataSourceDefaults()` - 合并数据源默认值
- `mergeStyles()` - 深度合并样式
- `mergeConfigWithStylePreservation()` - 带样式保留的配置合并
- `shouldPreserveConfig()` - 检查是否应保留配置

---

#### 1.2 BasePresentationPlugin
**文件：** `docs/core-mechanisms/BASE_PRESENTATION_PLUGIN.md`  
**源代码：** `src/plugins/presentation/BasePresentationPlugin.ts`

**功能：**
- 合并插件默认值、数据源默认值和主题样式
- 主题样式合并
- 配置更新（带变化检测）

**关键方法：**
- `getPluginDefaults()` - 获取插件默认值（插件可覆盖）
- `mergeConfig()` - 合并插件默认值、数据源默认值、主题样式和 dashboard JSON
- `mergeThemeStyles()` - 合并主题样式
- `updateConfig()` - 配置更新（带变化检测）

**优先级顺序：**
1. Dashboard JSON Schema（最高优先级）
2. Built-in Theme（`theme.commonStyles[pluginType]`）
3. Data Source Defaults
4. Plugin Defaults（最低优先级）

**相关文档：**
- [Styling System](./STYLING_SYSTEM.md) - 三层样式系统详细文档

---

#### 1.3 BaseDataSourcePlugin
**文件：** `docs/core-mechanisms/BASE_DATA_SOURCE_PLUGIN.md`  
**源代码：** `src/plugins/data-source/BaseDataSourcePlugin.ts`

**功能：**
- 合并 Schema 默认值和实例配置
- 配置结构规范化
- 嵌套对象深度合并

**关键方法：**
- `mergeConfig()` - 合并 Schema 默认值
- `normalizeConfig()` - 规范化配置结构
- `mergeConfigWithPreservation()` - 带保留的配置合并

---

#### 1.4 PanelPlugin (配置合并部分)
**文件：** `docs/core-mechanisms/PANEL_PLUGIN.md`  
**源代码：** `src/plugins/presentation/panel-plugin/src/index.ts`

**功能：**
- Panel 特定配置合并

**关键方法：**
- `mergePanelConfig()` - Panel 特定配置合并

---

### 2. 数据更新和配置更新相关

#### 2.1 BasePresentationPlugin
**文件：** `docs/core-mechanisms/BASE_PRESENTATION_PLUGIN.md`  
**源代码：** `src/plugins/presentation/BasePresentationPlugin.ts`

**功能：**
- 数据更新（轻量级路径）
- 配置更新（重量级路径，带变化检测）
- 统一更新方法

**关键方法：**
- `updateData()` - 数据更新（轻量级）
- `updateConfig()` - 配置更新（带变化检测）
- `update()` - 统一更新方法

---

#### 2.2 StandardRenderStrategy
**文件：** `docs/core-mechanisms/STANDARD_RENDER_STRATEGY.md`  
**源代码：** `src/core/render-engine/strategies/StandardRenderStrategy.ts`

**功能：**
- 分离数据更新和配置更新
- 配置变化检测
- 优化更新路径

**关键方法：**
- `update()` - 分离数据更新和配置更新，带变化检测

---

#### 2.3 PluginRenderer
**文件：** `docs/core-mechanisms/PLUGIN_RENDERER.md`  
**源代码：** `src/components/PluginRenderer.vue`

**功能：**
- 数据更新处理
- 配置变化监听
- 数据源事件处理

**关键方法：**
- `updatePluginData()` - 数据更新处理
- `watch(() => props.config)` - 配置变化监听
- `handleDataUpdate()` - 数据源事件处理

---

#### 2.4 PanelPlugin (更新部分)
**文件：** `docs/core-mechanisms/PANEL_PLUGIN.md`  
**源代码：** `src/plugins/presentation/panel-plugin/src/index.ts`

**功能：**
- Panel 数据更新（同时更新子插件）
- Panel 配置更新（使用 mergePanelConfig）

**关键方法：**
- `updateData()` - 更新数据并更新子插件
- `updateConfig()` - 更新配置（使用 mergePanelConfig）
- `update()` - 统一更新方法

---

### 3. 数据遗传相关

#### 3.1 PanelPlugin (数据遗传部分)
**文件：** `docs/core-mechanisms/PANEL_PLUGIN.md`  
**源代码：** `src/plugins/presentation/panel-plugin/src/index.ts`

**功能：**
- 渲染子插件时传递数据
- 数据更新时传递给子插件
- 数据源事件处理

**关键位置：**
- `renderChildPlugins()` (第857-1176行) - 渲染时数据传递
- `updateData()` (第671-681行) - 更新时数据传递
- 数据源事件监听器 (第1000-1041行) - 数据源更新处理

**数据遗传机制：**
1. 子插件可以配置自己的数据源
2. Panel 的数据会传递给所有子插件
3. 数据源更新时通过事件总线通知子插件
4. 数据转换支持嵌套字段路径和自定义映射

---

### 4. 配置遗传相关

#### 4.1 PanelPlugin (配置遗传部分)
**文件：** `docs/core-mechanisms/PANEL_PLUGIN.md`  
**源代码：** `src/plugins/presentation/panel-plugin/src/index.ts`

**功能：**
- 过滤父配置（排除面板特定属性）
- 通过 `parent` 选项传递父配置
- 事件单独传递

**关键位置：**
- `renderChildPlugins()` (第1084-1129行) - 配置过滤和传递

**配置遗传机制：**
1. 过滤面板特定属性（`title`, `showHeader`, `cardStyle` 等）
2. 只传递样式相关属性（`rowStyle`, `titleStyle` 等）
3. 通过 `parent` 选项单独传递，不合并
4. 子插件显式决定是否继承

---

#### 4.2 StandardRenderStrategy
**文件：** `docs/core-mechanisms/STANDARD_RENDER_STRATEGY.md`  
**源代码：** `src/core/render-engine/strategies/StandardRenderStrategy.ts`

**功能：**
- 设置父配置引用

**关键位置：**
- `render()` (第114-121行) - 设置父配置

---

#### 4.3 BasePresentationPlugin
**文件：** `docs/core-mechanisms/BASE_PRESENTATION_PLUGIN.md`  
**源代码：** `src/plugins/presentation/BasePresentationPlugin.ts`

**功能：**
- 父配置支持

**关键方法：**
- `setParent()` - 设置父配置引用
- `this.parent` - 父配置属性

---

### 5. 数据转换相关

#### 5.1 PluginDataTransformer
**文件：** `docs/core-mechanisms/PLUGIN_DATA_TRANSFORMER.md`  
**源代码：** `src/plugins/presentation/helpers/PluginDataTransformer.ts`

**功能：**
- 将 UnifiedDataSet 转换为插件特定格式
- 应用 dataFormat 配置
- 应用 dataMapping 配置
- 数组转对象

**关键方法：**
- `transformDataForPlugin()` - 主转换函数
- `applyDataFormat()` - 应用字段映射
- `applyDataMapping()` - 应用自定义映射和转换
- `convertArrayToObject()` - 数组转对象

---

## 📊 功能分类总结

### 配置合并
| 文件 | 功能 | 优先级 |
|------|------|--------|
| ConfigManager | 数据源默认值合并、样式合并 | - |
| BasePresentationPlugin | 数据源默认值 + 主题样式合并 | 数据源 < 主题 < 实例 |
| BaseDataSourcePlugin | Schema 默认值合并 | Schema < 实例 |
| PanelPlugin | Panel 特定合并 | 默认值 < 主题 < Dashboard JSON |

### 数据更新
| 文件 | 功能 | 特点 |
|------|------|------|
| BasePresentationPlugin | 轻量级数据更新 | 无配置合并开销 |
| StandardRenderStrategy | 分离数据更新 | 优化路径 |
| PluginRenderer | 数据更新处理 | 传递 undefined 配置 |
| PanelPlugin | 数据更新 + 子插件更新 | 同时更新所有子插件 |

### 配置更新
| 文件 | 功能 | 特点 |
|------|------|------|
| BasePresentationPlugin | 重量级配置更新 | 带变化检测 |
| StandardRenderStrategy | 分离配置更新 | 变化检测优化 |
| PluginRenderer | 配置变化监听 | Vue watch |
| PanelPlugin | Panel 配置更新 | 使用 mergePanelConfig |

### 数据遗传
| 文件 | 功能 | 机制 |
|------|------|------|
| PanelPlugin | 数据传递给子插件 | 渲染时传递、更新时传递、事件驱动 |

### 配置遗传
| 文件 | 功能 | 机制 |
|------|------|------|
| PanelPlugin | 父配置传递给子插件 | 过滤面板特定属性，单独传递 |
| StandardRenderStrategy | 设置父配置引用 | setParent() 或 _parent |
| BasePresentationPlugin | 父配置支持 | this.parent |

---

## 🔍 快速查找

### 我想了解...
- **配置如何合并？** → 查看 `core-mechanisms/CONFIG_MANAGER.md` 和 `core-mechanisms/BASE_PRESENTATION_PLUGIN.md`
- **样式系统如何工作？** → 查看 `core-mechanisms/STYLING_SYSTEM.md`（三层样式系统）
- **数据如何更新？** → 查看 `core-mechanisms/BASE_PRESENTATION_PLUGIN.md` 和 `core-mechanisms/PLUGIN_RENDERER.md`
- **配置如何更新？** → 查看 `core-mechanisms/BASE_PRESENTATION_PLUGIN.md` 和 `core-mechanisms/STANDARD_RENDER_STRATEGY.md`
- **数据如何遗传给子插件？** → 查看 `core-mechanisms/PANEL_PLUGIN.md` (数据遗传部分)
- **配置如何遗传给子插件？** → 查看 `core-mechanisms/PANEL_PLUGIN.md` (配置遗传部分)
- **数据如何转换？** → 查看 `core-mechanisms/PLUGIN_DATA_TRANSFORMER.md`
- **Panel 插件如何工作？** → 查看 `core-mechanisms/PANEL_PLUGIN.md`

---

## 📝 文档统计

| 文档 | 大小 | 行数（估计） |
|------|------|-------------|
| CONFIG_MANAGER.md | 9.2K | ~400 |
| BASE_PRESENTATION_PLUGIN.md | 12K | ~500 |
| BASE_DATA_SOURCE_PLUGIN.md | 11K | ~450 |
| STANDARD_RENDER_STRATEGY.md | 8.3K | ~350 |
| PLUGIN_RENDERER.md | 11K | ~450 |
| PLUGIN_DATA_TRANSFORMER.md | 13K | ~550 |
| PANEL_PLUGIN.md | 17K | ~700 |

**总计：** 约 81.5K，约 3400 行文档

---

## 🎯 使用建议

1. **新手入门**：
   - 先阅读 `CONFIG_MANAGER.md` 了解配置合并基础
   - 再阅读 `BASE_PRESENTATION_PLUGIN.md` 了解插件基础

2. **开发插件**：
   - 阅读 `BASE_PRESENTATION_PLUGIN.md` 了解插件开发
   - 阅读 `PLUGIN_DATA_TRANSFORMER.md` 了解数据转换

3. **开发容器插件**：
   - 阅读 `PANEL_PLUGIN.md` 了解容器插件实现
   - 重点关注数据遗传和配置遗传部分

4. **性能优化**：
   - 阅读 `STANDARD_RENDER_STRATEGY.md` 了解更新优化
   - 阅读 `PLUGIN_RENDERER.md` 了解组件层优化

---

## 🔗 相关文档

- [插件开发手册](../PLUGIN_DEVELOPMENT.md)
- [数据流架构](./DATA_FLOW_ARCHITECTURE.md)
- [平台架构](./PLATFORM_ARCHITECTURE.md)

