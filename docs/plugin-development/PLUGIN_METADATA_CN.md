# 插件元数据系统

## 概述

插件元数据系统为插件信息提供**单一数据源**，消除重复并确保整个平台的一致性。

## 架构

### 三层元数据系统

```ts
┌─────────────────────────────────────┐
│   metadata.ts                       │  ← 单一数据源
│   (静态元数据定义)                  │
└──────────────┬──────────────────────┘
               │
               ├──────────────────────┐
               │                      │
               ▼                      ▼
┌──────────────────────┐  ┌──────────────────────┐
│   src/index.ts       │  │   plugin-list.ts     │
│   (插件类)            │  │   (插件发现)         │
│                      │  │                      │
│   readonly metadata  │  │   ...PLUGIN_METADATA │
│   = PLUGIN_METADATA  │  │   (展开运算符)        │
└──────────────────────┘  └──────────────────────┘
```

## 文件结构

### 标准插件结构

```
my-plugin/
├── src/
│   ├── metadata.ts      ← 新增：单一数据源
│   └── index.ts          ← 使用：import { PLUGIN_METADATA } from './metadata'
└── plugin-list.ts        ← 使用：import { PLUGIN_METADATA } from './src/metadata'
```

## 实现

### 步骤 1：创建 `src/metadata.ts`

创建专用的元数据文件：

```typescript
/**
 * 我的插件元数据
 * 
 * 此文件包含插件元数据 - 单一数据源。
 * 它被插件类和 plugin-list.ts 导入以避免重复。
 */

import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
import { MY_PLUGIN_SCHEMA } from './schemas';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'my-plugin',
  name: '我的插件',
  version: '0.1.0',
  type: 'chart' as PluginType,
  description: '我的自定义可视化插件',
  author: '您的名字',
  capabilities: ['render', 'update', 'resize', 'interactive'],
  category: 'presentation',
  configSchema: MY_PLUGIN_SCHEMA
};
```

### 步骤 2：在插件类中使用 (`src/index.ts`)

```typescript
import { BasePresentationPlugin } from '../../BasePresentationPlugin';
import { PLUGIN_METADATA } from './metadata';

export default class MyPlugin extends BasePresentationPlugin {
  /** 插件元数据 */
  readonly metadata = PLUGIN_METADATA;

  // ... 其余插件实现
}
```

### 步骤 3：在插件列表中使用 (`plugin-list.ts`)

```typescript
/**
 * 我的插件列表配置
 * 
 * 此文件使用 metadata.ts 作为单一数据源。
 * 仅定义插件列表特定字段（importPath, icon, tags）。
 * 
 * 无需实例化插件 - 元数据是静态导入的！
 */

import MyPlugin from './src/index';
import { PLUGIN_METADATA } from './src/metadata';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  // 展开所有元数据字段（id, name, version, type, description, author, capabilities, category, configSchema）
  ...PLUGIN_METADATA,
  // 确保 category 已定义（PluginListConfig 要求）
  category: PLUGIN_METADATA.category || 'presentation',
  // 仅插件列表特定字段
  importPath: './src/index',
  icon: '📊',
  tags: ['chart', 'visualization', 'custom']
};

export const pluginClass = MyPlugin;

export default { pluginList, pluginClass };
```

## 优势

### ✅ 无重复

**之前**（重复）：
```typescript
// src/index.ts
readonly metadata: PluginMetadata = {
  id: 'my-plugin',
  name: '我的插件',
  // ... 还有 10 个字段
};

// plugin-list.ts
export const pluginList: PluginListConfig = {
  id: 'my-plugin',        // ❌ 重复
  name: '我的插件',      // ❌ 重复
  // ... 相同的字段再次出现
};
```

**之后**（单一数据源）：
```typescript
// src/metadata.ts
export const PLUGIN_METADATA: PluginMetadata = { /* ... */ };

// src/index.ts
readonly metadata = PLUGIN_METADATA;  // ✅ 导入

// plugin-list.ts
...PLUGIN_METADATA,  // ✅ 从同一源展开
```

### ✅ 无需实例化

**之前**（低效）：
```typescript
// plugin-list.ts
const tempInstance = new MyPlugin();  // ❌ 仅为了元数据而创建实例
const metadata = tempInstance.metadata;
```

**之后**（静态导入）：
```typescript
// plugin-list.ts
import { PLUGIN_METADATA } from './src/metadata';  // ✅ 静态导入，无需实例化
```

### ✅ 类型安全

TypeScript 确保一致性：
- `PLUGIN_METADATA` 必须匹配 `PluginMetadata` 接口
- 插件类和插件列表都使用相同的类型
- 编译时错误会捕获不匹配

### ✅ 更好的性能

- **更快的插件发现**：无需在发现期间实例化插件
- **无副作用**：静态导入不会触发构造函数代码
- **可树摇**：未使用的元数据可以被打包器消除

## 元数据字段

### 必需字段

```typescript
{
  id: string;              // 唯一插件标识符
  name: string;            // 人类可读的插件名称
  version: string;         // 语义版本（例如 '0.1.0'）
  type: PluginType;        // 插件类型（chart, table, map 等）
  description: string;     // 插件描述
  author: string;          // 插件作者
  capabilities: string[];  // 插件功能列表
  category: PluginCategory; // 'presentation' | 'data-source'
}
```

### 可选字段

```typescript
{
  dependencies?: string[];     // 插件依赖
  configSchema?: any;          // 配置架构
}
```

## 迁移指南

### 迁移现有插件

1. **创建 `src/metadata.ts`**：
   ```typescript
   export const PLUGIN_METADATA: PluginMetadata = {
     // 从插件类复制元数据
   };
   ```

2. **更新 `src/index.ts`**：
   ```typescript
   import { PLUGIN_METADATA } from './metadata';
   
   export default class MyPlugin extends BasePresentationPlugin {
     readonly metadata = PLUGIN_METADATA;
   }
   ```

3. **更新 `plugin-list.ts`**：
   ```typescript
   import { PLUGIN_METADATA } from './src/metadata';
   
   export const pluginList: PluginListConfig = {
     ...PLUGIN_METADATA,
     category: PLUGIN_METADATA.category || 'presentation',
     importPath: './src/index',
     icon: '📊',
     tags: ['...']
   };
   ```

## 最佳实践

### ✅ 应该做

- 在 `metadata.ts` 中定义一次元数据
- 在插件类和插件列表中静态导入
- 使用 TypeScript 类型进行验证
- 保持元数据字段一致
- 使用 JSDoc 记录元数据字段

### ❌ 不应该做

- 不要在多个文件中重复元数据
- 不要仅为了读取元数据而实例化插件
- 不要在运行时修改元数据
- 不要将元数据与插件逻辑混合

## 示例

参考现有插件：
- `src/plugins/presentation/echarts-plugin/src/metadata.ts`
- `src/plugins/data-source/http-api-plugin/src/metadata.ts`
- `src/plugins/presentation/table-plugin/src/metadata.ts`

## 相关文档

- [插件开发手册](./PLUGIN_DEVELOPMENT_MANUAL_CN.md) - 完整的插件开发指南
- [插件结构指南](../plugin-management/PLUGIN_STRUCTURE_GUIDE_CN.md) - 插件文件结构
- [类型定义](../../src/types/plugin.ts) - `PluginMetadata` 接口定义

