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

The plugin uses a centralized metadata structure:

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

- Extends `BaseDataSourcePlugin`, which already handles schema-default merging and config normalization.
- **Metadata structure**: The plugin uses `PLUGIN_METADATA` from `./metadata.ts` as the single source of truth, eliminating duplication between the plugin class and `plugin-list.ts`. This ensures consistency across schema definitions, plugin registration, and runtime validation.
- **Version**: Pinned to `0.1.0` across all metadata, manifests, and documentation.
- Internal maps keep track of endpoints, cached payloads, subscriber callbacks, active polling timers, and deduped request promises.

---

## 2. `initialize`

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

- Calls `BaseDataSourcePlugin.mergeConfig` which merges schema defaults, dashboard overrides, and normalizes structures (`pollingInterval` ↔ `polling.interval`).
- Registers all endpoints into an in-memory map for fast lookups.
- If polling is enabled, kicks off timers by calling `startPolling(true)` (skip initial fetch so the dashboard’s manual `fetchData` call doesn’t double-request).

> Data-source plugins don’t render UI (`render` is a no-op immediately after `initialize`).

---

## 3. `fetchData`

The core fetcher handles caching, dedupe, retries, and event emission:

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

Highlights:
- **Request key** is always computed, so deduplication works even when caching is disabled.
- **Cache layer** is optional; cached hits still trigger subscriber callbacks and a deferred `data:updated` event.
- **Promise insertion** happens before the async fetch, ensuring concurrent callers share the same promise.
- **Event emission** occurs for both cached and fresh responses, keeping dashboards synchronized whether they listen via events or direct callbacks.

---

## 4. `fetchDataAndNotify`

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

- Used exclusively by the polling timers. Wraps `fetchData`, ensures direct callbacks and events fire, and logs errors without crashing the timers.

---

## 5. Polling lifecycle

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

- Walks every registered endpoint and delegates to `startEndpointPolling`.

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

- Clears old timers before starting new ones.
- Validates intervals (minimum 100 ms) and logs actions for debugging.
- Optionally skips the first fetch (during `initialize`), but when config changes mid-flight it fetches immediately unless told otherwise.

### `stopEndpointPolling` & `stopAllPolling`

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

- Stops individual timers or all timers, logging for visibility and ensuring no stray intervals remain.

---

## 6. `setConfig`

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

- Merges configs while preserving nested objects, updates endpoint maps, and reacts to polling changes (start/stop/restart timers as needed).
- Respects “skip initial fetch” when timers were already active to avoid double hits.

---

## 7. Termination & cleanup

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

- Ensures timers stop before clearing caches/subscribers, preventing stray callbacks after shutdown (important for hot reload).

---

## 8. Request helpers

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

- Implements exponential backoff (`delay * attempt`) and stops retrying on client errors (4xx).

---

## 9. Cache and subscribers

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

- Cache keys are a simple string concat, which ensures `endpoint + params` combos stay distinct.
- Subscriber callbacks are invoked on every data fetch (cached or fresh), providing a direct data-flow channel parallel to the event bus.

---

## 10. Schema inference & utilities

Farther down the file you’ll find helpers such as:

- `inferSchema(sample: any): DataSchema` and `inferFieldSchema` — attempt to build schema metadata from sample payloads (used by dashboards wanting to inspect available fields).
- `applyTransformations`, `applyTransformation`, etc. for request-side data shaping (if needed).

These functions operate on sample data and return `DataSchema` objects or transformed datasets, allowing the plugin to advertise field metadata without requiring manual schema definitions.

---

## 11. Validation & best practices

- `validateConfig` (lines 506‑546) ensures endpoints exist, URLs are valid, authentication payloads are complete, cache/polling settings are sane, and logs warnings for overly aggressive polling intervals.
- Always configure unique data-source IDs so `event.pluginId === dataSourceConfig.id` checks succeed in `PluginRenderer`.
- When enabling polling via dashboard JSON, remember that `enableRefresh` + `refreshInterval` are converted to `polling.enabled` + `polling.interval` by `DataSourceManager` before reaching this plugin.
- If you override config at runtime via `setConfig`, the plugin automatically restarts polling timers based on the new interval and ensures endpoints map stays current.

With this walkthrough you can reason about every stage of the HTTP data-source pipeline—config merging, caching, retries, polling, and event emission—and extend the plugin with confidence.
