/**
 * Unit tests for RateLimiter
 * 
 * Tests rate limiting operations including:
 * - Rate limit checking
 * - Custom rules
 * - Skip functionality
 * - Status queries
 * - Reset functionality
 * - Middleware creation
 * - Cleanup of expired records
 * - IP-based and user-based limiting
 */

import { RateLimiter, RateLimitConfig, RateLimitRule } from '../RateLimiter';
import { Request, Response } from 'express';

describe('RateLimiter', () => {
  let rateLimiter: RateLimiter;
  let config: RateLimitConfig;

  const createMockRequest = (overrides?: Partial<Request>): Request => {
    return {
      ip: '127.0.0.1',
      connection: {
        remoteAddress: '127.0.0.1'
      } as any,
      get: jest.fn((header: string) => {
        if (header === 'User-Agent') return 'test-agent';
        return undefined;
      }),
      path: '/test',
      method: 'GET',
      ...overrides
    } as any;
  };

  const createMockResponse = (): Response => {
    const headers: Record<string, string> = {};
    return {
      set: jest.fn((key: string | Record<string, string>, value?: string) => {
        if (typeof key === 'object') {
          Object.assign(headers, key);
        } else {
          headers[key] = value || '';
        }
        return {} as Response;
      }),
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      headers
    } as any;
  };

  beforeEach(() => {
    config = {
      enabled: true,
      windowMs: 60000, // 1 minute
      maxRequests: 10,
      skipSuccessfulRequests: false
    };
    rateLimiter = new RateLimiter(config);
  });

  afterEach(() => {
    if (rateLimiter) {
      rateLimiter.destroy();
    }
  });

  describe('Initialization', () => {
    it('should initialize with config', () => {
      expect(rateLimiter).toBeDefined();
    });

    it('should allow requests when disabled', async () => {
      const disabledConfig: RateLimitConfig = {
        enabled: false,
        windowMs: 60000,
        maxRequests: 10,
        skipSuccessfulRequests: false
      };
      const disabledLimiter = new RateLimiter(disabledConfig);
      
      const req = createMockRequest();
      const result = await disabledLimiter.checkLimit(req);
      
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(Infinity);
      
      disabledLimiter.destroy();
    });
  });

  describe('Rate Limit Checking', () => {
    it('should allow requests within limit', async () => {
      const req = createMockRequest();
      
      for (let i = 0; i < 5; i++) {
        const result = await rateLimiter.checkLimit(req);
        expect(result.allowed).toBe(true);
        expect(result.remaining).toBeGreaterThanOrEqual(0);
      }
    });

    it('should block requests exceeding limit', async () => {
      const req = createMockRequest();
      
      // Make maxRequests requests
      for (let i = 0; i < config.maxRequests; i++) {
        await rateLimiter.checkLimit(req);
      }
      
      // Next request should be blocked
      const result = await rateLimiter.checkLimit(req);
      expect(result.allowed).toBe(false);
      expect(result.remaining).toBe(0);
      expect(result.retryAfter).toBeDefined();
    });

    it('should track remaining requests correctly', async () => {
      const req = createMockRequest();
      
      const result1 = await rateLimiter.checkLimit(req);
      expect(result1.remaining).toBe(config.maxRequests - 1);
      
      const result2 = await rateLimiter.checkLimit(req);
      expect(result2.remaining).toBe(config.maxRequests - 2);
    });

    it('should calculate reset time correctly', async () => {
      const req = createMockRequest();
      const beforeTime = Date.now();
      
      const result = await rateLimiter.checkLimit(req);
      
      expect(result.resetTime).toBeGreaterThan(beforeTime);
      expect(result.resetTime).toBeLessThanOrEqual(beforeTime + config.windowMs + 1000);
    });

    it('should track requests by IP address', async () => {
      const req1 = createMockRequest({ ip: '127.0.0.1' });
      const req2 = createMockRequest({ ip: '192.168.1.1' });
      
      // Make requests from first IP
      for (let i = 0; i < config.maxRequests; i++) {
        await rateLimiter.checkLimit(req1);
      }
      
      // First IP should be blocked
      const result1 = await rateLimiter.checkLimit(req1);
      expect(result1.allowed).toBe(false);
      
      // Second IP should still be allowed
      const result2 = await rateLimiter.checkLimit(req2);
      expect(result2.allowed).toBe(true);
    });
  });

  describe('Custom Rules', () => {
    it('should use custom rule when provided', async () => {
      const req = createMockRequest();
      const customRule: RateLimitRule = {
        windowMs: 60000,
        maxRequests: 5
      };
      
      // Make 5 requests with custom rule
      for (let i = 0; i < 5; i++) {
        const result = await rateLimiter.checkLimit(req, customRule);
        expect(result.allowed).toBe(true);
      }
      
      // 6th request should be blocked
      const result = await rateLimiter.checkLimit(req, customRule);
      expect(result.allowed).toBe(false);
    });

    it('should use custom key generator', async () => {
      const req = createMockRequest();
      const customRule: RateLimitRule = {
        windowMs: 60000,
        maxRequests: 3,
        keyGenerator: (req) => `user:${req.path}`
      };
      
      // Make requests with custom key generator
      for (let i = 0; i < 3; i++) {
        await rateLimiter.checkLimit(req, customRule);
      }
      
      const result = await rateLimiter.checkLimit(req, customRule);
      expect(result.allowed).toBe(false);
    });

    it('should use custom window size', async () => {
      const req = createMockRequest();
      const customRule: RateLimitRule = {
        windowMs: 1000, // 1 second
        maxRequests: 2
      };
      
      // Make 2 requests
      await rateLimiter.checkLimit(req, customRule);
      await rateLimiter.checkLimit(req, customRule);
      
      // 3rd should be blocked
      const result = await rateLimiter.checkLimit(req, customRule);
      expect(result.allowed).toBe(false);
      
      // Wait for window to expire
      await new Promise(resolve => setTimeout(resolve, 1100));
      
      // Should be allowed again
      const result2 = await rateLimiter.checkLimit(req, customRule);
      expect(result2.allowed).toBe(true);
    });
  });

  describe('Skip Functionality', () => {
    it('should skip requests when skip function returns true', async () => {
      const req = createMockRequest();
      const skipConfig: RateLimitConfig = {
        enabled: true,
        windowMs: 60000,
        maxRequests: 1,
        skipSuccessfulRequests: false,
        skip: (req) => req.path === '/test'
      };
      const skipLimiter = new RateLimiter(skipConfig);
      
      const result = await skipLimiter.checkLimit(req);
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(Infinity);
      
      skipLimiter.destroy();
    });

    it('should skip requests with custom rule skip function', async () => {
      const req = createMockRequest();
      const customRule: RateLimitRule = {
        windowMs: 60000,
        maxRequests: 1,
        skip: (req) => req.method === 'GET'
      };
      
      const result = await rateLimiter.checkLimit(req, customRule);
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(Infinity);
    });

    it('should not skip when skip function returns false', async () => {
      const req = createMockRequest();
      const skipConfig: RateLimitConfig = {
        enabled: true,
        windowMs: 60000,
        maxRequests: 1,
        skipSuccessfulRequests: false,
        skip: (req) => req.path === '/other'
      };
      const skipLimiter = new RateLimiter(skipConfig);
      
      const result = await skipLimiter.checkLimit(req);
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(0); // Should count the request
      
      skipLimiter.destroy();
    });
  });

  describe('Status Queries', () => {
    it('should get status for a key', () => {
      const key = 'ip:127.0.0.1';
      const status = rateLimiter.getStatus(key);
      
      expect(status).toBeDefined();
      expect(status.allowed).toBe(true);
      expect(status.remaining).toBe(config.maxRequests);
    });

    it('should get status with custom rule', () => {
      const key = 'ip:127.0.0.1';
      const customRule: RateLimitRule = {
        windowMs: 60000,
        maxRequests: 5
      };
      
      const status = rateLimiter.getStatus(key, customRule);
      
      expect(status).toBeDefined();
      expect(status.remaining).toBe(5);
    });

    it('should update status after requests', async () => {
      const req = createMockRequest();
      const key = 'ip:127.0.0.1';
      
      // Make some requests
      for (let i = 0; i < 3; i++) {
        await rateLimiter.checkLimit(req);
      }
      
      const status = rateLimiter.getStatus(key);
      expect(status.remaining).toBe(config.maxRequests - 3);
    });

    it('should get all statuses', async () => {
      const req1 = createMockRequest({ ip: '127.0.0.1' });
      const req2 = createMockRequest({ ip: '192.168.1.1' });
      
      // Make requests from different IPs
      await rateLimiter.checkLimit(req1);
      await rateLimiter.checkLimit(req2);
      
      const statuses = rateLimiter.getAllStatuses();
      
      expect(Object.keys(statuses).length).toBeGreaterThanOrEqual(2);
      expect(statuses['ip:127.0.0.1']).toBeDefined();
      expect(statuses['ip:192.168.1.1']).toBeDefined();
    });
  });

  describe('Reset Functionality', () => {
    it('should reset limit for a key', async () => {
      const req = createMockRequest();
      const key = 'ip:127.0.0.1';
      
      // Make requests to reach limit
      for (let i = 0; i < config.maxRequests; i++) {
        await rateLimiter.checkLimit(req);
      }
      
      // Verify limit is reached
      let result = await rateLimiter.checkLimit(req);
      expect(result.allowed).toBe(false);
      
      // Reset limit
      rateLimiter.resetLimit(key);
      
      // Should be allowed again
      result = await rateLimiter.checkLimit(req);
      expect(result.allowed).toBe(true);
    });
  });

  describe('Middleware', () => {
    it('should create middleware that allows requests', async () => {
      const req = createMockRequest();
      const res = createMockResponse();
      const next = jest.fn();
      
      const middleware = rateLimiter.createMiddleware();
      await middleware(req, res, next);
      
      expect(next).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });

    it('should create middleware that blocks requests', async () => {
      const req = createMockRequest();
      const res = createMockResponse();
      const next = jest.fn();
      
      const middleware = rateLimiter.createMiddleware();
      
      // Make maxRequests requests
      for (let i = 0; i < config.maxRequests; i++) {
        await middleware(req, res, next);
      }
      
      // Next request should be blocked
      await middleware(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(429);
      expect(res.json).toHaveBeenCalled();
      expect(next).not.toHaveBeenCalledTimes(config.maxRequests + 1);
    });

    it('should set rate limit headers', async () => {
      const req = createMockRequest();
      const res = createMockResponse();
      const next = jest.fn();
      
      const middleware = rateLimiter.createMiddleware();
      await middleware(req, res, next);
      
      expect(res.set).toHaveBeenCalledWith(
        expect.objectContaining({
          'X-RateLimit-Limit': config.maxRequests,
          'X-RateLimit-Remaining': expect.any(Number),
          'X-RateLimit-Reset': expect.any(String)
        })
      );
    });

    it('should set Retry-After header when blocked', async () => {
      const req = createMockRequest();
      const res = createMockResponse();
      const next = jest.fn();
      
      const middleware = rateLimiter.createMiddleware();
      
      // Make maxRequests requests
      for (let i = 0; i < config.maxRequests; i++) {
        await middleware(req, res, next);
      }
      
      // Block next request
      await middleware(req, res, next);
      
      expect(res.set).toHaveBeenCalledWith('Retry-After', expect.any(String));
    });

    it('should use custom rule in middleware', async () => {
      const req = createMockRequest();
      const res = createMockResponse();
      const next = jest.fn();
      
      const customRule: RateLimitRule = {
        windowMs: 60000,
        maxRequests: 2
      };
      
      const middleware = rateLimiter.createMiddleware(customRule);
      
      // Make 2 requests
      await middleware(req, res, next);
      await middleware(req, res, next);
      
      // 3rd should be blocked
      await middleware(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(429);
    });

    it('should handle errors gracefully in middleware', async () => {
      const req = createMockRequest();
      const res = createMockResponse();
      const next = jest.fn();
      
      // Create a limiter that will throw an error
      const errorConfig: RateLimitConfig = {
        enabled: true,
        windowMs: 60000,
        maxRequests: 10,
        skipSuccessfulRequests: false,
        keyGenerator: () => {
          throw new Error('Key generation error');
        }
      };
      const errorLimiter = new RateLimiter(errorConfig);
      const middleware = errorLimiter.createMiddleware();
      
      await middleware(req, res, next);
      
      // Should call next even on error
      expect(next).toHaveBeenCalled();
      
      errorLimiter.destroy();
    });
  });

  describe('Callback Functionality', () => {
    it('should call onLimitReached callback', async () => {
      const onLimitReached = jest.fn();
      const callbackConfig: RateLimitConfig = {
        enabled: true,
        windowMs: 60000,
        maxRequests: 2,
        skipSuccessfulRequests: false,
        onLimitReached
      };
      const callbackLimiter = new RateLimiter(callbackConfig);
      
      const req = createMockRequest();
      
      // Make maxRequests requests
      for (let i = 0; i < callbackConfig.maxRequests; i++) {
        await callbackLimiter.checkLimit(req);
      }
      
      // Trigger limit
      await callbackLimiter.checkLimit(req);
      
      expect(onLimitReached).toHaveBeenCalled();
      
      callbackLimiter.destroy();
    });
  });

  describe('Request Record Tracking', () => {
    it('should track request metadata', async () => {
      const req = createMockRequest({
        ip: '192.168.1.100',
        path: '/api/test',
        method: 'POST',
        get: jest.fn((header: string) => {
          if (header === 'User-Agent') return 'Mozilla/5.0';
          return undefined;
        }) as any
      });
      
      await rateLimiter.checkLimit(req);
      
      // Request should be tracked with metadata
      const status = rateLimiter.getStatus('ip:192.168.1.100');
      expect(status).toBeDefined();
    });

    it('should handle missing IP address', async () => {
      const req = createMockRequest({
        ip: undefined,
        connection: {
          remoteAddress: undefined
        } as any
      });
      
      const result = await rateLimiter.checkLimit(req);
      
      expect(result.allowed).toBe(true);
      // Should use 'unknown' as IP
      const status = rateLimiter.getStatus('ip:unknown');
      expect(status).toBeDefined();
    });

    it('should handle missing User-Agent', async () => {
      const req = createMockRequest({
        get: jest.fn(() => undefined)
      });
      
      const result = await rateLimiter.checkLimit(req);
      
      expect(result.allowed).toBe(true);
    });
  });

  describe('Time Window Management', () => {
    it('should allow requests after window expires', async () => {
      const req = createMockRequest();
      const shortWindowRule: RateLimitRule = {
        windowMs: 100, // 100ms
        maxRequests: 2
      };
      
      // Make 2 requests
      await rateLimiter.checkLimit(req, shortWindowRule);
      await rateLimiter.checkLimit(req, shortWindowRule);
      
      // 3rd should be blocked
      let result = await rateLimiter.checkLimit(req, shortWindowRule);
      expect(result.allowed).toBe(false);
      
      // Wait for window to expire
      await new Promise(resolve => setTimeout(resolve, 150));
      
      // Should be allowed again
      result = await rateLimiter.checkLimit(req, shortWindowRule);
      expect(result.allowed).toBe(true);
    });

    it('should filter old requests outside window', async () => {
      const req = createMockRequest();
      const shortWindowRule: RateLimitRule = {
        windowMs: 100,
        maxRequests: 10
      };
      
      // Make some requests
      for (let i = 0; i < 5; i++) {
        await rateLimiter.checkLimit(req, shortWindowRule);
      }
      
      // Wait for window to expire
      await new Promise(resolve => setTimeout(resolve, 150));
      
      // Old requests should be filtered out
      const status = rateLimiter.getStatus('ip:127.0.0.1', shortWindowRule);
      expect(status.remaining).toBe(10);
    });
  });

  describe('Cleanup', () => {
    it('should cleanup expired records', async () => {
      const req = createMockRequest();
      
      // Make some requests
      await rateLimiter.checkLimit(req);
      
      // Manually trigger cleanup (normally done by interval)
      (rateLimiter as any).cleanupExpiredRecords();
      
      // Records should still exist (not expired yet)
      const status = rateLimiter.getStatus('ip:127.0.0.1');
      expect(status).toBeDefined();
    });

    it('should destroy limiter and cleanup', () => {
      const req = createMockRequest();
      
      // Make a request
      rateLimiter.checkLimit(req);
      
      // Destroy
      rateLimiter.destroy();
      
      // Should clear requests
      const statuses = rateLimiter.getAllStatuses();
      expect(Object.keys(statuses).length).toBe(0);
    });
  });

  describe('Edge Cases', () => {
    it('should handle zero maxRequests', async () => {
      const zeroConfig: RateLimitConfig = {
        enabled: true,
        windowMs: 60000,
        maxRequests: 0,
        skipSuccessfulRequests: false
      };
      const zeroLimiter = new RateLimiter(zeroConfig);
      
      const req = createMockRequest();
      
      // With maxRequests = 0, even the first request should be blocked
      // But we need to handle the case where recentRequests might be empty
      const result = await zeroLimiter.checkLimit(req);
      
      // The request should be blocked (maxRequests = 0 means no requests allowed)
      expect(result.allowed).toBe(false);
      expect(result.remaining).toBe(0);
      
      zeroLimiter.destroy();
    });

    it('should handle very large window', async () => {
      const largeWindowRule: RateLimitRule = {
        windowMs: 24 * 60 * 60 * 1000, // 24 hours
        maxRequests: 100
      };
      
      const req = createMockRequest();
      const result = await rateLimiter.checkLimit(req, largeWindowRule);
      
      expect(result.allowed).toBe(true);
    });

    it('should handle concurrent requests', async () => {
      const req = createMockRequest();
      
      // Make concurrent requests
      const promises = Array.from({ length: 5 }, () => 
        rateLimiter.checkLimit(req)
      );
      
      const results = await Promise.all(promises);
      
      // All should be allowed (within limit)
      results.forEach(result => {
        expect(result.allowed).toBe(true);
      });
    });

    it('should handle different request methods', async () => {
      const getReq = createMockRequest({ method: 'GET' });
      const postReq = createMockRequest({ method: 'POST' });
      
      await rateLimiter.checkLimit(getReq);
      await rateLimiter.checkLimit(postReq);
      
      // Both should be tracked separately by IP
      const status = rateLimiter.getStatus('ip:127.0.0.1');
      expect(status.remaining).toBe(config.maxRequests - 2);
    });

    it('should handle different request paths', async () => {
      const req1 = createMockRequest({ path: '/api/users' });
      const req2 = createMockRequest({ path: '/api/posts' });
      
      await rateLimiter.checkLimit(req1);
      await rateLimiter.checkLimit(req2);
      
      // Both should be tracked by IP (default key generator)
      const status = rateLimiter.getStatus('ip:127.0.0.1');
      expect(status.remaining).toBe(config.maxRequests - 2);
    });
  });
});

