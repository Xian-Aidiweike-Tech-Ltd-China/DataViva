# 数据更新问题排查指南

## 问题描述

**症状：** 部分图表按时更新，但其他图表不更新。

**示例：** "当日航班统计图按时更新，其他的图不更新"

---

## 排查步骤

### 第一步：检查数据源配置

#### 1.1 确认所有数据源都启用了刷新

**检查 Dashboard JSON：**
```json
{
  "dataSources": {
    "flight-stats": {  // ← 这个更新正常
      "id": "flight-stats",
      "type": "http",
      "endpoint": "...",
      "enableRefresh": true,
      "refreshInterval": 10000
    },
    "other-data": {  // ← 这个不更新
      "id": "other-data",
      "type": "http",
      "endpoint": "...",
      "enableRefresh": false,  // ← 问题：未启用刷新
      "refreshInterval": 10000
    }
  }
}
```

**解决方案：**
```json
{
  "other-data": {
    "id": "other-data",
    "type": "http",
    "endpoint": "...",
    "enableRefresh": true,  // ← 启用刷新
    "refreshInterval": 10000
  }
}
```

#### 1.2 检查数据源 ID 是否唯一

**问题：** 如果多个数据源使用相同的 ID，事件匹配会混乱。

**检查：**
```json
{
  "dataSources": {
    "data-1": { "id": "data-1", ... },
    "data-2": { "id": "data-2", ... },  // ← 确保 ID 不同
    "data-3": { "id": "data-3", ... }
  }
}
```

---

### 第二步：检查轮询是否启动

#### 2.1 查看控制台日志

**正常情况应该看到：**
```
[http-api] 🚀 Starting polling for [dataSourceId] (endpoint: default, interval: 10000ms)
[http-api] ✅ Polling timer started for [dataSourceId]
```

**如果没有看到：**
1. 检查 `enableRefresh` 是否为 `true`
2. 检查 `refreshInterval` 是否 > 0
3. 检查数据源配置是否正确加载

#### 2.2 检查轮询触发

**等待一个完整的刷新间隔后，应该看到：**
```
[http-api] ⏰ Polling triggered for [dataSourceId] (endpoint: default)
[http-api] ✅ Polling fetch successful for [dataSourceId] (endpoint: default)
```

**如果没有看到：**
1. 检查网络请求是否成功
2. 查看是否有错误日志
3. 检查 API 端点是否可访问

---

### 第三步：检查事件发出和接收

#### 3.1 检查事件是否发出

**控制台应该显示：**
```
[http-api] Emitting data:updated event for [dataSourceId]
```

**如果没有：**
- 检查 `fetchDataAndNotify()` 是否被调用
- 检查 `config.id` 是否存在
- 查看是否有错误阻止事件发出

#### 3.2 检查事件是否被接收

**控制台应该显示：**
```
[PluginRenderer] 📥 Received data:updated event for plugin [pluginId]: {
  eventPluginId: "...",
  dataSourceConfigId: "...",
  matches: true/false,  // ← 关键：必须是 true
  hasData: true/false,
  pluginInstanceReady: true/false
}
```

**如果 `matches: false`：**
- 这是最常见的问题！
- `eventPluginId` 必须等于 `dataSourceConfigId`
- 检查数据源 ID 配置是否正确

---

### 第四步：检查事件匹配逻辑

#### 4.1 理解匹配逻辑

在 `PluginRenderer.vue` 中：
```typescript
const handleDataUpdate = (event: any) => {
  if (event.pluginId === dataSourceConfig.value?.id) {
    // 只有匹配时才更新
    updatePluginData(event.data);
  }
};
```

**关键点：**
- `event.pluginId` 来自数据源配置的 `id`
- `dataSourceConfig.value?.id` 来自插件配置的 `dataSource.id`
- 两者必须完全相等（字符串匹配）

#### 4.2 调试匹配问题

**添加调试日志：**
```typescript
console.log('Event pluginId:', event.pluginId);
console.log('DataSource config ID:', dataSourceConfig.value?.id);
console.log('Matches:', event.pluginId === dataSourceConfig.value?.id);
```

**常见不匹配原因：**
1. 数据源 ID 配置错误
2. 插件配置中的 `dataSource` 引用错误
3. 配置转换时 ID 丢失

---

### 第五步：检查插件配置

#### 5.1 检查插件的数据源引用

**Dashboard JSON：**
```json
{
  "pages": [{
    "components": [{
      "id": "chart-1",
      "pluginId": "echarts",
      "dataSource": "flight-stats",  // ← 必须与数据源 ID 匹配
      "config": { ... }
    }, {
      "id": "chart-2",
      "pluginId": "echarts",
      "dataSource": "other-data",  // ← 检查这个是否正确
      "config": { ... }
    }]
  }]
}
```

#### 5.2 检查数据源配置中的 ID

