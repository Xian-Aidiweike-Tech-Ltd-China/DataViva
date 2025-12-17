# Node.js 反向代理实现说明（UPSTREAM_API_URL）

## 概述

本说明文档描述项目中基于 **Node.js + Express** 的轻量级反向代理实现：

- 代码位置：`server/index.ts`
- 功能：将 `/api/proxy/*` 下的请求转发到环境变量 `UPSTREAM_API_URL` 指定的上游服务
- 特点：
  - 使用 Node.js 内置 `http` / `https` 模块（无第三方依赖）
  - 保留原始请求方法、头信息和请求体
  - 使用流式转发（适合较大的响应体）

## 实现位置与结构

### 1. 中间件工厂函数

实现代码位于 `server/index.ts` 顶部的 `createReverseProxyMiddleware` 函数：

- 入口签名：
  - `target: string`：上游服务 Base URL，例如：
    - `http://localhost:4000`
    - `https://api.example.com/backend`
  - `options.mountPath?: string`：在本服务中挂载的前缀路径，例如 `/api/proxy`
- 内部逻辑：
  - 使用 `new URL(target)` 解析上游地址
  - 根据协议选择 `http` 或 `https` 客户端
  - 组合上游路径：`upstreamBasePath + pathWithoutMount`
  - 将 Express 请求对象中的方法、头、Body 通过 Node.js 原生请求转发出去
  - 转发响应状态码和头信息，并使用 `proxyRes.pipe(res)` 流式写回客户端
  - 发生错误时返回 `502 Bad Gateway` 并输出日志

### 2. 在 Express 中挂载反向代理

在获取 API Gateway 的 `app` 之后，按环境变量挂载中间件：

- 代码片段（逻辑）：
  - 读取 `process.env.UPSTREAM_API_URL`
  - 若存在，则打印启用日志：`Reverse proxy enabled: forwarding /api/proxy/* to ...`
  - 调用：
    - `app.use('/api/proxy', createReverseProxyMiddleware(upstreamUrl, { mountPath: '/api/proxy' }))`
- 路由行为：
  - 客户端请求：`/api/proxy/users` → 上游：`<UPSTREAM_API_URL>/users`
  - 客户端请求：`/api/proxy/api/v1/data?id=1` → 上游：`<UPSTREAM_API_URL>/api/v1/data?id=1`

## 环境变量与配置

### 1. 必需环境变量

- **`UPSTREAM_API_URL`**：
  - 类型：字符串
  - 用途：配置上游服务的 Base URL
  - 示例：
    - `UPSTREAM_API_URL=http://localhost:4000`
    - `UPSTREAM_API_URL=https://api.example.com/backend`

不设置该环境变量时：
- 反向代理功能不会启用
- `/api/proxy/*` 不会被挂载到任何上游（实际行为取决于是否有其他路由匹配）

### 2. 路由前缀与路径拼接规则

当前实现中的规则：

- 挂载前缀：`/api/proxy`
- 上游 Base Path：取自 `UPSTREAM_API_URL` 的 `pathname`，末尾去掉多余 `/`
- 最终上游路径：
  - `upstreamPath = upstreamBasePath + pathWithoutMount`

例如：

- `UPSTREAM_API_URL = http://localhost:4000`
  - `upstreamBasePath = ''`
  - `GET /api/proxy/users` → `GET http://localhost:4000/users`
- `UPSTREAM_API_URL = http://localhost:4000/backend`
  - `upstreamBasePath = '/backend'`
  - `GET /api/proxy/users` → `GET http://localhost:4000/backend/users`

## 使用方式

### 1. 本地开发简单示例

假设你有一个后端服务在 `http://localhost:4000`：

```bash
# 终端 1：启动后端服务
cd /path/to/your-backend
npm run dev  # 监听 4000 端口

# 终端 2：在 DataViva 项目根目录
export UPSTREAM_API_URL="http://localhost:4000"
yarn server   # 或你现有的启动方式
```

然后访问：

- `http://localhost:3003/api/proxy/users` → 代理到 `http://localhost:4000/users`

### 2. 生产环境示例（Linux/macOS）

```bash
cd /path/to/dataviva/code

# 构建前端
yarn build

# 设置上游 API 地址
export UPSTREAM_API_URL="https://api.example.com/backend"
export NODE_ENV=production
export PORT=3003

# 使用生产启动脚本
./scripts/start-production.sh --pm2
```

客户端访问：

- `https://yourdomain.com/api/proxy/...` → 由 Node.js 服务器代理到 `https://api.example.com/backend/...`

## 与传统反向代理（Nginx 等）的对比

### Node.js 反向代理优点

- **前后端同栈**：全部基于 Node.js，部署简单
- **应用层可编程**：可以在中间件中轻松做鉴权、日志、请求改写、A/B 实验等逻辑
- **流式处理**：当前实现使用原生流式转发，适合大响应体

### 适用场景

- 开发/测试环境：快速代理到现有后端服务
- 小规模生产环境：后端服务数量不多、架构简单
- 配合 API Gateway：作为 API Gateway 的一个上游通道或后门通道

### 什么时候仍然推荐 Nginx

- 高并发、海量连接
- 需要复杂的 TLS 终止、HTTP/2、静态资源极致优化
- 较多上游、复杂负载均衡策略

在这些场景下，可以采用：

- **Nginx 作为最前端反向代理 + Node.js 作为应用网关** 的组合结构。

## 后续可扩展方向

当前实现已经满足基础的反向代理需求，后续如有需要，可以在以下方向增强：

1. **配置化挂载**：
   - 将 `mountPath` 和多个上游服务迁移到配置文件（例如 `server/config/api-gateway-config.ts`）
2. **WebSocket 支持**：
   - 若有 WebSocket 需求，可引入专门的库（例如 `http-proxy` / `http-proxy-middleware`），支持 `ws` 转发
3. **更细粒度的路由控制**：
   - 根据路径、方法、Header 动态选择不同上游
4. **与现有 API Gateway 路由配置打通**：
   - 将反向代理能力作为 `RequestRouter` 的一种实现策略统一管理

如需这些增强，可以基于本实现逐步演进，而无需推翻现有代码结构。