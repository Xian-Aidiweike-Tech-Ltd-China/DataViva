/**
 * Request Logger
 * 
 * Logs API requests and responses with configurable formats
 * and log levels.
 */

import { Request, Response, NextFunction } from 'express';

export interface LoggingConfig {
  enabled: boolean;
  level: 'debug' | 'info' | 'warn' | 'error';
  format: 'json' | 'combined' | 'common' | 'short' | 'tiny';
  includeHeaders: boolean;
  includeBody: boolean;
  maxBodySize: number;
  excludePaths: string[];
  excludeMethods: string[];
}

export interface LogEntry {
  timestamp: string;
  method: string;
  path: string;
  statusCode: number;
  responseTime: number;
  ip: string;
  userAgent: string;
  headers?: Record<string, string>;
  body?: any;
  query?: Record<string, any>;
  params?: Record<string, any>;
}

export class RequestLogger {
  private config: LoggingConfig;

  constructor(config: LoggingConfig = {
    enabled: true,
    level: 'info',
    format: 'combined',
    includeHeaders: false,
    includeBody: false,
    maxBodySize: 1024,
    excludePaths: ['/health', '/metrics'],
    excludeMethods: []
  }) {
    this.config = config;
  }

  /**
   * Create Express middleware
   */
  createMiddleware() {
    return (req: Request, res: Response, next: NextFunction) => {
      if (!this.config.enabled) {
        return next();
      }

      // Skip logging for excluded paths/methods
      if (this.shouldSkipLogging(req)) {
        return next();
      }

      const startTime = Date.now();
      const logEntry: LogEntry = {
        timestamp: new Date().toISOString(),
        method: req.method,
        path: req.path,
        statusCode: 0,
        responseTime: 0,
        ip: req.ip || req.connection.remoteAddress || 'unknown',
        userAgent: req.get('User-Agent') || 'unknown'
      };

      // Add optional fields
      if (this.config.includeHeaders) {
        logEntry.headers = this.sanitizeHeaders(req.headers);
      }

      if (this.config.includeBody && req.body) {
        logEntry.body = this.sanitizeBody(req.body);
      }

      if (Object.keys(req.query).length > 0) {
        logEntry.query = req.query;
      }

      if (Object.keys(req.params).length > 0) {
        logEntry.params = req.params;
      }

      // Override res.end to capture response data
      const originalEnd = res.end;
      const self = this;
      res.end = function(chunk?: any, encoding?: any, cb?: () => void) {
        logEntry.statusCode = res.statusCode;
        logEntry.responseTime = Date.now() - startTime;

        // Log the entry
        self.logEntry(logEntry);

        // Call original end
        return originalEnd.call(this, chunk, encoding, cb);
      };

      next();
    };
  }

  /**
   * Log an entry
   */
  logEntry(entry: LogEntry): void {
    if (!this.shouldLog(entry)) {
      return;
    }

    const logMessage = this.formatLogEntry(entry);
    this.outputLog(logMessage, entry);
  }

  /**
   * Check if logging should be skipped
   */
  private shouldSkipLogging(req: Request): boolean {
    // Skip excluded paths
    if (this.config.excludePaths.some(path => req.path.startsWith(path))) {
      return true;
    }

    // Skip excluded methods
    if (this.config.excludeMethods.includes(req.method)) {
      return true;
    }

    return false;
  }

  /**
   * Check if entry should be logged based on level
   */
  private shouldLog(entry: LogEntry): boolean {
    const levels = ['debug', 'info', 'warn', 'error'];
    const configLevel = levels.indexOf(this.config.level);
    const entryLevel = this.getLogLevel(entry);

    return entryLevel >= configLevel;
  }

  /**
   * Get log level for entry
   */
  private getLogLevel(entry: LogEntry): number {
    if (entry.statusCode >= 500) return 3; // error
    if (entry.statusCode >= 400) return 2; // warn
    if (entry.statusCode >= 300) return 1; // info
    return 0; // debug
  }

  /**
   * Format log entry based on config
   */
  private formatLogEntry(entry: LogEntry): string {
    switch (this.config.format) {
      case 'json':
        return JSON.stringify(entry);
      
      case 'combined':
        return `${entry.ip} - - [${entry.timestamp}] "${entry.method} ${entry.path} HTTP/1.1" ${entry.statusCode} ${entry.responseTime}ms "${entry.userAgent}"`;
      
      case 'common':
        return `${entry.ip} - - [${entry.timestamp}] "${entry.method} ${entry.path} HTTP/1.1" ${entry.statusCode}`;
      
      case 'short':
        return `${entry.method} ${entry.path} ${entry.statusCode} ${entry.responseTime}ms`;
      
      case 'tiny':
        return `${entry.method} ${entry.path} ${entry.statusCode}`;
      
      default:
        return JSON.stringify(entry);
    }
  }

  /**
   * Output log message
   */
  private outputLog(message: string, entry: LogEntry): void {
    const level = this.getLogLevel(entry);
    const levels = ['debug', 'info', 'warn', 'error'];
    const levelName = levels[level];

    switch (levelName) {
      case 'debug':
        console.debug(message);
        break;
      case 'info':
        console.info(message);
        break;
      case 'warn':
        console.warn(message);
        break;
      case 'error':
        console.error(message);
        break;
    }
  }

  /**
   * Sanitize headers
   */
  private sanitizeHeaders(headers: any): Record<string, string> {
    const sanitized: Record<string, string> = {};
    const sensitiveHeaders = ['authorization', 'cookie', 'x-api-key', 'x-auth-token'];

    for (const [key, value] of Object.entries(headers)) {
      const lowerKey = key.toLowerCase();
      if (sensitiveHeaders.includes(lowerKey)) {
        sanitized[key] = '[REDACTED]';
      } else {
        sanitized[key] = String(value);
      }
    }

    return sanitized;
  }

  /**
   * Sanitize request body
   */
  private sanitizeBody(body: any): any {
    if (!body) return body;

    // Convert to string and truncate if too long
    let bodyStr = JSON.stringify(body);
    if (bodyStr.length > this.config.maxBodySize) {
      bodyStr = bodyStr.substring(0, this.config.maxBodySize) + '...';
    }

    try {
      return JSON.parse(bodyStr);
    } catch {
      return bodyStr;
    }
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<LoggingConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get current configuration
   */
  getConfig(): LoggingConfig {
    return { ...this.config };
  }
}
