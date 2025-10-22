/**
 * API Gateway Module
 * 
 * Centralized API gateway providing routing, authentication, rate limiting,
 * and monitoring for the visualization platform.
 */

export { ApiGateway } from './ApiGateway';
export { AuthProvider } from './AuthProvider';
export { RateLimiter } from './RateLimiter';
export { RequestRouter } from './RequestRouter';
export { ApiMonitor } from './ApiMonitor';
export { RequestLogger } from './RequestLogger';

export type {
  ApiGatewayConfig,
  ServiceConfig,
  RouteConfig,
  MiddlewareConfig
} from './ApiGateway';

export type {
  AuthConfig,
  AuthResult,
  User
} from './AuthProvider';

export type {
  RateLimitConfig,
  RateLimitResult,
  RateLimitRule
} from './RateLimiter';

export type {
  RoutingConfig,
  ServiceStatus
} from './RequestRouter';

export type {
  MonitoringConfig,
  ApiMetrics,
  HealthStatus,
  ServiceHealth
} from './ApiMonitor';

export type {
  LoggingConfig,
  LogEntry
} from './RequestLogger';
