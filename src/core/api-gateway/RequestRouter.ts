/**
 * Request Router
 * 
 * Handles request routing, load balancing, and service discovery
 * for the API Gateway.
 */

import { Request, Response } from 'express';
import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';

export interface RoutingConfig {
  services: ServiceConfig[];
  loadBalancing: 'round-robin' | 'least-connections' | 'random';
  timeout?: number;
  retries?: number;
  circuitBreaker?: {
    enabled: boolean;
    failureThreshold: number;
    recoveryTimeout: number;
  };
}

export interface ServiceConfig {
  name: string;
  baseUrl: string;
  routes: string[];
  healthCheck?: string;
  timeout?: number;
  retries?: number;
  weight?: number;
  metadata?: Record<string, any>;
}

export interface ServiceStatus {
  name: string;
  healthy: boolean;
  lastCheck: number;
  responseTime: number;
  errorCount: number;
  successCount: number;
}

export interface RouteMatch {
  service: ServiceConfig;
  path: string;
  params: Record<string, string>;
}

export class RequestRouter {
  private config: RoutingConfig;
  private services: Map<string, ServiceConfig> = new Map();
  private serviceStatus: Map<string, ServiceStatus> = new Map();
  // private roundRobinIndex: Map<string, number> = new Map();
  private httpClients: Map<string, AxiosInstance> = new Map();
  private initialized = false;

  constructor(config: RoutingConfig) {
    this.config = config;
  }

  /**
   * Initialize the request router
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    try {
      console.log('🔄 Initializing Request Router...');

      // Register services
      for (const service of this.config.services) {
        await this.registerService(service);
      }

      // Start health checks
      this.startHealthChecks();

      this.initialized = true;
      console.log('✅ Request Router initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize Request Router:', error);
      throw error;
    }
  }

  /**
   * Register a service
   */
  async registerService(service: ServiceConfig): Promise<void> {
    this.services.set(service.name, service);
    
    // Initialize service status
    this.serviceStatus.set(service.name, {
      name: service.name,
      healthy: true,
      lastCheck: Date.now(),
      responseTime: 0,
      errorCount: 0,
      successCount: 0
    });

    // Create HTTP client for service
    const httpClient = axios.create({
      baseURL: service.baseUrl,
      timeout: service.timeout || this.config.timeout || 10000,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'API-Gateway/1.0'
      }
    });

    // Add request/response interceptors
    this.addInterceptors(httpClient, service.name);
    
    this.httpClients.set(service.name, httpClient);

