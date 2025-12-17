# Production 环境运行指南

## 概述

DataViva 平台支持两种生产环境运行方式：
1. **Node.js Express 服务器**（推荐）- 提供 API 网关和静态文件服务
2. **静态文件服务器** - 使用 Nginx、Apache 等 Web 服务器

## 方式一：Node.js Express 服务器（推荐）

### 前置要求

- Node.js 18+ 
- Yarn 或 npm
- 已构建的生产文件（`dist/` 目录）

### 步骤 1: 构建生产版本

```bash
# 在项目根目录
cd /path/to/dataviva/code

# 安装依赖（如果还没有）
yarn install

# 构建生产版本
yarn build

# 构建完成后，dist/ 目录包含所有生产文件
```

### 步骤 2: 配置环境变量

创建 `.env.production` 文件（或设置系统环境变量）：

```bash
# 服务器端口（默认：3003）
PORT=3003

# CORS 允许的源（生产环境应设置为具体域名）
CORS_ORIGIN=https://yourdomain.com

# 认证配置（可选）
AUTH_ENABLED=true
JWT_SECRET=your-production-secret-key
SESSION_SECRET=your-production-session-secret

# 速率限制配置
RATE_LIMIT_ENABLED=true
RATE_LIMIT_WINDOW=900000  # 15分钟
RATE_LIMIT_MAX=100        # 每个窗口最大请求数

# 监控配置
MONITORING_ENABLED=true

# Dashboard 数据路径（可选，用于自定义 JSON 数据位置）
DASHBOARD_DATA_PATH=/path/to/dashboard-data

# 可选：Node.js 内置反向代理上游地址
# 设置后，可通过 /api/proxy/* 将请求转发到该上游
UPSTREAM_API_URL=http://localhost:4000

# Node 环境
NODE_ENV=production
```

### 步骤 3: 运行服务器

#### Linux/macOS

```bash
# 直接运行
./scripts/start-production.sh

# 使用 PM2
./scripts/start-production.sh --pm2

# 使用 systemd (Linux)
./scripts/start-production.sh --systemd
```

#### Windows

**PowerShell:**
```powershell
# 直接运行
.\scripts\start-production.ps1

# 使用 PM2
.\scripts\start-production.ps1 -UsePM2
```

**CMD:**
```batch
REM 直接运行
scripts\start-production.bat 3003
```

#### Docker

```bash
# 构建并启动
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止
docker-compose down
```

### 步骤 4: 验证运行

访问以下 URL 验证服务是否正常运行：

- **Dashboard**: `http://your-server:3003/`
- **健康检查**: `http://your-server:3003/api/health`
- **监控指标**: `http://your-server:3003/api/metrics`

如配置了 `UPSTREAM_API_URL`，还可以验证反向代理是否生效：

- **反向代理**: `http://your-server:3003/api/proxy/...` → 由 Node.js 代理到 `UPSTREAM_API_URL` 指向的后端

## 方式二：静态文件服务器

### 前置要求

- Nginx、Apache 或其他 Web 服务器
- 已构建的生产文件（`dist/` 目录）

### 步骤 1: 构建生产版本

```bash
yarn build
```

### 步骤 2: 配置 Nginx

创建 Nginx 配置文件 `/etc/nginx/sites-available/dataviva`：

```nginx
server {
    listen 80;
    server_name yourdomain.com;
    
    root /path/to/dataviva/code/dist;
    index index.html;

    # Gzip 压缩
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/json application/javascript application/xml+rss;

    # 静态文件缓存
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # JSON 文件不缓存（支持热重载）
    location ~* \.json$ {
        add_header Cache-Control "no-cache, no-store, must-revalidate";
        add_header Pragma "no-cache";
        add_header Expires "0";
    }

    # API 代理（如果需要后端 API）
    location /api/ {
        proxy_pass http://localhost:3003;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # SPA 路由支持
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

启用配置：

```bash
sudo ln -s /etc/nginx/sites-available/dataviva /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## 环境变量说明

| 变量名 | 说明 | 默认值 | 必需 |
|--------|------|--------|------|
| `NODE_ENV` | 运行环境 | `development` | ✅ |
| `PORT` | 服务器端口 | `3003` | ❌ |
| `CORS_ORIGIN` | CORS 允许的源 | `*` | ❌ |
| `AUTH_ENABLED` | 启用认证 | `false` | ❌ |
| `JWT_SECRET` | JWT 密钥 | - | 启用认证时必需 |
| `SESSION_SECRET` | Session 密钥 | - | 启用认证时必需 |
| `RATE_LIMIT_ENABLED` | 启用速率限制 | `true` | ❌ |
| `RATE_LIMIT_WINDOW` | 速率限制窗口（毫秒） | `900000` | ❌ |
| `RATE_LIMIT_MAX` | 每个窗口最大请求数 | `100` | ❌ |
| `MONITORING_ENABLED` | 启用监控 | `true` | ❌ |
| `DASHBOARD_DATA_PATH` | Dashboard 数据路径 | `public/` | ❌ |
| `UPSTREAM_API_URL` | Node.js 内置反向代理上游 Base URL（启用 `/api/proxy/*`） | _未设置则不启用_ | ❌ |

## 生产环境最佳实践

### 1. 安全性

- ✅ 使用 HTTPS（配置 SSL 证书）
- ✅ 设置强密码的 JWT_SECRET 和 SESSION_SECRET
- ✅ 限制 CORS_ORIGIN 为具体域名（不要使用 `*`）
- ✅ 启用速率限制防止 DDoS
- ✅ 定期更新依赖包

### 2. 性能优化

- ✅ 启用 Gzip 压缩
- ✅ 配置静态资源缓存
- ✅ 使用 CDN 加速静态资源
- ✅ 监控服务器资源使用情况

### 3. 监控和日志

- ✅ 使用 PM2 或 systemd 管理进程
- ✅ 配置日志轮转
- ✅ 监控健康检查端点
- ✅ 设置告警机制

### 4. 备份和恢复

- ✅ 定期备份 `dist/` 目录
- ✅ 备份 dashboard JSON 配置文件
- ✅ 保留多个版本的构建文件以便回滚

## 故障排查

### 问题 1: 端口被占用

```bash
# Linux/macOS
lsof -i :3003
kill -9 <PID>

# Windows
netstat -ano | findstr :3003
taskkill /PID <PID> /F
```

### 问题 2: 权限错误

```bash
# Linux/macOS
chmod -R 755 dist/
mkdir -p logs && chmod 755 logs

# Windows
# 确保有写入权限
```

### 问题 3: 环境变量未生效

```bash
# 检查环境变量
env | grep NODE_ENV
env | grep PORT

# 在启动命令中显式设置
NODE_ENV=production PORT=3003 yarn server
```

## 相关文档

- [反向代理实现分析](./REVERSE_PROXY_ANALYSIS.md) | [中文版](./REVERSE_PROXY_ANALYSIS_CN.md)
- [Node.js 反向代理实现说明](./NODE_REVERSE_PROXY_CN.md)
- [生产环境部署工作流](./PRODUCTION_DEPLOYMENT_WORKFLOW.md)
- [插件安装到生产环境](./INSTALL_TO_PRODUCTION.md)
- [测试说明](./TESTING_INSTRUCTIONS.md)
