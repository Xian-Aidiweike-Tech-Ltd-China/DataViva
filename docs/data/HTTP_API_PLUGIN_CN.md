# HTTP API 插件 — 完整代码解析

> 规范文件：`src/plugins/data-source/http-api-plugin/src/index.ts`

`HttpApiPlugin` 是默认的 HTTP/HTTPS 数据源提供者。它合并 schema 默认值，管理每个端点的轮询，缓存响应，去重并发请求，并发出 `
data:updated` 事件，以便展示插件能够响应式刷新。本文档从上到下遍历源文件，并解释每个子系统的工作原理。

> **注意**：本文档中的所有代码块都是 TypeScript 代码。代码引用使用 `startLine:endLine:filepath` 格式，会根据 `
> .ts` 文件扩展名自动应用 TypeScript 语法高亮。

- - -
## 目录

1.  [导入、元数据和状态](#1-导入元数据和状态)
2.  [initialize — 配置端点和轮询](#2-initialize)
3.  [fetchData — 缓存、去重和重试](#3-fetchdata)
4.  [fetchDataAndNotify — 轮询事件流](#4-fetchdataandnotify)
5.  [轮询生命周期（startPolling、](#5-轮询生命周期) [startEndpointPolling、stop*](#5-轮询生命周期) 
    [）](#5-轮询生命周期)
6.  [setConfig — 动态重新配置](#6-setconfig)
7.  [终止和清理](#7-终止和清理)
8.  [请求辅助函数（buildUrl、](#8-请求辅助函数) [buildHeaders、makeRequest](#8-请求辅助函数) 
    [）](#8-请求辅助函数)
9.  [缓存键和订阅者回调](#9-缓存和订阅者)
10. [Schema 推断和转换工具](#10-schema-推断和工具)
11. [验证和最佳实践](#11-验证和最佳实践)

- - -
## 1\. 导入、元数据和状态

```1:48:src/plugins/data-source/http-api-plugin/src/index.ts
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

```1:22:src/plugins/data-source/http-api-plugin/src/metadata.ts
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

```106:127:src/plugins/data-source/http-api-plugin/src/index.ts
async initialize(_context?: any, config?: any): Promise<void> {
  const mergedConfig = this.mergeConfig(config);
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
- 调用 `BaseDataSourcePlugin.mergeConfig`，它合并 schema 默认值、仪表板覆盖，并规范化结构（`
  pollingInterval` ↔ `polling.interval`）。
- 将所有端点注册到内存映射中以便快速查找。
- 如果启用了轮询，通过调用 `startPolling(true)` 启动定时器（跳过初始获取，以便仪表板的手动 `fetchData` 调用不会重复请求）。

> 数据源插件不渲染 UI（`render` 在 `initialize` 后立即成为空操作）。

- - -
## 3\. `fetchData`

核心获取器处理缓存、去重、重试和事件发出：

```133:287:src/plugins/data-source/http-api-plugin/src/index.ts
async fetchData(query?: any): Promise<UnifiedDataResponse> {
  const endpointKey = query?.endpoint || 'default';
  const endpointUrl = this.endpoints.get(endpointKey);
  ...
  const requestKey = this.getCacheKey(endpointKey, query);
  const cacheConfig = this.getConfig().cache;
  const cacheEnabled = cacheConfig?.enabled !== false;
  let cached: { data: any; timestamp: number } | undefined;
  let cacheTTL: number | undefined;
  if (cacheEnabled) {
    cached = this.cache.get(requestKey);
    cacheTTL = this.getConfig().cacheTTL || 300000;
  }
  if (cacheEnabled && cached && cacheTTL && Date.now() - cached.timestamp < cacheTTL) {
    const cachedData = cached.data;
    const config = this.getConfig();
    if (config?.id) {
      const { eventBus } = await import('@/core/event-bus');
      setTimeout(() => {
        eventBus.emitTyped({
          type: 'data:updated',
          timestamp: Date.now(),
          source: this.metadata.id,
          pluginId: config.id,
          data: cachedData,
          correlationId: `cached-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
        });
      }, 0);
    }
    this.notifySubscribers(cachedData);
    return {
      data: cachedData,
      metadata: { source: endpointUrl, timestamp: cached.timestamp, cached: true }
    };
  }

  const inFlightRequest = this.inFlightRequests.get(requestKey);
  if (inFlightRequest) {
    return await inFlightRequest;
  }

  let requestPromise: Promise<UnifiedDataResponse>;
  let resolvePromise: (value: UnifiedDataResponse) => void;
  requestPromise = new Promise<UnifiedDataResponse>((resolve) => {
    resolvePromise = resolve;
  });
  this.inFlightRequests.set(requestKey, requestPromise);

  (async () => {
    try {
      const url = this.buildUrl(endpointUrl, query);
      const response = await this.makeRequest(url, query);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      const data = await response.json();
      if (cacheEnabled) {
        this.cache.set(requestKey, { data, timestamp: Date.now() });
      }
      this.notifySubscribers(data);
      const config = this.getConfig();
      if (config?.id) {
        const { eventBus } = await import('@/core/event-bus');
        eventBus.emitTyped({
          type: 'data:updated',
          timestamp: Date.now(),
          source: this.metadata.id,
          pluginId: config.id,
          data,
          correlationId: `fetch-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
        });
      }
      resolvePromise!({
        data,
        metadata: {
          source: endpointUrl,
          timestamp: Date.now(),
          headers: Object.fromEntries(response.headers.entries()),
          status: response.status,
          url
        }
      });
    } catch (error) {
      resolvePromise!({
        data: [],
        metadata: { source: endpointUrl, timestamp: Date.now() },
        errors: [error instanceof Error ? error.message : 'Unknown error occurred']
      });
    } finally {
      this.inFlightRequests.delete(requestKey);
    }
  })();

  return await requestPromise;
}
```
要点：

- **请求键**始终被计算，因此即使禁用缓存，去重也能工作。
- **缓存层**是可选的；缓存命中仍会触发订阅者回调和延迟的 `data:updated` 事件。
- **Promise 插入**发生在异步获取之前，确保并发调用者共享同一个 Promise。
- **事件发出**发生在缓存和新鲜响应中，保持仪表板同步，无论它们是通过事件还是直接回调监听。

- - -
## 4\. `fetchDataAndNotify`

```619:648:src/plugins/data-source/http-api-plugin/src/index.ts
private async fetchDataAndNotify(endpointKey: string, config?: any): Promise<void> {
  try {
    const response = await this.fetchData({ endpoint: endpointKey });
    if (response.data && !response.errors) {
      this.notifySubscribers(response.data);
      const currentConfig = config || this.getConfig();
      if (currentConfig?.id) {
        const { eventBus } = await import('@/core/event-bus');
        eventBus.emitTyped({
          type: 'data:updated',
          timestamp: Date.now(),
          source: this.metadata.id,
          pluginId: currentConfig.id,
          data: response.data,
          correlationId: `poll-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
        });
      }
    }
  } catch (error) {
    console.error(`[${this.metadata.id}] Polling error for endpoint ${endpointKey}:`, error);
  }
}
```
- 专门由轮询定时器使用。包装 `fetchData`，确保直接回调和事件触发，并在不使定时器崩溃的情况下记录错误。

- - -
## 5\. 轮询生命周期

### `startPolling`

```548:559:src/plugins/data-source/http-api-plugin/src/index.ts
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

```562:605:src/plugins/data-source/http-api-plugin/src/index.ts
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

```650:695:src/plugins/data-source/http-api-plugin/src/index.ts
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

```419:504:src/plugins/data-source/http-api-plugin/src/index.ts
async setConfig(config: any): Promise<void> {
  const oldConfig = { ...this.getConfig() };
  const mergedConfig = this.mergeConfigWithPreservation(this.getConfig() || {}, config);
  super.setConfig(mergedConfig);
  if (config?.endpoints) { ...refresh endpoints map... }
  const currentConfig = this.getConfig();
  const oldInterval = oldConfig.polling?.interval || oldConfig.pollingInterval;
  const newInterval = currentConfig.polling?.interval || currentConfig.pollingInterval;
  const pollingEnabled = currentConfig.polling?.enabled !== false;
  const hasPollingConfig = config?.polling !== undefined || config?.pollingInterval !== undefined;
  const intervalChanged = oldInterval !== newInterval && newInterval !== undefined;
  const pollingStateChanged = (oldConfig.polling?.enabled !== undefined) && (oldConfig.polling?.enabled !== pollingEnabled);
  if (hasPollingConfig || intervalChanged || pollingStateChanged) {
    const wasPollingActive = this.pollingIntervals.size > 0;
    this.stopAllPolling();
    await new Promise(resolve => setTimeout(resolve, 10));
    if (pollingEnabled && newInterval !== undefined && newInterval > 0) {
      const updatedConfig = { ...currentConfig, polling: { enabled: true, interval: newInterval }, pollingInterval: newInterval };
      super.setConfig(updatedConfig);
      await this.startPolling(wasPollingActive);
    } else {
      console.log('Polling disabled ...');
    }
  }
}
```
- 在保留嵌套对象的同时合并配置，更新端点映射，并对轮询更改做出反应（根据需要启动/停止/重启定时器）。
- 当定时器已经激活时，尊重“跳过初始获取”，以避免重复命中。

- - -
## 7\. 终止和清理

```400:417:src/plugins/data-source/http-api-plugin/src/index.ts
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

```698:718:src/plugins/data-source/http-api-plugin/src/index.ts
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

```721:750:src/plugins/data-source/http-api-plugin/src/index.ts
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

```753:798:src/plugins/data-source/http-api-plugin/src/index.ts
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

```800:807:src/plugins/data-source/http-api-plugin/src/index.ts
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

- `inferSchema(sample: any): DataSchema` 和 `inferFieldSchema` — 尝试从样本负载构建 schema
  元数据（由想要检查可用字段的仪表板使用）。
- `applyTransformations`、`applyTransformation` 等用于请求端数据整形（如需要）。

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
