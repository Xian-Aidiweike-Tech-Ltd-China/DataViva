# 插件管理工具

本文档介绍项目中可用的插件构建、安装和更新工具。

## 目录

- [快速开始](#快速开始)
- [构建工具](#构建工具)
- [安装工具](#安装工具)
- [更新工具](#更新工具)
- [Shell 脚本](#shell-脚本)
- [工作流示例](#工作流示例)

## 快速开始

### 使用 Shell 脚本（推荐）

**Linux/macOS:**
```bash
./scripts/install-plugin.sh echarts /var/www/dashboard
./scripts/update-plugin.sh echarts dist/plugins/echarts /var/www/dashboard
```

**Windows (批处理):**
```cmd
scripts\install-plugin.bat echarts C:\www\dashboard
scripts\update-plugin.bat echarts dist\plugins\echarts C:\www\dashboard
```

**Windows (PowerShell):**
```powershell
.\scripts\install-plugin.ps1 -PluginId echarts -ProductionPath C:\www\dashboard
.\scripts\update-plugin.ps1 -PluginId echarts -Source dist\plugins\echarts -ProductionPath C:\www\dashboard
```

### 使用 Yarn 命令

```bash
yarn install:plugin echarts /var/www/dashboard
yarn update:plugin echarts dist/plugins/echarts /var/www/dashboard
```

## 构建工具

### 构建单个插件

构建单个插件用于分发：

```bash
yarn build:plugin [plugin-id]
```

**选项:**
- `--standalone` - 生成独立清单文件用于动态加载
- `--compile` - 启用 TypeScript 编译
- `--skip-type-check` - 编译期间跳过类型检查
- `--archive` - 构建后创建 tar.gz 归档文件
- `--zip` - 构建后创建 zip 归档文件

**示例:**
```bash
# 构建 echarts 插件
yarn build:plugin echarts

# 构建并创建归档文件
yarn build:plugin echarts --archive

# 构建并创建 zip 归档文件
yarn build:plugin echarts --zip
```

### 构建所有插件

一次性构建所有插件：

```bash
yarn build:plugins
```

**选项:**
- `--archive` - 为所有插件创建 tar.gz 归档文件
- `--zip` - 为所有插件创建 zip 归档文件

**示例:**
```bash
# 构建所有插件
yarn build:plugins

# 构建所有插件并创建归档文件
yarn build:plugins --archive

# 构建所有插件并创建 zip 归档文件
yarn build:plugins --zip
```

**输出:**
- 构建的插件放置在 `dist/plugins/[plugin-id]/`
- 归档文件创建在 `dist/` 目录

## 安装工具

### 从本地构建安装

从本地 `dist/plugins/` 目录安装插件：

```bash
yarn install:plugin [plugin-id] [production-path]
```

**选项:**
- `--rebuild` 或 `--auto-rebuild` - 安装后自动重建生产环境

**示例:**
```bash
# 安装 echarts 插件到生产环境
yarn install:plugin echarts /var/www/dashboard

# 安装并自动重建
yarn install:plugin echarts /var/www/dashboard --rebuild
```

### 从归档文件安装

从 tar.gz 或 zip 归档文件安装插件：

```bash
yarn install:from-archive [archive-path]
```

**选项:**
- `--rebuild` 或 `--auto-rebuild` - 安装后自动重建生产环境

**示例:**
```bash
# 从归档文件安装
yarn install:from-archive plugins-all.tar.gz

# 从归档文件安装并自动重建
yarn install:from-archive plugins-all.tar.gz --rebuild
```

**注意:** 此命令必须从生产目录运行。

### 从远程 URL 安装

直接从远程 URL (HTTP/HTTPS) 安装插件：

```bash
yarn install:plugin:remote [plugin-url] [production-path]
```

**选项:**
- `--rebuild` 或 `--auto-rebuild` - 安装后自动重建生产环境
- `--checksum <hash>` - 验证下载文件的 SHA256 校验和

**示例:**
```bash
# 从远程 URL 安装
yarn install:plugin:remote https://example.com/plugins/my-plugin.tar.gz /var/www/dashboard

# 使用校验和验证安装
yarn install:plugin:remote https://example.com/plugins/my-plugin.tar.gz /var/www/dashboard --checksum abc123...

# 安装并自动重建
yarn install:plugin:remote https://example.com/plugins/my-plugin.tar.gz /var/www/dashboard --rebuild
```

**支持的格式:**
- `.tar.gz` / `.tgz`
- `.tar`
- `.zip`

**功能:**
- 自动处理重定向
- 下载进度显示
- 校验和验证（可选）
- 自动解压和安装

## 更新工具

### 更新现有插件

将现有插件更新到新版本：

```bash
yarn update:plugin [plugin-id] [source] [production-path]
```

**源类型:**
- **本地目录:** `dist/plugins/echarts`
- **归档文件:** `plugins-all.tar.gz`
- **远程 URL:** `https://example.com/plugins/echarts.tar.gz`

**选项:**
- `--rebuild` 或 `--auto-rebuild` - 更新后自动重建生产环境
- `--no-backup` - 跳过创建旧版本备份
- `--force` - 即使版本匹配也强制更新

**示例:**
```bash
# 从本地构建更新
yarn update:plugin echarts dist/plugins/echarts /var/www/dashboard

# 从归档文件更新
yarn update:plugin echarts plugins-all.tar.gz /var/www/dashboard

# 从远程 URL 更新
yarn update:plugin echarts https://example.com/plugins/echarts.tar.gz /var/www/dashboard

# 更新并自动重建
yarn update:plugin echarts dist/plugins/echarts /var/www/dashboard --rebuild

# 更新但不创建备份
yarn update:plugin echarts dist/plugins/echarts /var/www/dashboard --no-backup
```

**功能:**
- 自动备份旧版本（存储在 `.backups/` 目录）
- 版本比较和警告
- 插件 ID 验证
- 自动清理临时文件

## Shell 脚本

为方便起见，在 `scripts/` 目录中提供了跨平台 shell 脚本。这些脚本包装了 TypeScript 工具并提供了更简单的接口。

### 可用脚本

**Linux/macOS:**
- `scripts/install-plugin.sh` - 从本地构建安装插件
- `scripts/install-plugin-remote.sh` - 从远程 URL 安装插件
- `scripts/update-plugin.sh` - 更新现有插件

**Windows (批处理):**
- `scripts/install-plugin.bat` - 从本地构建安装插件
- `scripts/install-plugin-remote.bat` - 从远程 URL 安装插件
- `scripts/update-plugin.bat` - 更新现有插件

**Windows (PowerShell):**
- `scripts/install-plugin.ps1` - 从本地构建安装插件
- `scripts/install-plugin-remote.ps1` - 从远程 URL 安装插件
- `scripts/update-plugin.ps1` - 更新现有插件

详见 `scripts/README_CN.md` 获取详细使用说明。

## 工作流示例

### 开发到生产工作流

1. **构建插件:**
   ```bash
   yarn build:plugin echarts --archive
   ```

2. **传输到生产服务器:**
   ```bash
   scp dist/plugins/echarts.tar.gz user@production:/tmp/
   ```

3. **在生产环境安装:**
   ```bash
   ssh user@production
   cd /var/www/dashboard
   yarn install:from-archive /tmp/echarts.tar.gz --rebuild
   ```

### 远程安装工作流

1. **在 Web 服务器上托管插件归档文件:**
   - 将 `echarts.tar.gz` 上传到 `https://plugins.example.com/echarts.tar.gz`

2. **直接安装:**
   ```bash
   yarn install:plugin:remote https://plugins.example.com/echarts.tar.gz /var/www/dashboard --rebuild
   ```

### 更新工作流

1. **构建新版本:**
   ```bash
   yarn build:plugin echarts --archive
   ```

2. **在生产环境更新:**
   ```bash
   # 选项 1: 从本地构建
   yarn update:plugin echarts dist/plugins/echarts /var/www/dashboard --rebuild
   
   # 选项 2: 从归档文件
   yarn update:plugin echarts echarts.tar.gz /var/www/dashboard --rebuild
   
   # 选项 3: 从远程 URL
   yarn update:plugin echarts https://plugins.example.com/echarts.tar.gz /var/www/dashboard --rebuild
   ```

3. **验证安装:**
   ```bash
   yarn validate-plugins
   ```

## 插件注册

所有安装和更新工具自动：
- 将插件文件复制到正确的类别目录
- 验证插件结构（检查 `metadata.ts` 和 `plugin-list.ts`）
- 验证插件元数据结构
- **自动发现**：插件通过 Vite 的 `import.meta.glob` 在 `src/plugins/index.ts` 中自动发现
- 无需手动注册 - 只需确保插件有 `plugin-list.ts` 文件

### 元数据结构支持

安装和更新工具支持两种元数据结构：

1. **新结构（推荐）**：使用 `src/metadata.ts` 作为单一数据源
   - 工具首先检查 `metadata.ts` 获取插件信息
   - 验证 `plugin-list.ts` 是否使用来自 `metadata.ts` 的 `PLUGIN_METADATA`
   - 如果插件不使用新结构，会发出警告

2. **旧结构**：插件类中的内联元数据
   - 为向后兼容仍受支持
   - 如果未找到 `metadata.ts`，工具会回退到从 `plugin-list.ts` 读取

**新结构的优势：**
- ✅ 无重复 - 元数据只定义一次
- ✅ 发现期间无需实例化插件
- ✅ 更好的类型安全性和一致性
- ✅ 更易于维护

详细信息请参阅[插件元数据系统](../docs/plugin-development/PLUGIN_METADATA_CN.md)。

## 备份和恢复

更新插件时，会在以下位置自动创建备份：
```
src/plugins/[category]/.backups/[plugin-id]-[timestamp]/
```

要从备份恢复：
```bash
# 查找备份
ls -la src/plugins/presentation/.backups/

# 手动恢复
cp -r src/plugins/presentation/.backups/echarts-2024-01-01T12-00-00-000Z src/plugins/presentation/echarts-plugin
```

## 故障排除

### 找不到插件
- 验证插件 ID 与 `plugin-list.ts` 中的 `id` 字段匹配
- 检查插件是否已构建: `ls dist/plugins/[plugin-id]`

### 安装失败
- 验证生产路径存在且具有正确的权限
- 检查生产环境中是否存在 `src/plugins/` 目录
- 确保插件 manifest.json 有效

### 更新失败
- 验证插件在生产环境中存在: 检查 `src/plugins/[category]/`
- 检查插件 ID 是否完全匹配
- 如果需要回滚更新，请查看备份目录

### 远程下载失败
- 验证 URL 可访问
- 检查网络连接
- 验证归档文件格式受支持 (.tar.gz, .tar, .zip)
- 尝试手动下载以验证 URL

## 最佳实践

1. **更新前始终备份:** 仅在绝对必要时使用 `--no-backup`
2. **验证校验和:** 对远程安装使用 `--checksum`
3. **先本地测试:** 部署到生产环境前构建并测试插件
4. **使用版本控制:** 在 manifest.json 中跟踪插件版本
5. **安装后验证:** 安装/更新后运行 `yarn validate-plugins`
6. **重建生产环境:** 插件更改后始终重建生产环境

