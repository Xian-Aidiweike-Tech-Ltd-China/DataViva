# HTTP API Plugin — full code walkthrough

> Canonical file: `src/plugins/data-source/http-api-plugin/src/index.ts`

`HttpApiPlugin` is the default HTTP/HTTPS data-source provider. It merges schema defaults, manages per-endpoint polling, caches responses, deduplicates concurrent requests, and emits `data:updated` events so presentation plugins can reactively refresh. This document walks the source file top-to-bottom and explains how each subsystem works.

> **Note**: All code blocks in this document are TypeScript. Code references use the format `startLine:endLine:filepath` which automatically applies TypeScript syntax highlighting based on the `.ts` file extension.

---

## Contents

1. [Imports, metadata, and state](#1-imports-metadata-and-state)
2. [`initialize` — configure endpoints & polling](#2-initialize)
3. [`fetchData` — caching, dedupe, and retries](#3-fetchdata)
4. [`fetchDataAndNotify` — polling event flow](#4-fetchdataandnotify)
5. [Polling lifecycle (`startPolling`, `startEndpointPolling`, `stop*`)](#5-polling-lifecycle)
6. [`setConfig` — dynamic reconfiguration](#6-setconfig)
7. [Termination & cleanup](#7-termination--cleanup)
8. [Request helpers (`buildUrl`, `buildHeaders`, `makeRequest`)](#8-request-helpers)
9. [Cache keys & subscriber callbacks](#9-cache-and-subscribers)
10. [Schema inference & transformation utilities](#10-schema-inference--utilities)
11. [Validation & best practices](#11-validation--best-practices)

---

## 1. Imports, metadata, and state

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
 * 
 * @class HttpApiPlugin
 * @extends BaseDataSourcePlugin
 * @category data-source
 * @example
 * ```typescript
 * const plugin = new HttpApiPlugin();
 * await plugin.initialize(null, {
 *   endpoints: { default: 'https://api.example.com/data' },
 *   polling: { enabled: true, interval: 10000 },
 *   cacheTTL: 300000
 * });
 * const data = await plugin.fetchData();
 * ```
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
  // private _config: any = {};
```

The plugin uses a centralized metadata structure:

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

- Extends `BaseDataSourcePlugin`, which already handles schema-default merging and config normalization.
- **Metadata structure**: The plugin uses `PLUGIN_METADATA` from `./metadata.ts` as the single source of truth, eliminating duplication between the plugin class and `plugin-list.ts`. This ensures consistency across schema definitions, plugin registration, and runtime validation.
- **Version**: Pinned to `0.1.0` across all metadata, manifests, and documentation.
- Internal maps keep track of endpoints, cached payloads, subscriber callbacks, active polling timers, and deduped request promises.

---

## 2. `initialize`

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

- `normalizeEndpointConfig()` promotes legacy single-string configs to `{ endpoints: { default: ... } }` before merging.
- `BaseDataSourcePlugin.mergeConfig` still combines schema defaults, dashboard overrides, and normalizes structures (`pollingInterval` ↔ `polling.interval`).
- Registers all endpoints into an in-memory map for fast lookups.
- If polling is enabled, kicks off timers by calling `startPolling(true)` (skip initial fetch so the dashboard’s manual `fetchData` call doesn’t double-request).

> Data-source plugins don’t render UI (`render` is a no-op immediately after `initialize`).

### 2.1 Endpoint format compatibility

Older dashboards only defined a single `endpoint` string while newer ones can expose multiple logical endpoints. The plugin now normalizes both formats:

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

- Dashboards can continue to send `endpoint: "https://..."` without breaking changes.
- Multi-endpoint configs (`endpoints: { default, backup, ... }`) pass through untouched.
- Both `initialize()` and `setConfig()` rely on the normalized object so polling, caching, and metadata always stay in sync regardless of the input shape.

---

## 3. `fetchData`

The core fetcher has been refactored into a clean, modular structure that handles caching, deduplication, retries, and event emission through focused helper methods:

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

### 3.1 Helper Methods

The refactored `fetchData` delegates to focused helper methods:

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

Validates and retrieves cached data if available and not expired.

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

Handles cache hits by emitting events and notifying subscribers.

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

Creates the request promise and initiates HTTP execution.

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

Executes the HTTP request and handles errors.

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

Processes successful responses: caches data, notifies subscribers, and emits events.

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

Centralized event emission with correlation IDs for traceability (`fetch`, `cached`, `poll`).

### Highlights

- **Modular Design**: Each responsibility is handled by a focused method, improving maintainability and testability.
- **Request Key**: Always computed for deduplication, independent of cache settings.
- **Cache Layer**: Optional; cache hits still trigger subscriber callbacks and `data:updated` events.
- **Promise Insertion**: Happens before async fetch, ensuring concurrent callers share the same promise.
- **Event Emission**: Centralized in `emitDataUpdatedEvent()` with proper correlation IDs for traceability.
- **Error Handling**: Dedicated `createErrorResponse()` method for consistent error responses.

---

## 4. `fetchDataAndNotify`

```typescript
// src/plugins/data-source/http-api-plugin/src/index.ts:660:687
private async fetchDataAndNotify(endpointKey: string, _config?: any): Promise<void> {
  try {
    const response = await this.fetchData({ endpoint: endpointKey });
    if (response.data && !response.errors) {
      // fetchData already emits events for fresh/cached results.
      // Polling emits an additional event with a `poll-` correlation ID for tracing.
      await this.emitDataUpdatedEvent(response.data, 'poll');
    }
  } catch (error) {
    console.error(`[${this.metadata.id}] Polling error for endpoint ${endpointKey}:`, error);
  }
}
```

- Used exclusively by the polling timers. Wraps `fetchData`, then emits another `data:updated` event tagged with `poll-…` so dashboards can distinguish background refreshes from manual fetches.
- The first emission (from `fetchData`) keeps every consumer synchronized, while the second `poll-…` emission is purely for observability so logs/metrics/automation can detect that this update originated from background polling.

---

## 5. Polling lifecycle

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

- Walks every registered endpoint and delegates to `startEndpointPolling`.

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

- Clears old timers before starting new ones.
- Validates intervals (minimum 100 ms) and logs actions for debugging.
- Optionally skips the first fetch (during `initialize`), but when config changes mid-flight it fetches immediately unless told otherwise.

### `stopEndpointPolling` & `stopAllPolling`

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

- Stops individual timers or all timers, logging for visibility and ensuring no stray intervals remain.

---

## 6. `setConfig`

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
  // clears + repopulates endpoint map when dashboards push new URLs
}

private async handlePollingConfigChanges(oldConfig: any, currentConfig: any, incomingConfig: any): Promise<void> {
  // compares intervals/state, logs updates, stops timers, restarts if needed
}
```

- `setConfig` now focuses on merge → delegate flow; helpers keep concerns isolated and easier to test.
- `refreshEndpointsFromConfig` ensures every fetch/poll loop reads the latest endpoints.
- `handlePollingConfigChanges` centralizes restart logic (stop → wait 10 ms → restart/skip) and emits detailed logs whenever config changes drive a polling update.

---

## 7. Termination & cleanup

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

- Ensures timers stop before clearing caches/subscribers, preventing stray callbacks after shutdown (important for hot reload).

---

## 8. Request helpers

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

- Implements exponential backoff (`delay * attempt`) and stops retrying on client errors (4xx).

---

## 9. Cache and subscribers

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

- Cache keys are a simple string concat, which ensures `endpoint + params` combos stay distinct.
- Subscriber callbacks are invoked on every data fetch (cached or fresh), providing a direct data-flow channel parallel to the event bus.

---

## 10. Schema inference & utilities

Farther down the file you’ll find helpers such as:

- ```202:212:src/plugins/data-source/http-api-plugin/src/index.ts
  private async handleCacheHit(...)
  ```
- `inferSchema(sample: any)` / `inferType` (```855:898```) — walk a sample object and emit `FieldSchema` entries with guessed types (string/date/number/object) and nullable flags. Used when dashboards call `getSchema()`.
- `applyTransformation`, `filterData`, `sortData`, `aggregateData`, `mapData`, `paginateData`, `selectFields` (```900:1078```) — a chainable toolkit for request-side shaping. Each helper is defensive (bails out if data isn’t an array) and focuses on a single concern:
  - `filterData`: evaluate condition arrays (`equals`, `contains`, `in`, etc.).
  - `sortData`: compare nested fields ascending/descending.
  - `aggregateData`: group records, then compute `sum/avg/count/min/max`.
  - `mapData`: rename/project fields using `from → to` mappings.
  - `paginateData`: slice/return metadata (page, pageSize, total, totalPages).
  - `selectFields`: pick a subset of fields into a new object.
- `getNestedValue(obj, path)` (```1080:1087```) — safe dot-notation resolver shared by all transformation helpers so nested properties behave consistently.
- `update` / `destroy` (```1089:1108```) — presentation-layer overrides that delegate to `setConfig` and tear down polling/caches respectively. Even though this is a data-source plugin, it still inherits the presentation plugin lifecycle, so these overrides keep the render engine happy.

These functions operate on sample data and return `DataSchema` objects or transformed datasets, allowing the plugin to advertise field metadata without requiring manual schema definitions.

---

## 11. Validation & best practices

- `validateConfig` (lines 506‑546) ensures endpoints exist, URLs are valid, authentication payloads are complete, cache/polling settings are sane, and logs warnings for overly aggressive polling intervals.
- Always configure unique data-source IDs so `event.pluginId === dataSourceConfig.id` checks succeed in `PluginRenderer`.
- When enabling polling via dashboard JSON, remember that `enableRefresh` + `refreshInterval` are converted to `polling.enabled` + `polling.interval` by `DataSourceManager` before reaching this plugin.
- If you override config at runtime via `setConfig`, the plugin automatically restarts polling timers based on the new interval and ensures endpoints map stays current.

With this walkthrough you can reason about every stage of the HTTP data-source pipeline—config merging, caching, retries, polling, and event emission—and extend the plugin with confidence.
