import { BasePlugin } from '../../../base/BasePlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

export default class HttpApiPlugin extends BasePlugin {
  readonly metadata: PluginMetadata = {
    id: 'http-api-plugin',
    name: 'HTTP API Plugin',
    version: '1.0.0',
    type: 'control' as PluginType,
    description: 'Fetches data from HTTP APIs for visualization components',
    author: 'Visualization Platform Team',
    capabilities: ['fetch-data', 'transform-data', 'cache-data', 'real-time-updates', 'polling'],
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
  
  // Plugin state
  private endpoints: Map<string, string> = new Map();
  private cache: Map<string, { data: any; timestamp: number }> = new Map();
  private eventCallbacks: Set<(data: any) => void> = new Set();
  private pollingIntervals: Map<string, number> = new Map();

  constructor() {
    super();
  }
  
  // Plugin manifest
  manifest: PluginManifest = {
    id: this.id,
    name: this.name,
    version: this.version,
    type: this.type,
    category: this.category,
    entry: './index.js',
    description: 'Fetches data from HTTP APIs for visualization components',
    author: 'Visualization Platform Team',
    capabilities: ['fetch-data', 'transform-data', 'cache-data', 'real-time-updates', 'polling'],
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
          default: 30000
        },
        authentication: {
          type: 'object',
          properties: {
            type: { 
              type: 'string', 
              enum: ['bearer', 'basic', 'apiKey', 'none'],
              default: 'none'
            },
            token: { type: 'string' },
            username: { type: 'string' },
            password: { type: 'string' },
            apiKey: { type: 'string' },
            header: { type: 'string', default: 'X-API-Key' }
          }
        },
        headers: {
          type: 'object',
          additionalProperties: { type: 'string' },
          default: {
            'Content-Type': 'application/json'
          }
        },
        retry: {
          type: 'object',
          properties: {
            attempts: { type: 'number', default: 3 },
            delay: { type: 'number', default: 1000 }
          },
          default: {
            attempts: 3,
            delay: 1000
          }
        },
        polling: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean', default: false },
            interval: { type: 'number', default: 5000 }
          }
        }
      },
      required: ['endpoints']
    },
    defaultConfig: {
      endpoints: {},
      cacheTTL: 30000,
      headers: {
        'Content-Type': 'application/json'
      },
      retry: {
        attempts: 3,
        delay: 1000
      },
      polling: {
        enabled: false,
        interval: 5000
      }
    }
  };

  async initialize(config?: any): Promise<void> {
    console.log(`[${this.metadata.id}] Initializing with config:`, config);
    this.setConfig(config || {});
    
    // Set up endpoints
    const currentConfig = this.getConfig();
    if (currentConfig.endpoints) {
      for (const [key, url] of Object.entries(currentConfig.endpoints)) {
        this.endpoints.set(key, url as string);
      }
    }
    
    // Start polling if enabled
    if (currentConfig.polling?.enabled) {
      this.startPolling();
    }
    
    console.log(`[${this.metadata.id}] HttpApiPlugin initialized with ${this.endpoints.size} endpoints`);
  }

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    // Data source plugins don't render UI
    console.log(`[${this.metadata.id}] Data source plugin - no UI rendering needed`);
  }

  async fetchData(query?: any): Promise<UnifiedDataResponse> {
    const endpointKey = query?.endpoint || 'default';
    const endpointUrl = this.endpoints.get(endpointKey);
    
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
    
    // Check cache first
    const cacheKey = this.getCacheKey(endpointKey, query);
    const cached = this.cache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.config.cacheTTL) {
      return {
        data: cached.data,
        metadata: {
          source: endpointUrl,
          timestamp: cached.timestamp,
          cached: true
        }
      };
    }
    
    try {
      const url = this.buildUrl(endpointUrl, query);
      const response = await this.makeRequest(url, query);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      // Cache the result
      this.cache.set(cacheKey, {
        data: data,
        timestamp: Date.now()
      });
      
      // Notify subscribers
      this.notifySubscribers(data);
      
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
    } catch (error) {
      this.context?.logger.error(`Failed to fetch data from ${endpointUrl}:`, error);
      
      return {
        data: [],
        metadata: {
          source: endpointUrl,
          timestamp: Date.now()
        },
        errors: [error instanceof Error ? error.message : 'Unknown error occurred']
      };
    }
  }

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
      this.context?.logger.warn('Failed to infer schema from sample data:', error);
    }
    
    // Return empty schema if inference fails
    return {
      fields: [],
      metadata: {
        source: 'http-api',
        inferred: false
      }
    };
  }

  transformData(data: any, transformations: any[]): any {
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
    // Clear cache, event listeners, and polling intervals
    this.cache.clear();
    this.eventCallbacks.clear();
    this.stopAllPolling();
    this.context?.logger.info('HttpApiPlugin terminated');
  }

  getConfig(): any {
    return this.config;
  }

  setConfig(config: any): void {
    this.config = { ...this.config, ...config };
    
    // Update endpoints if provided
    if (config.endpoints) {
      this.endpoints.clear();
      for (const [key, url] of Object.entries(config.endpoints)) {
        this.endpoints.set(key, url as string);
      }
    }
    
    // Restart polling if configuration changed
    if (config.polling) {
      this.stopAllPolling();
      if (config.polling.enabled) {
        this.startPolling();
      }
    }
  }

  validateConfig(config: any): ValidationResult {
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
    
    return {
      isValid: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined,
      warnings: warnings.length > 0 ? warnings : undefined
    };
  }

  // Start polling for all endpoints
  private startPolling(): void {
    if (!this.config.polling?.enabled) return;
    
    for (const [endpointKey, endpointUrl] of this.endpoints.entries()) {
      this.startEndpointPolling(endpointKey, endpointUrl);
    }
  }

  // Start polling for a specific endpoint
  private startEndpointPolling(endpointKey: string, endpointUrl: string): void {
    if (this.pollingIntervals.has(endpointKey)) {
      this.stopEndpointPolling(endpointKey);
    }
    
    const interval = setInterval(async () => {
      try {
        const response = await this.fetchData({ endpoint: endpointKey });
        if (response.data && !response.errors) {
          this.notifySubscribers(response.data);
        }
      } catch (error) {
        this.context?.logger.error(`Polling error for endpoint ${endpointKey}:`, error);
      }
    }, this.config.polling.interval);
    
    this.pollingIntervals.set(endpointKey, interval as unknown as number);
  }

  // Stop polling for a specific endpoint
  private stopEndpointPolling(endpointKey: string): void {
    const interval = this.pollingIntervals.get(endpointKey);
    if (interval) {
      clearInterval(interval);
      this.pollingIntervals.delete(endpointKey);
    }
  }

  // Stop all polling
  private stopAllPolling(): void {
    for (const [endpointKey, interval] of this.pollingIntervals.entries()) {
      clearInterval(interval);
    }
    this.pollingIntervals.clear();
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
      ...this.config.headers
    };
    
    // Add authentication headers
    if (this.config.authentication) {
      const auth = this.config.authentication;
      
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
    const maxAttempts = this.config.retry?.attempts || 3;
    const delay = this.config.retry?.delay || 1000;
    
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
        this.context?.logger.warn(`Request attempt ${attempt}/${maxAttempts} failed:`, error);
        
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
        this.context?.logger.error('Error in data update callback:', error);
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
        this.context?.logger.warn(`Unknown transformation type: ${transformation.type}`);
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

  async update(data: any, config?: any): Promise<void> {
    this.setConfig({ ...this.getConfig(), ...config });
    console.log(`[${this.metadata.id}] Data source plugin updated`);
  }

  async destroy(): Promise<void> {
    // Clear polling intervals
    this.pollingIntervals.forEach(interval => clearInterval(interval));
    this.pollingIntervals.clear();
    
    // Clear cache
    this.cache.clear();
    
    // Clear endpoints
    this.endpoints.clear();
    
    console.log(`[${this.metadata.id}] HttpApiPlugin destroyed`);
  }
}