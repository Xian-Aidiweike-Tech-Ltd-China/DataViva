import { BasePlugin } from '../../../base/BasePlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
import type { UnifiedDataResponse, DataSchema, FieldSchema } from '@/types/data-protocol';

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
 * @extends BasePlugin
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
export default class HttpApiPlugin extends BasePlugin {
  /** Plugin metadata describing capabilities and configuration */
  readonly metadata: PluginMetadata = {
    id: 'http-api-plugin',
    name: 'HTTP API Plugin',
    version: '1.0.0',
    type: 'control' as PluginType,
    description: 'Fetches data from HTTP APIs for visualization components',
    author: 'Visualization Platform Team',
    capabilities: ['fetch-data', 'transform-data', 'cache-data', 'real-time-updates', 'polling'],
    category: 'data-source',
    configSchema: {
      type: 'object',
      properties: {
        endpoints: {
          type: 'object',
          description: 'API endpoints configuration',
          additionalProperties: { type: 'string' }
        },
        cacheTTL: {
          type: 'number',
          description: 'Cache time-to-live in milliseconds',
          default: 300000
        },
        pollingInterval: {
          type: 'number',
          description: 'Polling interval in milliseconds',
          default: 0
        },
        headers: {
          type: 'object',
          description: 'Default HTTP headers',
          additionalProperties: { type: 'string' }
        },
        timeout: {
          type: 'number',
          description: 'Request timeout in milliseconds',
          default: 10000
        }
      }
    }
  };
  // 'control' is a valid PluginType in dashboard.ts
  // which includes: 'chart' | 'map' | 'table' | 'kpi' | 'ai-insight' | 'vr-scene' | 'control' | 'navigation'
  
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

  constructor() {
    super();
  }

  /**
   * Initialize the plugin with configuration
   * 
   * Sets up endpoints, starts polling if enabled, and prepares the plugin for data fetching.
   * 
   * @param _context - Plugin context (unused for data source plugins)
   * @param config - Configuration object containing endpoints, polling settings, etc.
   * @returns Promise that resolves when initialization is complete
   * @public
   */
  async initialize(_context?: any, config?: any): Promise<void> {
    await this.setConfig(config || {});
    
    
    // Set up endpoints
    const currentConfig = this.getConfig();
    
    if (currentConfig.endpoints) {
      for (const [key, url] of Object.entries(currentConfig.endpoints)) {
        this.endpoints.set(key, url as string);
      }
    }
    
    // Start polling if enabled
    // Skip initial fetch during initialization since fetchData() will be called immediately after
    // This prevents duplicate requests when multiple plugins use the same data source
    if (currentConfig.polling?.enabled) {
      await this.startPolling(true); // Skip initial fetch to avoid duplicate requests
    }
  }

  /**
   * Render method (not applicable for data source plugins)
   * 
   * @param _container - Container element (unused)
   * @param _data - Data (unused)
   * @param _config - Configuration (unused)
   * @returns Promise that resolves immediately
   * @public
   */
  async render(_container: HTMLElement, _data: any, _config?: any): Promise<void> {
    // Data source plugins don't render UI
  }

