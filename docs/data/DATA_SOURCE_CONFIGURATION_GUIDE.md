# 数据源配置指南

## 概述

本文档详细说明如何配置数据源，特别是 `enableRefresh` 和 `refreshInterval` 的使用方法，以及如何解决数据更新问题。

**相关文件：**
- `src/core/data-sources/DataSourceManager.ts` - 配置转换逻辑
- `src/plugins/data-source/http-api-plugin/src/index.ts` - 插件实现
- `public/dashboard-schema.json` - Schema 定义

---

## 基本配置

### 最小配置

```json
{
  "dataSources": {
    "my-data-source": {
      "id": "my-data-source",
      "type": "http",
      "endpoint": "https://api.example.com/data"
    }
  }
}
```

### 完整配置

```json
{
  "dataSources": {
    "my-data-source": {
      "id": "my-data-source",
      "type": "http",
      "endpoint": "https://api.example.com/data",
      "enableRefresh": true,
      "refreshInterval": 10000,
      "scope": "global",
      "cache": {
        "enabled": true,
        "ttl": 300000
      },
      "authentication": {
        "type": "bearer",
        "token": "your-token"
      }
    }
  }
}
```

---

## 轮询配置详解

### enableRefresh

**类型：** `boolean`  
**默认值：** `false`  
**说明：** 是否启用自动数据刷新

```json
{
  "enableRefresh": true  // 启用自动刷新
}
```ts

**重要：**
- 必须设置为 `true` 才能启用轮询
- 仅设置 `refreshInterval` 而不设置 `enableRefresh: true` 不会启动轮询

### refreshInterval

**类型：** `number` (毫秒)  
**默认值：** `5000` (当 `enableRefresh: true` 时)  
**最小值：** `0`  
**说明：** 数据刷新间隔（毫秒）

```json
{
  "enableRefresh": true,
  "refreshInterval": 10000  // 每 10 秒刷新一次
}
```ts

**重要：**
- 只有当 `enableRefresh: true` 时才会使用
- 如果 `enableRefresh: true` 但未设置 `refreshInterval`，默认使用 5000ms
- 如果设置为 `0`，轮询会被禁用（即使 `enableRefresh: true`）

---

## 配置转换流程

### Dashboard 配置 → 插件配置

`DataSourceManager.convertToPluginConfig()` 负责转换：

**输入（Dashboard 配置）：**
```json
{
  "id": "api-data",
  "type": "http",
  "endpoint": "https://api.example.com/data",
  "enableRefresh": true,
  "refreshInterval": 10000
}
```

**输出（插件配置）：**
```typescript
{
  id: 'api-data',  // 保留数据源 ID（用于事件匹配）
  endpoints: {
    default: 'https://api.example.com/data'
  },
  polling: {
    enabled: true,
    interval: 10000
  },
  pollingInterval: 10000  // 兼容字段
}
```

> **兼容性提示：** 如果 Dashboard 已经提供 `endpoints` 对象（例如 `{ default, backup }`），`convertToPluginConfig()` 会直接复用它；如果只提供了单个 `endpoint` 字符串，`normalizeEndpointsConfig()` 会自动将其包装为 `{ endpoints: { default: ... } }`。

```typescript
// src/core/data-sources/DataSourceManager.ts:191:269
const endpointsConfig = this.normalizeEndpointsConfig(config);
if (endpointsConfig) {
  pluginConfig.endpoints = endpointsConfig;
}
```


### 转换逻辑

```typescript
// 1. 检查 enableRefresh
const enableRefresh = config.enableRefresh === true;

if (enableRefresh) {
  // 2. 获取 refreshInterval（默认 5000ms）
  const refreshInterval = config.refreshInterval !== undefined
    ? config.refreshInterval
    : 5000;
  
  // 3. 只有 refreshInterval > 0 时才启用轮询
  if (refreshInterval > 0) {
    pluginConfig.polling = {
      enabled: true,
      interval: refreshInterval
    };
    pluginConfig.pollingInterval = refreshInterval;
  } else {
    // refreshInterval = 0，禁用轮询
    pluginConfig.polling = {
      enabled: false,
      interval: 0
    };
  }
} else {
  // enableRefresh = false，禁用轮询
  pluginConfig.polling = {
    enabled: false,
    interval: 0
  };
}
```

---

## 常见配置场景

### 场景 1：启用自动刷新

**需求：** 每 10 秒自动刷新数据

```json
{
  "dataSources": {
    "realtime-data": {
      "id": "realtime-data",
      "type": "http",
      "endpoint": "https://api.example.com/realtime",
      "enableRefresh": true,
      "refreshInterval": 10000
    }
  }
}
```

**验证：**
- 查看控制台日志：`[http-api] 🚀 Starting polling for realtime-data...`
- 等待 10 秒后，应该看到：`[http-api] ⏰ Polling triggered...`

### 场景 2：禁用自动刷新

**需求：** 只在初始加载时获取数据，不自动刷新

```json
{
  "dataSources": {
    "static-data": {
      "id": "static-data",
      "type": "http",
      "endpoint": "https://api.example.com/static",
      "enableRefresh": false
      // 或者不设置 enableRefresh（默认为 false）
    }
  }
}
```

### 场景 3：使用默认刷新间隔

**需求：** 启用刷新，使用默认 5 秒间隔

