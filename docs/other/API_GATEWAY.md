# API Gateway Documentation

The API Gateway provides a centralized entry point for all API requests with advanced features including authentication, rate limiting, routing, and monitoring.

## Features

### 🔐 Authentication
- **JWT Token Authentication**: Secure token-based authentication
- **API Key Authentication**: Simple API key validation
- **Session Authentication**: Session-based authentication
- **Multiple Providers**: Support for multiple authentication methods

### 🚦 Rate Limiting
- **IP-based Limiting**: Rate limit by IP address
- **User-based Limiting**: Rate limit by authenticated user
- **Custom Rules**: Per-route rate limiting configuration
- **Multiple Strategies**: Window-based and sliding window rate limiting

### 🛣️ Request Routing
- **Service Discovery**: Automatic service registration and discovery
- **Load Balancing**: Round-robin, least-connections, and random strategies
- **Health Checks**: Automatic service health monitoring
- **Circuit Breaker**: Automatic failure detection and recovery

### 📊 Monitoring & Logging
- **Request Metrics**: Response times, success rates, error counts
- **Health Monitoring**: Service health status and uptime
- **Request Logging**: Detailed request/response logging
- **Performance Metrics**: P95, P99 response times, throughput

### 🔒 Security
- **Helmet.js**: Security headers and CSP
- **CORS**: Configurable cross-origin resource sharing
- **Request Validation**: Input validation and sanitization
- **Compression**: Response compression for better performance

## Quick Start

### 1. Basic Setup

```typescript
import { ApiGateway } from './src/core/api-gateway';

const apiGateway = new ApiGateway({
  port: 3001,
  cors: {
    origin: ['http://localhost:3000'],
    credentials: true
  },
  auth: {
    enabled: true,
    jwtSecret: 'your-secret-key',
    providers: ['jwt', 'api-key']
  },
  rateLimit: {
    enabled: true,
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 100
  },
  routing: {
    services: [
      {
        name: 'table-service',
        baseUrl: 'http://localhost:3001',
        routes: ['/api/table/*'],
        healthCheck: '/api/table/health'
      }
    ],
    loadBalancing: 'round-robin'
  },
  monitoring: {
    enabled: true,
    metricsEndpoint: '/api/metrics',
    healthCheckEndpoint: '/api/health'
  }
});

// Start the gateway
await apiGateway.start();
```

### 2. Register Routes

```typescript
// Register a route with authentication and rate limiting
apiGateway.registerRoute({
  path: '/api/users/*',
  method: 'GET',
  service: 'user-service',
  auth: true,
  rateLimit: {
    windowMs: 60000, // 1 minute
    maxRequests: 10
  }
});
```

### 3. Add Custom Middleware

```typescript
apiGateway.useMiddleware({
  name: 'custom-logging',
  handler: (req, res, next) => {
    console.log(`Custom log: ${req.method} ${req.path}`);
    next();
  },
  order: 1
});
```

## Configuration

### Environment Variables

```bash
# Server Configuration
PORT=3001
NODE_ENV=production

# Authentication
AUTH_ENABLED=true
JWT_SECRET=your-jwt-secret
SESSION_SECRET=your-session-secret

# Rate Limiting
RATE_LIMIT_ENABLED=true
RATE_LIMIT_WINDOW=900000
RATE_LIMIT_MAX=100

# CORS
CORS_ORIGIN=https://yourdomain.com,https://api.yourdomain.com

# Monitoring
MONITORING_ENABLED=true

# Service URLs
TABLE_SERVICE_URL=http://table-service:3001
DATA_SERVICE_URL=http://data-service:3002
```

### Service Configuration

```typescript
{
  name: 'my-service',
  baseUrl: 'http://localhost:3001',
  routes: ['/api/my-service/*'],
  healthCheck: '/api/my-service/health',
  timeout: 10000,
  retries: 3,
  weight: 1,
  metadata: {
    version: '1.0.0',
    environment: 'production'
  }
}
```

## Authentication

### JWT Authentication

```typescript
// Client request with JWT token
fetch('/api/protected', {
  headers: {
    'Authorization': 'Bearer your-jwt-token'
  }
});
```

### API Key Authentication

```typescript
// Client request with API key
fetch('/api/protected', {
  headers: {
    'X-API-Key': 'your-api-key'
  }
});
```