  /**
   * Fetch data from the configured HTTP endpoint
   * 
   * Supports caching with TTL, query parameters, and automatic error handling.
   * Emits data update events after successful fetch.
   * 
   * @param query - Optional query parameters and endpoint selection
   * @param query.endpoint - Endpoint key to use (defaults to 'default')
   * @param query.params - Query parameters to append to URL
   * @returns Promise resolving to unified data response
   * @public
   * @example
   * ```typescript
   * const result = await plugin.fetchData({
   *   endpoint: 'energy-data',
   *   params: { limit: 100 }
   * });
   * ```
   */
  async fetchData(query?: any): Promise<UnifiedDataResponse> {
    const endpointKey = query?.endpoint || 'default';
    const endpointUrl = this.endpoints.get(endpointKey);

    const config = this.getConfig();
    const dataSourceId = config?.id || 'unknown';
    console.log(`[HttpApiPlugin] fetchData called for ${dataSourceId} (endpoint: ${endpointKey})`);
    
    if (!endpointUrl) {
      return {
        data: [],
        metadata: {
          source: `http:${endpointKey}`,
          timestamp: Date.now()
        },
        errors: [`Endpoint ${endpointKey} not found`]
      };
    }
    
    // Check cache first (only if caching is enabled)
    const cacheKey = this.getCacheKey(endpointKey, query);
    const cached = this.cache.get(cacheKey);
    const cacheConfig = this.getConfig().cache;
    const cacheEnabled = cacheConfig?.enabled !== false; // Default to true if not specified
    const cacheTTL = this.getConfig().cacheTTL || 300000;
    
    // console.log(`[${this.metadata.id}] Cache config:`, { cacheEnabled, cacheTTL, cacheConfig });
    
    if (cacheEnabled && cached && Date.now() - cached.timestamp < cacheTTL) {
      const cachedData = cached.data;
      
      // Emit event for cached data too (for consistency with fresh fetches)
      // This ensures listeners get the data even if it's cached
      const config = this.getConfig();
      if (config && config.id) {
        const { eventBus } = await import('@/core/event-bus');
        // Use setTimeout to ensure listeners are registered first (defer event emission)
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
      
      // Also notify subscribers for direct callback flow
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
    
    // Check if there's already a request in flight for this cache key
    // This prevents duplicate requests when multiple components fetch simultaneously
    const inFlightRequest = this.inFlightRequests.get(cacheKey);
    if (inFlightRequest) {
      // Wait for the existing request to complete and return its result
      console.log(`[HttpApiPlugin] ✅ Deduplicating request for ${dataSourceId} (cacheKey: ${cacheKey})`);
      return await inFlightRequest;
    }
    
    console.log(`[HttpApiPlugin] 🚀 Starting new HTTP request for ${dataSourceId} (cacheKey: ${cacheKey})`);
    
    // Create the request promise wrapper - but don't execute it yet
    // We need to store it in the map FIRST to prevent race conditions
    let requestPromise: Promise<UnifiedDataResponse>;
    let resolvePromise: (value: UnifiedDataResponse) => void;
    
    requestPromise = new Promise<UnifiedDataResponse>((resolve) => {
      resolvePromise = resolve;
    });
    
    // Store the promise IMMEDIATELY to prevent race conditions
    // This ensures that concurrent calls will see the promise and deduplicate
    this.inFlightRequests.set(cacheKey, requestPromise);
    
    // Now execute the actual HTTP request asynchronously
    (async () => {
      try {
        const url = this.buildUrl(endpointUrl, query);
        const response = await this.makeRequest(url, query);
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        
        // Cache the result (only if caching is enabled)
        if (cacheEnabled) {
          this.cache.set(cacheKey, {
            data: data,
            timestamp: Date.now()
          });
        }
        
        // Notify subscribers (direct callback flow)
        this.notifySubscribers(data);
        
        // Emit event for event-driven updates (same as polling)
        // This ensures initial fetch also triggers events, making the flow consistent
        const config = this.getConfig();
        if (config && config.id) {
          const { eventBus } = await import('@/core/event-bus');
          eventBus.emitTyped({
            type: 'data:updated',
            timestamp: Date.now(),
            source: this.metadata.id,
            pluginId: config.id,
            data: data,
            correlationId: `fetch-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
          });
        }
        
        resolvePromise!({
          data: data,
          metadata: {
            source: endpointUrl,
            timestamp: Date.now(),
            headers: Object.fromEntries(response.headers.entries()),
            status: response.status,
            url: url
          }
        });
      } catch (error) {
        console.error(`Failed to fetch data from ${endpointUrl}:`, error);
        
        // Resolve with error response (not reject) to match original behavior
        resolvePromise!({
          data: [],
          metadata: {
            source: endpointUrl,
            timestamp: Date.now()
          },
          errors: [error instanceof Error ? error.message : 'Unknown error occurred']
        });
      } finally {
        // Remove from in-flight requests when done
        this.inFlightRequests.delete(cacheKey);
      }
    })();
    
    // Return the promise
    return await requestPromise;
  }

  /**
   * Test connection to the configured endpoints
   * 
   * Uses HEAD request to check if the endpoint is reachable.
   * 
   * @returns Promise resolving to true if connection is successful, false otherwise
   * @public
   */
  async testConnection(): Promise<boolean> {
    if (this.endpoints.size === 0) {
      return false;
    }
    
    const testEndpoint = this.endpoints.values().next().value as string;
    
    try {
      const response = await fetch(testEndpoint, {
        method: 'HEAD',
        headers: this.buildHeaders()
      });
      
      return response.ok;
    } catch {
      return false;
    }
  }

  async getSchema(): Promise<DataSchema> {
    // Try to infer schema from sample data
    try {
      const sampleData = await this.fetchData({ endpoint: 'default', limit: 1 });
      
      if (sampleData.data && Array.isArray(sampleData.data) && sampleData.data.length > 0) {
        return this.inferSchema(sampleData.data[0]);
      } else if (sampleData.data && typeof sampleData.data === 'object') {
        return this.inferSchema(sampleData.data);
      }
    } catch (error) {
      console.warn('Failed to infer schema from sample data:', error);
    }
    
    // Return empty schema if inference fails
    return {
      fields: [],
      metadata: {
        source: 'http-api',
        inferred: false,
        timestamp: Date.now()
      }
    };
  }

  async transformData(
    rawData: any,
    sourceType: string,
    options?: {
      dataId?: string;
      dataName?: string;
      source?: string;
      version?: string;
    }
  ): Promise<any> {
    return super.transformData(rawData, sourceType, options);
  }

  applyTransformations(data: any, transformations: any[]): any {
    let transformed = data;
    
    if (transformations && Array.isArray(transformations)) {
      for (const transformation of transformations) {
        transformed = this.applyTransformation(transformed, transformation);
      }
    }
    
    return transformed;
  }

  onDataUpdate(callback: (data: any) => void): void {
    this.eventCallbacks.add(callback);
  }

  offDataUpdate(callback: (data: any) => void): void {
    this.eventCallbacks.delete(callback);
  }

  async execute(data?: any): Promise<any> {
    return this.fetchData(data);
  }

  async terminate(): Promise<void> {
    const config = this.getConfig();
    const dataSourceId = config?.id || 'unknown';
    console.log(`[${this.metadata.id}] 🛑 Terminating ${dataSourceId}...`);
    
    // STEP 1: Stop all polling timers FIRST (before any other cleanup)
    // This is critical to prevent timers from continuing after termination
    this.stopAllPolling();
    
    // STEP 2: Clear other resources
    this.cache.clear();
    this.eventCallbacks.clear();
    this.inFlightRequests.clear();
    
    // STEP 3: Also call destroy to ensure complete cleanup
    // This is important for hot reload scenarios where instances are recreated
    await this.destroy();
    
    console.log(`[${this.metadata.id}] ✅ Terminated ${dataSourceId} (all timers cleared)`);
  }

  getConfig(): any {
    return this.currentConfig;
  }

  async setConfig(config: any): Promise<void> {
    const oldConfig = { ...this.currentConfig };
    this.currentConfig = { ...this.currentConfig, ...config };
    
    // Update endpoints if provided
    if (config.endpoints) {
      this.endpoints.clear();
      for (const [key, url] of Object.entries(config.endpoints)) {
        this.endpoints.set(key, url as string);
      }
    }
    
    // Normalize polling config: ensure pollingInterval is synced with polling.interval
    if (config.pollingInterval !== undefined && !config.polling) {
      // If pollingInterval is provided but polling object is not, create polling object
      if (!this.currentConfig.polling) {
        this.currentConfig.polling = {
          enabled: true,
          interval: config.pollingInterval
        };
      } else {
        this.currentConfig.polling.interval = config.pollingInterval;
      }
    } else if (config.polling?.interval !== undefined) {
      // If polling.interval is provided, sync pollingInterval
      this.currentConfig.pollingInterval = config.polling.interval;
    }
    
    // Check if polling interval has changed - if so, restart polling
    const oldInterval = oldConfig.polling?.interval || oldConfig.pollingInterval;
    const newInterval = this.currentConfig.polling?.interval || this.currentConfig.pollingInterval;
    const pollingEnabled = this.currentConfig.polling?.enabled !== false; // Default to enabled if not explicitly disabled
    
    // Restart polling if:
    // 1. Polling config is explicitly provided (polling object or pollingInterval), OR
    // 2. The interval has changed, OR
    // 3. Polling was enabled but is now disabled (or vice versa)
    const hasPollingConfig = config.polling !== undefined || config.pollingInterval !== undefined;
    const intervalChanged = oldInterval !== newInterval && newInterval !== undefined;
    const pollingStateChanged = (oldConfig.polling?.enabled !== undefined) && 
                                (oldConfig.polling?.enabled !== pollingEnabled);
    
    // Debug logging
    const dataSourceId = this.currentConfig.id || 'unknown';
    if (hasPollingConfig || intervalChanged || pollingStateChanged) {
      console.log(`[${this.metadata.id}] Polling config change detected for ${dataSourceId}:`, {
        hasPollingConfig,
        intervalChanged: `${oldInterval} -> ${newInterval}`,
        pollingStateChanged,
        pollingEnabled,
        newInterval
      });
    }
    
    if (hasPollingConfig || intervalChanged || pollingStateChanged) {
      // Stop existing polling FIRST to prevent multiple intervals
      this.stopAllPolling();
      
      // Small delay to ensure all intervals are cleared
      await new Promise(resolve => setTimeout(resolve, 10));
      
      // Start polling with new config if enabled
      if (pollingEnabled && newInterval !== undefined && newInterval > 0) {
        // Ensure polling config is properly structured
        if (!this.currentConfig.polling) {
          this.currentConfig.polling = {
            enabled: true,
            interval: newInterval
          };
        } else {
          this.currentConfig.polling.interval = newInterval;
        }
        this.currentConfig.pollingInterval = newInterval;
        
        console.log(`[${this.metadata.id}] ✅ Starting polling for ${dataSourceId} with interval: ${newInterval}ms`);
        await this.startPolling(false); // Don't skip - fetch immediately when restarting
      } else {
        console.log(`[${this.metadata.id}] ⏸️ Polling disabled for ${dataSourceId} (enabled: ${pollingEnabled}, interval: ${newInterval})`);
      }
    }
  }

  validateConfig(config: any): boolean {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    if (!config.endpoints || Object.keys(config.endpoints).length === 0) {
      errors.push('At least one endpoint must be configured');
    } else {
      // Validate endpoint URLs
      for (const [key, url] of Object.entries(config.endpoints)) {
        try {
          new URL(url as string);
        } catch {
          errors.push(`Invalid URL for endpoint ${key}: ${url}`);
        }
      }
    }
    
    if (config.cacheTTL && config.cacheTTL < 0) {
      errors.push('cacheTTL must be a positive number');
    }
    
    if (config.authentication) {
      if (config.authentication.type === 'bearer' && !config.authentication.token) {
        errors.push('Bearer token is required for bearer authentication');
      }
      
      if (config.authentication.type === 'basic' && (!config.authentication.username || !config.authentication.password)) {
        errors.push('Username and password are required for basic authentication');
      }
      
      if (config.authentication.type === 'apiKey' && !config.authentication.apiKey) {
        errors.push('API key is required for API key authentication');
      }
    }
    
    if (config.polling?.enabled && (!config.polling.interval || config.polling.interval < 1000)) {
      warnings.push('Polling interval should be at least 1000ms for performance considerations');
    }
    
    return errors.length === 0;
  }

  // Start polling for all endpoints
  private async startPolling(skipInitialFetch: boolean = false): Promise<void> {
    const config = this.getConfig();
    
    if (!config.polling?.enabled) {
      return;
    }
    
    for (const [endpointKey, endpointUrl] of this.endpoints.entries()) {
      await this.startEndpointPolling(endpointKey, endpointUrl, skipInitialFetch);
    }
  }

  // Start polling for a specific endpoint
  private async startEndpointPolling(endpointKey: string, _endpointUrl: string, skipInitialFetch: boolean = false): Promise<void> {
    // CRITICAL: Stop any existing polling for this endpoint FIRST to prevent duplicate intervals
    if (this.pollingIntervals.has(endpointKey)) {
      console.warn(`[${this.metadata.id}] ⚠️ Stopping existing polling for endpoint ${endpointKey} before starting new one`);
      this.stopEndpointPolling(endpointKey);
      // Small delay to ensure interval is fully cleared
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    
    const config = this.getConfig();
    const intervalMs = config.polling?.interval || config.pollingInterval || 30000;
    
    // Validate interval
    if (!intervalMs || intervalMs < 100) {
      console.error(`[${this.metadata.id}] ❌ Invalid polling interval: ${intervalMs}ms (minimum: 100ms)`);
      return;
    }
    
    // Debug logging
    const dataSourceId = config.id || 'unknown';
    console.log(`[${this.metadata.id}] 🚀 Starting polling for ${dataSourceId} (endpoint: ${endpointKey}) with interval: ${intervalMs}ms`);
    
    // Fetch data immediately when polling starts - but only if not skipped
    // Skip initial fetch during initialization since fetchData() will be called immediately after
    // This prevents duplicate requests when the instance is first created
    if (!skipInitialFetch) {
      try {
        await this.fetchDataAndNotify(endpointKey, config);
      } catch (err) {
        console.error(`[${this.metadata.id}] ❌ Initial fetch error for endpoint ${endpointKey}:`, err);
      }
    }
    
    // Then set up interval for subsequent fetches
    // Use a named function to make debugging easier
    const pollFunction = async () => {
      await this.fetchDataAndNotify(endpointKey, config);
    };
    
    const interval = setInterval(pollFunction, intervalMs);
    this.pollingIntervals.set(endpointKey, interval);
    
    console.log(`[${this.metadata.id}] ✅ Polling timer started for ${dataSourceId} (endpoint: ${endpointKey}, interval: ${intervalMs}ms)`);
  }
  
  /**
   * Helper method to fetch data and notify subscribers
   * 
   * **Event Flow**: This method is used during polling operations to emit events
   * for asynchronous data updates. Events are emitted here for decoupled communication.
   * 
   * Direct callbacks (via notifySubscribers) are also called for parent-child direct communication.
   * 
   * @param endpointKey - Endpoint key to fetch
   * @param config - Optional configuration containing data source ID. If not provided, uses current config from getConfig()
   * @see docs/DATA_EVENT_SEPARATION.md for data flow vs event flow separation
   */
  private async fetchDataAndNotify(endpointKey: string, config?: any): Promise<void> {
    try {
      const response = await this.fetchData({ endpoint: endpointKey });
      if (response.data && !response.errors) {
        // Direct callback notification (direct data flow for callbacks)
        // This is for parent-child direct communication (e.g., Panel → Child plugins)
        this.notifySubscribers(response.data);
        
        // Event emission for asynchronous, decoupled updates (event flow)
        // This allows PluginRenderer and other plugins to listen to polling updates
        // Use provided config or fall back to current config to ensure we have the ID
        const currentConfig = config || this.getConfig();
        if (currentConfig && currentConfig.id) {
          const { eventBus } = await import('@/core/event-bus');
          eventBus.emitTyped({
            type: 'data:updated',
            timestamp: Date.now(),
            source: this.metadata.id,
            pluginId: currentConfig.id,
            data: response.data,
            correlationId: `poll-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
          });
        } else {
          console.warn(`[${this.metadata.id}] No config.id available, cannot emit event. Config:`, currentConfig);
        }
      }
    } catch (error) {
      console.error(`[${this.metadata.id}] Polling error for endpoint ${endpointKey}:`, error);
    }
  }

  // Stop polling for a specific endpoint
  private stopEndpointPolling(endpointKey: string): void {
    const interval = this.pollingIntervals.get(endpointKey);
    if (interval) {
      clearInterval(interval);
      this.pollingIntervals.delete(endpointKey);
      const config = this.getConfig();
      const dataSourceId = config.id || 'unknown';
      console.log(`[${this.metadata.id}] ⏹️ Stopped polling for ${dataSourceId} (endpoint: ${endpointKey})`);
    }
  }

  // Stop all polling
  private stopAllPolling(): void {
    const count = this.pollingIntervals.size;
    if (count > 0) {
      const config = this.getConfig();
      const dataSourceId = config.id || 'unknown';
      console.log(`[${this.metadata.id}] ⏹️ Stopping all polling for ${dataSourceId} (${count} active timer(s))`);
      
      // STEP 1: Clear all intervals FIRST
      for (const [endpointKey, interval] of this.pollingIntervals.entries()) {
        if (interval) {
          clearInterval(interval);
          console.log(`[${this.metadata.id}]   - Cleared interval for endpoint: ${endpointKey}`);
        }
      }
      
      // STEP 2: Clear the map to ensure no references remain
      this.pollingIntervals.clear();
      
      // STEP 3: Double-check: verify all intervals are cleared
      if (this.pollingIntervals.size > 0) {
        console.warn(`[${this.metadata.id}] ⚠️ Warning: ${this.pollingIntervals.size} intervals still in map after clear`);
        // Force clear all remaining intervals
        for (const [endpointKey, interval] of this.pollingIntervals.entries()) {
          if (interval) {
            clearInterval(interval);
            console.log(`[${this.metadata.id}]   - Force cleared remaining interval for endpoint: ${endpointKey}`);
          }
        }
        this.pollingIntervals.clear(); // Force clear map again
      }
      
      console.log(`[${this.metadata.id}] ✅ All polling timers cleared for ${dataSourceId}`);
    }
  }

  private buildUrl(baseUrl: string, query?: any): string {
    if (!query || Object.keys(query).length === 0) {
      return baseUrl;
    }
    
    const url = new URL(baseUrl);
    
    // Remove endpoint parameter from query string
    const { endpoint, ...params } = query;
    
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) {
        if (Array.isArray(value)) {
          value.forEach(v => url.searchParams.append(key, String(v)));
        } else {
          url.searchParams.append(key, String(value));
        }
      }
    }
    
    return url.toString();
  }

  private buildHeaders(): HeadersInit {
    const headers: Record<string, string> = {
      ...this.getConfig().headers
    };
    
    // Add authentication headers
    if (this.getConfig().authentication) {
      const auth = this.getConfig().authentication;
      
      switch (auth.type) {
        case 'bearer':
          if (auth.token) {
            headers['Authorization'] = `Bearer ${auth.token}`;
          }
          break;
        case 'basic':
          if (auth.username && auth.password) {
            const credentials = btoa(`${auth.username}:${auth.password}`);
            headers['Authorization'] = `Basic ${credentials}`;
          }
          break;
        case 'apiKey':
          if (auth.apiKey) {
            headers[auth.header || 'X-API-Key'] = auth.apiKey;
          }
          break;
      }
    }
    
    return headers;
  }

  private async makeRequest(url: string, query?: any): Promise<Response> {
    const options: RequestInit = {
      method: query?.method || 'GET',
      headers: this.buildHeaders()
    };
    
    if (query?.body) {
      options.body = JSON.stringify(query.body);
    }
    
    let lastError: Error | null = null;
    const maxAttempts = this.getConfig().retry?.attempts || 3;
    const delay = this.getConfig().retry?.delay || 1000;
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await fetch(url, options);
        
        // If response is successful, return it
        if (response.ok) {
          return response;
        }
        
        // If it's a client error (4xx), don't retry
        if (response.status >= 400 && response.status < 500) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        // For server errors (5xx), throw to trigger retry
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      } catch (error) {
        lastError = error as Error;
        console.warn(`Request attempt ${attempt}/${maxAttempts} failed:`, error);
        
        // If this is the last attempt, rethrow the error
        if (attempt === maxAttempts) {
          throw lastError;
        }
        
        // Wait before retrying
        await new Promise(resolve => setTimeout(resolve, delay * attempt)); // Exponential backoff
      }
    }
    
