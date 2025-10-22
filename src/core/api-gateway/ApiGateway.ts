/**
 * API Gateway Service
 * 
 * Centralized API gateway providing routing, authentication, rate limiting,
 * and request/response transformation for the visualization platform.
 */

import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { AuthProvider } from './AuthProvider';
import { RateLimiter } from './RateLimiter';
import { RequestRouter } from './RequestRouter';
import { ApiMonitor } from './ApiMonitor';
import { RequestLogger } from './RequestLogger';

export interface ApiGatewayConfig {
  port: number;
  cors: {
    origin: string | string[];
    credentials: boolean;
  };
  auth: {
    enabled: boolean;
    jwtSecret?: string;
    sessionSecret?: string;
    providers: string[];
  };
  rateLimit: {
    enabled: boolean;
    windowMs: number;
    maxRequests: number;
    skipSuccessfulRequests: boolean;
  };
  routing: {
    services: ServiceConfig[];
    loadBalancing: 'round-robin' | 'least-connections' | 'random';
  };
  monitoring: {
    enabled: boolean;
    metricsEndpoint: string;
    healthCheckEndpoint: string;
  };
  security: {
    helmet: boolean;
    compression: boolean;
    requestSizeLimit: string;
  };
}

export interface ServiceConfig {
  name: string;
  baseUrl: string;
  routes: string[];
  healthCheck?: string;
  timeout?: number;
  retries?: number;
}

export interface RouteConfig {
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  service: string;
  auth?: boolean;
  rateLimit?: {
    windowMs: number;
    maxRequests: number;
  };
  middleware?: string[];
  transform?: {
    request?: (req: Request) => any;
    response?: (res: Response) => any;
  };
}

export interface MiddlewareConfig {
  name: string;
  handler: (req: Request, res: Response, next: NextFunction) => void | Promise<void>;
  order: number;
  condition?: (req: Request) => boolean;
}

export class ApiGateway {
  private app: express.Application;
  private config: ApiGatewayConfig;
  private routes: Map<string, RouteConfig> = new Map();
  private middleware: MiddlewareConfig[] = [];
  private authProvider: AuthProvider;
  private rateLimiter: RateLimiter;
  private requestRouter: RequestRouter;
  private monitor: ApiMonitor;
  private logger: RequestLogger;
  private initialized = false;

  constructor(config: ApiGatewayConfig) {
    this.config = config;
    this.app = express();
    this.authProvider = new AuthProvider(config.auth);
    this.rateLimiter = new RateLimiter(config.rateLimit);
    this.requestRouter = new RequestRouter(config.routing);
    this.monitor = new ApiMonitor(config.monitoring);
    this.logger = new RequestLogger();
  }

  /**
   * Initialize the API Gateway
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      throw new Error('API Gateway is already initialized');
    }

    try {
      console.log('🚀 Initializing API Gateway...');

      // Setup security middleware
      await this.setupSecurityMiddleware();

      // Setup core middleware
      await this.setupCoreMiddleware();

      // Setup authentication
      if (this.config.auth.enabled) {
        await this.setupAuthentication();
      }

      // Setup rate limiting
      if (this.config.rateLimit.enabled) {
        await this.setupRateLimiting();
      }

      // Setup monitoring
      if (this.config.monitoring.enabled) {
        await this.setupMonitoring();
      }

      // Setup error handling
      this.setupErrorHandling();

      // Initialize services
      await this.requestRouter.initialize();

      this.initialized = true;
      console.log('✅ API Gateway initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize API Gateway:', error);
      throw error;
    }
  }

  /**
   * Register a new route
   */
  registerRoute(route: RouteConfig): void {
    this.routes.set(`${route.method}:${route.path}`, route);
    console.log(`📝 Registered route: ${route.method} ${route.path} -> ${route.service}`);
  }

  /**
   * Register middleware
   */
  useMiddleware(middleware: MiddlewareConfig): void {
    this.middleware.push(middleware);
    // Sort by order
    this.middleware.sort((a, b) => a.order - b.order);
  }