### Session Authentication

```typescript
// Client request with session ID
fetch('/api/protected', {
  headers: {
    'X-Session-ID': 'your-session-id'
  }
});
```

## Rate Limiting

### Global Rate Limiting

```typescript
rateLimit: {
  enabled: true,
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 100,
  skipSuccessfulRequests: false
}
```

### Per-Route Rate Limiting

```typescript
apiGateway.registerRoute({
  path: '/api/heavy-operation',
  method: 'POST',
  service: 'heavy-service',
  rateLimit: {
    windowMs: 60000, // 1 minute
    maxRequests: 5
  }
});
```

## Monitoring

### Health Check Endpoint

```bash
curl http://localhost:3001/api/health
```ts

Response:
```json
{
  "status": "healthy",
  "services": [
    {
      "name": "table-service",
      "status": "healthy",
      "responseTime": 45,
      "lastCheck": 1640995200000,
      "errorRate": 0.01
    }
  ],
  "uptime": 3600000,
  "timestamp": 1640995200000
}
```

### Metrics Endpoint

```bash
curl http://localhost:3001/api/metrics
```ts

Response:
```json
{
  "requests": {
    "total": 1000,
    "successful": 950,
    "failed": 50,
    "rate": 10
  },
  "responseTime": {
    "average": 150,
    "min": 50,
    "max": 2000,
    "p95": 300,
    "p99": 500
  },
  "errors": {
    "total": 50,
    "byType": {
      "ValidationError": 20,
      "TimeoutError": 15,
      "AuthError": 15
    },
    "rate": 0.5
  },
  "services": {
    "total": 3,
    "healthy": 3,
    "unhealthy": 0
  },
  "uptime": 3600000,
  "timestamp": 1640995200000
}
```ts

## Error Handling

The API Gateway provides standardized error responses:

### Authentication Error (401)
```json
{
  "error": "Unauthorized",
  "message": "Invalid token",
  "code": "AUTH_REQUIRED"
}
```

### Rate Limit Error (429)
```json
{
  "error": "Too Many Requests",
  "message": "Rate limit exceeded",
  "retryAfter": 60,
  "code": "RATE_LIMIT_EXCEEDED"
}
```

### Service Error (502)
```json
{
  "error": "Bad Gateway",
  "message": "Failed to forward request to table-service",
  "service": "table-service"
}
```

### Not Found Error (404)
```json
{
  "error": "Not Found",
  "message": "Route GET /api/unknown not found",
  "code": "ROUTE_NOT_FOUND"
}
```ts

## Best Practices

### 1. Security
- Always use HTTPS in production
- Rotate JWT secrets regularly
- Implement proper CORS policies
- Use strong API keys

### 2. Performance
- Enable compression for better performance
- Use appropriate timeout values
- Monitor response times and error rates
- Implement circuit breakers for failing services

### 3. Monitoring
- Set up alerts for high error rates
- Monitor service health regularly
- Track performance metrics
- Log important events

### 4. Rate Limiting
- Set appropriate limits for different endpoints
- Consider user tiers for rate limiting
- Monitor rate limit violations
- Provide clear error messages

## Troubleshooting

### Common Issues

1. **Service Not Found**: Check service registration and health status
2. **Authentication Failures**: Verify JWT secret and token format
3. **Rate Limit Exceeded**: Check rate limit configuration and usage
4. **High Response Times**: Monitor service performance and network latency

### Debug Mode

Enable debug logging by setting the log level:

```typescript
monitoring: {
  enabled: true,
  logLevel: 'debug'
}
```ts

### Health Check Failures

Check service health status:

```bash
curl http://localhost:3001/api/health
```

Look for unhealthy services and check their individual health endpoints.

## API Reference

### ApiGateway Class

#### Constructor
```typescript
new ApiGateway(config: ApiGatewayConfig)
```

#### Methods
- `initialize()`: Initialize the gateway
- `start()`: Start the gateway server
- `registerRoute(route: RouteConfig)`: Register a new route
- `useMiddleware(middleware: MiddlewareConfig)`: Add custom middleware
- `getMetrics()`: Get current metrics
- `getConfig()`: Get current configuration

### Configuration Types

See the TypeScript definitions in `src/core/api-gateway/index.ts` for complete type definitions.
