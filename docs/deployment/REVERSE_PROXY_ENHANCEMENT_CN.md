# 反向代理增强实现方案

## 概述

本文档描述如何使用 `http-proxy-middleware` 增强现有的 RequestRouter，以支持流式传输、WebSocket 和更好的性能。

## 实现方案

### 方案：增强现有实现（推荐）

保持现有架构，添加 `http-proxy-middleware` 作为可选增强模式。

### 步骤 1: 安装依赖

```bash
yarn add http-proxy-middleware
yarn add -D @types/http-proxy-middleware
```

### 步骤 2: 更新 ServiceConfig 接口

在 `src/core/api-gateway/ApiGateway.ts` 和 `src/core/api-gateway/RequestRouter.ts` 中更新 `ServiceConfig`：

```typescript
export interface ServiceConfig {
  name: string;
  baseUrl: string;
  routes: string[];
  healthCheck?: string;
  timeout?: number;
  retries?: number;
  weight?: number;
  metadata?: Record<string, any>;
  // 新增：代理模式配置
  proxyMode?: 'axios' | 'proxy' | 'auto'; // 'auto' 根据请求类型自动选择
  // 新增：代理选项
  proxyOptions?: {
    ws?: boolean; // 支持 WebSocket
    changeOrigin?: boolean; // 改变 origin
    pathRewrite?: Record<string, string>; // 路径重写
    onProxyReq?: (proxyReq: any, req: any, res: any) => void;
    onProxyRes?: (proxyRes: any, req: any, res: any) => void;
    onError?: (err: Error, req: any, res: any) => void;
  };
}
```

### 步骤 3: 增强 RequestRouter

在 `src/core/api-gateway/RequestRouter.ts` 中添加代理支持：

```typescript
import { createProxyMiddleware, Options } from 'http-proxy-middleware';
import type { Request, Response } from 'express';

export class RequestRouter {
  // ... 现有代码 ...
  private proxyMiddlewares: Map<string, any> = new Map();

  /**
   * Register a service with proxy support
   */
  async registerService(service: ServiceConfig): Promise<void> {
    // ... 现有注册逻辑 ...

    // 如果配置了代理模式，创建代理中间件
    if (service.proxyMode === 'proxy' || service.proxyMode === 'auto') {
      const proxyOptions: Options = {
        target: service.baseUrl,
        changeOrigin: service.proxyOptions?.changeOrigin ?? true,
        ws: service.proxyOptions?.ws ?? false, // WebSocket 支持
        pathRewrite: service.proxyOptions?.pathRewrite,
        onProxyReq: service.proxyOptions?.onProxyReq,
        onProxyRes: service.proxyOptions?.onProxyRes,
        onError: service.proxyOptions?.onError || ((err, req, res) => {
          console.error(`Proxy error for ${service.name}:`, err);
          if (!res.headersSent) {
            res.status(502).json({
              error: 'Bad Gateway',
              message: `Failed to proxy request to ${service.name}`,
              service: service.name
            });
          }
        }),
        timeout: service.timeout || this.config.timeout || 10000,
      };

      const proxyMiddleware = createProxyMiddleware(service.routes, proxyOptions);
      this.proxyMiddlewares.set(service.name, proxyMiddleware);
    }
  }

  /**
   * Get proxy middleware for service
   */
  getProxyMiddleware(serviceName: string): any | null {
    return this.proxyMiddlewares.get(serviceName) || null;
  }

  /**
   * Forward request using proxy middleware (enhanced)
   */
  async forwardRequestWithProxy(
    req: Request,
    res: Response,
    route: RouteMatch
  ): Promise<void> {
    const proxyMiddleware = this.getProxyMiddleware(route.service.name);
    
    if (proxyMiddleware) {
      // 使用代理中间件（支持流式传输、WebSocket）
      return new Promise((resolve, reject) => {
        proxyMiddleware(req, res, (err?: any) => {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        });
      });
    } else {
      // 回退到 axios 实现
      return this.forwardRequest(req, res, route);
    }
  }
}
```

### 步骤 4: 在 ApiGateway 中集成代理路由

在 `src/core/api-gateway/ApiGateway.ts` 中添加代理路由支持：