    throw lastError || new Error('Request failed after all retry attempts');
  }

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

  private inferSchema(sample: any): DataSchema {
    const fields: FieldSchema[] = [];
    
    if (sample && typeof sample === 'object') {
      for (const [key, value] of Object.entries(sample)) {
        fields.push({
          name: key,
          type: this.inferType(value),
          nullable: value === null || value === undefined,
          description: `Field ${key} from HTTP API response`
        });
      }
    }
    
    return {
      fields,
      metadata: {
        source: 'http-api',
        inferred: true,
        sampleSize: 1,
        timestamp: Date.now()
      }
    };
  }

  private inferType(value: any): FieldSchema['type'] {
    if (Array.isArray(value)) return 'array';
    if (value === null) return 'string';
    switch (typeof value) {
      case 'string': 
        // Check for common formats
        if (/^\d{4}-\d{2}-\d{2}/.test(value) && !isNaN(Date.parse(value))) {
          return 'date';
        }
        if (/^-?\d+\.?\d*$/.test(value) && !isNaN(parseFloat(value))) {
          return 'number';
        }
        return 'string';
      case 'number': return 'number';
      case 'boolean': return 'boolean';
      case 'object': return 'object';
      default: return 'string';
    }
  }

  private applyTransformation(data: any, transformation: any): any {
    if (!transformation || !transformation.type) return data;
    
    switch (transformation.type) {
      case 'filter':
        return this.filterData(data, transformation.config);
      case 'sort':
        return this.sortData(data, transformation.config);
      case 'aggregate':
        return this.aggregateData(data, transformation.config);
      case 'map':
        return this.mapData(data, transformation.config);
      case 'pagination':
        return this.paginateData(data, transformation.config);
      case 'select':
        return this.selectFields(data, transformation.config);
      default:
        console.warn(`Unknown transformation type: ${transformation.type}`);
        return data;
    }
  }

  private filterData(data: any, config: any): any {
    if (!Array.isArray(data)) return data;
    
    return data.filter(item => {
      if (!config || !config.conditions) return true;
      
      for (const condition of config.conditions) {
        if (!condition.field || condition.operator === undefined) continue;
        
        const value = this.getNestedValue(item, condition.field);
        
        switch (condition.operator) {
          case 'equals': 
            return value === condition.value;
          case 'notEquals': 
            return value !== condition.value;
          case 'contains': 
            return String(value).includes(condition.value);
          case 'greaterThan': 
            return value > condition.value;
          case 'lessThan': 
            return value < condition.value;
          case 'in': 
            return Array.isArray(condition.value) && condition.value.includes(value);
          default: 
            return true;
        }
      }
      return true;
    });
  }

  private sortData(data: any, config: any): any {
    if (!Array.isArray(data)) return data;
    if (!config || !config.field) return data;
    
    return [...data].sort((a, b) => {
      const aValue = this.getNestedValue(a, config.field);
      const bValue = this.getNestedValue(b, config.field);
      
      if (config.direction === 'desc') {
        return aValue < bValue ? 1 : aValue > bValue ? -1 : 0;
      } else {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      }
    });
  }

  private aggregateData(data: any, config: any): any {
    if (!Array.isArray(data)) return data;
    
    const groups = new Map();
    
    for (const item of data) {
      const groupKey = config?.groupBy ? this.getNestedValue(item, config.groupBy) : 'all';
      
      if (!groups.has(groupKey)) {
        groups.set(groupKey, []);
      }
      
      groups.get(groupKey).push(item);
    }
    
    const result = [];
    
    for (const [groupKey, groupItems] of groups.entries()) {
      const aggregated: any = { group: groupKey };
      
      if (config?.aggregations) {
        for (const aggregation of config.aggregations) {
          if (!aggregation.field || !aggregation.type) continue;
          
          const values = groupItems.map((item: any) => this.getNestedValue(item, aggregation.field));
          const numericValues = values.filter((v: any) => typeof v === 'number');
          
          switch (aggregation.type) {
            case 'sum':
              aggregated[aggregation.as || `${aggregation.field}_sum`] = 
                numericValues.reduce((sum: number, val: number) => sum + val, 0);
              break;
            case 'average':
              const sum = numericValues.reduce((total: number, val: number) => total + val, 0);
              aggregated[aggregation.as || `${aggregation.field}_avg`] = 
                numericValues.length > 0 ? sum / numericValues.length : 0;
              break;
            case 'count':
              aggregated[aggregation.as || 'count'] = values.length;
              break;
            case 'min':
              aggregated[aggregation.as || `${aggregation.field}_min`] = 
                numericValues.length > 0 ? Math.min(...numericValues) : 0;
              break;
            case 'max':
              aggregated[aggregation.as || `${aggregation.field}_max`] = 
                numericValues.length > 0 ? Math.max(...numericValues) : 0;
              break;
          }
        }
      }
      
      result.push(aggregated);
    }
    
    return result;
  }

  private mapData(data: any, config: any): any {
    if (!Array.isArray(data)) return data;
    
    return data.map(item => {
      const newItem: any = {};
      
      if (config?.mappings) {
        for (const mapping of config.mappings) {
          if (mapping.from && mapping.to) {
            newItem[mapping.to] = this.getNestedValue(item, mapping.from);
          }
        }
      }
      
      return newItem;
    });
  }

  private paginateData(data: any, config: any): any {
    if (!Array.isArray(data)) return data;
    
    const page = config?.page || 1;
    const pageSize = config?.pageSize || 10;
    const startIndex = (page - 1) * pageSize;
    
    return {
      data: data.slice(startIndex, startIndex + pageSize),
      pagination: {
        page,
        pageSize,
        total: data.length,
        totalPages: Math.ceil(data.length / pageSize)
      }
    };
  }

  private selectFields(data: any, config: any): any {
    if (!Array.isArray(data)) return data;
    
    return data.map(item => {
      const selected: any = {};
      
      if (config?.fields) {
        for (const field of config.fields) {
          selected[field] = this.getNestedValue(item, field);
        }
      }
      
      return selected;
    });
  }

  private getNestedValue(obj: any, path: string): any {
    if (!obj || !path) return undefined;
    
    return path.split('.').reduce((current, key) => {
      if (current === null || current === undefined) return undefined;
      return current[key];
    }, obj);
  }

  async update(_data: any, config?: any): Promise<void> {
    const mergedConfig = { ...this.getConfig(), ...config };
    
    // If polling config is being updated, ensure it's properly structured
    if (config?.polling || config?.pollingInterval) {
      // Ensure polling config is properly structured
      if (!mergedConfig.polling) {
        mergedConfig.polling = {
          enabled: true,
          interval: config.pollingInterval || mergedConfig.pollingInterval || 30000
        };
      } else if (config.pollingInterval) {
        // Update interval if pollingInterval is provided directly
        mergedConfig.polling.interval = config.pollingInterval;
      }
    }
    
    await this.setConfig(mergedConfig);
  }

  async destroy(): Promise<void> {
    // Clear polling intervals
    this.pollingIntervals.forEach(interval => clearInterval(interval));
    this.pollingIntervals.clear();
    
    // Clear cache
    this.cache.clear();
    
    // Clear in-flight requests
    this.inFlightRequests.clear();
    
    // Clear endpoints
    this.endpoints.clear();
  }
}