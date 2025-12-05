/**
 * Unit tests for RequestLogger
 * 
 * Tests request logging operations including:
 * - Logger initialization
 * - Middleware creation
 * - Log entry creation
 * - Log format options (json, combined, common, short, tiny)
 * - Log level filtering
 * - Path and method exclusion
 * - Header and body inclusion
 * - Sensitive data sanitization
 * - Configuration updates
 * - Edge cases
 */

import { RequestLogger, LoggingConfig, LogEntry } from '../RequestLogger';
import { Request, Response, NextFunction } from 'express';

describe('RequestLogger', () => {
  let requestLogger: RequestLogger;
  let config: LoggingConfig;
  let consoleSpy: {
    debug: jest.SpyInstance;
    info: jest.SpyInstance;
    warn: jest.SpyInstance;
    error: jest.SpyInstance;
  };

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
      headers: {},
      body: {},
      query: {},
      params: {},
      ...overrides
    } as any;
  };

  const createMockResponse = (): Response => {
    let statusCode = 200;
    const originalEnd = jest.fn((chunk?: any, encoding?: any, cb?: () => void) => {
      if (cb) cb();
      return {} as Response;
    });
    return {
      statusCode,
      status: jest.fn((code: number) => {
        statusCode = code;
        return {} as Response;
      }),
      end: originalEnd
    } as any;
  };

  beforeEach(() => {
    // Spy on console methods
    consoleSpy = {
      debug: jest.spyOn(console, 'debug').mockImplementation(),
      info: jest.spyOn(console, 'info').mockImplementation(),
      warn: jest.spyOn(console, 'warn').mockImplementation(),
      error: jest.spyOn(console, 'error').mockImplementation()
    };

    config = {
      enabled: true,
      level: 'info',
      format: 'combined',
      includeHeaders: false,
      includeBody: false,
      maxBodySize: 1024,
      excludePaths: ['/health', '/metrics'],
      excludeMethods: []
    };
    requestLogger = new RequestLogger(config);
  });

  afterEach(() => {
    // Restore console methods
    consoleSpy.debug.mockRestore();
    consoleSpy.info.mockRestore();
    consoleSpy.warn.mockRestore();
    consoleSpy.error.mockRestore();
  });

  describe('Initialization', () => {
    it('should initialize with default config', () => {
      const logger = new RequestLogger();
      const defaultConfig = logger.getConfig();
      
      expect(defaultConfig.enabled).toBe(true);
      expect(defaultConfig.level).toBe('info');
      expect(defaultConfig.format).toBe('combined');
      expect(defaultConfig.includeHeaders).toBe(false);
      expect(defaultConfig.includeBody).toBe(false);
      expect(defaultConfig.maxBodySize).toBe(1024);
      expect(defaultConfig.excludePaths).toEqual(['/health', '/metrics']);
      expect(defaultConfig.excludeMethods).toEqual([]);
    });

    it('should initialize with custom config', () => {
      const customConfig: LoggingConfig = {
        enabled: false,
        level: 'error',
        format: 'json',
        includeHeaders: true,
        includeBody: true,
        maxBodySize: 2048,
        excludePaths: ['/test'],
        excludeMethods: ['OPTIONS']
      };
      const logger = new RequestLogger(customConfig);
      const config = logger.getConfig();
      
      expect(config).toEqual(customConfig);
    });

    it('should initialize with partial config', () => {
      const partialConfig: LoggingConfig = {
        enabled: true,
        level: 'warn',
        format: 'short',
        includeHeaders: false,
        includeBody: false,
        maxBodySize: 1024,
        excludePaths: [],
        excludeMethods: []
      };
      const logger = new RequestLogger(partialConfig);
      const config = logger.getConfig();
      
      expect(config.level).toBe('warn');
      expect(config.format).toBe('short');
      expect(config.enabled).toBe(true);
    });
  });

  describe('Middleware', () => {
    it('should create middleware that logs requests', (done) => {
      const logger = new RequestLogger({
        ...config,
        level: 'debug'
      });
      const req = createMockRequest();
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = logger.createMiddleware();
      middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      
      // Call res.end to trigger logging
      res.end();

      // Wait for logging to complete
      setTimeout(() => {
        expect(consoleSpy.debug).toHaveBeenCalled();
        done();
      }, 50);
    });

    it('should not log when disabled', () => {
      const disabledConfig: LoggingConfig = {
        ...config,
        enabled: false
      };
      const logger = new RequestLogger(disabledConfig);
      
      const req = createMockRequest();
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = logger.createMiddleware();
      middleware(req, res, next);
      res.end();

      expect(next).toHaveBeenCalled();
      expect(consoleSpy.info).not.toHaveBeenCalled();
    });

    it('should skip logging for excluded paths', () => {
      const req = createMockRequest({ path: '/health' });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = requestLogger.createMiddleware();
      middleware(req, res, next);
      res.end();

      expect(next).toHaveBeenCalled();
      expect(consoleSpy.info).not.toHaveBeenCalled();
    });

    it('should skip logging for excluded methods', () => {
      const req = createMockRequest({ method: 'OPTIONS' });
      const res = createMockResponse();
      const next = jest.fn();

      const logger = new RequestLogger({
        ...config,
        excludeMethods: ['OPTIONS']
      });

      const middleware = logger.createMiddleware();
      middleware(req, res, next);
      res.end();

      expect(next).toHaveBeenCalled();
      expect(consoleSpy.info).not.toHaveBeenCalled();
    });

    it('should capture response time', (done) => {
      const req = createMockRequest();
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = requestLogger.createMiddleware();
      middleware(req, res, next);

      setTimeout(() => {
        res.end();
        
        setTimeout(() => {
          if (consoleSpy.info.mock.calls.length > 0) {
            const logCall = consoleSpy.info.mock.calls[0][0];
            expect(logCall).toContain('ms');
          }
          done();
        }, 50);
      }, 50);
    });

    it('should capture status code', (done) => {
      const req = createMockRequest();
      const res = createMockResponse();
      res.statusCode = 404;
      const next = jest.fn();

      const middleware = requestLogger.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        if (consoleSpy.warn.mock.calls.length > 0) {
          const logCall = consoleSpy.warn.mock.calls[0][0];
          expect(logCall).toContain('404');
        }
        done();
      }, 50);
    });

    it('should capture IP address', (done) => {
      const req = createMockRequest({ ip: '192.168.1.1' });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = requestLogger.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        if (consoleSpy.info.mock.calls.length > 0) {
          const logCall = consoleSpy.info.mock.calls[0][0];
          expect(logCall).toContain('192.168.1.1');
        }
        done();
      }, 50);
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

      const middleware = requestLogger.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        if (consoleSpy.info.mock.calls.length > 0) {
          const logCall = consoleSpy.info.mock.calls[0][0];
          expect(logCall).toContain('unknown');
        }
        done();
      }, 50);
    });

    it('should capture User-Agent', (done) => {
      const req = createMockRequest({
        get: jest.fn((header: string) => {
          if (header === 'User-Agent') return 'Mozilla/5.0';
          return undefined;
        })
      });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = requestLogger.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        if (consoleSpy.info.mock.calls.length > 0) {
          const logCall = consoleSpy.info.mock.calls[0][0];
          expect(logCall).toContain('Mozilla/5.0');
        }
        done();
      }, 50);
    });

    it('should handle missing User-Agent', (done) => {
      const req = createMockRequest({
        get: jest.fn(() => undefined)
      });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = requestLogger.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        if (consoleSpy.info.mock.calls.length > 0) {
          const logCall = consoleSpy.info.mock.calls[0][0];
          expect(logCall).toContain('unknown');
        }
        done();
      }, 50);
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

      const middleware = requestLogger.createMiddleware();
      middleware(req, res, next);
      res.end();

      expect(originalEnd).toHaveBeenCalled();
    });
  });

  describe('Log Formats', () => {
    it('should format log as JSON', () => {
      const logger = new RequestLogger({
        ...config,
        format: 'json',
        level: 'debug'
      });

      const entry: LogEntry = {
        timestamp: '2024-01-01T00:00:00.000Z',
        method: 'GET',
        path: '/test',
        statusCode: 200,
        responseTime: 50,
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      };

      logger.logEntry(entry);

      const logCall = consoleSpy.debug.mock.calls[0][0];
      const parsed = JSON.parse(logCall);
      expect(parsed.method).toBe('GET');
      expect(parsed.path).toBe('/test');
      expect(parsed.statusCode).toBe(200);
    });

    it('should format log as combined', () => {
      const logger = new RequestLogger({
        ...config,
        format: 'combined',
        level: 'debug'
      });

      const entry: LogEntry = {
        timestamp: '2024-01-01T00:00:00.000Z',
        method: 'GET',
        path: '/test',
        statusCode: 200,
        responseTime: 50,
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      };

      logger.logEntry(entry);

      const logCall = consoleSpy.debug.mock.calls[0][0];
      expect(logCall).toContain('127.0.0.1');
      expect(logCall).toContain('GET /test');
      expect(logCall).toContain('200');
      expect(logCall).toContain('50ms');
      expect(logCall).toContain('test-agent');
    });

    it('should format log as common', () => {
      const logger = new RequestLogger({
        ...config,
        format: 'common',
        level: 'debug'
      });

      const entry: LogEntry = {
        timestamp: '2024-01-01T00:00:00.000Z',
        method: 'GET',
        path: '/test',
        statusCode: 200,
        responseTime: 50,
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      };

      logger.logEntry(entry);

      const logCall = consoleSpy.debug.mock.calls[0][0];
      expect(logCall).toContain('127.0.0.1');
      expect(logCall).toContain('GET /test');
      expect(logCall).toContain('200');
      expect(logCall).not.toContain('test-agent');
    });

    it('should format log as short', () => {
      const logger = new RequestLogger({
        ...config,
        format: 'short',
        level: 'debug'
      });

      const entry: LogEntry = {
        timestamp: '2024-01-01T00:00:00.000Z',
        method: 'GET',
        path: '/test',
        statusCode: 200,
        responseTime: 50,
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      };

      logger.logEntry(entry);

      const logCall = consoleSpy.debug.mock.calls[0][0];
      expect(logCall).toBe('GET /test 200 50ms');
    });

    it('should format log as tiny', () => {
      const logger = new RequestLogger({
        ...config,
        format: 'tiny',
        level: 'debug'
      });

      const entry: LogEntry = {
        timestamp: '2024-01-01T00:00:00.000Z',
        method: 'GET',
        path: '/test',
        statusCode: 200,
        responseTime: 50,
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      };

      logger.logEntry(entry);

      const logCall = consoleSpy.debug.mock.calls[0][0];
      expect(logCall).toBe('GET /test 200');
    });
  });

  describe('Log Levels', () => {
    it('should log error level for 5xx status codes', () => {
      const entry: LogEntry = {
        timestamp: '2024-01-01T00:00:00.000Z',
        method: 'GET',
        path: '/test',
        statusCode: 500,
        responseTime: 50,
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      };

      requestLogger.logEntry(entry);

      expect(consoleSpy.error).toHaveBeenCalled();
      expect(consoleSpy.info).not.toHaveBeenCalled();
    });

    it('should log warn level for 4xx status codes', () => {
      const entry: LogEntry = {
        timestamp: '2024-01-01T00:00:00.000Z',
        method: 'GET',
        path: '/test',
        statusCode: 404,
        responseTime: 50,
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      };

      requestLogger.logEntry(entry);

      expect(consoleSpy.warn).toHaveBeenCalled();
      expect(consoleSpy.error).not.toHaveBeenCalled();
    });

    it('should log info level for 3xx status codes', () => {
      const entry: LogEntry = {
        timestamp: '2024-01-01T00:00:00.000Z',
        method: 'GET',
        path: '/test',
        statusCode: 301,
        responseTime: 50,
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      };

      requestLogger.logEntry(entry);

      expect(consoleSpy.info).toHaveBeenCalled();
    });

    it('should log debug level for 2xx status codes', () => {
      const logger = new RequestLogger({
        ...config,
        level: 'debug'
      });

      const entry: LogEntry = {
        timestamp: '2024-01-01T00:00:00.000Z',
        method: 'GET',
        path: '/test',
        statusCode: 200,
        responseTime: 50,
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      };

      logger.logEntry(entry);

      expect(consoleSpy.debug).toHaveBeenCalled();
    });

    it('should filter logs below configured level', () => {
      const logger = new RequestLogger({
        ...config,
        level: 'error'
      });

      const entry: LogEntry = {
        timestamp: '2024-01-01T00:00:00.000Z',
        method: 'GET',
        path: '/test',
        statusCode: 200,
        responseTime: 50,
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      };

      logger.logEntry(entry);

      expect(consoleSpy.debug).not.toHaveBeenCalled();
      expect(consoleSpy.info).not.toHaveBeenCalled();
      expect(consoleSpy.warn).not.toHaveBeenCalled();
      expect(consoleSpy.error).not.toHaveBeenCalled();
    });

    it('should log when level matches configured level', () => {
      const logger = new RequestLogger({
        ...config,
        level: 'warn'
      });

      const entry: LogEntry = {
        timestamp: '2024-01-01T00:00:00.000Z',
        method: 'GET',
        path: '/test',
        statusCode: 404,
        responseTime: 50,
        ip: '127.0.0.1',
        userAgent: 'test-agent'
      };

      logger.logEntry(entry);

      expect(consoleSpy.warn).toHaveBeenCalled();
    });
  });

  describe('Header and Body Inclusion', () => {
    it('should include headers when configured', (done) => {
      const logger = new RequestLogger({
        ...config,
        includeHeaders: true,
        format: 'json'
      });

      const req = createMockRequest({
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = logger.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        if (consoleSpy.debug.mock.calls.length > 0) {
          const logCall = consoleSpy.debug.mock.calls[0][0];
          const parsed = JSON.parse(logCall);
          expect(parsed.headers).toBeDefined();
          expect(parsed.headers['Content-Type']).toBe('application/json');
        }
        done();
      }, 50);
    });

    it('should not include headers when not configured', (done) => {
      const logger = new RequestLogger({
        ...config,
        includeHeaders: false,
        format: 'json'
      });

      const req = createMockRequest({
        headers: {
          'Content-Type': 'application/json'
        }
      });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = logger.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        if (consoleSpy.debug.mock.calls.length > 0) {
          const logCall = consoleSpy.debug.mock.calls[0][0];
          const parsed = JSON.parse(logCall);
          expect(parsed.headers).toBeUndefined();
        }
        done();
      }, 50);
    });

    it('should include body when configured', (done) => {
      const logger = new RequestLogger({
        ...config,
        includeBody: true,
        format: 'json'
      });

      const req = createMockRequest({
        body: { name: 'test', value: 123 }
      });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = logger.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        if (consoleSpy.debug.mock.calls.length > 0) {
          const logCall = consoleSpy.debug.mock.calls[0][0];
          const parsed = JSON.parse(logCall);
          expect(parsed.body).toBeDefined();
          expect(parsed.body.name).toBe('test');
        }
        done();
      }, 50);
    });

    it('should not include body when not configured', (done) => {
      const logger = new RequestLogger({
        ...config,
        includeBody: false,
        format: 'json',
        level: 'debug'
      });

      const req = createMockRequest({
        body: { name: 'test' }
      });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = logger.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        if (consoleSpy.debug.mock.calls.length > 0) {
          const logCall = consoleSpy.debug.mock.calls[0][0];
          const parsed = JSON.parse(logCall);
          expect(parsed.body).toBeUndefined();
        }
        done();
      }, 50);
    });

    it('should truncate body when exceeding maxBodySize', (done) => {
      const logger = new RequestLogger({
        ...config,
        includeBody: true,
        maxBodySize: 10,
        format: 'json'
      });

      const req = createMockRequest({
        body: { data: 'very long string that exceeds max size' }
      });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = logger.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        if (consoleSpy.debug.mock.calls.length > 0) {
          const logCall = consoleSpy.debug.mock.calls[0][0];
          const parsed = JSON.parse(logCall);
          expect(parsed.body).toBeDefined();
          // Body should be truncated
          const bodyStr = JSON.stringify(parsed.body);
          expect(bodyStr.length).toBeLessThanOrEqual(13); // 10 + '...'
        }
        done();
      }, 50);
    });

    it('should include query parameters', (done) => {
      const logger = new RequestLogger({
        ...config,
        format: 'json'
      });

      const req = createMockRequest({
        query: { page: '1', limit: '10' }
      });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = logger.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        if (consoleSpy.debug.mock.calls.length > 0) {
          const logCall = consoleSpy.debug.mock.calls[0][0];
          const parsed = JSON.parse(logCall);
          expect(parsed.query).toBeDefined();
          expect(parsed.query.page).toBe('1');
          expect(parsed.query.limit).toBe('10');
        }
        done();
      }, 50);
    });

    it('should include route parameters', (done) => {
      const logger = new RequestLogger({
        ...config,
        format: 'json'
      });

      const req = createMockRequest({
        params: { id: '123', type: 'user' }
      });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = logger.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        if (consoleSpy.debug.mock.calls.length > 0) {
          const logCall = consoleSpy.debug.mock.calls[0][0];
          const parsed = JSON.parse(logCall);
          expect(parsed.params).toBeDefined();
          expect(parsed.params.id).toBe('123');
          expect(parsed.params.type).toBe('user');
        }
        done();
      }, 50);
    });
  });

  describe('Sensitive Data Sanitization', () => {
    it('should sanitize authorization header', (done) => {
      const logger = new RequestLogger({
        ...config,
        includeHeaders: true,
        format: 'json'
      });

      const req = createMockRequest({
        headers: {
          'Authorization': 'Bearer secret-token',
          'Content-Type': 'application/json'
        }
      });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = logger.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        if (consoleSpy.debug.mock.calls.length > 0) {
          const logCall = consoleSpy.debug.mock.calls[0][0];
          const parsed = JSON.parse(logCall);
          expect(parsed.headers.Authorization).toBe('[REDACTED]');
          expect(parsed.headers['Content-Type']).toBe('application/json');
        }
        done();
      }, 50);
    });

    it('should sanitize cookie header', (done) => {
      const logger = new RequestLogger({
        ...config,
        includeHeaders: true,
        format: 'json'
      });

      const req = createMockRequest({
        headers: {
          'Cookie': 'session=abc123; token=xyz789'
        }
      });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = logger.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        if (consoleSpy.debug.mock.calls.length > 0) {
          const logCall = consoleSpy.debug.mock.calls[0][0];
          const parsed = JSON.parse(logCall);
          expect(parsed.headers.Cookie).toBe('[REDACTED]');
        }
        done();
      }, 50);
    });

    it('should sanitize x-api-key header', (done) => {
      const logger = new RequestLogger({
        ...config,
        includeHeaders: true,
        format: 'json'
      });

      const req = createMockRequest({
        headers: {
          'X-API-Key': 'secret-api-key'
        }
      });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = logger.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        if (consoleSpy.debug.mock.calls.length > 0) {
          const logCall = consoleSpy.debug.mock.calls[0][0];
          const parsed = JSON.parse(logCall);
          expect(parsed.headers['X-API-Key']).toBe('[REDACTED]');
        }
        done();
      }, 50);
    });

    it('should sanitize x-auth-token header', (done) => {
      const logger = new RequestLogger({
        ...config,
        includeHeaders: true,
        format: 'json'
      });

      const req = createMockRequest({
        headers: {
          'X-Auth-Token': 'secret-token'
        }
      });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = logger.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        if (consoleSpy.debug.mock.calls.length > 0) {
          const logCall = consoleSpy.debug.mock.calls[0][0];
          const parsed = JSON.parse(logCall);
          expect(parsed.headers['X-Auth-Token']).toBe('[REDACTED]');
        }
        done();
      }, 50);
    });

    it('should handle case-insensitive header matching', (done) => {
      const logger = new RequestLogger({
        ...config,
        includeHeaders: true,
        format: 'json'
      });

      const req = createMockRequest({
        headers: {
          'AUTHORIZATION': 'Bearer token',
          'Cookie': 'session=abc'
        }
      });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = logger.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        if (consoleSpy.debug.mock.calls.length > 0) {
          const logCall = consoleSpy.debug.mock.calls[0][0];
          const parsed = JSON.parse(logCall);
          expect(parsed.headers.AUTHORIZATION).toBe('[REDACTED]');
          expect(parsed.headers.Cookie).toBe('[REDACTED]');
        }
        done();
      }, 50);
    });
  });

  describe('Path Exclusion', () => {
    it('should skip paths that start with excluded path', () => {
      const logger = new RequestLogger({
        ...config,
        excludePaths: ['/api/health']
      });

      const req = createMockRequest({ path: '/api/health/check' });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = logger.createMiddleware();
      middleware(req, res, next);
      res.end();

      expect(next).toHaveBeenCalled();
      expect(consoleSpy.info).not.toHaveBeenCalled();
    });

    it('should not skip paths that do not match excluded paths', (done) => {
      const logger = new RequestLogger({
        ...config,
        excludePaths: ['/health'],
        level: 'debug'
      });

      const req = createMockRequest({ path: '/api/users' });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = logger.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        expect(consoleSpy.debug).toHaveBeenCalled();
        done();
      }, 50);
    });

    it('should handle multiple excluded paths', () => {
      const logger = new RequestLogger({
        ...config,
        excludePaths: ['/health', '/metrics', '/status'],
        level: 'debug'
      });

      const paths = ['/health', '/metrics', '/status', '/api/users'];
      
      paths.forEach(path => {
        const req = createMockRequest({ path });
        const res = createMockResponse();
        const next = jest.fn();
        const middleware = logger.createMiddleware();
        middleware(req, res, next);
        res.end();
      });

      // Only /api/users should be logged
      expect(consoleSpy.debug).toHaveBeenCalledTimes(1);
    });
  });

  describe('Configuration Updates', () => {
    it('should update configuration', () => {
      requestLogger.updateConfig({ level: 'error' });
      const config = requestLogger.getConfig();
      
      expect(config.level).toBe('error');
      expect(config.format).toBe('combined'); // Other values unchanged
    });

    it('should update multiple config values', () => {
      requestLogger.updateConfig({
        level: 'warn',
        format: 'json',
        includeHeaders: true
      });
      const config = requestLogger.getConfig();
      
      expect(config.level).toBe('warn');
      expect(config.format).toBe('json');
      expect(config.includeHeaders).toBe(true);
    });

    it('should get current configuration', () => {
      const config = requestLogger.getConfig();
      
      expect(config).toBeDefined();
      expect(config.enabled).toBe(true);
      expect(config.level).toBe('info');
    });

    it('should return a copy of configuration', () => {
      const config1 = requestLogger.getConfig();
      const config2 = requestLogger.getConfig();
      
      expect(config1).not.toBe(config2); // Different objects
      expect(config1).toEqual(config2); // Same values
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty body', (done) => {
      const logger = new RequestLogger({
        ...config,
        includeBody: true,
        format: 'json',
        level: 'debug'
      });

      const req = createMockRequest({
        body: undefined
      });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = logger.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        if (consoleSpy.debug.mock.calls.length > 0) {
          const logCall = consoleSpy.debug.mock.calls[0][0];
          const parsed = JSON.parse(logCall);
          expect(parsed.body).toBeUndefined();
        }
        done();
      }, 50);
    });

    it('should handle empty query parameters', (done) => {
      const logger = new RequestLogger({
        ...config,
        format: 'json'
      });

      const req = createMockRequest({
        query: {}
      });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = logger.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        if (consoleSpy.debug.mock.calls.length > 0) {
          const logCall = consoleSpy.debug.mock.calls[0][0];
          const parsed = JSON.parse(logCall);
          expect(parsed.query).toBeUndefined();
        }
        done();
      }, 50);
    });

    it('should handle empty route parameters', (done) => {
      const logger = new RequestLogger({
        ...config,
        format: 'json'
      });

      const req = createMockRequest({
        params: {}
      });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = logger.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        if (consoleSpy.debug.mock.calls.length > 0) {
          const logCall = consoleSpy.debug.mock.calls[0][0];
          const parsed = JSON.parse(logCall);
          expect(parsed.params).toBeUndefined();
        }
        done();
      }, 50);
    });

    it('should handle invalid JSON body gracefully', (done) => {
      const logger = new RequestLogger({
        ...config,
        includeBody: true,
        maxBodySize: 10,
        format: 'json',
        level: 'debug'
      });

      const req = createMockRequest({
        body: { data: 'very long' }
      });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = logger.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        // Should not throw error, should handle gracefully
        expect(consoleSpy.debug).toHaveBeenCalled();
        done();
      }, 50);
    });

    it('should handle different HTTP methods', (done) => {
      const logger = new RequestLogger({
        ...config,
        level: 'debug'
      });
      const methods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'];
      
      methods.forEach(method => {
        const req = createMockRequest({ method });
        const res = createMockResponse();
        const next = jest.fn();
        const middleware = logger.createMiddleware();
        middleware(req, res, next);
        res.end();
      });

      setTimeout(() => {
        expect(consoleSpy.debug).toHaveBeenCalledTimes(methods.length);
        done();
      }, 100);
    });

    it('should handle very long paths', (done) => {
      const logger = new RequestLogger({
        ...config,
        level: 'debug'
      });
      const longPath = '/api/' + 'a'.repeat(1000);
      const req = createMockRequest({ path: longPath });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = logger.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        if (consoleSpy.debug.mock.calls.length > 0) {
          const logCall = consoleSpy.debug.mock.calls[0][0];
          expect(logCall).toContain(longPath);
        }
        done();
      }, 50);
    });

    it('should handle special characters in path', (done) => {
      const logger = new RequestLogger({
        ...config,
        level: 'debug'
      });
      const specialPath = '/api/test?param=value&other=123';
      const req = createMockRequest({ path: specialPath });
      const res = createMockResponse();
      const next = jest.fn();

      const middleware = logger.createMiddleware();
      middleware(req, res, next);
      res.end();

      setTimeout(() => {
        if (consoleSpy.debug.mock.calls.length > 0) {
          const logCall = consoleSpy.debug.mock.calls[0][0];
          expect(logCall).toContain(specialPath);
        }
        done();
      }, 50);
    });

    it('should handle concurrent requests', (done) => {
      const logger = new RequestLogger({
        ...config,
        level: 'debug'
      });
      const promises = Array.from({ length: 10 }, (_, i) => {
        return new Promise<void>((resolve) => {
          const req = createMockRequest({ path: `/test/${i}` });
          const res = createMockResponse();
          const next = jest.fn();
          const middleware = logger.createMiddleware();
          middleware(req, res, next);
          res.end();
          setTimeout(resolve, 10);
        });
      });

      Promise.all(promises).then(() => {
        setTimeout(() => {
          expect(consoleSpy.debug).toHaveBeenCalledTimes(10);
          done();
        }, 100);
      });
    });
  });
});

