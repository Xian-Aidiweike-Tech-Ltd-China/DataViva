# 插件管理脚本

用于插件安装和更新的跨平台 shell 脚本。

## 可用脚本

### Linux/macOS (Bash)

- `install-plugin.sh` - 从本地构建安装插件
- `install-plugin-remote.sh` - 从远程 URL 安装插件
- `update-plugin.sh` - 更新现有插件

### Windows

**批处理脚本 (.bat):**
- `install-plugin.bat` - 从本地构建安装插件
- `install-plugin-remote.bat` - 从远程 URL 安装插件
- `update-plugin.bat` - 更新现有插件

**PowerShell 脚本 (.ps1):**
- `install-plugin.ps1` - 从本地构建安装插件
- `install-plugin-remote.ps1` - 从远程 URL 安装插件
- `update-plugin.ps1` - 更新现有插件

## 使用方法

### Linux/macOS

```bash
# 安装插件
./scripts/install-plugin.sh echarts /var/www/dashboard

# 从远程安装
./scripts/install-plugin-remote.sh https://example.com/plugins/echarts.tar.gz /var/www/dashboard

# 更新插件
./scripts/update-plugin.sh echarts dist/plugins/echarts /var/www/dashboard
```

### Windows (命令提示符)

```cmd
REM 安装插件
scripts\install-plugin.bat echarts C:\www\dashboard

REM 从远程安装
scripts\install-plugin-remote.bat https://example.com/plugins/echarts.tar.gz C:\www\dashboard

REM 更新插件
scripts\update-plugin.bat echarts dist\plugins\echarts C:\www\dashboard
```

### Windows (PowerShell)

```powershell
# 安装插件
.\scripts\install-plugin.ps1 -PluginId echarts -ProductionPath C:\www\dashboard

# 从远程安装
.\scripts\install-plugin-remote.ps1 -PluginUrl https://example.com/plugins/echarts.tar.gz -ProductionPath C:\www\dashboard

# 更新插件
.\scripts\update-plugin.ps1 -PluginId echarts -Source dist\plugins\echarts -ProductionPath C:\www\dashboard
```

## 选项

所有脚本支持与底层 TypeScript 工具相同的选项：

### 安装选项

- `--rebuild` 或 `--auto-rebuild` - 安装后自动重建
- `--checksum <hash>` - 验证 SHA256 校验和（仅限远程安装）

### 更新选项

- `--rebuild` 或 `--auto-rebuild` - 更新后自动重建
- `--no-backup` - 跳过创建旧版本备份
- `--force` - 即使版本匹配也强制更新

## 示例

### Linux/macOS

```bash
# 安装并自动重建
./scripts/install-plugin.sh echarts /var/www/dashboard --rebuild

# 从远程安装并验证校验和
./scripts/install-plugin-remote.sh https://example.com/plugins/echarts.tar.gz /var/www/dashboard --checksum abc123...

# 强制更新
./scripts/update-plugin.sh echarts dist/plugins/echarts /var/www/dashboard --force --rebuild
```

### Windows (批处理)

```cmd
REM 安装并自动重建
scripts\install-plugin.bat echarts C:\www\dashboard --rebuild

REM 从远程安装
scripts\install-plugin-remote.bat https://example.com/plugins/echarts.tar.gz C:\www\dashboard --rebuild

REM 更新插件
scripts\update-plugin.bat echarts dist\plugins\echarts C:\www\dashboard --rebuild
```

### Windows (PowerShell)

```powershell
# 安装并自动重建
.\scripts\install-plugin.ps1 -PluginId echarts -ProductionPath C:\www\dashboard --rebuild

# 从远程安装
.\scripts\install-plugin-remote.ps1 -PluginUrl https://example.com/plugins/echarts.tar.gz -ProductionPath C:\www\dashboard --rebuild

# 更新插件
.\scripts\update-plugin.ps1 -PluginId echarts -Source dist\plugins\echarts -ProductionPath C:\www\dashboard --rebuild
```

## 要求

- **yarn** 必须已安装并在 PATH 中可用
- 脚本必须从项目根目录运行或使用正确的路径
- 生产路径必须存在且可写

## 故障排除

### 权限被拒绝 (Linux/macOS)

使脚本可执行：
```bash
chmod +x scripts/*.sh
```

### PowerShell 执行策略 (Windows)

如果遇到执行策略错误，请运行：
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### 路径问题

- 尽可能使用绝对路径
- 在 Windows 上，批处理文件中使用反斜杠 (`\`)，PowerShell 中使用正斜杠 (`/`)
- 远程 URL 在所有平台上都相同

## 注意事项

- 所有脚本都是 `tools/` 中 TypeScript 工具的包装器
- 脚本自动检测项目根目录
- 错误消息在 Linux/macOS 上带有颜色
- 退出代码遵循标准约定（0 = 成功，非零 = 失败）