    console.log(`📝 Registered service: ${service.name} -> ${service.baseUrl}`);
  }

  /**
   * Find route for request
   */
  findRoute(path: string): RouteMatch | null {
    for (const service of this.services.values()) {
      for (const route of service.routes) {
        const match = this.matchRoute(path, route);
        if (match) {
          return {
            service,
            path: match.path,
            params: match.params
          };
        }
      }
    }
    return null;
  }

  /**
   * Forward request to appropriate service
   */
  async forwardRequest(req: Request, res: Response, route: RouteMatch): Promise<void> {
    try {
      const service = route.service;
      const httpClient = this.httpClients.get(service.name);
      
      if (!httpClient) {
        throw new Error(`HTTP client not found for service: ${service.name}`);
      }

      // Check if service is healthy
      const status = this.serviceStatus.get(service.name);
      if (!status?.healthy) {
        throw new Error(`Service ${service.name} is not healthy`);
      }

      // Prepare request config
      const requestConfig: AxiosRequestConfig = {
        method: req.method as any,
        url: route.path,
        params: req.query,
        data: req.body,
        headers: {
          ...req.headers,
          'x-forwarded-for': req.ip || req.connection.remoteAddress,
          'x-forwarded-proto': req.protocol,
          'x-forwarded-host': req.get('host')
        }
      };

      // Add route parameters
      if (Object.keys(route.params).length > 0) {
        requestConfig.url = this.replaceParams(route.path, route.params);
      }

      const startTime = Date.now();
      
      // Make request with retries
      const response = await this.makeRequestWithRetries(httpClient, requestConfig, service);
      
      const responseTime = Date.now() - startTime;
      
      // Update service status
      this.updateServiceStatus(service.name, true, responseTime);

      // Forward response
      res.status(response.status);
      
      // Copy response headers
      Object.entries(response.headers).forEach(([key, value]) => {
        if (typeof value === 'string') {
          res.set(key, value);
        }
      });

      res.json(response.data);
      
    } catch (error) {
      console.error(`Request forwarding error for ${route.service.name}:`, error);
      
      // Update service status
      this.updateServiceStatus(route.service.name, false, 0);
      
      res.status(502).json({
        error: 'Bad Gateway',
        message: `Failed to forward request to ${route.service.name}`,
        service: route.service.name
      });
    }
  }

  /**
   * Match route pattern
   */
  private matchRoute(path: string, pattern: string): { path: string; params: Record<string, string> } | null {
    // Convert pattern to regex
    const regexPattern = pattern
      .replace(/\*/g, '.*')
      .replace(/:([a-zA-Z0-9_]+)/g, '(?<$1>[^/]+)');
    
    const regex = new RegExp(`^${regexPattern}$`);
    const match = path.match(regex);
    
    if (!match) {
      return null;
    }

    return {
      path: pattern,
      params: match.groups || {}
    };
  }

  /**
   * Replace parameters in path
   */
  private replaceParams(path: string, params: Record<string, string>): string {
    let result = path;
    for (const [key, value] of Object.entries(params)) {
      result = result.replace(`:${key}`, value);
    }
    return result;
  }

  /**
   * Make request with retries
   */
  private async makeRequestWithRetries(
    httpClient: AxiosInstance,
    config: AxiosRequestConfig,
    service: ServiceConfig
  ): Promise<any> {
    const maxRetries = service.retries || this.config.retries || 3;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response = await httpClient.request(config);
        return response;
      } catch (error) {
        lastError = error as Error;
        
        if (attempt < maxRetries) {
          // Wait before retry (exponential backoff)
          const delay = Math.min(1000 * Math.pow(2, attempt), 5000);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw lastError || new Error('Request failed after all retries');
  }

  /**
   * Add HTTP client interceptors
   */
  private addInterceptors(httpClient: AxiosInstance, serviceName: string): void {
    // Request interceptor
    httpClient.interceptors.request.use(
      (config) => {
        console.log(`📤 Forwarding request to ${serviceName}: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        console.error(`❌ Request interceptor error for ${serviceName}:`, error);
        return Promise.reject(error);
      }
    );

    // Response interceptor
    httpClient.interceptors.response.use(
      (response) => {
        console.log(`📥 Response from ${serviceName}: ${response.status}`);
        return response;
      },
      (error) => {
        console.error(`❌ Response interceptor error for ${serviceName}:`, error);
        return Promise.reject(error);
      }
    );
  }

  /**
   * Update service status
   */
  private updateServiceStatus(serviceName: string, success: boolean, responseTime: number): void {
    const status = this.serviceStatus.get(serviceName);
    if (!status) return;

    if (success) {
      status.successCount++;
      status.responseTime = (status.responseTime + responseTime) / 2; // Moving average
    } else {
      status.errorCount++;
    }

    status.lastCheck = Date.now();
    this.serviceStatus.set(serviceName, status);
  }

  /**
   * Start health checks
   */
  private startHealthChecks(): void {
    setInterval(async () => {
      for (const service of this.services.values()) {
        if (service.healthCheck) {
          await this.performHealthCheck(service);
        }
      }
    }, 30000); // Check every 30 seconds
  }

  /**
   * Perform health check for service
   */
  private async performHealthCheck(service: ServiceConfig): Promise<void> {
    try {
      const httpClient = this.httpClients.get(service.name);
      if (!httpClient) return;

      const startTime = Date.now();
      const response = await httpClient.get(service.healthCheck!, { timeout: 5000 });
      const responseTime = Date.now() - startTime;

      const status = this.serviceStatus.get(service.name);
      if (status) {
        status.healthy = response.status >= 200 && response.status < 300;
        status.lastCheck = Date.now();
        status.responseTime = responseTime;
        this.serviceStatus.set(service.name, status);
      }

      console.log(`🏥 Health check for ${service.name}: ${status?.healthy ? '✅' : '❌'}`);
    } catch (error) {
      console.error(`❌ Health check failed for ${service.name}:`, error);
      
      const status = this.serviceStatus.get(service.name);
      if (status) {
        status.healthy = false;
        status.lastCheck = Date.now();
        this.serviceStatus.set(service.name, status);
      }
    }
  }

  /**
   * Get service status
   */
  getServiceStatus(serviceName: string): ServiceStatus | null {
    return this.serviceStatus.get(serviceName) || null;
  }

  /**
   * Get all service statuses
   */
  getAllServiceStatuses(): ServiceStatus[] {
    return Array.from(this.serviceStatus.values());
  }

  /**
   * Get registered services
   */
  getServices(): ServiceConfig[] {
    return Array.from(this.services.values());
  }
}