```json
{
  "dataSources": {
    "default-refresh": {
      "id": "default-refresh",
      "type": "http",
      "endpoint": "https://api.example.com/data",
      "enableRefresh": true
      // refreshInterval 未设置，将使用默认值 5000ms
    }
  }
}
```

### 场景 4：多个数据源，不同刷新间隔

```json
{
  "dataSources": {
    "fast-update": {
      "id": "fast-update",
      "type": "http",
      "endpoint": "https://api.example.com/fast",
      "enableRefresh": true,
      "refreshInterval": 2000  // 2 秒
    },
    "slow-update": {
      "id": "slow-update",
      "type": "http",
      "endpoint": "https://api.example.com/slow",
      "enableRefresh": true,
      "refreshInterval": 60000  // 60 秒
    }
  }
}
```

---

## 配置验证

### 检查轮询是否启动

**控制台日志：**
```
[http-api] 🔍 Polling config check for [dataSourceId]: {...}
[http-api] ✅ Auto-enabled polling for [dataSourceId] (interval: 10000ms)
[http-api] 🚀 Starting polling for [dataSourceId] (endpoint: default, interval: 10000ms)
[http-api] ✅ Polling timer started for [dataSourceId]
```

**如果没有看到这些日志：**
1. 检查 `enableRefresh` 是否为 `true`
2. 检查 `refreshInterval` 是否 > 0
3. 检查数据源配置是否正确加载

### 检查轮询是否触发

**控制台日志：**
```
[http-api] ⏰ Polling triggered for [dataSourceId] (endpoint: default)
[http-api] ✅ Polling fetch successful for [dataSourceId] (endpoint: default)
```

**如果没有看到这些日志：**
1. 等待一个完整的 `refreshInterval` 周期
2. 检查网络请求是否成功
3. 查看是否有错误日志

---

## 常见问题

### Q1: 为什么设置了 refreshInterval 但数据不更新？

**A:** 必须同时设置 `enableRefresh: true`：

```json
{
  "enableRefresh": true,  // ← 必须设置
  "refreshInterval": 10000
}
```ts

### Q2: enableRefresh: true 但 refreshInterval 未设置会怎样？

**A:** 会使用默认值 5000ms（5 秒）：

```json
{
  "enableRefresh": true
  // refreshInterval 未设置 → 默认 5000ms
}
```ts

### Q3: refreshInterval: 0 会怎样？

**A:** 即使 `enableRefresh: true`，轮询也会被禁用：

```json
{
  "enableRefresh": true,
  "refreshInterval": 0  // ← 轮询被禁用
}
```ts

### Q4: 如何临时禁用轮询？

**方法 1：** 设置 `enableRefresh: false`
```json
{
  "enableRefresh": false
}
```ts

**方法 2：** 设置 `refreshInterval: 0`
```json
{
  "enableRefresh": true,
  "refreshInterval": 0
}
```ts

### Q5: 多个图表使用同一数据源，会重复请求吗？

**A:** 不会。`DataSourceManager` 会共享数据源实例，所有使用同一数据源的图表会收到相同的更新事件。

---

## 调试技巧

### 1. 启用详细日志

在浏览器控制台查看：
- `[http-api]` 开头的日志 - 轮询相关
- `[PluginRenderer]` 开头的日志 - 事件接收相关
- `[DataSourceManager]` 开头的日志 - 配置转换相关

### 2. 检查配置转换

在 `DataSourceManager.convertToPluginConfig()` 中添加日志：

```typescript
console.log('Dashboard config:', config);
console.log('Plugin config:', pluginConfig);
```

### 3. 检查事件匹配

在 `PluginRenderer.handleDataUpdate()` 中查看：

```typescript
console.log('Event pluginId:', event.pluginId);
console.log('DataSource config ID:', dataSourceConfig.value?.id);
console.log('Matches:', event.pluginId === dataSourceConfig.value?.id);
```

### 4. 网络请求监控

在浏览器开发者工具的 Network 标签中：
- 查看请求频率是否与 `refreshInterval` 一致
- 检查请求是否成功（状态码 200）
- 查看响应数据是否正确

---

## 最佳实践

1. **合理设置刷新间隔**
   - 实时数据：2-10 秒
   - 准实时数据：30-60 秒
   - 静态数据：禁用轮询

2. **使用缓存减少请求**
   ```json
   {
     "cache": {
       "enabled": true,
       "ttl": 300000  // 5 分钟
     }
   }
   ```

3. **确保数据源 ID 唯一**
   ```json
   {
     "dataSources": {
       "unique-id-1": { ... },
       "unique-id-2": { ... }
     }
   }
   ```

4. **监控轮询状态**
   - 定期检查控制台日志
   - 监控网络请求频率
   - 检查数据更新是否正常

5. **错误处理**
   - 设置合理的超时时间
   - 启用重试机制
   - 监听错误事件

---

## 相关文档

- [HTTP API Plugin 技术文档](./HTTP_API_PLUGIN.md)
- [数据更新调试指南](./DATA_REFRESH_DEBUGGING_GUIDE.md)
- [数据刷新事件验证](./DATA_REFRESH_EVENT_VERIFICATION.md)
- [数据事件分离](./DATA_EVENT_SEPARATION.md)
- [插件渲染器](../core-mechanisms/PLUGIN_RENDERER.md)



