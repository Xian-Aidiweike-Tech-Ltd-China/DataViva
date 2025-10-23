/**
 * API Monitor
 * 
 * Monitors API performance, health, and provides metrics
 * for the API Gateway.
 */

import { Request, Response, NextFunction } from 'express';

export interface MonitoringConfig {
  enabled: boolean;
  metricsEndpoint: string;
  healthCheckEndpoint: string;
  collectMetrics: boolean;
  logLevel: 'debug' | 'info' | 'warn' | 'error';
}

export interface ApiMetrics {
  requests: {
    total: number;
    successful: number;
    failed: number;
    rate: number; // requests per minute
  };
  responseTime: {
    average: number;
    min: number;
    max: number;
    p95: number;
    p99: number;
  };
  errors: {
    total: number;
    byType: Record<string, number>;
    rate: number; // errors per minute
  };
  services: {
    total: number;
    healthy: number;
    unhealthy: number;
  };
  uptime: number;
  timestamp: number;
}

export interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  services: ServiceHealth[];
  uptime: number;
  timestamp: number;
}

export interface ServiceHealth {
  name: string;
  status: 'healthy' | 'unhealthy';
  responseTime: number;
  lastCheck: number;
  errorRate: number;
}

export class ApiMonitor {
  private config: MonitoringConfig;
  private metrics: ApiMetrics;
  private requestHistory: RequestRecord[] = [];
  private errorHistory: ErrorRecord[] = [];
  private startTime: number;
  private serviceHealth: Map<string, ServiceHealth> = new Map();

  constructor(config: MonitoringConfig) {
    this.config = config;
    this.startTime = Date.now();
    this.metrics = this.initializeMetrics();
    
    // Cleanup old records every 5 minutes
    setInterval(() => {
      this.cleanupOldRecords();
    }, 5 * 60 * 1000);
  }

  /**
   * Create Express middleware for monitoring
   */
  createMiddleware() {
    return (req: Request, res: Response, next: NextFunction) => {
      if (!this.config.enabled) {
        return next();
      }

      const startTime = Date.now();
      
      // Override res.end to capture response metrics
      const originalEnd = res.end;
      const monitor = this; // Capture this context
      res.end = function(chunk?: any, encoding?: any, cb?: () => void) {
        const responseTime = Date.now() - startTime;
        
        // Record request
        monitor.recordRequest({
          method: req.method,
          path: req.path,
          statusCode: res.statusCode,
          responseTime,
          timestamp: startTime,
          ip: req.ip || req.connection.remoteAddress || 'unknown',
          userAgent: req.get('User-Agent') || 'unknown'
        });

        // Call original end
        return originalEnd.call(this, chunk, encoding, cb);
      };

      next();
    };
  }

  /**
   * Record a request
   */
  recordRequest(record: RequestRecord): void {
    if (!this.config.collectMetrics) return;

    this.requestHistory.push(record);
    
    // Update metrics
    this.updateMetrics();
  }

  /**
   * Record an error
   */
  recordError(error: ErrorRecord): void {
    this.errorHistory.push(error);
    this.updateMetrics();
  }

  /**
   * Update service health
   */
  updateServiceHealth(serviceName: string, health: ServiceHealth): void {
    this.serviceHealth.set(serviceName, health);
  }

  /**
   * Get current metrics
   */
  getMetrics(): ApiMetrics {
    this.updateMetrics();
    return { ...this.metrics };
  }

  /**
   * Get health status
   */
  getHealthStatus(): HealthStatus {
    const services = Array.from(this.serviceHealth.values());
    const healthyServices = services.filter(s => s.status === 'healthy').length;
    const totalServices = services.length;
    
    let status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';
    
    if (totalServices === 0) {
      status = 'healthy'; // No services means the gateway itself is healthy
    } else if (healthyServices < totalServices) {
      status = 'degraded';
    }

    return {
      status,
      services,
      uptime: Date.now() - this.startTime,
      timestamp: Date.now()
    };
  }

  /**
   * Get request history
   */
  getRequestHistory(limit?: number): RequestRecord[] {
    const history = [...this.requestHistory].reverse();
    return limit ? history.slice(0, limit) : history;
  }

  /**
   * Get error history
   */
  getErrorHistory(limit?: number): ErrorRecord[] {
    const history = [...this.errorHistory].reverse();
    return limit ? history.slice(0, limit) : history;
  }

