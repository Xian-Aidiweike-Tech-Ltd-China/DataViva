/**
 * Unit tests for ApiMonitor
 * 
 * Tests API monitoring operations including:
 * - Metrics collection
 * - Request recording
 * - Error recording
 * - Service health tracking
 * - Health status calculation
 * - Performance summary
 * - Middleware creation
 * - Cleanup of old records
 * - Response time calculations
 * - Percentile calculations
 */

import { ApiMonitor, MonitoringConfig, ApiMetrics, HealthStatus, ServiceHealth } from '../ApiMonitor';
import { Request, Response, NextFunction } from 'express';

describe('ApiMonitor', () => {
  let apiMonitor: ApiMonitor;
  let config: MonitoringConfig;

  const createMockRequest = (overrides?: Partial<Request>): Request => {
    return {
      method: 'GET',
      path: '/test',
      ip: '127.0.0.1',
      connection: {
        remoteAddress: '127.0.0.1'
      } as any,
      get: jest.fn((header: string) => {
        if (header === 'User-Agent') return 'test-agent';
        return undefined;
      }),
      ...overrides
    } as any;
  };

  const createMockResponse = (): Response => {
    const headers: Record<string, string> = {};
    let statusCode = 200;
    return {
      statusCode,
      set: jest.fn((key: string | Record<string, string>, value?: string) => {
        if (typeof key === 'object') {
          Object.assign(headers, key);
        } else {
          headers[key] = value || '';
        }
        return {} as Response;
      }),
      status: jest.fn((code: number) => {
        statusCode = code;
        return {} as Response;
      }),
      json: jest.fn().mockReturnThis(),
      end: jest.fn((chunk?: any, encoding?: any, cb?: () => void) => {
        if (cb) cb();
        return {} as Response;
      }),
      headers
    } as any;
  };

  beforeEach(() => {
    config = {
      enabled: true,
      metricsEndpoint: '/metrics',
      healthCheckEndpoint: '/health',
      collectMetrics: true,
      logLevel: 'info'
    };
    apiMonitor = new ApiMonitor(config);
  });

  afterEach(() => {
    // Clear any intervals
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  describe('Initialization', () => {
    it('should initialize with config', () => {
      expect(apiMonitor).toBeDefined();
    });

    it('should initialize metrics with default values', () => {
      const metrics = apiMonitor.getMetrics();
      
      expect(metrics.requests.total).toBe(0);
      expect(metrics.requests.successful).toBe(0);
      expect(metrics.requests.failed).toBe(0);
      expect(metrics.requests.rate).toBe(0);
      expect(metrics.responseTime.average).toBe(0);
      expect(metrics.errors.total).toBe(0);
      expect(metrics.services.total).toBe(0);
      expect(metrics.uptime).toBeGreaterThanOrEqual(0);
    });

    it('should set start time on initialization', () => {
      const beforeTime = Date.now();
      const monitor = new ApiMonitor(config);
      const afterTime = Date.now();
      
      const metrics = monitor.getMetrics();
      expect(metrics.uptime).toBeGreaterThanOrEqual(0);
      expect(metrics.uptime).toBeLessThanOrEqual(afterTime - beforeTime + 100);
    });

    it('should initialize with disabled monitoring', () => {
      const disabledConfig: MonitoringConfig = {
        enabled: false,
        metricsEndpoint: '/metrics',
        healthCheckEndpoint: '/health',
        collectMetrics: false,
        logLevel: 'info'
      };
      const disabledMonitor = new ApiMonitor(disabledConfig);
      
      expect(disabledMonitor).toBeDefined();
    });
  });

  describe('Request Recording', () => {
    it('should record a successful request', () => {
      apiMonitor.recordRequest({
        method: 'GET',
        path: '/test',
        statusCode: 200,
        responseTime: 50,
        timestamp: Date.now(),
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      });

      const metrics = apiMonitor.getMetrics();
      expect(metrics.requests.total).toBe(1);
      expect(metrics.requests.successful).toBe(1);
      expect(metrics.requests.failed).toBe(0);
    });

    it('should record a failed request', () => {
      apiMonitor.recordRequest({
        method: 'GET',
        path: '/test',
        statusCode: 500,
        responseTime: 100,
        timestamp: Date.now(),
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      });

      const metrics = apiMonitor.getMetrics();
      expect(metrics.requests.total).toBe(1);
      expect(metrics.requests.successful).toBe(0);
      expect(metrics.requests.failed).toBe(1);
    });

    it('should not record requests when collectMetrics is false', () => {
      const noCollectConfig: MonitoringConfig = {
        ...config,
        collectMetrics: false
      };
      const monitor = new ApiMonitor(noCollectConfig);
      
      monitor.recordRequest({
        method: 'GET',
        path: '/test',
        statusCode: 200,
        responseTime: 50,
        timestamp: Date.now(),
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      });

      const metrics = monitor.getMetrics();
      expect(metrics.requests.total).toBe(0);
    });

    it('should record multiple requests', () => {
      const now = Date.now();
      
      for (let i = 0; i < 5; i++) {
        apiMonitor.recordRequest({
          method: 'GET',
          path: '/test',
          statusCode: 200,
          responseTime: 50 + i * 10,
          timestamp: now + i * 1000,
          ip: '127.0.0.1',
          userAgent: 'test-agent'
        });
      }

      const metrics = apiMonitor.getMetrics();
      expect(metrics.requests.total).toBe(5);
      expect(metrics.requests.successful).toBe(5);
    });

    it('should calculate request rate correctly', () => {
      const now = Date.now();
      
      // Record requests within the last minute
      for (let i = 0; i < 3; i++) {
        apiMonitor.recordRequest({
          method: 'GET',
          path: '/test',
          statusCode: 200,
          responseTime: 50,
          timestamp: now - (30 - i * 10) * 1000, // Within last minute
          ip: '127.0.0.1',
          userAgent: 'test-agent'
        });
      }

      const metrics = apiMonitor.getMetrics();
      expect(metrics.requests.rate).toBe(3);
    });

    it('should exclude old requests from rate calculation', () => {
      const now = Date.now();
      
      // Record old request (more than 1 minute ago)
      apiMonitor.recordRequest({
        method: 'GET',
        path: '/test',
        statusCode: 200,
        responseTime: 50,
        timestamp: now - 2 * 60 * 1000, // 2 minutes ago
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      });

      // Record recent request
      apiMonitor.recordRequest({
        method: 'GET',
        path: '/test',
        statusCode: 200,
        responseTime: 50,
        timestamp: now - 30 * 1000, // 30 seconds ago
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      });

      const metrics = apiMonitor.getMetrics();
      expect(metrics.requests.total).toBe(2);
      expect(metrics.requests.rate).toBe(1); // Only recent request counts
    });
  });

  describe('Response Time Metrics', () => {
    it('should calculate average response time', () => {
      const responseTimes = [50, 100, 150, 200, 250];
      
      responseTimes.forEach((time, index) => {
        apiMonitor.recordRequest({
          method: 'GET',
          path: '/test',
          statusCode: 200,
          responseTime: time,
          timestamp: Date.now() + index * 1000,
          ip: '127.0.0.1',
          userAgent: 'test-agent'
        });
      });

      const metrics = apiMonitor.getMetrics();
      expect(metrics.responseTime.average).toBe(150);
    });

    it('should track minimum response time', () => {
      const responseTimes = [200, 50, 150, 100];
      
      responseTimes.forEach((time, index) => {
        apiMonitor.recordRequest({
          method: 'GET',
          path: '/test',
          statusCode: 200,
          responseTime: time,
          timestamp: Date.now() + index * 1000,
          ip: '127.0.0.1',
          userAgent: 'test-agent'
        });
      });

      const metrics = apiMonitor.getMetrics();
      expect(metrics.responseTime.min).toBe(50);
    });

    it('should track maximum response time', () => {
      const responseTimes = [50, 100, 300, 150];
      
      responseTimes.forEach((time, index) => {
        apiMonitor.recordRequest({
          method: 'GET',
          path: '/test',
          statusCode: 200,
          responseTime: time,
          timestamp: Date.now() + index * 1000,
          ip: '127.0.0.1',
          userAgent: 'test-agent'
        });
      });

      const metrics = apiMonitor.getMetrics();
      expect(metrics.responseTime.max).toBe(300);
    });

    it('should calculate p95 percentile', () => {
      // Create 100 requests with response times
      const responseTimes = Array.from({ length: 100 }, (_, i) => i + 1);
      
      responseTimes.forEach((time, index) => {
        apiMonitor.recordRequest({
          method: 'GET',
          path: '/test',
          statusCode: 200,
          responseTime: time,
          timestamp: Date.now() + index * 1000,
          ip: '127.0.0.1',
          userAgent: 'test-agent'
        });
      });

      const metrics = apiMonitor.getMetrics();
      // p95 should be around the 95th value (95)
      expect(metrics.responseTime.p95).toBe(95);
    });

    it('should calculate p99 percentile', () => {
      // Create 100 requests with response times
      const responseTimes = Array.from({ length: 100 }, (_, i) => i + 1);
      
      responseTimes.forEach((time, index) => {
        apiMonitor.recordRequest({
          method: 'GET',
          path: '/test',
          statusCode: 200,
          responseTime: time,
          timestamp: Date.now() + index * 1000,
          ip: '127.0.0.1',
          userAgent: 'test-agent'
        });
      });

      const metrics = apiMonitor.getMetrics();
      // p99 should be around the 99th value (99)
      expect(metrics.responseTime.p99).toBe(99);
    });

    it('should handle empty request history for response times', () => {
      const metrics = apiMonitor.getMetrics();
      expect(metrics.responseTime.average).toBe(0);
      expect(metrics.responseTime.min).toBe(0);
      expect(metrics.responseTime.max).toBe(0);
      expect(metrics.responseTime.p95).toBe(0);
      expect(metrics.responseTime.p99).toBe(0);
    });
  });

  describe('Error Recording', () => {
    it('should record an error', () => {
      apiMonitor.recordError({
        type: 'ValidationError',
        message: 'Invalid input',
        timestamp: Date.now()
      });

      const metrics = apiMonitor.getMetrics();
      expect(metrics.errors.total).toBe(1);
      expect(metrics.errors.byType['ValidationError']).toBe(1);
    });

    it('should record multiple errors of same type', () => {
      for (let i = 0; i < 3; i++) {
        apiMonitor.recordError({
          type: 'ValidationError',
          message: 'Invalid input',
          timestamp: Date.now() + i * 1000
        });
      }

      const metrics = apiMonitor.getMetrics();
      expect(metrics.errors.total).toBe(3);
      expect(metrics.errors.byType['ValidationError']).toBe(3);
    });

    it('should record errors of different types', () => {
      apiMonitor.recordError({
        type: 'ValidationError',
        message: 'Invalid input',
        timestamp: Date.now()
      });

      apiMonitor.recordError({
        type: 'NetworkError',
        message: 'Connection failed',
        timestamp: Date.now()
      });

      const metrics = apiMonitor.getMetrics();
      expect(metrics.errors.total).toBe(2);
      expect(metrics.errors.byType['ValidationError']).toBe(1);
      expect(metrics.errors.byType['NetworkError']).toBe(1);
    });

    it('should calculate error rate correctly', () => {
      const now = Date.now();
      
      // Record errors within the last minute
      for (let i = 0; i < 2; i++) {
        apiMonitor.recordError({
          type: 'Error',
          message: 'Test error',
          timestamp: now - (30 - i * 10) * 1000
        });
      }

      const metrics = apiMonitor.getMetrics();
      expect(metrics.errors.rate).toBe(2);
    });

    it('should exclude old errors from rate calculation', () => {
      const now = Date.now();
      
      // Record old error
      apiMonitor.recordError({
        type: 'Error',
        message: 'Old error',
        timestamp: now - 2 * 60 * 1000
      });

      // Record recent error
      apiMonitor.recordError({
        type: 'Error',
        message: 'Recent error',
        timestamp: now - 30 * 1000
      });

      const metrics = apiMonitor.getMetrics();
      expect(metrics.errors.total).toBe(2);
      expect(metrics.errors.rate).toBe(1);
    });

    it('should record error with context', () => {
      apiMonitor.recordError({
        type: 'Error',
        message: 'Test error',
        timestamp: Date.now(),
        context: {
          userId: '123',
          action: 'create'
        }
      });

      const errorHistory = apiMonitor.getErrorHistory();
      expect(errorHistory.length).toBe(1);
      expect(errorHistory[0].context).toEqual({
        userId: '123',
        action: 'create'
      });
    });
  });

  describe('Service Health Tracking', () => {
    it('should update service health', () => {
      const health: ServiceHealth = {
        name: 'service1',
        status: 'healthy',
        responseTime: 50,
        lastCheck: Date.now(),
        errorRate: 0
      };

      apiMonitor.updateServiceHealth('service1', health);

      const healthStatus = apiMonitor.getHealthStatus();
      expect(healthStatus.services.length).toBe(1);
      expect(healthStatus.services[0].name).toBe('service1');
      expect(healthStatus.services[0].status).toBe('healthy');
    });

    it('should update multiple services', () => {
      apiMonitor.updateServiceHealth('service1', {
        name: 'service1',
        status: 'healthy',
        responseTime: 50,
        lastCheck: Date.now(),
        errorRate: 0
      });

      apiMonitor.updateServiceHealth('service2', {
        name: 'service2',
        status: 'unhealthy',
        responseTime: 500,
        lastCheck: Date.now(),
        errorRate: 0.5
      });

      const healthStatus = apiMonitor.getHealthStatus();
      expect(healthStatus.services.length).toBe(2);
    });

    it('should update existing service health', () => {
      apiMonitor.updateServiceHealth('service1', {
        name: 'service1',
        status: 'healthy',
        responseTime: 50,
        lastCheck: Date.now(),
        errorRate: 0
      });

      apiMonitor.updateServiceHealth('service1', {
        name: 'service1',
        status: 'unhealthy',
        responseTime: 500,
        lastCheck: Date.now(),
        errorRate: 0.5
      });

      const healthStatus = apiMonitor.getHealthStatus();
      expect(healthStatus.services.length).toBe(1);
      expect(healthStatus.services[0].status).toBe('unhealthy');
    });

    it('should update metrics with service counts', () => {
      apiMonitor.updateServiceHealth('service1', {
        name: 'service1',
        status: 'healthy',
        responseTime: 50,
        lastCheck: Date.now(),
        errorRate: 0
      });

      apiMonitor.updateServiceHealth('service2', {
        name: 'service2',
        status: 'unhealthy',
        responseTime: 500,
        lastCheck: Date.now(),
        errorRate: 0.5
      });

      const metrics = apiMonitor.getMetrics();
      expect(metrics.services.total).toBe(2);
      expect(metrics.services.healthy).toBe(1);
      expect(metrics.services.unhealthy).toBe(1);
    });
  });

  describe('Health Status', () => {
    it('should return healthy status when no services', () => {
      const healthStatus = apiMonitor.getHealthStatus();
      
      expect(healthStatus.status).toBe('healthy');
      expect(healthStatus.services.length).toBe(0);
      expect(healthStatus.uptime).toBeGreaterThanOrEqual(0);
    });

    it('should return healthy status when all services are healthy', () => {
      apiMonitor.updateServiceHealth('service1', {
        name: 'service1',
        status: 'healthy',
        responseTime: 50,
        lastCheck: Date.now(),
        errorRate: 0
      });

      apiMonitor.updateServiceHealth('service2', {
        name: 'service2',
        status: 'healthy',
        responseTime: 50,
        lastCheck: Date.now(),
        errorRate: 0
      });

      const healthStatus = apiMonitor.getHealthStatus();
      expect(healthStatus.status).toBe('healthy');
    });

    it('should return degraded status when some services are unhealthy', () => {
      apiMonitor.updateServiceHealth('service1', {
        name: 'service1',
        status: 'healthy',
        responseTime: 50,
        lastCheck: Date.now(),
        errorRate: 0
      });

      apiMonitor.updateServiceHealth('service2', {
        name: 'service2',
        status: 'unhealthy',
        responseTime: 500,
        lastCheck: Date.now(),
        errorRate: 0.5
      });

      const healthStatus = apiMonitor.getHealthStatus();
      expect(healthStatus.status).toBe('degraded');
    });

    it('should calculate uptime correctly', () => {
      const beforeTime = Date.now();
      const monitor = new ApiMonitor(config);
      const afterTime = Date.now();
      
      const healthStatus = monitor.getHealthStatus();
      expect(healthStatus.uptime).toBeGreaterThanOrEqual(0);
      expect(healthStatus.uptime).toBeLessThanOrEqual(afterTime - beforeTime + 100);
    });

    it('should include timestamp in health status', () => {
      const beforeTime = Date.now();
      const healthStatus = apiMonitor.getHealthStatus();
      const afterTime = Date.now();
      
      expect(healthStatus.timestamp).toBeGreaterThanOrEqual(beforeTime);
      expect(healthStatus.timestamp).toBeLessThanOrEqual(afterTime);
    });
  });

  describe('Request History', () => {
    it('should return request history', () => {
      apiMonitor.recordRequest({
        method: 'GET',
        path: '/test',
        statusCode: 200,
        responseTime: 50,
        timestamp: Date.now(),
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      });

      const history = apiMonitor.getRequestHistory();
      expect(history.length).toBe(1);
      expect(history[0].method).toBe('GET');
      expect(history[0].path).toBe('/test');
    });

    it('should return history in reverse chronological order', () => {
      const now = Date.now();
      
      for (let i = 0; i < 3; i++) {
        apiMonitor.recordRequest({
          method: 'GET',
          path: '/test',
          statusCode: 200,
          responseTime: 50,
          timestamp: now + i * 1000,
          ip: '127.0.0.1',
          userAgent: 'test-agent'
        });
      }

      const history = apiMonitor.getRequestHistory();
      expect(history.length).toBe(3);
      // Most recent should be first
      expect(history[0].timestamp).toBeGreaterThanOrEqual(history[1].timestamp);
    });

    it('should limit request history when limit is provided', () => {
      for (let i = 0; i < 10; i++) {
        apiMonitor.recordRequest({
          method: 'GET',
          path: '/test',
          statusCode: 200,
          responseTime: 50,
          timestamp: Date.now() + i * 1000,
          ip: '127.0.0.1',
          userAgent: 'test-agent'
        });
      }

      const history = apiMonitor.getRequestHistory(5);
      expect(history.length).toBe(5);
    });

    it('should return all history when limit is not provided', () => {
      for (let i = 0; i < 5; i++) {
        apiMonitor.recordRequest({
          method: 'GET',
          path: '/test',
          statusCode: 200,
          responseTime: 50,
          timestamp: Date.now() + i * 1000,
          ip: '127.0.0.1',
          userAgent: 'test-agent'
        });
      }

      const history = apiMonitor.getRequestHistory();
      expect(history.length).toBe(5);
    });
  });

  describe('Error History', () => {
    it('should return error history', () => {
      apiMonitor.recordError({
        type: 'Error',
        message: 'Test error',
        timestamp: Date.now()
      });

      const history = apiMonitor.getErrorHistory();
      expect(history.length).toBe(1);
      expect(history[0].type).toBe('Error');
      expect(history[0].message).toBe('Test error');
    });

    it('should return history in reverse chronological order', () => {
      const now = Date.now();
      
      for (let i = 0; i < 3; i++) {
        apiMonitor.recordError({
          type: 'Error',
          message: 'Test error',
          timestamp: now + i * 1000
        });
      }

      const history = apiMonitor.getErrorHistory();
      expect(history.length).toBe(3);
      // Most recent should be first
      expect(history[0].timestamp).toBeGreaterThanOrEqual(history[1].timestamp);
    });

    it('should limit error history when limit is provided', () => {
      for (let i = 0; i < 10; i++) {
        apiMonitor.recordError({
          type: 'Error',
          message: 'Test error',
          timestamp: Date.now() + i * 1000
        });
      }

      const history = apiMonitor.getErrorHistory(5);
      expect(history.length).toBe(5);
    });
  });

  describe('Reset Metrics', () => {
    it('should reset all metrics', () => {
      // Record some data
      apiMonitor.recordRequest({
        method: 'GET',
        path: '/test',
        statusCode: 200,
        responseTime: 50,
        timestamp: Date.now(),
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      });

      apiMonitor.recordError({
        type: 'Error',
        message: 'Test error',
        timestamp: Date.now()
      });

      // Reset
      apiMonitor.resetMetrics();

      // Verify reset
      const metrics = apiMonitor.getMetrics();
      expect(metrics.requests.total).toBe(0);
      expect(metrics.errors.total).toBe(0);
      
      const requestHistory = apiMonitor.getRequestHistory();
      const errorHistory = apiMonitor.getErrorHistory();
      expect(requestHistory.length).toBe(0);
      expect(errorHistory.length).toBe(0);
    });

    it('should reset start time', () => {
      const beforeReset = Date.now();
      apiMonitor.resetMetrics();
      const afterReset = Date.now();
      
      const metrics = apiMonitor.getMetrics();
      expect(metrics.uptime).toBeGreaterThanOrEqual(0);
      expect(metrics.uptime).toBeLessThanOrEqual(afterReset - beforeReset + 100);
    });
  });

  describe('Middleware', () => {
    it('should create middleware that records requests', (done) => {
      const req = createMockRequest();
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = apiMonitor.createMiddleware();
      middleware(req, res, next);

      // Call res.end to trigger recording
      res.end();

      expect(next).toHaveBeenCalled();
      
      // Wait a bit for async operations
      setTimeout(() => {
        const metrics = apiMonitor.getMetrics();
        expect(metrics.requests.total).toBe(1);
        done();
      }, 10);
    });

    it('should not record when monitoring is disabled', () => {
      const disabledConfig: MonitoringConfig = {
        ...config,
        enabled: false
      };
      const disabledMonitor = new ApiMonitor(disabledConfig);
      
      const req = createMockRequest();
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = disabledMonitor.createMiddleware();
      middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      
      // Should not record
      const metrics = disabledMonitor.getMetrics();
      expect(metrics.requests.total).toBe(0);
    });

    it('should capture response time in middleware', (done) => {
      const req = createMockRequest();
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = apiMonitor.createMiddleware();
      const startTime = Date.now();
      middleware(req, res, next);

      // Simulate response after some time
      setTimeout(() => {
        res.end();
        
        setTimeout(() => {
          const history = apiMonitor.getRequestHistory();
          expect(history.length).toBe(1);
          expect(history[0].responseTime).toBeGreaterThanOrEqual(0);
          expect(history[0].timestamp).toBeGreaterThanOrEqual(startTime);
          done();
        }, 20);
      }, 50);
    });

    it('should capture request metadata in middleware', (done) => {
      const req = createMockRequest({
        method: 'POST',
        path: '/api/users',
        ip: '192.168.1.1',
        get: jest.fn((header: string) => {
          if (header === 'User-Agent') return 'Mozilla/5.0';
          return undefined;
        })
      });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = apiMonitor.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        const history = apiMonitor.getRequestHistory();
        expect(history.length).toBe(1);
        expect(history[0].method).toBe('POST');
        expect(history[0].path).toBe('/api/users');
        expect(history[0].ip).toBe('192.168.1.1');
        expect(history[0].userAgent).toBe('Mozilla/5.0');
        done();
      }, 10);
    });

    it('should capture status code in middleware', (done) => {
      const req = createMockRequest();
      const res = createMockResponse();
      res.statusCode = 404;
      const next = jest.fn();

      const middleware = apiMonitor.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        const history = apiMonitor.getRequestHistory();
        expect(history.length).toBe(1);
        expect(history[0].statusCode).toBe(404);
        done();
      }, 10);
    });

    it('should handle missing IP address', (done) => {
      const req = createMockRequest({
        ip: undefined,
        connection: {
          remoteAddress: undefined
        } as any
      });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = apiMonitor.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        const history = apiMonitor.getRequestHistory();
        expect(history.length).toBe(1);
        expect(history[0].ip).toBe('unknown');
        done();
      }, 10);
    });

    it('should handle missing User-Agent', (done) => {
      const req = createMockRequest({
        get: jest.fn(() => undefined)
      });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = apiMonitor.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        const history = apiMonitor.getRequestHistory();
        expect(history.length).toBe(1);
        expect(history[0].userAgent).toBe('unknown');
        done();
      }, 10);
    });

    it('should call original res.end', () => {
      const req = createMockRequest();
      const res = createMockResponse();
      const originalEnd = jest.fn((chunk?: any, encoding?: any, cb?: () => void) => {
        if (cb) cb();
        return {} as Response;
      });
      res.end = originalEnd;
      const next = jest.fn();

      const middleware = apiMonitor.createMiddleware();
      middleware(req, res, next);
      
      // res.end should be overridden but should still work
      expect(typeof res.end).toBe('function');
      res.end();
      
      // Original end should have been called
      expect(originalEnd).toHaveBeenCalled();
    });
  });

  describe('Performance Summary', () => {
    it('should calculate performance summary', () => {
      apiMonitor.recordRequest({
        method: 'GET',
        path: '/test',
        statusCode: 200,
        responseTime: 100,
        timestamp: Date.now(),
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      });

      apiMonitor.recordRequest({
        method: 'GET',
        path: '/test',
        statusCode: 500,
        responseTime: 200,
        timestamp: Date.now(),
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      });

      const summary = apiMonitor.getPerformanceSummary();
      
      expect(summary.avgResponseTime).toBe(150);
      expect(summary.errorRate).toBe(50); // 1 failed out of 2
      expect(summary.throughput).toBeGreaterThanOrEqual(0);
      expect(summary.uptime).toMatch(/\d+h \d+m/);
    });

    it('should calculate zero error rate when no requests', () => {
      const summary = apiMonitor.getPerformanceSummary();
      expect(summary.errorRate).toBe(0);
    });

    it('should format uptime correctly', () => {
      const summary = apiMonitor.getPerformanceSummary();
      expect(summary.uptime).toMatch(/^\d+h \d+m$/);
    });
  });

  describe('Cleanup', () => {
    it('should cleanup old records', () => {
      const now = Date.now();
      
      // Record old request
      apiMonitor.recordRequest({
        method: 'GET',
        path: '/test',
        statusCode: 200,
        responseTime: 50,
        timestamp: now - 2 * 60 * 60 * 1000, // 2 hours ago
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      });

      // Record recent request
      apiMonitor.recordRequest({
        method: 'GET',
        path: '/test',
        statusCode: 200,
        responseTime: 50,
        timestamp: now - 30 * 60 * 1000, // 30 minutes ago
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      });

      // Manually trigger cleanup
      (apiMonitor as any).cleanupOldRecords();

      const history = apiMonitor.getRequestHistory();
      // Only recent request should remain
      expect(history.length).toBe(1);
    });

    it('should cleanup old errors', () => {
      const now = Date.now();
      
      // Record old error
      apiMonitor.recordError({
        type: 'Error',
        message: 'Old error',
        timestamp: now - 2 * 60 * 60 * 1000
      });

      // Record recent error
      apiMonitor.recordError({
        type: 'Error',
        message: 'Recent error',
        timestamp: now - 30 * 60 * 1000
      });

      // Manually trigger cleanup
      (apiMonitor as any).cleanupOldRecords();

      const history = apiMonitor.getErrorHistory();
      // Only recent error should remain
      expect(history.length).toBe(1);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty metrics gracefully', () => {
      const metrics = apiMonitor.getMetrics();
      expect(metrics).toBeDefined();
      expect(metrics.requests.total).toBe(0);
    });

    it('should handle single request for percentiles', () => {
      apiMonitor.recordRequest({
        method: 'GET',
        path: '/test',
        statusCode: 200,
        responseTime: 100,
        timestamp: Date.now(),
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      });

      const metrics = apiMonitor.getMetrics();
      expect(metrics.responseTime.p95).toBe(100);
      expect(metrics.responseTime.p99).toBe(100);
    });

    it('should handle concurrent requests', () => {
      const promises = Array.from({ length: 10 }, (_, i) => {
        return new Promise<void>((resolve) => {
          apiMonitor.recordRequest({
            method: 'GET',
            path: '/test',
            statusCode: 200,
            responseTime: 50 + i * 10,
            timestamp: Date.now() + i,
            ip: '127.0.0.1',
            userAgent: 'test-agent'
          });
          resolve();
        });
      });

      return Promise.all(promises).then(() => {
        const metrics = apiMonitor.getMetrics();
        expect(metrics.requests.total).toBe(10);
      });
    });

    it('should handle very large response times', () => {
      apiMonitor.recordRequest({
        method: 'GET',
        path: '/test',
        statusCode: 200,
        responseTime: 999999,
        timestamp: Date.now(),
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      });

      const metrics = apiMonitor.getMetrics();
      expect(metrics.responseTime.max).toBe(999999);
    });

    it('should handle zero response time', () => {
      apiMonitor.recordRequest({
        method: 'GET',
        path: '/test',
        statusCode: 200,
        responseTime: 0,
        timestamp: Date.now(),
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      });

      const metrics = apiMonitor.getMetrics();
      expect(metrics.responseTime.min).toBe(0);
    });

    it('should handle different HTTP methods', () => {
      const methods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'];
      
      methods.forEach((method, index) => {
        apiMonitor.recordRequest({
          method,
          path: '/test',
          statusCode: 200,
          responseTime: 50,
          timestamp: Date.now() + index * 1000,
          ip: '127.0.0.1',
          userAgent: 'test-agent'
        });
      });

      const metrics = apiMonitor.getMetrics();
      expect(metrics.requests.total).toBe(5);
    });

    it('should handle different status codes', () => {
      const statusCodes = [200, 201, 400, 404, 500];
      
      statusCodes.forEach((statusCode, index) => {
        apiMonitor.recordRequest({
          method: 'GET',
          path: '/test',
          statusCode,
          responseTime: 50,
          timestamp: Date.now() + index * 1000,
          ip: '127.0.0.1',
          userAgent: 'test-agent'
        });
      });

      const metrics = apiMonitor.getMetrics();
      expect(metrics.requests.total).toBe(5);
      expect(metrics.requests.successful).toBe(2); // 200, 201
      expect(metrics.requests.failed).toBe(3); // 400, 404, 500
    });
  });
});

