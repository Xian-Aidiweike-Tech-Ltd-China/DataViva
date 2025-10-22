/**
 * API Gateway Configuration Example
 * 
 * This file demonstrates how to configure the API Gateway
 * for different environments and use cases.
 */

import { ApiGatewayConfig } from '../src/core/api-gateway';

// Development Configuration
export const developmentConfig: ApiGatewayConfig = {
  port: 3001,
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:5173'],
    credentials: true
  },
  auth: {
    enabled: false, // Disabled for development
    jwtSecret: 'dev-secret-key',
    sessionSecret: 'dev-session-secret',
    providers: ['jwt', 'api-key']
  },
  rateLimit: {
    enabled: true,
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 1000, // More lenient for development
    skipSuccessfulRequests: false
  },
  routing: {
    services: [
      {
        name: 'table-service',
        baseUrl: 'http://localhost:3001',
        routes: ['/api/table/*'],
        healthCheck: '/api/table/health',
        timeout: 10000,
        retries: 3,
        weight: 1
      },
      {
        name: 'data-service',
        baseUrl: 'http://localhost:3002',
        routes: ['/api/data/*'],
        healthCheck: '/api/data/health',
        timeout: 15000,
        retries: 2,
        weight: 1
      }
    ],
    loadBalancing: 'round-robin'
  },
  monitoring: {
    enabled: true,
    metricsEndpoint: '/api/metrics',
    healthCheckEndpoint: '/api/health'
  },
  security: {
    helmet: true,
    compression: true,
    requestSizeLimit: '10mb'
  }
};

// Production Configuration
export const productionConfig: ApiGatewayConfig = {
  port: parseInt(process.env.PORT || '3001'),
  cors: {
    origin: process.env.CORS_ORIGIN?.split(',') || ['https://yourdomain.com'],
    credentials: true
  },
  auth: {
    enabled: true,
    jwtSecret: process.env.JWT_SECRET!,
    sessionSecret: process.env.SESSION_SECRET!,
    providers: ['jwt', 'api-key', 'session']
  },
  rateLimit: {
    enabled: true,
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 100, // Stricter for production
    skipSuccessfulRequests: false
  },
  routing: {
    services: [
      {
        name: 'table-service',
        baseUrl: process.env.TABLE_SERVICE_URL || 'http://table-service:3001',
        routes: ['/api/table/*'],
        healthCheck: '/api/table/health',
        timeout: 10000,
        retries: 3,
        weight: 1
      },
      {
        name: 'data-service',
        baseUrl: process.env.DATA_SERVICE_URL || 'http://data-service:3002',
        routes: ['/api/data/*'],
        healthCheck: '/api/data/health',
        timeout: 15000,
        retries: 2,
        weight: 1
      },
      {
        name: 'analytics-service',
        baseUrl: process.env.ANALYTICS_SERVICE_URL || 'http://analytics-service:3003',
        routes: ['/api/analytics/*'],
        healthCheck: '/api/analytics/health',
        timeout: 20000,
        retries: 2,
        weight: 1
      }
    ],
    loadBalancing: 'least-connections'
  },
  monitoring: {
    enabled: true,
    metricsEndpoint: '/api/metrics',
    healthCheckEndpoint: '/api/health'
  },
  security: {
    helmet: true,
    compression: true,
    requestSizeLimit: '5mb'
  }
};

// High Security Configuration
export const highSecurityConfig: ApiGatewayConfig = {
  port: parseInt(process.env.PORT || '3001'),
  cors: {
    origin: process.env.CORS_ORIGIN?.split(',') || ['https://yourdomain.com'],
    credentials: true
  },
  auth: {
    enabled: true,
    jwtSecret: process.env.JWT_SECRET!,
    sessionSecret: process.env.SESSION_SECRET!,
    providers: ['jwt', 'api-key'],
    jwtExpiry: '1h', // Shorter token expiry
    sessionExpiry: 30 * 60 * 1000 // 30 minutes
  },
  rateLimit: {
    enabled: true,
    windowMs: 5 * 60 * 1000, // 5 minutes
    maxRequests: 50, // Very strict rate limiting
    skipSuccessfulRequests: false
  },
  routing: {
    services: [
      {
        name: 'table-service',
        baseUrl: process.env.TABLE_SERVICE_URL || 'http://table-service:3001',
        routes: ['/api/table/*'],
        healthCheck: '/api/table/health',
        timeout: 5000, // Shorter timeout
        retries: 1, // Fewer retries
        weight: 1
      }
    ],
    loadBalancing: 'round-robin'
  },
  monitoring: {
    enabled: true,
    metricsEndpoint: '/api/metrics',
    healthCheckEndpoint: '/api/health'
  },
  security: {
    helmet: true,
    compression: true,
    requestSizeLimit: '1mb' // Smaller request size limit
  }
};

// Get configuration based on environment
export function getConfig(): ApiGatewayConfig {
  const env = process.env.NODE_ENV || 'development';
  
  switch (env) {
    case 'production':
      return productionConfig;
    case 'high-security':
      return highSecurityConfig;
    default:
      return developmentConfig;
  }
}
