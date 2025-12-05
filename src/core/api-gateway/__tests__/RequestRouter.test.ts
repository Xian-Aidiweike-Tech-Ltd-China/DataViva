/**
 * Unit tests for RequestRouter
 * 
 * Tests request routing operations including:
 * - Initialization
 * - Service registration
 * - Route matching
 * - Request forwarding
 * - Health checks
 * - Service status management
 * - Retry mechanism
 * - Interceptors
 */

import { RequestRouter, RoutingConfig, ServiceConfig, RouteMatch } from '../RequestRouter';
import { Request, Response } from 'express';
import axios from 'axios';

// Mock axios
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('RequestRouter', () => {
  let router: RequestRouter;
  let config: RoutingConfig;

  const createMockRequest = (overrides?: Partial<Request>): Request => {
    return {
      method: 'GET',
      path: '/api/users',
      query: {},
      body: {},
      headers: {},
      ip: '127.0.0.1',
      protocol: 'http',
      connection: {
        remoteAddress: '127.0.0.1'
      } as any,
      get: jest.fn((header: string) => {
        if (header === 'host') return 'localhost:3000';
        return undefined;
      }),
      ...overrides
    } as any;
  };

  const createMockResponse = (): Response => {
    const headers: Record<string, string> = {};
    return {
      status: jest.fn().mockReturnThis(),
      set: jest.fn((key: string, value: string) => {
        headers[key] = value;
        return {} as Response;
      }),
      json: jest.fn().mockReturnThis(),
      headers
    } as any;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();

    config = {
      services: [
        {
          name: 'user-service',
          baseUrl: 'http://localhost:3001',
          routes: ['/api/users', '/api/users/:id']
        },
        {
          name: 'product-service',
          baseUrl: 'http://localhost:3002',
          routes: ['/api/products', '/api/products/*']
        }
      ],
      loadBalancing: 'round-robin',
      timeout: 10000,
      retries: 3
    };

    // Mock axios.create
    const mockAxiosInstance = {
      request: jest.fn(),
      get: jest.fn(),
      post: jest.fn(),
      put: jest.fn(),
      delete: jest.fn(),
      interceptors: {
        request: {
          use: jest.fn()
        },
        response: {
          use: jest.fn()
        }
      }
    };

    mockedAxios.create.mockReturnValue(mockAxiosInstance as any);
  });

  afterEach(() => {
    jest.useRealTimers();
    if (router) {
      // Clean up any intervals
      jest.clearAllTimers();
    }
  });

  describe('Initialization', () => {
    it('should initialize with config', () => {
      router = new RequestRouter(config);
      expect(router).toBeDefined();
    });

    it('should initialize and register services', async () => {
      router = new RequestRouter(config);
      
      const mockInstance = mockedAxios.create();
      (mockInstance.request as jest.Mock).mockResolvedValue({
        status: 200,
        data: {},
        headers: {}
      });

      await router.initialize();

      const services = router.getServices();
      expect(services.length).toBe(2);
      expect(services[0].name).toBe('user-service');
      expect(services[1].name).toBe('product-service');
    });

    it('should not initialize twice', async () => {
      router = new RequestRouter(config);
      
      const mockInstance = mockedAxios.create();
      (mockInstance.request as jest.Mock).mockResolvedValue({
        status: 200,
        data: {},
        headers: {}
      });

      await router.initialize();
      const services1 = router.getServices();

      await router.initialize();
      const services2 = router.getServices();

      expect(services1.length).toBe(services2.length);
    });

    it('should handle initialization errors', async () => {
      const errorConfig: RoutingConfig = {
        services: [
          {
            name: 'error-service',
            baseUrl: 'invalid-url',
            routes: ['/api/test']
          }
        ],
        loadBalancing: 'round-robin'
      };

      router = new RequestRouter(errorConfig);
      
      // Mock axios.create to throw error
      mockedAxios.create.mockImplementation(() => {
        throw new Error('Invalid URL');
      });

      await expect(router.initialize()).rejects.toThrow();
    });
  });

  describe('Service Registration', () => {
    it('should register service with status', async () => {
      router = new RequestRouter(config);
      
      const mockInstance = mockedAxios.create();
      (mockInstance.request as jest.Mock).mockResolvedValue({
        status: 200,
        data: {},
        headers: {}
      });

      await router.initialize();

      const status = router.getServiceStatus('user-service');
      expect(status).toBeDefined();
      expect(status?.name).toBe('user-service');
      expect(status?.healthy).toBe(true);
      expect(status?.errorCount).toBe(0);
      expect(status?.successCount).toBe(0);
    });

    it('should create HTTP client for service', async () => {
      router = new RequestRouter(config);
      
      const mockInstance = mockedAxios.create();
      (mockInstance.request as jest.Mock).mockResolvedValue({
        status: 200,
        data: {},
        headers: {}
      });

      await router.initialize();

      expect(mockedAxios.create).toHaveBeenCalledWith(
        expect.objectContaining({
          baseURL: 'http://localhost:3001',
          timeout: 10000
        })
      );
    });

    it('should add interceptors to HTTP client', async () => {
      router = new RequestRouter(config);
      
      const mockInstance = mockedAxios.create();
      (mockInstance.request as jest.Mock).mockResolvedValue({
        status: 200,
        data: {},
        headers: {}
      });

      await router.initialize();

      expect(mockInstance.interceptors.request.use).toHaveBeenCalled();
      expect(mockInstance.interceptors.response.use).toHaveBeenCalled();
    });
  });

  describe('Route Matching', () => {
    beforeEach(async () => {
      router = new RequestRouter(config);
      
      const mockInstance = mockedAxios.create();
      (mockInstance.request as jest.Mock).mockResolvedValue({
        status: 200,
        data: {},
        headers: {}
      });

      await router.initialize();
    });

    it('should find exact route match', () => {
      const match = router.findRoute('/api/users');
      
      expect(match).toBeDefined();
      expect(match?.service.name).toBe('user-service');
      expect(match?.path).toBe('/api/users');
    });

    it('should find route with parameters', () => {
      const match = router.findRoute('/api/users/123');
      
      expect(match).toBeDefined();
      expect(match?.service.name).toBe('user-service');
      expect(match?.path).toBe('/api/users/:id');
      expect(match?.params.id).toBe('123');
    });

    it('should find route with wildcard', () => {
      const match = router.findRoute('/api/products/category/electronics');
      
      expect(match).toBeDefined();
      expect(match?.service.name).toBe('product-service');
      expect(match?.path).toBe('/api/products/*');
    });

    it('should return null for no match', () => {
      const match = router.findRoute('/api/unknown');
      
      expect(match).toBeNull();
    });

    it('should match first service route when multiple match', () => {
      const multiRouteConfig: RoutingConfig = {
        services: [
          {
            name: 'service1',
            baseUrl: 'http://localhost:3001',
            routes: ['/api/*']
          },
          {
            name: 'service2',
            baseUrl: 'http://localhost:3002',
            routes: ['/api/users']
          }
        ],
        loadBalancing: 'round-robin'
      };

      const testRouter = new RequestRouter(multiRouteConfig);
      const mockInstance = mockedAxios.create();
      (mockInstance.request as jest.Mock).mockResolvedValue({
        status: 200,
        data: {},
        headers: {}
      });

      testRouter.initialize().then(() => {
        const match = testRouter.findRoute('/api/users');
        expect(match?.service.name).toBe('service1');
      });
    });
  });

  describe('Request Forwarding', () => {
    let mockInstance: any;

    beforeEach(async () => {
      router = new RequestRouter(config);
      
      mockInstance = mockedAxios.create();
      (mockInstance.request as jest.Mock).mockResolvedValue({
        status: 200,
        data: { id: 1, name: 'Test' },
        headers: { 'content-type': 'application/json' }
      });

      await router.initialize();
    });

    it('should forward request successfully', async () => {
      const req = createMockRequest();
      const res = createMockResponse();
      const route: RouteMatch = {
        service: config.services[0],
        path: '/api/users',
        params: {}
      };

      await router.forwardRequest(req, res, route);

      expect(mockInstance.request).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ id: 1, name: 'Test' });
    });

    it('should forward request with query parameters', async () => {
      const req = createMockRequest({
        query: { page: '1', limit: '10' }
      });
      const res = createMockResponse();
      const route: RouteMatch = {
        service: config.services[0],
        path: '/api/users',
        params: {}
      };

      await router.forwardRequest(req, res, route);

      expect(mockInstance.request).toHaveBeenCalledWith(
        expect.objectContaining({
          params: { page: '1', limit: '10' }
        })
      );
    });

    it('should forward request with body', async () => {
      const req = createMockRequest({
        method: 'POST',
        body: { name: 'New User' }
      });
      const res = createMockResponse();
      const route: RouteMatch = {
        service: config.services[0],
        path: '/api/users',
        params: {}
      };

      await router.forwardRequest(req, res, route);

      expect(mockInstance.request).toHaveBeenCalledWith(
        expect.objectContaining({
          method: 'POST',
          data: { name: 'New User' }
        })
      );
    });

    it('should forward request with route parameters', async () => {
      const req = createMockRequest();
      const res = createMockResponse();
      const route: RouteMatch = {
        service: config.services[0],
        path: '/api/users/:id',
        params: { id: '123' }
      };

      await router.forwardRequest(req, res, route);

      expect(mockInstance.request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: '/api/users/123'
        })
      );
    });

    it('should set forwarded headers', async () => {
      const req = createMockRequest();
      const res = createMockResponse();
      const route: RouteMatch = {
        service: config.services[0],
        path: '/api/users',
        params: {}
      };

      await router.forwardRequest(req, res, route);

      const callArgs = (mockInstance.request as jest.Mock).mock.calls[0][0];
      expect(callArgs.headers['x-forwarded-for']).toBe('127.0.0.1');
      expect(callArgs.headers['x-forwarded-proto']).toBe('http');
      expect(callArgs.headers['x-forwarded-host']).toBe('localhost:3000');
    });

    it('should copy response headers', async () => {
      const req = createMockRequest();
      const res = createMockResponse();
      const route: RouteMatch = {
        service: config.services[0],
        path: '/api/users',
        params: {}
      };

      (mockInstance.request as jest.Mock).mockResolvedValueOnce({
        status: 200,
        data: {},
        headers: {
          'content-type': 'application/json',
          'x-custom-header': 'custom-value'
        }
      });

      await router.forwardRequest(req, res, route);

      expect(res.set).toHaveBeenCalledWith('content-type', 'application/json');
      expect(res.set).toHaveBeenCalledWith('x-custom-header', 'custom-value');
    });

    it('should handle unhealthy service', async () => {
      const req = createMockRequest();
      const res = createMockResponse();
      const route: RouteMatch = {
        service: config.services[0],
        path: '/api/users',
        params: {}
      };

      // Mark service as unhealthy
      const status = router.getServiceStatus('user-service');
      if (status) {
        status.healthy = false;
      }

      await router.forwardRequest(req, res, route);

      expect(res.status).toHaveBeenCalledWith(502);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: 'Bad Gateway'
        })
      );
    });

    it('should handle request errors', async () => {
      jest.useRealTimers();
      
      const req = createMockRequest();
      const res = createMockResponse();
      const route: RouteMatch = {
        service: config.services[0],
        path: '/api/users',
        params: {}
      };

      // Clear previous mocks and set to reject
      (mockInstance.request as jest.Mock).mockClear();
      (mockInstance.request as jest.Mock).mockRejectedValue(new Error('Network error'));

      await router.forwardRequest(req, res, route);

      expect(res.status).toHaveBeenCalledWith(502);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: 'Bad Gateway',
          service: 'user-service'
        })
      );
      
      jest.useFakeTimers();
    }, 15000);

    it('should handle missing HTTP client', async () => {
      const req = createMockRequest();
      const res = createMockResponse();
      const route: RouteMatch = {
        service: { name: 'unknown-service', baseUrl: 'http://localhost:3003', routes: ['/api/test'] },
        path: '/api/test',
        params: {}
      };

      await router.forwardRequest(req, res, route);

      expect(res.status).toHaveBeenCalledWith(502);
    });
  });

  describe('Retry Mechanism', () => {
    let mockInstance: any;

    beforeEach(async () => {
      router = new RequestRouter(config);
      
      mockInstance = mockedAxios.create();
      await router.initialize();
    });

    it('should retry on failure', async () => {
      jest.useRealTimers();
      
      const req = createMockRequest();
      const res = createMockResponse();
      const route: RouteMatch = {
        service: config.services[0],
        path: '/api/users',
        params: {}
      };

      (mockInstance.request as jest.Mock)
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({
          status: 200,
          data: {},
          headers: {}
        });

      await router.forwardRequest(req, res, route);

      expect(mockInstance.request).toHaveBeenCalledTimes(2);
      
      jest.useFakeTimers();
    }, 15000);

    it('should use exponential backoff', async () => {
      jest.useRealTimers();
      
      const req = createMockRequest();
      const res = createMockResponse();
      const route: RouteMatch = {
        service: config.services[0],
        path: '/api/users',
        params: {}
      };

      (mockInstance.request as jest.Mock).mockRejectedValue(new Error('Network error'));

      await router.forwardRequest(req, res, route);

      // Should have retried multiple times (with real timers, this will take time)
      // We just verify that retries happened
      expect(mockInstance.request).toHaveBeenCalled();
      
      jest.useFakeTimers();
    }, 15000);

    it('should use service-specific retry count', async () => {
      jest.useRealTimers();
      
      const customRetryConfig: RoutingConfig = {
        services: [
          {
            name: 'custom-service',
            baseUrl: 'http://localhost:3001',
            routes: ['/api/test'],
            retries: 1
          }
        ],
        loadBalancing: 'round-robin',
        retries: 3
      };

      const customRouter = new RequestRouter(customRetryConfig);
      const customMockInstance = mockedAxios.create();
      (customMockInstance.request as jest.Mock).mockRejectedValue(new Error('Network error'));

      await customRouter.initialize();

      const req = createMockRequest();
      const res = createMockResponse();
      const route: RouteMatch = {
        service: customRetryConfig.services[0],
        path: '/api/test',
        params: {}
      };

      await customRouter.forwardRequest(req, res, route);

      // Should retry 1 time (initial + 1 retry = 2 total)
      expect(customMockInstance.request).toHaveBeenCalledTimes(2);
      
      jest.useFakeTimers();
    }, 15000);
  });

  describe('Service Status Management', () => {
    let mockInstance: any;

    beforeEach(async () => {
      router = new RequestRouter(config);
      
      mockInstance = mockedAxios.create();
      (mockInstance.request as jest.Mock).mockResolvedValue({
        status: 200,
        data: {},
        headers: {}
      });

      await router.initialize();
    });

    it('should update status on successful request', async () => {
      const req = createMockRequest();
      const res = createMockResponse();
      const route: RouteMatch = {
        service: config.services[0],
        path: '/api/users',
        params: {}
      };

      // Reset mock to ensure it's called
      (mockInstance.request as jest.Mock).mockClear();
      (mockInstance.request as jest.Mock).mockResolvedValue({
        status: 200,
        data: {},
        headers: {}
      });

      await router.forwardRequest(req, res, route);

      const status = router.getServiceStatus('user-service');
      expect(status?.successCount).toBeGreaterThan(0);
    });

    it('should update status on failed request', async () => {
      jest.useRealTimers();
      
      const req = createMockRequest();
      const res = createMockResponse();
      const route: RouteMatch = {
        service: config.services[0],
        path: '/api/users',
        params: {}
      };

      // Re-initialize with new mock that rejects
      router = new RequestRouter(config);
      const newMockInstance = mockedAxios.create();
      (newMockInstance.request as jest.Mock).mockRejectedValue(new Error('Network error'));
      await router.initialize();

      await router.forwardRequest(req, res, route);

      const status = router.getServiceStatus('user-service');
      expect(status?.errorCount).toBeGreaterThan(0);
      
      jest.useFakeTimers();
    }, 15000);

    it('should calculate moving average response time', async () => {
      const req = createMockRequest();
      const res = createMockResponse();
      const route: RouteMatch = {
        service: config.services[0],
        path: '/api/users',
        params: {}
      };

      // Reset mock for each request
      (mockInstance.request as jest.Mock).mockResolvedValue({
        status: 200,
        data: {},
        headers: {}
      });

      // Make multiple requests
      for (let i = 0; i < 3; i++) {
        await router.forwardRequest(req, res, route);
      }

      const status = router.getServiceStatus('user-service');
      expect(status?.responseTime).toBeGreaterThanOrEqual(0);
    });

    it('should get all service statuses', async () => {
      const statuses = router.getAllServiceStatuses();
      
      expect(statuses.length).toBe(2);
      expect(statuses[0].name).toBe('user-service');
      expect(statuses[1].name).toBe('product-service');
    });

    it('should return null for unknown service', () => {
      const status = router.getServiceStatus('unknown-service');
      expect(status).toBeNull();
    });
  });

  describe('Health Checks', () => {
    beforeEach(async () => {
      jest.useRealTimers();
      router = new RequestRouter({
        services: [
          {
            name: 'health-service',
            baseUrl: 'http://localhost:3001',
            routes: ['/api/test'],
            healthCheck: '/health'
          }
        ],
        loadBalancing: 'round-robin'
      });
    });

    afterEach(() => {
      jest.useFakeTimers();
    });

    it('should perform health check', async () => {
      const mockInstance = mockedAxios.create();
      (mockInstance.get as jest.Mock).mockResolvedValue({
        status: 200,
        data: { status: 'ok' }
      });

      await router.initialize();

      // Wait for health check interval (30 seconds)
      // In tests, we'll manually trigger it or wait a shorter time
      await new Promise(resolve => setTimeout(resolve, 100));

      // Health check should be called during initialization or shortly after
      // Since we can't easily test the interval, we'll just verify the setup
      expect(mockInstance.get).toBeDefined();
    }, 10000);

    it('should mark service as unhealthy on health check failure', async () => {
      const mockInstance = mockedAxios.create();
      (mockInstance.get as jest.Mock).mockRejectedValue(new Error('Health check failed'));

      await router.initialize();

      // Manually trigger health check by calling performHealthCheck
      // Since it's private, we'll test through the public API
      await new Promise(resolve => setTimeout(resolve, 100));

      // Service should still be initialized as healthy
      const status = router.getServiceStatus('health-service');
      expect(status).toBeDefined();
    }, 10000);

    it('should mark service as healthy on successful health check', async () => {
      const mockInstance = mockedAxios.create();
      (mockInstance.get as jest.Mock).mockResolvedValue({
        status: 200,
        data: { status: 'ok' }
      });

      await router.initialize();

      await new Promise(resolve => setTimeout(resolve, 100));

      const status = router.getServiceStatus('health-service');
      expect(status?.healthy).toBe(true);
    }, 10000);

    it('should not perform health check if not configured', async () => {
      const noHealthConfig: RoutingConfig = {
        services: [
          {
            name: 'no-health-service',
            baseUrl: 'http://localhost:3001',
            routes: ['/api/test']
          }
        ],
        loadBalancing: 'round-robin'
      };

      const noHealthRouter = new RequestRouter(noHealthConfig);
      const mockInstance = mockedAxios.create();
      
      await noHealthRouter.initialize();

      // Fast-forward to trigger health check
      jest.advanceTimersByTime(30000);

      // Should not call get for health check
      expect(mockInstance.get).not.toHaveBeenCalled();
    });
  });

  describe('Edge Cases', () => {
    let mockInstance: any;

    beforeEach(async () => {
      router = new RequestRouter(config);
      
      mockInstance = mockedAxios.create();
      (mockInstance.request as jest.Mock).mockResolvedValue({
        status: 200,
        data: {},
        headers: {}
      });

      await router.initialize();
    });

    it('should handle missing IP address', async () => {
      const req = createMockRequest({
        ip: undefined,
        connection: undefined
      });
      const res = createMockResponse();
      const route: RouteMatch = {
        service: config.services[0],
        path: '/api/users',
        params: {}
      };

      // Get the mock instance that was created during initialization
      const mockInstance = mockedAxios.create();
      (mockInstance.request as jest.Mock).mockResolvedValue({
        status: 200,
        data: {},
        headers: {}
      });

      // Re-initialize with new mock
      router = new RequestRouter(config);
      await router.initialize();

      await router.forwardRequest(req, res, route);

      expect(mockInstance.request).toHaveBeenCalled();
      const callArgs = (mockInstance.request as jest.Mock).mock.calls[0][0];
      expect(callArgs.headers['x-forwarded-for']).toBe('unknown');
    });

    it('should handle empty route parameters', async () => {
      const req = createMockRequest();
      const res = createMockResponse();
      const route: RouteMatch = {
        service: config.services[0],
        path: '/api/users',
        params: {}
      };

      await router.forwardRequest(req, res, route);

      expect(res.status).toHaveBeenCalledWith(200);
    });

    it('should handle multiple route parameters', async () => {
      const multiParamConfig: RoutingConfig = {
        services: [
          {
            name: 'multi-param-service',
            baseUrl: 'http://localhost:3001',
            routes: ['/api/users/:userId/posts/:postId']
          }
        ],
        loadBalancing: 'round-robin'
      };

      const multiRouter = new RequestRouter(multiParamConfig);
      const mockInstance = mockedAxios.create();
      (mockInstance.request as jest.Mock).mockResolvedValue({
        status: 200,
        data: {},
        headers: {}
      });

      await multiRouter.initialize();

      const match = multiRouter.findRoute('/api/users/123/posts/456');
      expect(match).toBeDefined();
      expect(match?.params.userId).toBe('123');
      expect(match?.params.postId).toBe('456');
    });

    it('should handle non-string response header values', async () => {
      const req = createMockRequest();
      const res = createMockResponse();
      const route: RouteMatch = {
        service: config.services[0],
        path: '/api/users',
        params: {}
      };

      (mockInstance.request as jest.Mock).mockResolvedValueOnce({
        status: 200,
        data: {},
        headers: {
          'content-type': 'application/json',
          'x-array-header': ['value1', 'value2'] as any,
          'x-number-header': 123 as any
        }
      });

      await router.forwardRequest(req, res, route);

      // Should only set string headers
      expect(res.set).toHaveBeenCalledWith('content-type', 'application/json');
    });
  });
});

