# 插件管理指南

可视化平台插件管理完整指南。

## 概述

插件管理系统提供了全面的工具，用于在开发和生产环境中构建、安装和更新插件。本指南涵盖插件生命周期管理的所有方面。

## 目录

1. [介绍](#介绍)
2. [快速开始](#快速开始)
3. [构建工具](#构建工具)
4. [安装方法](#安装方法)
5. [更新流程](#更新流程)
6. [远程安装](#远程安装)
7. [备份和恢复](#备份和恢复)
8. [故障排除](#故障排除)
9. [最佳实践](#最佳实践)

## 介绍

### 什么是插件管理工具？

插件管理工具是命令行实用程序，可自动化以下过程：
- **构建**插件用于分发
- **安装**插件到生产环境
- **更新**现有插件到新版本
- **管理**插件归档文件和远程安装

### 主要功能

- ✅ 跨平台支持（Linux、macOS、Windows）
- ✅ 多种安装方法（本地、归档、远程）
- ✅ 自动插件发现（无需手动注册）
- ✅ 元数据结构验证（支持新的 `metadata.ts` 结构）
- ✅ 向后兼容（支持旧的内联元数据）
- ✅ 备份和恢复支持
- ✅ 校验和验证以确保安全
- ✅ 进度跟踪和错误处理

## 快速开始

### 先决条件

- 已安装 Node.js 和 Yarn
- 访问生产环境
- 插件源代码或构建产物

### 基本工作流

```bash
# 1. 构建插件
yarn build:plugin my-plugin --archive

# 2. 安装到生产环境
yarn install:plugin my-plugin /var/www/dashboard --rebuild

# 3. 更新插件
yarn update:plugin my-plugin dist/plugins/my-plugin /var/www/dashboard --rebuild
```

## 构建工具

### 构建单个插件

```bash
yarn build:plugin [plugin-id]
```ts

**功能:**
- 打包插件源文件
- 复制必需文件（plugin-list.ts、package.json、manifest.json、README.md、src/）
- 在 `dist/plugins/[plugin-id]/` 创建输出

**选项:**
- `--standalone` - 生成独立清单文件
- `--compile` - 启用 TypeScript 编译
- `--archive` - 创建 tar.gz 归档文件
- `--zip` - 创建 zip 归档文件

### 构建所有插件

```bash
yarn build:plugins
```ts

构建在 `src/plugins/` 目录中找到的所有插件。

## 安装方法

### 方法 1: 本地构建安装

从本地构建的插件安装：

```bash
yarn install:plugin [plugin-id] [production-path]
```ts

**何时使用:**
- 从开发环境安装
- 从构建输出直接部署
- 远程分发前测试

### 方法 2: 归档文件安装

从归档文件安装：

```bash
yarn install:from-archive [archive-path]
```ts

**何时使用:**
- 一次安装多个插件
- 通过文件系统传输
- 离线安装

### 方法 3: 远程安装

从远程 URL 安装：

```bash
yarn install:plugin:remote [plugin-url] [production-path]
```ts

**何时使用:**
- 自动化部署
- CI/CD 流水线
- 集中式插件分发

**安全性:**
- 使用 `--checksum` 验证文件完整性
- 支持 HTTPS 安全下载

## 更新流程

### 更新插件

```bash
yarn update:plugin [plugin-id] [source] [production-path]
```ts

### 更新源

1. **本地目录:**
   ```bash
   yarn update:plugin echarts dist/plugins/echarts /var/www/dashboard
   ```ts

2. **归档文件:**
   ```bash
   yarn update:plugin echarts echarts.tar.gz /var/www/dashboard
   ```ts

3. **远程 URL:**
   ```bash
   yarn update:plugin echarts https://example.com/plugins/echarts.tar.gz /var/www/dashboard
   ```ts

### 更新安全功能

- **自动备份:** 旧版本保存到 `.backups/` 目录
- **版本比较:** 如果版本匹配则警告
- **插件 ID 验证:** 确保更新正确的插件
- **回滚支持:** 从备份轻松恢复

## 远程安装

### 设置远程分发

1. **托管插件归档文件:**
   - 将插件归档文件上传到 Web 服务器
   - 确保启用 HTTPS
   - 提供下载 URL

2. **生成校验和:**
   ```bash
   sha256sum plugin.tar.gz > plugin.tar.gz.sha256
   ```ts

3. **使用验证安装:**
   ```bash
   yarn install:plugin:remote \
     https://example.com/plugins/plugin.tar.gz \
     /var/www/dashboard \
     --checksum $(cat plugin.tar.gz.sha256)
   ```ts

### 远程安装功能

- **进度显示:** 显示下载进度
- **重定向处理:** 自动跟随重定向
- **校验和验证:** 可选的 SHA256 验证
- **错误恢复:** 优雅处理网络错误

## 备份和恢复

### 自动备份

更新插件时，会自动创建备份：

```
src/plugins/[category]/.backups/[plugin-id]-[timestamp]/
```

### 手动备份

```bash
# 创建备份目录
mkdir -p src/plugins/presentation/.backups

# 复制插件
cp -r src/plugins/presentation/my-plugin \
  src/plugins/presentation/.backups/my-plugin-$(date +%Y%m%d-%H%M%S)
```ts

### 恢复流程

1. **列出可用备份:**
   ```bash
   ls -la src/plugins/presentation/.backups/
   ```ts

2. **从备份恢复:**
   ```bash
   rm -rf src/plugins/presentation/my-plugin
   cp -r src/plugins/presentation/.backups/my-plugin-20240101-120000 \
     src/plugins/presentation/my-plugin
   ```ts

3. **重建并重启:**
   ```bash
   yarn build
   # 重启生产服务器
   ```ts

## 故障排除

### 常见问题

#### 找不到插件

**问题:** `❌ Plugin not found: [plugin-id]`

**解决方案:**
- 验证插件 ID 与 `plugin-list.ts` 或 `metadata.ts` 中的 `id` 匹配
- 检查插件是否已构建: `ls dist/plugins/[plugin-id]`
- 确保插件存在于源中: `ls src/plugins/*/[plugin-id]`
- 验证插件有 `plugin-list.ts` 文件（自动发现所需）

#### 安装失败

**问题:** 安装过程失败

**解决方案:**
- 检查生产路径存在且可写
- 验证 `src/plugins/` 目录存在
- 确保插件有 `plugin-list.ts` 文件
- 验证 `src/metadata.ts` 存在（推荐）或使用旧的内联元数据
- 确保 manifest.json 是有效的 JSON（如果存在）
- 检查文件权限

#### 更新失败

**问题:** 更新过程失败

**解决方案:**
- 验证插件在生产环境中存在
- 检查插件 ID 是否完全匹配
- 查看备份目录以进行回滚
- 确保源可访问

#### 远程下载失败

**问题:** 无法从远程 URL 下载

**解决方案:**
- 验证 URL 可访问
- 检查网络连接
- 验证归档文件格式受支持
- 使用 curl/wget 手动测试 URL

### 调试模式

启用详细输出：

```bash
# 设置调试环境变量
export DEBUG=1
yarn install:plugin my-plugin /var/www/dashboard
```ts

## 最佳实践

### 开发工作流

1. **本地构建和测试:**
   ```bash
   yarn build:plugin my-plugin
   # 部署前本地测试
   ```ts

2. **创建归档文件:**
   ```bash
   yarn build:plugin my-plugin --archive
   ```ts

3. **验证归档文件:**
   ```bash
   tar -tzf dist/plugins/my-plugin.tar.gz
   ```ts

### 生产部署

1. **始终使用校验和:**
   ```bash
   yarn install:plugin:remote [url] [path] --checksum [hash]
   ```ts

2. **启用自动重建:**
   ```bash
   yarn install:plugin my-plugin /var/www/dashboard --rebuild
   ```ts

3. **安装后验证:**
   ```bash
   yarn validate-plugins
   ```

### 更新策略

1. **在暂存环境测试更新:**
   - 首先部署到暂存环境
   - 彻底测试功能
   - 验证无破坏性更改

2. **使用备份:**
   - 在生产环境中永远不要使用 `--no-backup`
   - 保留多个备份版本
   - 记录备份位置

3. **版本管理:**
   - 在 manifest.json 中更新版本
   - 在版本控制中标记发布
   - 在 CHANGELOG 中记录更改

### 安全考虑

1. **验证校验和:**
   - 始终验证远程安装的校验和
   - 安全存储校验和
   - 使用 HTTPS 下载

2. **访问控制:**
   - 限制对生产路径的写访问
   - 使用安全的文件传输方法
   - 审计插件安装

3. **验证:**
   - 安装前验证插件
   - 审查插件代码的安全问题
   - 首先在隔离环境中测试

## 相关文档

- [插件管理工具](../tools/PLUGIN_MANAGEMENT_CN.md) - 详细工具参考
- [插件管理脚本](../scripts/README_CN.md) - Shell 脚本指南
- [插件创建者指南](../tools/PLUGIN_CREATOR_README.md) - 开发指南
- [测试报告](../tools/TEST_REPORT.md) - 测试结果和验证

## 支持

如有问题或疑问：
1. 查看故障排除部分
2. 查看测试报告了解已知问题
3. 查阅插件开发文档
4. 检查错误日志获取详细消息