```typescript
// 在 setupCoreMiddleware 之后添加代理路由
private async setupProxyRoutes(): Promise<void> {
  // 为每个配置了代理模式的服务注册路由
  for (const service of this.config.routing.services) {
    if (service.proxyMode === 'proxy' || service.proxyMode === 'auto') {
      const proxyMiddleware = this.requestRouter.getProxyMiddleware(service.name);
      
      if (proxyMiddleware) {
        // 为每个路由模式注册代理中间件
        for (const routePattern of service.routes) {
          // 转换路由模式（如 '/api/table/*'）为 Express 路由
          const expressRoute = routePattern.replace(/\*/g, '.*');
          this.app.use(expressRoute, proxyMiddleware);
        }
      }
    }
  }
}
```

### 步骤 5: 更新服务器配置

在 `server/index.ts` 中配置代理服务：

```typescript
// 在 API Gateway 配置中添加代理服务
routing: {
  services: [
    {
      name: 'table-service',
      baseUrl: process.env.TABLE_SERVICE_URL || 'http://localhost:3001',
      routes: ['/api/table/*'],
      healthCheck: '/api/table/health',
      timeout: 10000,
      retries: 3,
      proxyMode: 'auto', // 自动选择最佳模式
      proxyOptions: {
        ws: true, // 支持 WebSocket
        changeOrigin: true
      }
    }
  ],
  loadBalancing: 'round-robin'
}
```

## 使用示例

### 示例 1: 简单 API 代理（使用 axios，当前方式）

```typescript
{
  name: 'api-service',
  baseUrl: 'http://api.example.com',
  routes: ['/api/v1/*'],
  proxyMode: 'axios' // 或省略（默认）
}
```

### 示例 2: 流式传输代理（使用 http-proxy-middleware）

```typescript
{
  name: 'stream-service',
  baseUrl: 'http://stream.example.com',
  routes: ['/api/stream/*'],
  proxyMode: 'proxy', // 使用代理模式
  proxyOptions: {
    ws: false, // 不需要 WebSocket
    changeOrigin: true
  }
}
```

### 示例 3: WebSocket 代理

```typescript
{
  name: 'ws-service',
  baseUrl: 'ws://ws.example.com',
  routes: ['/ws/*'],
  proxyMode: 'proxy',
  proxyOptions: {
    ws: true, // 启用 WebSocket
    changeOrigin: true
  }
}
```

### 示例 4: 自动模式（智能选择）

```typescript
{
  name: 'smart-service',
  baseUrl: 'http://service.example.com',
  routes: ['/api/smart/*'],
  proxyMode: 'auto', // 自动选择最佳模式
  proxyOptions: {
    ws: true, // 支持 WebSocket（如果需要）
    changeOrigin: true
  }
}
```

## 性能优势

### axios 模式（当前）
- ✅ 适合简单 JSON API
- ✅ 易于调试和错误处理
- ⚠️ 内存占用较高（完整加载响应）
- ❌ 不支持流式传输

### proxy 模式（增强）
- ✅ 支持流式传输（Streaming）
- ✅ 支持 WebSocket
- ✅ 更低的内存占用
- ✅ 更好的性能（特别是大文件）
- ✅ 支持文件上传/下载

### auto 模式（智能）
- ✅ 自动选择最佳实现
- ✅ 向后兼容
- ✅ 灵活配置

## 迁移建议

1. **渐进式迁移**
   - 先在新服务上使用 proxy 模式
   - 逐步迁移现有服务
   - 保留 axios 模式作为后备

2. **配置优先级**
   - 如果 `proxyMode` 未设置，默认使用 axios（保持兼容）
   - 显式设置 `proxyMode: 'proxy'` 使用代理模式
   - 设置 `proxyMode: 'auto'` 让系统自动选择

3. **测试策略**
   - 在开发环境测试代理模式
   - 验证流式传输和 WebSocket
   - 性能对比测试

## 相关文档

- [反向代理实现分析](./REVERSE_PROXY_ANALYSIS.md) | [中文版](./REVERSE_PROXY_ANALYSIS_CN.md)
- [生产环境运行指南](./PRODUCTION_RUN_GUIDE.md) | [中文版](./PRODUCTION_RUN_GUIDE_CN.md)
- [API Gateway 文档](../other/API_GATEWAY.md)
