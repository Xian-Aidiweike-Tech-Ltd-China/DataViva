import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';
import http from 'http';
import https from 'https';
import { ApiGateway } from '../src/core/api-gateway/ApiGateway.ts';
import tableRouter from './api/table.ts';
import mockDataRouter from './api/mock-data.ts';
import type { Request, Response, NextFunction } from 'express';

/**
 * Create a simple reverse proxy middleware without external dependencies.
 *
 * It forwards requests under a mount path (for example `/api/proxy`)
 * to the given upstream base URL, preserving method, headers and body.
 *
 * Target examples:
 * - http://localhost:4000
 * - https://api.example.com/backend
 */
function createReverseProxyMiddleware(
  target: string,
  options?: { mountPath?: string }
) {
  const targetUrl = new URL(target);
  const isHttps = targetUrl.protocol === 'https:';
  const client = isHttps ? https : http;
  const upstreamBasePath = targetUrl.pathname.replace(/\/$/, '');
  const mountPath = options?.mountPath ?? '';

  return (req: Request, res: Response, _next: NextFunction) => {
    // Preserve the part of the URL after the mount path, including query string
    const originalUrl = req.originalUrl;
    const pathWithoutMount =
      mountPath && originalUrl.startsWith(mountPath)
        ? originalUrl.slice(mountPath.length) || '/'
        : req.url || '/';

    const upstreamPath = upstreamBasePath + pathWithoutMount;

    const requestOptions: http.RequestOptions = {
      protocol: targetUrl.protocol,
      hostname: targetUrl.hostname,
      port: targetUrl.port
        ? parseInt(targetUrl.port, 10)
        : isHttps
        ? 443
        : 80,
      method: req.method,
      path: upstreamPath,
      headers: {
        ...req.headers,
        host: targetUrl.host,
        'x-forwarded-host': req.headers.host,
        'x-forwarded-proto': (req.protocol as string) || (isHttps ? 'https' : 'http'),
        'x-forwarded-for':
          (req.ip as string) ||
          (Array.isArray(req.ips) && req.ips[0]) ||
          '',
      } as http.OutgoingHttpHeaders,
    };

    const proxyReq = client.request(requestOptions, (proxyRes) => {
      // Forward status and headers
      res.writeHead(proxyRes.statusCode || 500, proxyRes.headers);
      // Stream response body
      proxyRes.pipe(res, { end: true });
    });

    proxyReq.on('error', (error) => {
      console.error('Reverse proxy error:', error);
      if (!res.headersSent) {
        res.status(502).json({
          error: 'Bad Gateway',
          message: 'Failed to proxy request',
        });
      } else {
        res.end();
      }
    });

    // Stream request body to upstream
    if (req.readable) {
      req.pipe(proxyReq, { end: true });
    } else {
      proxyReq.end();
    }
  };
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create API Gateway
// Use port 3003 for dev server to avoid conflict with mock-api on 3001
const apiGateway = new ApiGateway({
  port: parseInt(process.env.PORT || '3003'),
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    credentials: true
  },
  auth: {
    enabled: process.env.AUTH_ENABLED === 'true',
    jwtSecret: process.env.JWT_SECRET ?? 'your-secret-key',
    sessionSecret: process.env.SESSION_SECRET ?? 'your-session-secret',
    providers: ['jwt', 'api-key', 'session']
  },
  rateLimit: {
    enabled: process.env.RATE_LIMIT_ENABLED !== 'false',
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW || '900000'), // 15 minutes
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX || '100'),
    skipSuccessfulRequests: false
  },
  routing: {
    services: [], // No external services for now
    loadBalancing: 'round-robin'
  },
  monitoring: {
    enabled: process.env.MONITORING_ENABLED !== 'false',
    metricsEndpoint: '/api/metrics',
    healthCheckEndpoint: '/api/health',
    collectMetrics: true,
    logLevel: 'info' as const
  },
  security: {
    helmet: true,
    compression: true,
    requestSizeLimit: '10mb'
  }
});

// Get Express app from API Gateway
const app = apiGateway.getApp();

// Optional reverse proxy:
// If UPSTREAM_API_URL is set, forward `/api/proxy/*` to that backend.
// Example:
//   UPSTREAM_API_URL=http://localhost:4000
//   Client requests /api/proxy/users -> http://localhost:4000/users
const upstreamUrl = process.env.UPSTREAM_API_URL;
if (upstreamUrl) {
  console.log(
    `Reverse proxy enabled: forwarding /api/proxy/* to ${upstreamUrl}`
  );
  app.use(
    '/api/proxy',
    createReverseProxyMiddleware(upstreamUrl, { mountPath: '/api/proxy' })
  );
}

// Add table router directly to the app
app.use('/api/table', tableRouter);

// Add mock data router for dashboard endpoints
app.use('/api', mockDataRouter);

