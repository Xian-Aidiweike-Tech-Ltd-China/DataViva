# Data Source Auto-Registration Implementation Summary

## 实现概述

实现了数据源插件的自动注册机制，使得添加新的数据源插件时**无需修改** `DataSourceManager.ts`。

## 实现的功能

### 1. 扩展 PluginListConfig 类型

在 `src/types/plugin-list.ts` 中添加了 `dataSourceType` 可选字段：

```typescript
export interface PluginListConfig {
  // ... existing fields
  /**
   * For data-source plugins: the data source type this plugin handles
   * This allows automatic registration with DataSourceManager without modifying core files
   */
  dataSourceType?: string;
}
```

### 2. 添加自动注册方法

在 `DataSourceManager` 中添加了 `autoRegisterTypeMappings()` 方法：

```typescript
autoRegisterTypeMappings(pluginLists: Array<{ id: string; category?: string; dataSourceType?: string }>): void {
  // 自动扫描并注册所有声明了 dataSourceType 的数据源插件
}
```

### 3. 平台初始化集成

在 `CorePlatform.initialize()` 中添加了自动注册调用：

```typescript
private async initializeDataSourceMappings(): Promise<void> {
  const { pluginLists } = await import('@/plugins/index');
  const { dataSourceManager } = await import('@/core/data-sources/DataSourceManager');
  dataSourceManager.autoRegisterTypeMappings(pluginLists);
}
```

### 4. 更新现有插件

更新了现有的数据源插件，让它们声明自己的类型：

- `http-api-plugin`: 声明 `dataSourceType: 'http'`
- `static-data-plugin`: 声明 `dataSourceType: 'static'`

### 5. 更新模板

更新了数据源插件模板，包含 `dataSourceType` 声明示例。

## 使用方法

### 创建新数据源插件

只需在 `plugin-list.ts` 中声明 `dataSourceType`：

```typescript
export const pluginList: PluginListConfig = {
  id: 'csv-plugin',
  category: 'data-source',
  // ... other fields
  dataSourceType: 'csv'  // 声明数据源类型
};
```

### 无需修改核心文件

✅ 不需要修改 `DataSourceManager.ts`  
✅ 不需要手动调用 `registerTypeMapping`  
✅ 插件会在平台初始化时自动注册

## 测试覆盖

添加了 3 个新测试用例：

1. ✅ 从插件列表自动注册类型映射
2. ✅ 忽略没有 `dataSourceType` 的插件
3. ✅ 覆盖现有映射

所有测试通过：**43/43** ✅

## 向后兼容性

- ✅ 现有的手动注册方式仍然支持
- ✅ 默认映射仍然保留（用于向后兼容）
- ✅ 自动注册会覆盖默认映射（如果插件声明了类型）

## 相关文档

- [Data Source Auto-Registration Guide](./DATA_SOURCE_AUTO_REGISTRATION.md)
- [Plugin Development Guide](./PLUGIN_DEVELOPMENT.md)
- [Data Source Manager Test Results](../test-results/DATA_SOURCE_MANAGER_TEST_RESULTS.md)

