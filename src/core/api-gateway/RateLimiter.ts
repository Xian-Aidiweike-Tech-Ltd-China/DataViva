/**
 * Rate Limiter
 * 
 * Advanced rate limiting with multiple strategies, IP-based and user-based limits,
 * and configurable time windows.
 */

import { Request, Response } from 'express';

export interface RateLimitConfig {
  enabled: boolean;
  windowMs: number;
  maxRequests: number;
  skipSuccessfulRequests: boolean;
  keyGenerator?: (req: Request) => string;
  skip?: (req: Request) => boolean;
  onLimitReached?: (req: Request, res: Response) => void;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetTime: number;
  retryAfter?: number;
}

export interface RateLimitRule {
  windowMs: number;
  maxRequests: number;
  keyGenerator?: (req: Request) => string;
  skip?: (req: Request) => boolean;
}

export class RateLimiter {
  private config: RateLimitConfig;
  private requests: Map<string, RequestRecord[]> = new Map();
  private cleanupInterval: NodeJS.Timeout;

  constructor(config: RateLimitConfig) {
    this.config = config;
    
    // Cleanup expired records every minute
    this.cleanupInterval = setInterval(() => {
      this.cleanupExpiredRecords();
    }, 60000);
  }

  /**
   * Check if request is allowed based on rate limit
   */
  async checkLimit(req: Request, customRule?: RateLimitRule): Promise<RateLimitResult> {
    if (!this.config.enabled) {
      return {
        allowed: true,
        remaining: Infinity,
        resetTime: Date.now() + this.config.windowMs
      };
    }

    // Use custom rule if provided, otherwise use default config
    const rule = customRule || {
      windowMs: this.config.windowMs,
      maxRequests: this.config.maxRequests,
      keyGenerator: this.config.keyGenerator,
      skip: this.config.skip
    };

    // Skip if configured to skip
    if (rule.skip && rule.skip(req)) {
      return {
        allowed: true,
        remaining: Infinity,
        resetTime: Date.now() + rule.windowMs
      };
    }

    // Generate key for this request
    const key = rule.keyGenerator ? rule.keyGenerator(req) : this.getDefaultKey(req);
    
    // Get current time
    const now = Date.now();
    const windowStart = now - rule.windowMs;

    // Get existing requests for this key
    const existingRequests = this.requests.get(key) || [];
    
    // Filter requests within the current window
    const recentRequests = existingRequests.filter(record => record.timestamp > windowStart);
    
    // Count requests
    const requestCount = recentRequests.length;

    // Check if limit is exceeded
    if (requestCount >= rule.maxRequests) {
      // Calculate reset time based on oldest request or current time
      const resetTime = recentRequests.length > 0
        ? recentRequests[0].timestamp + rule.windowMs
        : now + rule.windowMs;
      const retryAfter = Math.ceil((resetTime - now) / 1000);

      // Call limit reached callback
      if (this.config.onLimitReached) {
        this.config.onLimitReached(req, {} as Response);
      }

      return {
        allowed: false,
        remaining: 0,
        resetTime,
        retryAfter
      };
    }

    // Add current request
    recentRequests.push({
      timestamp: now,
      ip: req.ip || (req.connection && req.connection.remoteAddress) || 'unknown',
      userAgent: req.get('User-Agent') || 'unknown',
      path: req.path,
      method: req.method
    });

    // Update requests map
    this.requests.set(key, recentRequests);

    return {
      allowed: true,
      remaining: rule.maxRequests - requestCount - 1,
      resetTime: now + rule.windowMs
    };
  }

  /**
   * Get rate limit status for a key
   */
  getStatus(key: string, rule?: RateLimitRule): RateLimitResult {
    const effectiveRule = rule || {
      windowMs: this.config.windowMs,
      maxRequests: this.config.maxRequests
    };

    const now = Date.now();
    const windowStart = now - effectiveRule.windowMs;
    const existingRequests = this.requests.get(key) || [];
    const recentRequests = existingRequests.filter(record => record.timestamp > windowStart);
    
    const requestCount = recentRequests.length;
    const allowed = requestCount < effectiveRule.maxRequests;
    
    const resetTime = recentRequests.length > 0 
      ? recentRequests[0].timestamp + effectiveRule.windowMs
      : now + effectiveRule.windowMs;

    return {
      allowed,
      remaining: Math.max(0, effectiveRule.maxRequests - requestCount),
      resetTime
    };
  }

  /**
   * Reset rate limit for a key
   */
  resetLimit(key: string): void {
    this.requests.delete(key);
  }

  /**
   * Get all rate limit keys and their status
   */
  getAllStatuses(): Record<string, RateLimitResult> {
    const statuses: Record<string, RateLimitResult> = {};
    
    for (const key of this.requests.keys()) {
      statuses[key] = this.getStatus(key);
    }
    
    return statuses;
  }

  /**
   * Get default key generator (IP-based)
   */
  private getDefaultKey(req: Request): string {
    const ip = req.ip || (req.connection && req.connection.remoteAddress) || 'unknown';
    return `ip:${ip}`;
  }

  /**
   * Cleanup expired records
   */
  private cleanupExpiredRecords(): void {
    const now = Date.now();
    const maxAge = Math.max(this.config.windowMs, 24 * 60 * 60 * 1000); // At least 24 hours
    
    for (const [key, requests] of this.requests.entries()) {
      const validRequests = requests.filter(record => 
        now - record.timestamp < maxAge
      );
      
      if (validRequests.length === 0) {
        this.requests.delete(key);
      } else {
        this.requests.set(key, validRequests);
      }
    }
  }

  /**
   * Create Express middleware
   */
  createMiddleware(rule?: RateLimitRule) {
    return async (req: Request, res: Response, next: Function) => {
      try {
        const result = await this.checkLimit(req, rule);
        
        // Set rate limit headers
        res.set({
          'X-RateLimit-Limit': rule?.maxRequests || this.config.maxRequests,
          'X-RateLimit-Remaining': result.remaining,
          'X-RateLimit-Reset': new Date(result.resetTime).toISOString()
        });

        if (!result.allowed) {
          res.set('Retry-After', result.retryAfter?.toString() || '60');
          return res.status(429).json({
            error: 'Too Many Requests',
            message: 'Rate limit exceeded',
            retryAfter: result.retryAfter,
            resetTime: new Date(result.resetTime).toISOString()
          });
        }

        next();
      } catch (error) {
        console.error('Rate limiter error:', error);
        next(); // Continue on error
      }
    };
  }

  /**
   * Destroy rate limiter and cleanup
   */
  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    this.requests.clear();
  }
}

interface RequestRecord {
  timestamp: number;
  ip: string;
  userAgent: string;
  path: string;
  method: string;
}
