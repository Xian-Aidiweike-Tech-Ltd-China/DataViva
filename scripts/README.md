# Plugin Management Scripts

Cross-platform shell scripts for plugin installation and updates.

## Available Scripts

### Linux/macOS (Bash)

- `build-all.sh` - Build all plugins and platform
- `install-plugin.sh` - Install plugin from local build
- `install-plugin-remote.sh` - Install plugin from remote URL
- `update-plugin.sh` - Update existing plugin

### Windows

**Batch Scripts (.bat):**
- `build-all.bat` - Build all plugins and platform
- `install-plugin.bat` - Install plugin from local build
- `install-plugin-remote.bat` - Install plugin from remote URL
- `update-plugin.bat` - Update existing plugin

**PowerShell Scripts (.ps1):**
- `build-all.ps1` - Build all plugins and platform
- `install-plugin.ps1` - Install plugin from local build
- `install-plugin-remote.ps1` - Install plugin from remote URL
- `update-plugin.ps1` - Update existing plugin

## Usage

### Linux/macOS

```bash
# Build all plugins and platform
./scripts/build-all.sh

# Build with plugin archives
./scripts/build-all.sh --archive

# Build only plugins
./scripts/build-all.sh --plugins-only

# Build only platform
./scripts/build-all.sh --platform-only

# Install plugin
./scripts/install-plugin.sh echarts /var/www/dashboard

# Install from remote
./scripts/install-plugin-remote.sh https://example.com/plugins/echarts.tar.gz /var/www/dashboard

# Update plugin
./scripts/update-plugin.sh echarts dist/plugins/echarts /var/www/dashboard
```

### Windows (Command Prompt)

```cmd
REM Build all plugins and platform
scripts\build-all.bat

REM Build with plugin archives
scripts\build-all.bat --archive

REM Build only plugins
scripts\build-all.bat --plugins-only

REM Install plugin
scripts\install-plugin.bat echarts C:\www\dashboard

REM Install from remote
scripts\install-plugin-remote.bat https://example.com/plugins/echarts.tar.gz C:\www\dashboard

REM Update plugin
scripts\update-plugin.bat echarts dist\plugins\echarts C:\www\dashboard
```

### Windows (PowerShell)

```powershell
# Build all plugins and platform
.\scripts\build-all.ps1

# Build with plugin archives
.\scripts\build-all.ps1 -Archive

# Build only plugins
.\scripts\build-all.ps1 -PluginsOnly

# Install plugin
.\scripts\install-plugin.ps1 -PluginId echarts -ProductionPath C:\www\dashboard

# Install from remote
.\scripts\install-plugin-remote.ps1 -PluginUrl https://example.com/plugins/echarts.tar.gz -ProductionPath C:\www\dashboard

# Update plugin
.\scripts\update-plugin.ps1 -PluginId echarts -Source dist\plugins\echarts -ProductionPath C:\www\dashboard
```

## Options

All scripts support the same options as the underlying TypeScript tools:

### Installation Options

- `--rebuild` or `--auto-rebuild` - Automatically rebuild after installation
- `--checksum <hash>` - Verify SHA256 checksum (remote installation only)

### Update Options

- `--rebuild` or `--auto-rebuild` - Automatically rebuild after update
- `--no-backup` - Skip creating backup of old version
- `--force` - Force update even if versions match

## Examples

### Linux/macOS

```bash
# Install with auto-rebuild
./scripts/install-plugin.sh echarts /var/www/dashboard --rebuild

# Install from remote with checksum
./scripts/install-plugin-remote.sh https://example.com/plugins/echarts.tar.gz /var/www/dashboard --checksum abc123...

# Update with force
./scripts/update-plugin.sh echarts dist/plugins/echarts /var/www/dashboard --force --rebuild
```

### Windows (Batch)

```cmd
REM Install with auto-rebuild
scripts\install-plugin.bat echarts C:\www\dashboard --rebuild

REM Install from remote
scripts\install-plugin-remote.bat https://example.com/plugins/echarts.tar.gz C:\www\dashboard --rebuild

REM Update plugin
scripts\update-plugin.bat echarts dist\plugins\echarts C:\www\dashboard --rebuild
```

### Windows (PowerShell)

```powershell
# Install with auto-rebuild
.\scripts\install-plugin.ps1 -PluginId echarts -ProductionPath C:\www\dashboard --rebuild

# Install from remote
.\scripts\install-plugin-remote.ps1 -PluginUrl https://example.com/plugins/echarts.tar.gz -ProductionPath C:\www\dashboard --rebuild

# Update plugin
.\scripts\update-plugin.ps1 -PluginId echarts -Source dist\plugins\echarts -ProductionPath C:\www\dashboard --rebuild
```

## Requirements

- **yarn** must be installed and available in PATH
- Scripts must be run from the project root or with correct paths
- Production path must exist and be writable

## Troubleshooting

### Permission Denied (Linux/macOS)

Make scripts executable:
```bash
chmod +x scripts/*.sh
```

### PowerShell Execution Policy (Windows)

If you get an execution policy error, run:
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### Path Issues

- Use absolute paths when possible
- On Windows, use backslashes (`\`) in batch files and forward slashes (`/`) in PowerShell
- Remote URLs work the same on all platforms

## Notes

- All scripts are wrappers around the TypeScript tools in `tools/`
- Scripts automatically detect the project root
- Error messages are colorized on Linux/macOS
- Exit codes follow standard conventions (0 = success, non-zero = failure)

## Related Documentation

- [Plugin Management Tools](../tools/PLUGIN_MANAGEMENT.md) - Complete tool reference
- [Plugin Management Guide](../docs/PLUGIN_MANAGEMENT_GUIDE.md) - Comprehensive guide
- [Plugin Management Scripts (Chinese)](./README_CN.md) - 中文文档

