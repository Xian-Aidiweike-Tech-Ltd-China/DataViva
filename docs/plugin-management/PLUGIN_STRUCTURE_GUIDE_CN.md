# 插件结构指南

## 📁 标准插件结构

每个插件都遵循这个清晰、一致的结构：

```
my-plugin-plugin/
├── src/
│   ├── metadata.ts          # 📋 必需 - 插件元数据（单一数据源）
│   ├── index.ts              # ⭐ 主文件 - 您的插件逻辑在这里
│   ├── components/           # 🎨 Vue 组件（可选）
│   │   ├── MyComponent.vue
│   │   └── index.ts
│   ├── utils/               # 🛠️ 工具函数（可选）
│   │   └── index.ts
│   ├── types/               # 📝 TypeScript 类型（可选）
│   │   └── index.ts
│   └── schemas/             # 📋 配置模式（可选）
│       └── index.ts
├── plugin-list.ts           # 📌 必需 - 插件注册
├── package.json             # 📦 插件元数据
├── manifest.json            # 📄 插件清单（可选）
└── README.md                # 📚 文档（可选）
```

## 🎯 每个文件的作用

### 1. `src/index.ts` - 主插件文件 ⭐

**这是您 90% 工作的地方！**

```typescript
import { PLUGIN_METADATA } from './metadata';

export default class MyPlugin extends BasePresentationPlugin {
  // 1. 使用 metadata.ts 中的元数据（单一数据源）
  readonly metadata = PLUGIN_METADATA;
  
  // 2. 实现 render() - 显示您的可视化
  async render(container, data, config) { ... }
  
  // 3. 实现 update() - 数据更改时更新
  async update(data, config) { ... }
  
  // 4. 可选：resize(), setTheme(), destroy()
}
```

> **注意**：有关元数据架构的详细信息，请参阅[插件元数据系统](../plugin-development/PLUGIN_METADATA_CN.md)。

**您需要做什么：**
- ✅ 在 `render()` 中添加渲染逻辑
- ✅ 在 `update()` 中添加更新逻辑（通常只需重新渲染）
- ❌ 不用担心容器设置、配置合并、数据提取 - 这是自动的！

### 2. `src/metadata.ts` - 插件元数据 📋

**必需 - 插件信息的单一数据源！**

此文件包含所有插件元数据：
- 插件 ID、名称、版本
- 类型、类别、描述
- 功能和配置架构

**为什么使用单独文件？**
- 消除插件类和 plugin-list 之间的重复
- 无需实例化插件即可读取元数据
- 更好的性能和类型安全

详细信息请参阅[插件元数据系统](../plugin-development/PLUGIN_METADATA_CN.md)。

### 3. `plugin-list.ts` - 插件注册 📌

**使用 `metadata.ts` 中的元数据！**

此文件导入并展开 `metadata.ts` 中的元数据，仅添加插件列表特定字段：
- `importPath` - 插件类路径
- `icon` - 插件图标表情符号
- `tags` - 搜索/发现标签

**您很少需要手动编辑此文件。**

### 3. `package.json` - 插件元数据 📦

**由创建工具自动生成！**

包含：
- 插件名称和版本
- 描述和作者
- 依赖项（如果有）

**您很少需要编辑此文件。**

### 4. 可选文件夹

#### `components/` - Vue 组件 🎨
如果您想使用 Vue 作为 UI：
```typescript
// 在 render() 中：
import MyComponent from './components/MyComponent.vue';
const app = createApp(MyComponent, { config, data });
app.mount(container);
```

#### `utils/` - 辅助函数 🛠️
将可重用函数放在这里：
```typescript
// utils/index.ts
export function formatData(data) { ... }
export function validateConfig(config) { ... }
```

#### `types/` - TypeScript 类型 📝
定义插件的类型：
```typescript
// types/index.ts
export interface MyPluginConfig {
  title: string;
  data: any[];
}
```

#### `schemas/` - 配置模式 📋
定义插件的配置模式：
```typescript
// schemas/index.ts
export const MyPluginSchema = {
  type: 'object',
  properties: { ... }
};
```

## 🚀 开发工作流程

### 步骤 1：创建插件
```bash
yarn create-plugin-interactive
```