  /**
   * Start the API Gateway server
   */
  async start(): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }

    return new Promise((resolve, reject) => {
      const server = this.app.listen(this.config.port, () => {
        console.log(`🌐 API Gateway running on port ${this.config.port}`);
        resolve();
      });

      server.on('error', (error) => {
        console.error('❌ Failed to start API Gateway:', error);
        reject(error);
      });
    });
  }

  /**
   * Setup security middleware
   */
  private async setupSecurityMiddleware(): Promise<void> {
    if (this.config.security.helmet) {
      this.app.use(helmet({
        contentSecurityPolicy: {
          directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            imgSrc: ["'self'", "data:", "https:"],
          },
        },
      }));
    }

    if (this.config.security.compression) {
      this.app.use(compression());
    }

    // Request size limit
    this.app.use(express.json({ limit: this.config.security.requestSizeLimit }));
    this.app.use(express.urlencoded({ extended: true, limit: this.config.security.requestSizeLimit }));
  }

  /**
   * Setup core middleware
   */
  private async setupCoreMiddleware(): Promise<void> {
    // CORS
    this.app.use(cors({
      origin: this.config.cors.origin,
      credentials: this.config.cors.credentials,
    }));

    // Request logging
    this.app.use(this.logger.createMiddleware());

    // Apply custom middleware
    for (const middleware of this.middleware) {
      this.app.use((req: Request, res: Response, next: NextFunction) => {
        if (!middleware.condition || middleware.condition(req)) {
          middleware.handler(req, res, next);
        } else {
          next();
        }
      });
    }
  }

  /**
   * Setup authentication middleware
   */
  private async setupAuthentication(): Promise<void> {
    this.app.use(async (req: Request, res: Response, next: NextFunction) => {
      try {
        const route = this.routes.get(`${req.method}:${req.path}`);
        
        if (route?.auth) {
          const authResult = await this.authProvider.authenticate(req);
          if (!authResult.success) {
            return res.status(401).json({
              error: 'Unauthorized',
              message: authResult.message,
              code: 'AUTH_REQUIRED'
            });
          }
          
          // Attach user info to request
          (req as any).user = authResult.user;
        }
        
        next();
      } catch (error) {
        console.error('Authentication error:', error);
        res.status(500).json({
          error: 'Authentication Error',
          message: 'Internal authentication error'
        });
      }
    });
  }

  /**
   * Setup rate limiting middleware
   */
  private async setupRateLimiting(): Promise<void> {
    this.app.use(async (req: Request, res: Response, next: NextFunction) => {
      try {
        const route = this.routes.get(`${req.method}:${req.path}`);
        
        if (route?.rateLimit) {
          const limitResult = await this.rateLimiter.checkLimit(req, route.rateLimit);
          if (!limitResult.allowed) {
            return res.status(429).json({
              error: 'Too Many Requests',
              message: 'Rate limit exceeded',
              retryAfter: limitResult.retryAfter,
              code: 'RATE_LIMIT_EXCEEDED'
            });
          }
        }
        
        next();
      } catch (error) {
        console.error('Rate limiting error:', error);
        next(); // Continue on error
      }
    });
  }

  /**
   * Setup monitoring middleware
   */
  private async setupMonitoring(): Promise<void> {
    // Metrics endpoint
    this.app.get(this.config.monitoring.metricsEndpoint, (req: Request, res: Response) => {
      const metrics = this.monitor.getMetrics();
      res.json(metrics);
    });

    // Health check endpoint
    this.app.get(this.config.monitoring.healthCheckEndpoint, async (req: Request, res: Response) => {
      try {
        console.log('🏥 Health check requested');
        const health = await this.monitor.getHealthStatus();
        console.log('🏥 Health status:', health);
        res.status(health.status === 'healthy' ? 200 : 503).json(health);
      } catch (error) {
        console.error('🏥 Health check error:', error);
        res.status(500).json({
          status: 'unhealthy',
          error: error instanceof Error ? error.message : 'Unknown error',
          timestamp: Date.now()
        });
      }
    });

    // Request monitoring
    this.app.use(this.monitor.createMiddleware());
  }

  /**
   * Setup error handling
   */
  private setupErrorHandling(): void {
    // 404 handler
    this.app.use('*', (req: Request, res: Response) => {
      res.status(404).json({
        error: 'Not Found',
        message: `Route ${req.method} ${req.originalUrl} not found`,
        code: 'ROUTE_NOT_FOUND'
      });
    });

    // Global error handler
    this.app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
      console.error('API Gateway Error:', {
        error: error.message,
        stack: error.stack,
        url: req.originalUrl,
        method: req.method,
        timestamp: new Date().toISOString()
      });

      res.status(500).json({
        error: 'Internal Server Error',
        message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong',
        code: 'INTERNAL_ERROR',
        ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
      });
    });
  }

  /**
   * Get Express app instance
   */
  getApp(): express.Application {
    return this.app;
  }

  /**
   * Get current configuration
   */
  getConfig(): ApiGatewayConfig {
    return this.config;
  }

  /**
   * Get registered routes
   */
  getRoutes(): RouteConfig[] {
    return Array.from(this.routes.values());
  }

  /**
   * Get monitoring metrics
   */
  getMetrics(): any {
    return this.monitor.getMetrics();
  }
}