**确保数据源 ID 与插件引用一致：**
```json
{
  "dataSources": {
    "flight-stats": {  // ← 这个 ID
      "id": "flight-stats",  // ← 必须与上面一致
      ...
    },
    "other-data": {  // ← 这个 ID
      "id": "other-data",  // ← 必须与上面一致
      ...
    }
  }
}
```

---

### 第六步：检查子插件（Panel 内）

#### 6.1 检查 Panel 子插件的事件监听

如果图表在 Panel 内，检查子插件是否正确注册事件监听器：

**在 `PanelPlugin` 中：**
```typescript
eventBus.onTyped('data:updated', handleChildDataUpdate);
```

**检查点：**
1. 事件监听器是否在子插件渲染前注册
2. 子插件的数据源配置是否正确
3. 事件匹配逻辑是否正确

#### 6.2 检查子插件的数据源配置

**Panel 配置：**
```json
{
  "id": "panel-1",
  "pluginId": "panel",
  "config": {
    "children": [{
      "id": "child-chart",
      "pluginId": "echarts",
      "dataSource": "other-data",  // ← 检查这个
      "config": { ... }
    }]
  }
}
```ts

---

## 常见问题解决方案

### 问题 1：部分图表更新，部分不更新

**可能原因：**
1. 数据源配置不一致（部分启用了刷新，部分未启用）
2. 数据源 ID 不匹配
3. 事件监听器未正确注册

**解决方案：**
1. 统一检查所有数据源的 `enableRefresh` 和 `refreshInterval`
2. 确认所有数据源 ID 唯一且正确
3. 检查控制台日志，确认事件匹配情况

### 问题 2：轮询启动但事件不匹配

**症状：**
- 控制台显示轮询正常
- 但 `matches: false`

**解决方案：**
1. 检查数据源 ID 配置
2. 检查插件配置中的 `dataSource` 引用
3. 添加调试日志确认 ID 值

### 问题 3：事件匹配但插件不更新

**症状：**
- `matches: true`
- 但图表不更新

**可能原因：**
1. 插件实例未准备好
2. 数据格式不正确
3. 插件更新方法有错误

**解决方案：**
1. 检查 `pluginInstanceReady` 状态
2. 检查数据格式是否符合插件要求
3. 查看插件更新方法的错误日志

### 问题 4：Panel 内的子插件不更新

**症状：**
- 父 Panel 更新正常
- 但子插件不更新

**可能原因：**
1. 子插件的事件监听器未注册
2. 子插件的数据源配置错误
3. 事件匹配逻辑有问题

**解决方案：**
1. 检查 `PanelPlugin.renderChildPlugins()` 中的事件监听器注册
2. 确认子插件的数据源配置正确
3. 检查事件匹配逻辑

---

## 调试工具

### 1. 控制台日志检查清单

- [ ] 轮询启动消息
- [ ] 轮询触发消息
- [ ] 事件发出消息
- [ ] 事件接收消息
- [ ] 事件匹配结果（`matches: true/false`）
- [ ] 插件更新消息

### 2. 网络请求监控

在浏览器开发者工具的 Network 标签中：
- 检查请求频率是否与 `refreshInterval` 一致
- 检查请求是否成功（状态码 200）
- 检查响应数据是否正确

### 3. 事件总线监控

```typescript
// 临时添加事件监听器查看所有事件
eventBus.onTyped('data:updated', (event) => {
  console.log('All data:updated events:', event);
});
```

### 4. 配置验证

```typescript
// 在 DataSourceManager 中添加日志
console.log('Dashboard config:', config);
console.log('Converted plugin config:', pluginConfig);
```

---

## 完整排查流程

1. **检查数据源配置**
   - 确认所有数据源都启用了 `enableRefresh: true`
   - 确认 `refreshInterval` 设置正确
   - 确认数据源 ID 唯一

2. **检查轮询启动**
   - 查看控制台日志确认轮询启动
   - 等待一个刷新间隔，确认轮询触发

3. **检查事件发出**
   - 确认事件被发出
   - 检查事件中的 `pluginId` 是否正确

4. **检查事件接收**
   - 确认事件被接收
   - 检查 `matches` 是否为 `true`

5. **检查插件更新**
   - 确认插件更新方法被调用
   - 检查数据格式是否正确
   - 查看是否有错误日志

6. **检查子插件（如果适用）**
   - 确认子插件的事件监听器注册
   - 检查子插件的数据源配置
   - 验证事件匹配逻辑

---

## 相关文档

- [HTTP API Plugin 技术文档](./HTTP_API_PLUGIN.md)
- [数据源配置指南](./DATA_SOURCE_CONFIGURATION_GUIDE.md)
- [数据更新调试指南](./DATA_REFRESH_DEBUGGING_GUIDE.md)
- [数据刷新事件验证](./DATA_REFRESH_EVENT_VERIFICATION.md)
- [插件渲染器](../core-mechanisms/PLUGIN_RENDERER.md)
- [Panel 插件](../core-mechanisms/PANEL_PLUGIN.md)



