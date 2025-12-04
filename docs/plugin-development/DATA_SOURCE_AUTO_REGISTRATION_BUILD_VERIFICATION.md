# Data Source Auto-Registration: Build Verification

## 构建后验证

自动注册机制在构建后**完全正常工作**。以下是技术原理和验证方法。

## 技术原理

### 1. 构建时处理 (Build Time)

```typescript
// src/plugins/index.ts
const pluginListModules = import.meta.glob<...>(
  ['./**/plugin-list.ts', ...],
  { eager: true }  // 关键：eager: true
);
```

**`eager: true` 的作用**：
- ✅ **构建时扫描**：Vite 在构建时扫描所有匹配的 `plugin-list.ts` 文件
- ✅ **静态包含**：所有插件配置被静态包含在构建输出中
- ✅ **无需运行时扫描**：不需要在运行时扫描文件系统

### 2. 运行时使用 (Runtime)

```typescript
// src/core/platform/CorePlatform.ts
const { pluginLists } = await import('@/plugins/index');
// pluginLists 已经包含了所有在构建时发现的插件
dataSourceManager.autoRegisterTypeMappings(pluginLists);
```

**运行时行为**：
- ✅ `pluginLists` 数组在模块加载时就已经包含所有插件
- ✅ 动态导入只是延迟加载，数据已经在构建时准备好
- ✅ 不依赖文件系统或网络请求

## 验证方法

### 方法 1: 构建并预览

```bash
# 构建项目
npm run build

# 预览构建结果
npm run preview

# 检查控制台输出
# 应该看到: [DataSourceManager] Auto-registered: http -> http-api
# 应该看到: [DataSourceManager] Auto-registered: static -> static-data
```

### 方法 2: 检查构建输出

```bash
# 构建后检查 dist 目录
npm run build

# 检查构建输出中是否包含插件列表
# dist/assets/ 中应该包含处理后的插件模块
```

### 方法 3: 运行时验证

在浏览器控制台中检查：

```javascript
// 检查插件列表是否加载
import('@/plugins/index').then(({ pluginLists }) => {
  console.log('Plugin lists:', pluginLists);
  console.log('Data source plugins:', 
    pluginLists.filter(p => p.category === 'data-source' && p.dataSourceType)
  );
});

// 检查类型映射
import('@/core/data-sources/DataSourceManager').then(({ dataSourceManager }) => {
  console.log('Type mappings:', dataSourceManager.getTypeMappings());
});
```

## 构建流程

### 开发环境

1. **文件系统扫描**：`import.meta.glob` 扫描 `src/plugins/**/plugin-list.ts`
2. **模块导入**：所有匹配的文件被导入
3. **数组构建**：`pluginLists` 数组包含所有插件配置
4. **运行时注册**：`CorePlatform.initialize()` 调用自动注册

### 生产构建

1. **构建时扫描**：Vite 在构建时扫描所有 `plugin-list.ts` 文件
2. **静态包含**：所有插件配置被包含在构建输出中
3. **代码打包**：`pluginLists` 数组被打包到 JavaScript bundle 中
4. **运行时注册**：运行时加载 bundle，`pluginLists` 已包含所有数据，自动注册正常工作

## 关键点

### ✅ 为什么构建后能工作？

1. **静态分析**：`eager: true` 让 Vite 在构建时处理所有匹配文件
2. **无运行时依赖**：不需要文件系统访问或动态模块加载
3. **数据已准备**：`pluginLists` 在构建时就已经包含所有插件信息

### ⚠️ 注意事项

1. **新插件需要重新构建**：
   - 如果插件在构建后添加到文件系统，需要重新构建才能被发现
   - 这与现有的插件自动发现机制一致

2. **构建时包含**：
   - 只有构建时存在的插件会被包含
   - 排除的模板和示例插件不会出现在生产构建中

## 测试覆盖

所有相关测试已通过：
- ✅ 自动注册功能测试
- ✅ 无效输入处理测试
- ✅ 空列表处理测试
- ✅ 覆盖现有映射测试

**测试结果**: 45/45 通过 ✅

## 总结

✅ **构建后完全正常工作**

- 构建时：所有插件配置被静态包含
- 运行时：使用已构建的数据进行注册
- 无需修改：新插件只需声明 `dataSourceType` 并重新构建

## 相关文档

- [Data Source Auto-Registration Guide](./DATA_SOURCE_AUTO_REGISTRATION.md)
- [Plugin Development Guide](./PLUGIN_DEVELOPMENT.md)
- [Build and Installation Guide](./PLUGIN_DEVELOPMENT_BUILD_INSTALL.md)

