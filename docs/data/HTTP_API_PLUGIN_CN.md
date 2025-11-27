# HTTP API 插件 — 完整代码解析

> 规范文件：`src/plugins/data-source/http-api-plugin/src/index.ts`

`HttpApiPlugin` 是默认的 HTTP/HTTPS 数据源提供者。它合并 schema 默认值，管理每个端点的轮询，缓存响应，去重并发请求，并发出 `
data:updated` 事件，以便展示插件能够响应式刷新。本文档从上到下遍历源文件，并解释每个子系统的工作原理。

> **注意**：本文档中的所有代码块都是 TypeScript 代码。代码引用使用 `startLine:endLine:filepath` 格式，会根据 `
> .ts` 文件扩展名自动应用 TypeScript 语法高亮。

- - -

## 目录

1. [导入、元数据和状态](#1-导入元数据和状态)
2. [initialize — 配置端点和轮询](#2-initialize)
3. [fetchData — 缓存、去重和重试](#3-fetchdata)
4. [fetchDataAndNotify — 轮询事件流](#4-fetchdataandnotify)
5. [轮询生命周期（startPolling、](#5-轮询生命周期) [startEndpointPolling、stop*](#5-轮询生命周期) 
   [）](#5-轮询生命周期)
6. [setConfig — 动态重新配置](#6-setconfig)
7. [终止和清理](#7-终止和清理)
8. [请求辅助函数（buildUrl、](#8-请求辅助函数) [buildHeaders、makeRequest](#8-请求辅助函数) 
   [）](#8-请求辅助函数)
9. [缓存键和订阅者回调](#9-缓存和订阅者)
10. [Schema 推断和转换工具](#10-schema-推断和工具)
11. [验证和最佳实践](#11-验证和最佳实践)

- - -

## 1\. 导入、元数据和状态

```typescript
// src/plugins/data-source/http-api-plugin/src/index.ts:1:48
import { BaseDataSourcePlugin } from '../../BaseDataSourcePlugin';
import type { UnifiedDataResponse, DataSchema, FieldSchema } from '@/types/data-protocol';
import { PLUGIN_METADATA } from './metadata';

/**
 * HTTP API Data Source Plugin
 * 
 * Fetches data from HTTP REST APIs with support for:
 * - Multiple endpoints configuration
 * - Automatic polling with configurable intervals
 * - Response caching with TTL
 * - Event-based data updates
 * - Authentication headers
 * - Request timeout handling
 */
export default class HttpApiPlugin extends BaseDataSourcePlugin {
  /** Plugin metadata describing capabilities and configuration */
  readonly metadata = PLUGIN_METADATA;

  /** Map of endpoint keys to URLs */
  private endpoints: Map<string, string> = new Map();

  /** Cache map storing data and timestamps for TTL checking */
  private cache: Map<string, { data: any; timestamp: number }> = new Map();

  /** Set of callback functions to notify on data updates */
  private eventCallbacks: Set<(data: any) => void> = new Set();

  /** Map of polling interval timers per endpoint */
  private pollingIntervals: Map<string, NodeJS.Timeout> = new Map();

  /** Map of in-flight requests to prevent duplicate requests */
  private inFlightRequests: Map<string, Promise<UnifiedDataResponse>> = new Map();
```

插件使用集中式元数据结构：

```typescript
// src/plugins/data-source/http-api-plugin/src/metadata.ts:1:22
/**
 * HTTP API Plugin Metadata
 * 
 * This file contains the plugin metadata - the single source of truth.
 * It's imported by both the plugin class and plugin-list.ts to avoid duplication.
 */

import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
import { HTTP_API_PLUGIN_SCHEMA } from './schemas/HttpApiPluginSchema';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'http-api',
  name: 'HTTP API Plugin',
  version: '0.1.0',
  type: 'control' as PluginType,
  description: 'Fetches data from HTTP APIs for visualization components',
  author: 'DataViva Team',
  capabilities: ['fetch-data', 'transform-data', 'cache-data', 'real-time-updates', 'polling'],
  category: 'data-source',
  configSchema: HTTP_API_PLUGIN_SCHEMA
};
```

- 继承 `BaseDataSourcePlugin`，它已经处理了 schema 默认值合并和配置规范化。
- **元数据结构**：插件使用 `./metadata.ts` 中的 `PLUGIN_METADATA` 作为单一数据源，消除了插件类和 `
  plugin-list.ts` 之间的重复。这确保了 schema 定义、插件注册和运行时验证的一致性。
- **版本**：在所有元数据、清单和文档中固定为 `0.1.0`。
- 内部映射跟踪端点、缓存的负载、订阅者回调、活动的轮询定时器和去重的请求 Promise。

- - -

## 2\. `initialize`

```typescript
// src/plugins/data-source/http-api-plugin/src/index.ts:90:112
async initialize(_context?: any, config?: any): Promise<void> {
  const normalizedConfig = this.normalizeEndpointConfig(config);
  const mergedConfig = this.mergeConfig(normalizedConfig);
  super.setConfig(mergedConfig);
  const currentConfig = this.getConfig();
  if (currentConfig.endpoints) {
    for (const [key, url] of Object.entries(currentConfig.endpoints)) {
      this.endpoints.set(key, url as string);
    }
  }
  if (currentConfig.polling?.enabled) {
    await this.startPolling(true);
  }
}
```

- 先调用 `normalizeEndpointConfig()`，将遗留的单字符串配置提升为 `{ endpoints: { default: ... } }`。
- `BaseDataSourcePlugin.mergeConfig` 仍负责合并 schema 默认值、仪表板覆盖，并规范化结构（`pollingInterval` ↔ `polling.interval`）。
- 将所有端点注册到内存映射中以便快速查找。
- 如果启用了轮询，通过调用 `startPolling(true)` 启动定时器（跳过初始获取，以便仪表板的手动 `fetchData` 调用不会重复请求）。

> 数据源插件不渲染 UI（`render` 在 `initialize` 后立即成为空操作）。

### 2.1 端点格式兼容性

较老的仪表板只提供单个 `endpoint` 字符串，而新版配置可以暴露多个逻辑端点。插件现在对两种格式进行规范化：

```typescript
// src/plugins/data-source/http-api-plugin/src/index.ts:50:74
private normalizeEndpointConfig(config?: any): any {
  const endpointValue = (config as any).endpoint;
  const hasStringEndpoint = typeof endpointValue === 'string' && endpointValue.trim().length > 0;
  if (!config.endpoints && hasStringEndpoint) {
    return {
      ...config,
      endpoints: {
        default: endpointValue
      }
    };
  }
  return config;
}
```

- 继续使用 `endpoint: "https://..."` 的仪表板不会破坏兼容性。
- `endpoints: { default, backup, ... }` 形式保持不变地传递到插件。
- `initialize()` 和 `setConfig()` 始终基于规范化后的对象工作，因此无论传入是什么格式，轮询、缓存和元数据都能保持一致。

- - -

## 3\. `fetchData`

核心获取器已重构为清晰的模块化结构，通过聚焦的辅助方法处理缓存、去重、重试和事件发出：

```typescript
// src/plugins/data-source/http-api-plugin/src/index.ts:119:144
async fetchData(query?: any): Promise<UnifiedDataResponse> {
  const endpointKey = query?.endpoint || 'default';
  const endpointUrl = this.endpoints.get(endpointKey);
  
  // Validate endpoint
  if (!endpointUrl) {
    return this.createErrorResponse(endpointKey, `Endpoint ${endpointKey} not found`);
  }
  
  const requestKey = this.getCacheKey(endpointKey, query);
  
  // Check cache first
  const cacheResult = this.checkCache(requestKey);
  if (cacheResult) {
    return this.handleCacheHit(cacheResult, endpointUrl);
  }
  
  // Check for in-flight request (deduplication)
  const inFlightRequest = this.inFlightRequests.get(requestKey);
  if (inFlightRequest) {
    return await inFlightRequest;
  }
  
  // Create and execute new request
  return await this.createAndExecuteRequest(requestKey, endpointUrl, query);
}
```

### 3.1 辅助方法

重构后的 `fetchData` 将职责委托给聚焦的辅助方法：

#### `checkCache(requestKey: string)`

```typescript
// src/plugins/data-source/http-api-plugin/src/index.ts:168:185
private checkCache(requestKey: string): { data: any; timestamp: number } | null {
  const cacheConfig = this.getConfig().cache;
  const cacheEnabled = cacheConfig?.enabled !== false;
  
  if (!cacheEnabled) {
    return null;
  }
  
  const cached = this.cache.get(requestKey);
  if (!cached) {
    return null;
  }
  
  const cacheTTL = this.getConfig().cacheTTL || 300000;
  const isExpired = Date.now() - cached.timestamp >= cacheTTL;
  
  return isExpired ? null : cached;
}
```

验证并检索缓存数据（如果可用且未过期）。

#### `handleCacheHit(cached, endpointUrl)`

```typescript
// src/plugins/data-source/http-api-plugin/src/index.ts:192:212
private async handleCacheHit(
  cached: { data: any; timestamp: number },
  endpointUrl: string
): Promise<UnifiedDataResponse> {
  const cachedData = cached.data;
  
  // Emit event for cached data (for consistency with fresh fetches)
  await this.emitDataUpdatedEvent(cachedData, 'cached');
  
  // Notify subscribers for direct callback flow
  this.notifySubscribers(cachedData);
  
  return {
    data: cachedData,
    metadata: {
      source: endpointUrl,
      timestamp: cached.timestamp,
      cached: true
    }
  };
}
```

处理缓存命中：发出事件并通知订阅者。

#### `createAndExecuteRequest(requestKey, endpointUrl, query)`

```typescript
// src/plugins/data-source/http-api-plugin/src/index.ts:219:240
private async createAndExecuteRequest(
  requestKey: string,
  endpointUrl: string,
  query?: any
): Promise<UnifiedDataResponse> {
  // Create promise wrapper for deduplication
  let resolvePromise: (value: UnifiedDataResponse) => void;
  const requestPromise = new Promise<UnifiedDataResponse>((resolve) => {
    resolvePromise = resolve;
  });
  
  // Store promise IMMEDIATELY to prevent race conditions
  this.inFlightRequests.set(requestKey, requestPromise);
  
  // Execute request asynchronously
  this.executeHttpRequest(requestKey, endpointUrl, query, resolvePromise!)
    .catch(error => {
      console.error(`[${this.metadata.id}] Unexpected error in request execution:`, error);
    });
  
  return await requestPromise;
}
```

创建请求 Promise 并启动 HTTP 执行。

#### `executeHttpRequest(requestKey, endpointUrl, query, resolvePromise)`

```typescript
// src/plugins/data-source/http-api-plugin/src/index.ts:247:287
private async executeHttpRequest(
  requestKey: string,
  endpointUrl: string,
  query: any,
  resolvePromise: (value: UnifiedDataResponse) => void
): Promise<void> {
  try {
    const url = this.buildUrl(endpointUrl, query);
    const response = await this.makeRequest(url, query);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    // Process successful response
    const unifiedResponse = await this.processSuccessfulResponse(
      data,
      endpointUrl,
      url,
      response,
      requestKey
    );
    
    resolvePromise(unifiedResponse);
  } catch (error) {
    console.error(`[${this.metadata.id}] Failed to fetch data from ${endpointUrl}:`, error);
    
    // Create error response
    const errorResponse = this.createErrorResponse(
      endpointUrl,
      error instanceof Error ? error.message : 'Unknown error occurred'
    );
    
    resolvePromise(errorResponse);
  } finally {
    // Clean up in-flight request tracking
    this.inFlightRequests.delete(requestKey);
  }
}
```

执行 HTTP 请求并处理错误。

#### `processSuccessfulResponse(data, endpointUrl, url, response, requestKey)`

```typescript
// src/plugins/data-source/http-api-plugin/src/index.ts:294:330
private async processSuccessfulResponse(
  data: any,
  endpointUrl: string,
  url: string,
  response: Response,
  requestKey: string
): Promise<UnifiedDataResponse> {
  // Cache the result (if caching is enabled)
  const cacheConfig = this.getConfig().cache;
  const cacheEnabled = cacheConfig?.enabled !== false;
  
  if (cacheEnabled) {
    this.cache.set(requestKey, {
      data: data,
      timestamp: Date.now()
    });
  }
  
  // Notify subscribers (direct callback flow)
  this.notifySubscribers(data);
  
  // Emit event for event-driven updates
  await this.emitDataUpdatedEvent(data, 'fetch');
  
  return {
    data: data,
    metadata: {
      source: endpointUrl,
      timestamp: Date.now(),
      headers: Object.fromEntries(response.headers.entries()),
      status: response.status,
      url: url
    }
  };
}
```

处理成功响应：缓存数据、通知订阅者并发出事件。

#### `emitDataUpdatedEvent(data, source)`

```typescript
// src/plugins/data-source/http-api-plugin/src/index.ts:337:365
private async emitDataUpdatedEvent(data: any, source: 'fetch' | 'cached' | 'poll'): Promise<void> {
  const config = this.getConfig();
  if (!config?.id) {
    return;
  }
  
  const { eventBus } = await import('@/core/event-bus');
  const correlationId = `${source}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  
  // Use setTimeout for cached data to ensure listeners are registered first
  const emitEvent = () => {
    eventBus.emitTyped({
      type: 'data:updated',
      timestamp: Date.now(),
      source: this.metadata.id,
      pluginId: config.id,
      data: data,
      correlationId: correlationId
    });
  };
  
  if (source === 'cached') {
    setTimeout(emitEvent, 0);
  } else {
    emitEvent();
  }
}
```

集中化的事件发出，带有用于可追溯性的关联 ID（`fetch`、`cached`、`poll`）。

### 要点

- **模块化设计**：每个职责由聚焦的方法处理，提高了可维护性和可测试性。
- **请求键**：始终计算用于去重，独立于缓存设置。
- **缓存层**：可选的；缓存命中仍会触发订阅者回调和 `data:updated` 事件。
- **Promise 插入**：在异步获取之前发生，确保并发调用者共享同一个 Promise。
- **事件发出**：集中在 `emitDataUpdatedEvent()` 中，带有适当的关联 ID 用于可追溯性。
- **错误处理**：专用的 `createErrorResponse()` 方法用于一致的错误响应。

- - -

## 4\. `fetchDataAndNotify`

```typescript
// src/plugins/data-source/http-api-plugin/src/index.ts:660:687
private async fetchDataAndNotify(endpointKey: string, _config?: any): Promise<void> {
  try {
    const response = await this.fetchData({ endpoint: endpointKey });
    if (response.data && !response.errors) {
      // fetchData 已经为 fresh/cached 结果发出事件，这里额外发出 poll 事件以便追踪。
      await this.emitDataUpdatedEvent(response.data, 'poll');
    }
  } catch (error) {
    console.error(`[${this.metadata.id}] Polling error for endpoint ${endpointKey}:`, error);
  }
}
```

- 专门由轮询定时器使用。包装 `fetchData` 后再发出带 `poll-…` 关联 ID 的事件，方便区分后台轮询刷新与手动获取。
- 第一条事件（来自 `fetchData`）保证所有消费者保持同步；第二条携带 `poll-…` 关联 ID 的事件则用于可观测性，方便日志/监控判定此数据是由后台轮询触发的。

- - -

## 5\. 轮询生命周期

### `startPolling`

```typescript
// src/plugins/data-source/http-api-plugin/src/index.ts:548:559
private async startPolling(skipInitialFetch: boolean = false): Promise<void> {
  const config = this.getConfig();
  if (!config.polling?.enabled) return;
  for (const [endpointKey, endpointUrl] of this.endpoints.entries()) {
    await this.startEndpointPolling(endpointKey, endpointUrl, skipInitialFetch);
  }
}
```

- 遍历每个已注册的端点并委托给 `startEndpointPolling`。

### `startEndpointPolling`

```typescript
// src/plugins/data-source/http-api-plugin/src/index.ts:562:605
if (this.pollingIntervals.has(endpointKey)) {
  this.stopEndpointPolling(endpointKey);
  await new Promise(resolve => setTimeout(resolve, 10));
}
const config = this.getConfig();
const intervalMs = config.polling?.interval || config.pollingInterval || 30000;
if (!intervalMs || intervalMs < 100) {
  console.error('Invalid polling interval');
  return;
}
if (!skipInitialFetch) {
  await this.fetchDataAndNotify(endpointKey, config);
}
const pollFunction = async () => { await this.fetchDataAndNotify(endpointKey, config); };
const interval = setInterval(pollFunction, intervalMs);
this.pollingIntervals.set(endpointKey, interval);
```

- 在启动新定时器之前清除旧定时器。
- 验证间隔（最少 100 毫秒）并记录操作以便调试。
- 可选地跳过第一次获取（在 `initialize` 期间），但当配置在运行中更改时，除非另有说明，否则会立即获取。

### `stopEndpointPolling` 和 `stopAllPolling`

```typescript
// src/plugins/data-source/http-api-plugin/src/index.ts:650:695
private stopEndpointPolling(endpointKey: string): void {
  const interval = this.pollingIntervals.get(endpointKey);
  if (interval) {
    clearInterval(interval);
    this.pollingIntervals.delete(endpointKey);
    console.log(`[http-api] ⏹️ Stopped polling for ...`);
  }
}

private stopAllPolling(): void {
  for (const [endpointKey, interval] of this.pollingIntervals.entries()) {
    clearInterval(interval);
  }
  this.pollingIntervals.clear();
  console.log('✅ All polling timers cleared');
}
```

- 停止单个定时器或所有定时器，记录日志以便可见性，并确保没有残留的间隔。

- - -

## 6\. `setConfig`

```typescript
// src/plugins/data-source/http-api-plugin/src/index.ts:472:556
async setConfig(config: any): Promise<void> {
  const oldConfig = { ...this.getConfig() };
  const mergedConfig = this.mergeConfigWithPreservation(this.getConfig() || {}, config);
  super.setConfig(mergedConfig);
  this.refreshEndpointsFromConfig(config);
  await this.handlePollingConfigChanges(oldConfig, this.getConfig(), config);
}

private refreshEndpointsFromConfig(config?: any): void {
  // 当仪表盘下发新 URL 时，清空并重建端点映射
}

private async handlePollingConfigChanges(oldConfig: any, currentConfig: any, incomingConfig: any): Promise<void> {
  // 比较间隔/启停状态，记录日志，停止旧定时器并按需重启
}
```

- `setConfig` 现在只负责“合并 → 委托”，其余逻辑拆到两个助手中，方便维护与测试。
- `refreshEndpointsFromConfig` 保证每次拉取/轮询都使用最新端点。
- `handlePollingConfigChanges` 集中处理“停止 → 等待 10 ms → 重启/跳过”流程，并在配置变化时输出详细日志。

- - -

## 7\. 终止和清理

```typescript
// src/plugins/data-source/http-api-plugin/src/index.ts:400:417
const config = this.getConfig();
const dataSourceId = config?.id || 'unknown';
this.stopAllPolling();
this.cache.clear();
this.eventCallbacks.clear();
this.inFlightRequests.clear();
await this.destroy();
console.log(`[http-api] ✅ Terminated ${dataSourceId}`);
```

- 确保在清除缓存/订阅者之前停止定时器，防止关闭后出现残留回调（对热重载很重要）。

- - -

## 8\. 请求辅助函数

### `buildUrl`

```typescript
// src/plugins/data-source/http-api-plugin/src/index.ts:698:718
private buildUrl(baseUrl: string, query?: any): string {
  if (!query || Object.keys(query).length === 0) return baseUrl;
  const url = new URL(baseUrl);
  const { endpoint, ...params } = query;
  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) value.forEach(v => url.searchParams.append(key, String(v)));
    else if (value !== undefined && value !== null) url.searchParams.append(key, String(value));
  }
  return url.toString();
}
```

### `buildHeaders`

```typescript
// src/plugins/data-source/http-api-plugin/src/index.ts:721:750
private buildHeaders(): HeadersInit {
  const headers = { ...this.getConfig().headers };
  const auth = this.getConfig().authentication;
  switch (auth?.type) {
    case 'bearer': headers['Authorization'] = `Bearer ${auth.token}`; break;
    case 'basic': headers['Authorization'] = `Basic ${btoa(`${auth.username}:${auth.password}`)}`; break;
    case 'apiKey': headers[auth.header || 'X-API-Key'] = auth.apiKey; break;
  }
  return headers;
}
```

### `makeRequest`

```typescript
// src/plugins/data-source/http-api-plugin/src/index.ts:753:798
private async makeRequest(url: string, query?: any): Promise<Response> {
  const options: RequestInit = { method: query?.method || 'GET', headers: this.buildHeaders() };
  if (query?.body) options.body = JSON.stringify(query.body);
  const maxAttempts = this.getConfig().retry?.attempts || 3;
  const delay = this.getConfig().retry?.delay || 1000;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await fetch(url, options);
      if (response.ok) return response;
      if (response.status >= 400 && response.status < 500) throw new Error(...);
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    } catch (error) {
      if (attempt === maxAttempts) throw error;
      await new Promise(resolve => setTimeout(resolve, delay * attempt));
    }
  }
  throw new Error('Request failed after all retry attempts');
}
```

- 实现指数退避（`delay * attempt`），并在客户端错误（4xx）时停止重试。

- - -

## 9\. 缓存和订阅者

```typescript
// src/plugins/data-source/http-api-plugin/src/index.ts:800:807
private getCacheKey(endpointKey: string, query?: any): string {
  const queryStr = query ? JSON.stringify(query) : '';
  return `${endpointKey}:${queryStr}`;
}

private notifySubscribers(data: any): void {
  for (const callback of this.eventCallbacks) {
    try {
      callback(data);
    } catch (error) {
      console.error('Error in data update callback:', error);
    }
  }
}
```

- 缓存键是简单的字符串连接，确保 `endpoint + params` 组合保持不同。
- 订阅者回调在每次数据获取（缓存或新鲜）时被调用，提供与事件总线并行的直接数据流通道。

- - -

## 10\. Schema 推断和工具

在文件更下方，您会找到以下辅助函数：

- `inferSchema(sample: any)` / `inferType`（```855:898```）— 遍历样本对象并推断 `FieldSchema`，自动判断 string/date/number/object、是否可为空，用于 `getSchema()` 的推断。
- `applyTransformation`、`filterData`、`sortData`、`aggregateData`、`mapData`、`paginateData`、`selectFields`（```900:1078```）构成请求端整形工具箱：
  - `filterData`：执行 `equals/contains/in` 等条件。
  - `sortData`：对嵌套字段进行升/降序排序。
  - `aggregateData`：按 `groupBy` 分组并计算 `sum/avg/count/min/max`。
  - `mapData`：根据 `from → to` 映射产生新对象。
  - `paginateData`：切片返回数据 + 分页元信息。
  - `selectFields`：按字段白名单投影记录。
- 所有这些函数都依赖 `getNestedValue(obj, path)`（```1080:1087```）以一致的方式读取点号路径。
- 底部的 `update`/`destroy`（```1089:1108```）对继承自 `BasePresentationPlugin` 的生命周期接口做了最小覆盖：`update` 仅调用 `setConfig`，`destroy` 清理轮询、缓存与端点，以配合渲染引擎的实例管理。

这些函数对样本数据进行操作，并返回 `DataSchema` 对象或转换后的数据集，允许插件在不要求手动 schema 定义的情况下宣传字段元数据。

- - -

## 11\. 验证和最佳实践

- `validateConfig`（第 506-546 行）确保端点存在、URL 有效、身份验证负载完整、缓存/轮询设置合理，并为过于激进的轮询间隔记录警告。
- 始终配置唯一的数据源 ID，以便 `event.pluginId === dataSourceConfig.id` 检查在 `PluginRenderer`
  中成功。
- 通过仪表板 JSON 启用轮询时，请记住 `enableRefresh` \+ `refreshInterval` 在到达此插件之前由 `
  DataSourceManager` 转换为 `polling.enabled` \+ `polling.interval`。
- 如果您通过 `setConfig` 在运行时覆盖配置，插件会根据新间隔自动重启轮询定时器，并确保端点映射保持最新。

通过此解析，您可以理解 HTTP 数据源管道的每个阶段——配置合并、缓存、重试、轮询和事件发出——并自信地扩展插件。

- - -

## 关键要点

- **元数据结构**：插件使用 `src/metadata.ts` 中的 `PLUGIN_METADATA` 作为单一数据源，避免在插件类和 `
  plugin-list.ts` 中重复定义。这确保了 schema 定义、插件注册和运行时验证的一致性。元数据包含 `version: '0.1.0'` 和 `
  configSchema: HTTP_API_PLUGIN_SCHEMA`。
- **请求去重**：无论缓存是否启用都会生成 `requestKey`，在 `inFlightRequests` 中共享同一个
  Promise，防止并发重复请求。
- **缓存策略**：`cache.enabled !== false` 时才读取/写入缓存；命中缓存同样会 `notifySubscribers`
  并通过事件总线异步发送 `data:updated`。
- **轮询管理**：`startPolling/startEndpointPolling` 会根据 dashboard JSON 的 `polling`
  配置动态重启定时器，`setConfig` 改动后自动刷新。