// In production, serve static files from dist
if (process.env.NODE_ENV === 'production') {
  const clientBuildPath = path.join(__dirname, '../../dist');
  const publicPath = path.join(__dirname, '../../public');
  
  // Get custom JSON data path from environment variable
  // Supports both absolute paths and relative paths (relative to project root)
  // If not set, defaults to public directory
  const customDataPath = process.env.DASHBOARD_DATA_PATH;
  let jsonDataPath: string | null = null;
  
  if (customDataPath) {
    // Resolve path: if absolute, use as-is; if relative, resolve from project root (code/)
    // __dirname is server/, so project root (code/) is ../ from here
    const projectRoot = path.join(__dirname, '../');
    if (path.isAbsolute(customDataPath)) {
      jsonDataPath = customDataPath;
    } else {
      // Use path.resolve to correctly handle relative paths like ../test-layout
      // path.resolve resolves relative paths from the current working directory
      // We want to resolve from project root, so we use path.resolve(projectRoot, customDataPath)
      jsonDataPath = path.resolve(projectRoot, customDataPath);
    }
    
    // Verify the path exists and is a directory
    if (!existsSync(jsonDataPath)) {
      console.warn(`⚠️  DASHBOARD_DATA_PATH specified but path does not exist: ${jsonDataPath}`);
      console.warn(`   Falling back to default public directory: ${publicPath}`);
      jsonDataPath = null;
    } else {
      console.log(`📁 Using custom JSON data path: ${jsonDataPath}`);
    }
  }
  
  // Serve JSON files with priority: custom path > public > dist
  // This allows JSON schema changes to be reflected without rebuilding
  app.use((req, res, next) => {
    // Check if the request is for a JSON file
    if (req.path.endsWith('.json')) {
      // Priority order: custom path > public > dist
      const pathsToTry: Array<{ path: string; name: string }> = [];
      
      if (jsonDataPath) {
        pathsToTry.push({ path: jsonDataPath, name: 'custom' });
      }
      pathsToTry.push({ path: publicPath, name: 'public' });
      pathsToTry.push({ path: clientBuildPath, name: 'dist' });
      
      // Try each path in priority order
      let triedPaths = 0;
      const tryNextPath = (index: number) => {
        if (index >= pathsToTry.length) {
          // All paths tried, let it fall through
          return next();
        }
        
        const { path: tryPath, name: pathName } = pathsToTry[index];
        const filePath = path.join(tryPath, req.path);
        
        if (existsSync(filePath)) {
          // Serve from this path
          express.static(tryPath, {
            etag: true, // Enable ETag generation
            lastModified: true, // Enable Last-Modified headers
            setHeaders: (res, filePath) => {
              // For JSON files, ensure no caching to allow hot reload
              res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
              res.setHeader('Pragma', 'no-cache');
              res.setHeader('Expires', '0');
              // ETag and Last-Modified are set by express.static automatically
            }
          })(req, res, (err) => {
            // If serving from this path fails, try next path
            if (err) {
              tryNextPath(index + 1);
            } else {
              // Successfully served
            }
          });
        } else {
          // File doesn't exist in this path, try next
          tryNextPath(index + 1);
        }
      };
      
      // Start trying paths
      tryNextPath(0);
    } else {
      next();
    }
  });
  
  // Serve other static files (HTML, JS, CSS, etc.) from dist
  // Also serves JSON files as fallback if not found in public
  app.use(express.static(clientBuildPath, {
    etag: true, // Enable ETag generation
    lastModified: true, // Enable Last-Modified headers
    setHeaders: (res, filePath) => {
      // For JSON files in dist (fallback), also ensure no caching
      if (filePath.endsWith('.json')) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
      }
    }
  }));
  
  // Handle SPA routing - serve index.html from dist for all non-API routes
  app.get('*', (req, res, next) => {
    // Skip API routes
    if (req.path.startsWith('/api/')) {
      return next();
    }
    // Skip JSON files (already handled above)
    if (req.path.endsWith('.json')) {
      return next();
    }
    // Serve index.html for SPA routing
    res.sendFile(path.join(clientBuildPath, 'index.html'));
  });
}

// Start the API Gateway
async function startServer() {
  try {
    await apiGateway.start();
    console.log(`🚀 API Gateway running on port ${apiGateway.getConfig().port}`);
    console.log(`📊 Health Check: http://localhost:${apiGateway.getConfig().port}/api/health`);
    console.log(`📈 Metrics: http://localhost:${apiGateway.getConfig().port}/api/metrics`);
  } catch (error: any) {
    // If port is in use (likely mock-api is running), just warn and continue
    // The vite dev server will proxy to mock-api on 3001
    if (error?.code === 'EADDRINUSE') {
      console.warn(`⚠️  Port ${apiGateway.getConfig().port} is already in use. Skipping API Gateway (using mock-api on 3001 instead).`);
      return;
    }
    console.error('❌ Failed to start API Gateway:', error);
    // Don't exit - let vite dev server continue running
  }
}

startServer();

export default app;