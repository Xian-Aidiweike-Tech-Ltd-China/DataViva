# 插件脚本更新 - 元数据结构支持

本文档描述了为支持新的 `metadata.ts` 结构而对插件安装、更新和验证脚本所做的更新。

## 概述

所有插件相关脚本已更新，以支持新的元数据架构，其中插件元数据在 `src/metadata.ts` 中定义为单一数据源，消除了插件类和 `plugin-list.ts` 之间的重复。

## 更新的脚本

### 安装脚本

#### `tools/install-plugin.ts`

**更改：**
- `getPluginCategory()`: 现在首先检查 `metadata.ts`，然后回退到 `plugin-list.ts`
- `getPluginId()`: 现在首先检查 `metadata.ts`，然后回退到 `plugin-list.ts`
- `registerPlugin()`: 验证 `metadata.ts` 结构，如果缺失则发出警告

**行为：**
- ✅ 首先检查 `src/metadata.ts` 获取插件信息
- ✅ 如果未找到 `metadata.ts`，则回退到 `plugin-list.ts`（向后兼容）
- ✅ 验证 `plugin-list.ts` 使用来自 `metadata.ts` 的 `PLUGIN_METADATA`
- ✅ 如果插件不使用新结构，则发出警告

#### `tools/update-plugin.ts`

**更改：**
- `pluginExists()`: 检查 `metadata.ts` 和 `plugin-list.ts` 以查找插件 ID
- `getPluginInfo()`: 首先从 `metadata.ts` 读取，然后回退到 `plugin-list.ts`
- 支持所有插件类别（presentation、data-source、utility、theme、extension）

**行为：**
- ✅ 定位插件时首先检查 `metadata.ts`
- ✅ 可用时从 `metadata.ts` 读取插件信息
- ✅ 为向后兼容回退到 `plugin-list.ts`
- ✅ 更新前验证插件 ID 匹配

### 验证脚本

#### `tools/plugin-validator.ts`

**更改：**
- `extractPluginInfo()`: 检测 `PLUGIN_METADATA` 导入并从 `metadata.ts` 读取
- `validateMetadata()`: 验证 `metadata.ts` 结构，如果使用旧的内联模式则发出警告
- `extractMetadataFromFile()`: 从 `metadata.ts` 文件提取元数据的新方法

**行为：**
- ✅ 检测插件是否使用来自 `metadata.ts` 的 `PLUGIN_METADATA`
- ✅ 验证 `metadata.ts` 文件结构
- ✅ 如果插件使用旧的内联元数据模式，则发出警告
- ✅ 提供迁移到新结构的指导

## 向后兼容性

所有脚本保持与旧的内联元数据结构的**完全向后兼容**：

- ✅ 脚本首先检查 `metadata.ts`，然后回退到 `plugin-list.ts`
- ✅ 使用内联元数据的旧插件继续工作
- ✅ 对现有插件无破坏性更改
- ✅ 提供渐进式迁移路径

## 迁移路径

对于使用内联元数据的现有插件：

1. **创建 `src/metadata.ts`**:
   ```typescript
   export const PLUGIN_METADATA: PluginMetadata = {
     // 将元数据从插件类移到这里
   };
   ```ts

2. **更新插件类**:
   ```typescript
   import { PLUGIN_METADATA } from './metadata';
   
   export default class MyPlugin extends BasePlugin {
     readonly metadata = PLUGIN_METADATA;
   }
   ```ts

3. **更新 `plugin-list.ts`**:
   ```typescript
   import { PLUGIN_METADATA } from './src/metadata';
   
   export const pluginList: PluginListConfig = {
     ...PLUGIN_METADATA,
     category: PLUGIN_METADATA.category || 'presentation',
     importPath: './src/index',
     icon: '📊',
     tags: ['tag1', 'tag2']
   };
   ```

## 优势

- ✅ **无重复**: 元数据在 `metadata.ts` 中只定义一次
- ✅ **无实例化**: 元数据静态导入（发现期间无需实例化插件）
- ✅ **更好的类型安全**: TypeScript 确保一致性
- ✅ **更易于维护**: 元数据的单一数据源
- ✅ **验证**: 脚本验证并警告结构问题

## 另请参阅

- [插件元数据系统](./PLUGIN_METADATA_CN.md) - 元数据架构完整指南
- [插件开发手册](./PLUGIN_DEVELOPMENT_MANUAL_CN.md) - 插件开发指南
- [插件管理工具](../tools/PLUGIN_MANAGEMENT_CN.md) - 安装和更新工具