  /**
   * Reset metrics
   */
  resetMetrics(): void {
    this.requestHistory = [];
    this.errorHistory = [];
    this.metrics = this.initializeMetrics();
    this.startTime = Date.now();
  }

  /**
   * Initialize metrics
   */
  private initializeMetrics(): ApiMetrics {
    return {
      requests: {
        total: 0,
        successful: 0,
        failed: 0,
        rate: 0
      },
      responseTime: {
        average: 0,
        min: 0,
        max: 0,
        p95: 0,
        p99: 0
      },
      errors: {
        total: 0,
        byType: {},
        rate: 0
      },
      services: {
        total: 0,
        healthy: 0,
        unhealthy: 0
      },
      uptime: 0,
      timestamp: Date.now()
    };
  }

  /**
   * Update metrics based on current data
   */
  private updateMetrics(): void {
    const now = Date.now();
    const oneMinuteAgo = now - 60000;
    
    // Filter recent requests
    const recentRequests = this.requestHistory.filter(r => r.timestamp > oneMinuteAgo);
    const recentErrors = this.errorHistory.filter(e => e.timestamp > oneMinuteAgo);
    
    // Update request metrics
    this.metrics.requests.total = this.requestHistory.length;
    this.metrics.requests.successful = this.requestHistory.filter(r => r.statusCode < 400).length;
    this.metrics.requests.failed = this.requestHistory.filter(r => r.statusCode >= 400).length;
    this.metrics.requests.rate = recentRequests.length;

    // Update response time metrics
    if (this.requestHistory.length > 0) {
      const responseTimes = this.requestHistory.map(r => r.responseTime).sort((a, b) => a - b);
      this.metrics.responseTime.average = responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length;
      this.metrics.responseTime.min = responseTimes[0];
      this.metrics.responseTime.max = responseTimes[responseTimes.length - 1];
      this.metrics.responseTime.p95 = this.percentile(responseTimes, 0.95);
      this.metrics.responseTime.p99 = this.percentile(responseTimes, 0.99);
    }

    // Update error metrics
    this.metrics.errors.total = this.errorHistory.length;
    this.metrics.errors.rate = recentErrors.length;
    
    // Count errors by type
    const errorTypes: Record<string, number> = {};
    this.errorHistory.forEach(error => {
      errorTypes[error.type] = (errorTypes[error.type] || 0) + 1;
    });
    this.metrics.errors.byType = errorTypes;

    // Update service metrics
    const services = Array.from(this.serviceHealth.values());
    this.metrics.services.total = services.length;
    this.metrics.services.healthy = services.filter(s => s.status === 'healthy').length;
    this.metrics.services.unhealthy = services.filter(s => s.status === 'unhealthy').length;

    // Update uptime
    this.metrics.uptime = now - this.startTime;
    this.metrics.timestamp = now;
  }

  /**
   * Calculate percentile
   */
  private percentile(sortedArray: number[], p: number): number {
    const index = Math.ceil(sortedArray.length * p) - 1;
    return sortedArray[Math.max(0, index)];
  }

  /**
   * Cleanup old records
   */
  private cleanupOldRecords(): void {
    const oneHourAgo = Date.now() - 60 * 60 * 1000;
    
    this.requestHistory = this.requestHistory.filter(r => r.timestamp > oneHourAgo);
    this.errorHistory = this.errorHistory.filter(e => e.timestamp > oneHourAgo);
  }

  /**
   * Get performance summary
   */
  getPerformanceSummary(): {
    avgResponseTime: number;
    errorRate: number;
    throughput: number;
    uptime: string;
  } {
    const uptimeMs = Date.now() - this.startTime;
    const uptimeHours = Math.floor(uptimeMs / (1000 * 60 * 60));
    const uptimeMinutes = Math.floor((uptimeMs % (1000 * 60 * 60)) / (1000 * 60));
    
    return {
      avgResponseTime: this.metrics.responseTime.average,
      errorRate: this.metrics.requests.total > 0 
        ? (this.metrics.requests.failed / this.metrics.requests.total) * 100 
        : 0,
      throughput: this.metrics.requests.rate,
      uptime: `${uptimeHours}h ${uptimeMinutes}m`
    };
  }
}

interface RequestRecord {
  method: string;
  path: string;
  statusCode: number;
  responseTime: number;
  timestamp: number;
  ip: string;
  userAgent: string;
}

interface ErrorRecord {
  type: string;
  message: string;
  stack?: string;
  timestamp: number;
  context?: Record<string, any>;
}
