import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { ApiGateway } from '../src/core/api-gateway/ApiGateway.js';
import tableRouter from './api/table.ts';
import mockDataRouter from './api/mock-data.ts';
import type { Request, Response, NextFunction } from 'express';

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

// Add table router directly to the app
app.use('/api/table', tableRouter);

// Add mock data router for dashboard endpoints
app.use('/api', mockDataRouter);

// In production, serve static files from dist
if (process.env.NODE_ENV === 'production') {
  const clientBuildPath = path.join(__dirname, '../../dist');
  
  // Serve static files with ETag support for hot reload
  app.use(express.static(clientBuildPath, {
    etag: true, // Enable ETag generation
    lastModified: true, // Enable Last-Modified headers
    setHeaders: (res, filePath) => {
      // For JSON files, ensure no caching to allow hot reload
      if (filePath.endsWith('.json')) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        // ETag and Last-Modified are set by express.static automatically
      }
    }
  }));
  
  // Handle SPA routing
  app.get('*', (req, res) => {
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
