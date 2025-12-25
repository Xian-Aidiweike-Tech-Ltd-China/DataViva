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

  /**
   * Normalize incoming configuration to ensure endpoints map exists for legacy single endpoint strings.
   *
   * @param config - Raw configuration payload from dashboards or runtime updates.
   * @returns Config object augmented with `endpoints` when only `endpoint` (string) is provided.
   */
  private normalizeEndpointConfig(config?: any): any {
    if (!config) {
      return config;
    }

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
    // Merge config with defaults and normalize (fully abstracted)
    // mergeConfig() automatically merges schema defaults and normalizes structure
    const normalizedConfig = this.normalizeEndpointConfig(config);
    const mergedConfig = this.mergeConfig(normalizedConfig);
    super.setConfig(mergedConfig);
    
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

  /**
   * Validate endpoint and return error response if not found
   * 
   * @private
   */
  private createErrorResponse(endpointKey: string, errorMessage: string): UnifiedDataResponse {
    return {
      data: [],
      metadata: {
        source: `http:${endpointKey}`,
        timestamp: Date.now()
      },
      errors: [errorMessage]
    };
  }

  /**
   * Check if valid cached data exists for the request
   * 
   * @private
   * @returns Cached data if valid, null otherwise
   */
  private checkCache(requestKey: string): { data: any; timestamp: number } | null {
    const cacheConfig = this.getConfig().cache;
    const cacheEnabled = cacheConfig?.enabled !== false; // Default to true if not specified
    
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

  /**
   * Handle cache hit: emit events and return cached response
   * 
   * @private
   */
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

  /**
   * Create a new request promise and execute the HTTP request
   * 
   * @private
   */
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

  /**
   * Execute the actual HTTP request and handle response/errors
   * 
   * @private
   */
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

  /**
   * Process successful HTTP response: cache, notify, emit events
   * 
   * @private
   */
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

  /**
   * Emit data:updated event through the event bus
   * 
   * @private
   */
  private async emitDataUpdatedEvent(data: any, source: 'fetch' | 'cached' | 'poll'): Promise<void> {
    const config = this.getConfig();
    if (!config?.id) {
      return;
    }
    
    const correlationId = `${source}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    let unifiedData: any = this.buildUnifiedDataSet(data, 'http', {
      dataId: config.id,
      dataName: config.id,
      source: (config.endpoints && (config.endpoints.default || Object.values(config.endpoints)[0])) || config.endpoint || 'unknown',
      version: '0.1.0'
    });

    try {
      const { dataPreparationManager } = await import('@/core/data-preparation');
      const steps = Array.isArray((config as any)?.dataPreparations)
        ? (config as any).dataPreparations
            .filter(Boolean)
            .map((s: any) => ({
              pluginId: String(s.pluginId ?? s.plugin ?? ''),
              config: s.config,
              enabled: s.enabled
            }))
            .filter((s: any) => typeof s.pluginId === 'string' && s.pluginId.length > 0)
        : [];

      unifiedData = steps.length > 0
        ? await dataPreparationManager.prepareDataWithSteps(unifiedData, steps)
        : await dataPreparationManager.prepareData(unifiedData);
    } catch (error) {
      console.warn(`[${this.metadata.id}] Data preparation failed for ${config.id}, emitting original data:`, error);
    }
    
    // Use setTimeout for cached data to ensure listeners are registered first
    const emitEvent = () => {
      void this.emitDataUpdated({
        pluginId: config.id,
        data: unifiedData,
        correlationId
      });
    };
    
    if (source === 'cached') {
      setTimeout(emitEvent, 0);
    } else {
      emitEvent();
    }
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

  /**
   * Get the plugin's metadata information.
   * 
   * Returns static metadata describing the plugin's capabilities,
   * id, display name, and supported features.
   * 
   * @returns {object} Plugin metadata object
   * @public
   */
  getMetadata(): object {
    return this.metadata;
  }

  /**
   * Get the schema for the plugin's data.
   * 
   * Infers schema from sample data and returns a DataSchema object.
   * 
   * @returns {Promise<DataSchema>} A promise resolving to the inferred schema.
   * @public
   */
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

  /**
   * Get metadata about the currently configured plugin instance.
   *
   * Returns an object with information such as plugin id, name, version, endpoints, polling state, and caching config.
   *
   * @returns {object} Metadata describing the plugin configuration and runtime details.
   * @public
   * @example
   * ```typescript
   * const meta = plugin.getPluginMetadata();
   * // Example: { id: 'myPlugin', name: 'Http API Plugin', version: '0.1.0', endpoints: ['default'], pollingEnabled: true, cacheTTL: 300000 }
   * ```
   */
  getPluginMetadata(): Record<string, any> {
    const config = this.getConfig();
    return {
      id: config?.id ?? this.metadata?.id ?? 'http-api',
      name: this.metadata?.name ?? 'HTTP API Plugin',
      version: this.metadata?.version,
      endpoints: this.getEndpoints(),
      pollingEnabled: !!config?.polling?.enabled,
      pollingInterval: config?.polling?.interval ?? config?.pollingInterval,
      cacheEnabled: config?.cache?.enabled !== false,
      cacheTTL: config?.cacheTTL,
      authentication: config?.authentication ? { ...config.authentication, token: config.authentication.token ? 'REDACTED' : undefined, password: config.authentication.password ? 'REDACTED' : undefined } : undefined
    };
  }

  /**
   * Apply transformations to the raw data.
   *
   * @param rawData - The raw data to transform.
   * @param sourceType - The type of the source data.
   * @param options - Optional options for the transformation.
   * @returns {Promise<any>} The transformed data.
   */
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

  /**
   * Retrieve the current set of endpoint URLs as an object.
   *
   * @returns {Record<string, string>} An object mapping endpoint keys to their URLs.
   * @public
   * @example
   * ```typescript
   * const endpoints = plugin.getEndpoints();
   * // Example: { default: "https://api.example.com", users: "https://api.example.com/users" }
   * ```
   */
  getEndpoints(): Record<string, string> {
    const result: Record<string, string> = {};
    for (const [key, url] of this.endpoints.entries()) {
      result[key] = url;
    }
    return result;
  }

  /**
   * Apply a series of data transformations to the provided dataset.
   *
   * @param data - The dataset to transform.
   * @param transformations - An array of transformation configurations.
   * @returns {any} The transformed dataset.
   */
  applyTransformations(data: any, transformations: any[]): any {
    let transformed = data;
    
    if (transformations && Array.isArray(transformations)) {
      for (const transformation of transformations) {
        transformed = this.applyTransformation(transformed, transformation);
      }
    }
    
    return transformed;
  }

  /**
   * Get a list of all configured endpoint keys.
   *
   * Returns an array containing all logical keys for endpoints managed by this plugin.
   *
   * @returns {string[]} An array of endpoint keys.
   * @public
   * @example
   * const keys = plugin.getEndpointKeys();
   * // keys might be: ['default', 'users', 'energy-data']
   */
  getEndpointKeys(): string[] {
    return Array.from(this.endpoints.keys());
  }

  /**
   * Get the URL for a specific endpoint key.
   *
   * Retrieves the URL currently associated with a provided endpoint key.
   * If the key does not exist, returns undefined.
   *
   * @param {string} endpointKey - The logical endpoint key (e.g., 'default', 'users').
   * @returns {string | undefined} The URL string or undefined if not found.
   * @public
   * @example
   * const url = plugin.getEndpointUrl('default');
   */
  getEndpointUrl(endpointKey: string): string | undefined {
    return this.endpoints.get(endpointKey);
  }

  /**
   * Set (register or update) the URL for a specific endpoint key.
   *
   * Associates the provided URL with the given endpoint key. If the key already exists,
   * the URL will be updated. If it does not exist, the endpoint will be added.
   *
   * @param {string} endpointKey - The logical endpoint key (e.g., 'default', 'users').
   * @param {string} url - The endpoint URL to associate with the key.
   * @public
   * @example
   * plugin.setEndpointUrl('energy-data', 'https://api.example.com/energy');
   */
  setEndpointUrl(endpointKey: string, url: string): void {
    this.endpoints.set(endpointKey, url);
  }

  /**
   * Remove an endpoint key and its associated URL from the plugin.
   *
   * Deletes the given endpoint key from the endpoint mapping. If the key does not exist,
   * this method has no effect.
   *
   * @param {string} endpointKey - The logical endpoint key to remove.
   * @public
   * @example
   * plugin.removeEndpoint('users');
   */
  removeEndpoint(endpointKey: string): void {
    this.endpoints.delete(endpointKey);
  }

  /**
   * Register a callback that runs whenever fresh data is available.
   *
   * @param callback - Function invoked with the latest dataset.
   */
  onDataUpdate(callback: (data: any) => void): void {
    this.eventCallbacks.add(callback);
  }

  /**
   * Unregister a previously added data update callback.
   *
   * @param callback - Callback reference returned to `onDataUpdate`.
   */
  offDataUpdate(callback: (data: any) => void): void {
    this.eventCallbacks.delete(callback);
  }

  /**
   * Execute the data source by delegating to `fetchData`.
   *
   * @param data - Optional payload forwarded to `fetchData`.
   * @returns Unified data response or raw data depending on config.
   */
  async execute(data?: any): Promise<any> {
    return this.fetchData(data);
  }

  /**
   * Stop polling, clear caches, and destroy plugin resources.
   *
   * Ensures timers are cleared before destroying to avoid stray callbacks.
   */
  async terminate(): Promise<void> {
    const config = this.getConfig();
    const dataSourceId = config?.id || 'unknown';
    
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
  /**
   * Get the current merged and normalized plugin configuration.
   *
   * @returns {any} The current configuration object representing the latest effective config state.
   */
  getConfig(): any {
    return super.getConfig();
  }

  /**
   * Deeply merge the provided new configuration into the current configuration, 
   * preserving existing values for properties not present in newConfig.
   *
   * For every property in newConfig, if both currentConfig and newConfig have a property value
   * that is a plain object, they are recursively merged. Arrays are replaced, not merged.
   *
   * @param {any} currentConfig - The existing configuration object.
   * @param {any} newConfig - The new, partial configuration object to merge in.
   * @returns {any} The resulting deeply merged configuration object.
   */
  protected mergeConfigWithPreservation(currentConfig: any, newConfig: any): any {
    // Deep merge for preservation: both objects must be present
    if (!currentConfig) return { ...(newConfig || {}) };
    if (!newConfig) return { ...currentConfig };

    const merged: any = Array.isArray(currentConfig) ? [...currentConfig] : { ...currentConfig };
    for (const key of Object.keys(newConfig)) {
      const incoming = newConfig[key];
      const existing = currentConfig[key];
      // Deep merge for plain objects
      if (
        incoming &&
        typeof incoming === 'object' &&
        !Array.isArray(incoming) &&
        existing &&
        typeof existing === 'object' &&
        !Array.isArray(existing)
      ) {
        merged[key] = this.mergeConfigWithPreservation(existing, incoming);
      } else {
        merged[key] = incoming;
      }
    }
    return merged;
  }

  /**
   * Override base setConfig to preserve nested values and manage polling state.
   *
   * @param config - Partial configuration payload from dashboards/runtime.
   */
  async setConfig(config: any): Promise<void> {
    const oldConfig = { ...this.getConfig() };
    
    // Merge config with preservation of existing values (fully abstracted)
    // This ensures nested objects are deeply merged, not replaced
    const normalizedIncomingConfig = this.normalizeEndpointConfig(config);
    const mergedConfig = this.mergeConfigWithPreservation(this.getConfig() || {}, normalizedIncomingConfig);
    super.setConfig(mergedConfig);
    
    this.refreshEndpointsFromConfig(normalizedIncomingConfig);
    
    // Config normalization is now handled by mergeConfigWithPreservation
    // No need to manually sync pollingInterval/polling.interval
    
    // Get current config after merge
    const currentConfig = this.getConfig();
    
    await this.handlePollingConfigChanges(oldConfig, currentConfig, normalizedIncomingConfig);
  }

  /**
   * Refresh the in-memory endpoints map from the latest config payload.
   */
  private refreshEndpointsFromConfig(config?: any): void {
    if (!config?.endpoints) {
      return;
    }

    this.endpoints.clear();
    for (const [key, url] of Object.entries(config.endpoints)) {
      this.endpoints.set(key, url as string);
    }
  }

  /**
   * Compare old/new polling configs and restart/stop timers when needed.
   */
  private async handlePollingConfigChanges(oldConfig: any, currentConfig: any, incomingConfig: any): Promise<void> {
    const oldInterval = oldConfig.polling?.interval || oldConfig.pollingInterval;
    const newInterval = currentConfig.polling?.interval || currentConfig.pollingInterval;
    const pollingEnabled = currentConfig.polling?.enabled !== false;
    const hasPollingConfig = incomingConfig?.polling !== undefined || incomingConfig?.pollingInterval !== undefined;
    const intervalChanged = oldInterval !== newInterval && newInterval !== undefined;
    const pollingStateChanged =
      oldConfig.polling?.enabled !== undefined && oldConfig.polling?.enabled !== pollingEnabled;

    const dataSourceId = currentConfig.id || 'unknown';
    if (hasPollingConfig || intervalChanged || pollingStateChanged) {
      console.log(`[${this.metadata.id}] Polling config change detected for ${dataSourceId}:`, {
        hasPollingConfig,
        intervalChanged: `${oldInterval} -> ${newInterval}`,
        pollingStateChanged,
        pollingEnabled,
        newInterval
      });
    } else {
      return;
    }

    const wasPollingActive = this.pollingIntervals.size > 0;
    this.stopAllPolling();
    await new Promise(resolve => setTimeout(resolve, 10));

    if (pollingEnabled && newInterval !== undefined && newInterval > 0) {
      const updatedConfig = { ...currentConfig };
      if (!updatedConfig.polling) {
        updatedConfig.polling = { enabled: true, interval: newInterval };
      } else {
        updatedConfig.polling.interval = newInterval;
      }
      updatedConfig.pollingInterval = newInterval;
      super.setConfig(updatedConfig);

      console.log(`[${this.metadata.id}] ✅ Starting polling for ${dataSourceId} with interval: ${newInterval}ms`);
      await this.startPolling(wasPollingActive);
    } else {
      console.log(
        `[${this.metadata.id}] ⏸️ Polling disabled for ${dataSourceId} (enabled: ${pollingEnabled}, interval: ${newInterval})`
      );
    }
  }

  /**
   * Validate user-provided configuration for required fields and constraints.
   *
   * @param config - Configuration object to validate.
   * @returns True when configuration passes validation.
   */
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

  /**
   * Start polling for every registered endpoint.
   *
   * @param skipInitialFetch - When true, skips the first fetch to avoid duplicate requests during initialization.
   */
  private async startPolling(skipInitialFetch: boolean = false): Promise<void> {
    const config = this.getConfig();
    
    if (!config.polling?.enabled) {
      return;
    }
    
    for (const [endpointKey, endpointUrl] of this.endpoints.entries()) {
      await this.startEndpointPolling(endpointKey, endpointUrl, skipInitialFetch);
    }
  }

  /**
   * Start polling logic for a single endpoint key.
   *
   * @param endpointKey - Identifier of the endpoint to poll.
   * @param _endpointUrl - Original endpoint URL (unused, retained for compatibility).
   * @param skipInitialFetch - When true, skips the first fetch to avoid duplicate requests.
   */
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
   * Note: fetchData already emits events, but this method ensures polling operations
   * emit events with 'poll' correlation ID for better traceability.
   * 
   * @param endpointKey - Endpoint key to fetch
   * @param _config - Optional configuration (unused, kept for backward compatibility)
   * @see docs/DATA_EVENT_SEPARATION.md for data flow vs event flow separation
   */
  private async fetchDataAndNotify(endpointKey: string, _config?: any): Promise<void> {
    try {
      const response = await this.fetchData({ endpoint: endpointKey });
      if (response.data && !response.errors) {
        // fetchData already emits events, but for polling we want 'poll' correlation ID
        // So we emit again with the correct source type
        // Note: This may result in two events, but with different correlation IDs for traceability
        await this.emitDataUpdatedEvent(response.data, 'poll');
      }
    } catch (error) {
      console.error(`[${this.metadata.id}] Polling error for endpoint ${endpointKey}:`, error);
    }
  }

  /**
   * Stop polling for a specific endpoint and clear its interval.
   *
   * @param endpointKey - Identifier of the endpoint to stop polling.
   */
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

  /**
   * Stop polling for all endpoints and clear every registered interval.
   */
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

  /**
   * Build the final request URL by appending query parameters.
   *
   * @param baseUrl - Base endpoint URL.
   * @param query - Optional query payload containing params or endpoint override.
   */
  /**
   * Normalize URL by removing duplicate protocol prefixes
   * 
   * @param url - URL string that may contain duplicate protocols
   * @returns Normalized URL string
   * @private
   */
  private normalizeUrl(url: string): string {
    if (!url || typeof url !== 'string') {
      return url;
    }
    
    // Remove duplicate http:// or https:// prefixes
    // Pattern: http://http:// or https://https:// or http://https:// etc.
    const normalized = url.replace(/^(https?:\/\/)+/i, (match) => {
      // Keep only the first protocol
      const protocols = match.match(/(https?:\/\/)/gi);
      return protocols && protocols.length > 0 ? protocols[0] : match;
    });
    
    return normalized;
  }

  private buildUrl(baseUrl: string, query?: any): string {
    // Normalize the base URL first to remove any duplicate protocols
    const normalizedBaseUrl = this.normalizeUrl(baseUrl);
    
    if (!query || Object.keys(query).length === 0) {
      return normalizedBaseUrl;
    }
    
    try {
      const url = new URL(normalizedBaseUrl);
      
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
    } catch (error) {
      // If URL construction fails, return normalized base URL
      console.warn(`[${this.metadata.id}] Invalid URL format: ${normalizedBaseUrl}`, error);
      return normalizedBaseUrl;
    }
  }

  /**
   * Construct request headers including authentication information.
   *
   * @returns Headers object ready to be passed to fetch.
   */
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

  /**
   * Perform the HTTP request with retry logic.
   *
   * @param url - Fully built URL.
   * @param query - Query payload containing method/body overrides.
   * @returns Response object once the request succeeds.
   */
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

  /**
   * Generate a deterministic cache key for an endpoint/query pair.
   *
   * @param endpointKey - Endpoint identifier.
   * @param query - Optional query payload.
   */
  private getCacheKey(endpointKey: string, query?: any): string {
    const queryStr = query ? JSON.stringify(query) : '';
    return `${endpointKey}:${queryStr}`;
  }

  /**
   * Invoke every registered data update callback with the latest payload.
   *
   * @param data - Data to forward to subscribers.
   */
  private notifySubscribers(data: any): void {
    
    for (const callback of this.eventCallbacks) {
      try {
        callback(data);
      } catch (error) {
        console.error('Error in data update callback:', error);
      }
    }
  }

  /**
   * Infer a `DataSchema` object from a sample record.
   *
   * @param sample - Example payload used to determine fields.
   */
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

  /**
   * Infer the most appropriate field type for the provided value.
   *
   * @param value - Value to inspect.
   */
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

  /**
   * Apply a single transformation config to the provided dataset.
   *
   * @param data - Data set to transform.
   * @param transformation - Transformation definition.
   */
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

  /**
   * Apply filter conditions to an array dataset.
   *
   * @param data - Data array to filter.
   * @param config - Filter configuration object.
   */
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

  /**
   * Sort a dataset using the provided configuration.
   *
   * @param data - Data array to sort.
   * @param config - Sorting configuration.
   */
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

  /**
   * Group and aggregate a dataset by the provided configuration.
   *
   * @param data - Data array to aggregate.
   * @param config - Aggregation settings (groupBy, aggregations, etc.).
   */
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

  /**
   * Remap fields of each record into a new object shape.
   *
   * @param data - Data array to map.
   * @param config - Mapping configuration.
   */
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

  /**
   * Paginate the dataset into a slice plus pagination metadata.
   *
   * @param data - Data array to paginate.
   * @param config - Pagination settings (page, pageSize).
   */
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

  /**
   * Project each record to a subset of fields.
   *
   * @param data - Data array to project.
   * @param config - Selection configuration.
   */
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

  /**
   * Retrieve a nested property from an object using dot-notation.
   *
   * @param obj - Source object.
   * @param path - Dot-notation path.
   */
  private getNestedValue(obj: any, path: string): any {
    if (!obj || !path) return undefined;
    
    return path.split('.').reduce((current, key) => {
      if (current === null || current === undefined) return undefined;
      return current[key];
    }, obj);
  }

  /**
   * Update the plugin configuration; data updates are handled by subscribers.
   *
   * @param config - Partial config to merge into the current state.
   */
  async update(config?: any): Promise<void> {
    // Merge config with preservation (fully abstracted)
    // This ensures nested objects are deeply merged and structure is normalized
    await this.setConfig(config);
  }

  /**
   * Dispose of plugin resources and clear all intervals/caches.
   */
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