### 步骤 2：打开主文件
```
src/plugins/presentation/my-plugin-plugin/src/index.ts
```

### 步骤 3：添加您的逻辑
```typescript
async render(container, data, config) {
  // 自动设置（不要更改此部分）
  this.setupContainer(container);
  const mergedConfig = this.mergeConfig(config);
  const extractedData = this.extractData(data);
  
  // 🎯 您的代码在这里
  const div = document.createElement('div');
  div.textContent = 'Hello World!';
  container.appendChild(div);
  
  this.markRendered();
}
```

### 步骤 4：测试
```bash
yarn dev
```

## 📊 文件大小指南

**简单插件：**
- `src/index.ts` - ~100-200 行
- `plugin-list.ts` - ~20 行（自动生成）

**中等插件：**
- `src/index.ts` - ~200-500 行
- `components/` - 1-2 个 Vue 组件
- `plugin-list.ts` - ~20 行

**复杂插件：**
- `src/index.ts` - ~500+ 行
- `components/` - 多个 Vue 组件
- `utils/` - 辅助函数
- `types/` - 类型定义
- `schemas/` - 配置模式

## ✅ 最佳实践

### 1. 保持简单
- 从只有 `src/index.ts` 开始
- 仅在需要时添加文件夹
- 不要过度设计

### 2. 遵循模板
- 使用提供的模板结构
- 不要跳过自动设置代码
- 在标记的部分添加您的逻辑

### 3. 使用辅助方法
基类提供这些 - 使用它们！
- `this.setupContainer()` - 容器设置
- `this.mergeConfig()` - 配置合并
- `this.extractData()` - 数据提取
- `this.markRendered()` - 生命周期跟踪
- `this.handleError()` - 错误处理

### 4. 文件组织
```
✅ 好的：
src/
  index.ts          # 主要逻辑
  components/       # UI 组件
  utils/            # 辅助函数

❌ 不好：
src/
  index.ts
  helper.ts         # 应该在 utils/ 中
  component.vue     # 应该在 components/ 中
  types.ts          # 应该在 types/ 中
```

## 🎓 学习路径

1. **初学者**：仅从 `src/index.ts` 开始
2. **中级**：添加 `components/` 用于 Vue UI
3. **高级**：添加 `utils/`、`types/`、`schemas/`

## 📚 示例

### 最小插件（50 行）
```typescript
// src/index.ts
export default class SimplePlugin extends BasePresentationPlugin {
  readonly metadata = { id: 'simple', ... };
  
  async render(container, data, config) {
    this.setupContainer(container);
    container.textContent = 'Hello!';
    this.markRendered();
  }
}
```

### Vue 组件插件（100 行）
```typescript
// src/index.ts
import MyComponent from './components/MyComponent.vue';

export default class VuePlugin extends BasePresentationPlugin {
  private app: any;
  
  async render(container, data, config) {
    this.setupContainer(container);
    this.app = createApp(MyComponent, { data, config });
    this.app.mount(container);
    this.markRendered();
  }
  
  async destroy() {
    this.app?.unmount();
    await super.destroy();
  }
}
```

## ❓ 常见问题

**问：我需要所有这些文件夹吗？**
答：不需要！从只有 `src/index.ts` 开始。仅在需要时添加文件夹。

**问：`plugin-list.ts` 和 `src/index.ts` 有什么区别？**
答：`plugin-list.ts` 注册您的插件。`src/index.ts` 包含您的逻辑。

**问：我可以跳过自动设置代码吗？**
答：不可以！它处理重要的事情，如样式、配置合并和数据提取。

**问：我把 CSS 放在哪里？**
答：在 Vue 组件中（`<style>`），或在 `render()` 中使用 `element.style` 内联。

## 🎯 总结

- **主文件**：`src/index.ts` - 这是您工作的地方
- **注册**：`plugin-list.ts` - 自动生成，很少编辑
- **可选**：`components/`、`utils/`、`types/`、`schemas/` - 需要时添加
- **结构**：所有插件一致 - 易于导航
- **复杂性**：从简单开始，根据需要添加复杂性

---

**结构设计为：**
- ✅ **清晰** - 易于理解
- ✅ **一致** - 所有插件相同
- ✅ **灵活** - 添加您需要的
- ✅ **简单** - 从一个文件开始

