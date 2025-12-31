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

## Production Deployment (Platform)

### Build + dashboard JSON symlink/junction (recommended)

Create a stable URL path for a dashboard JSON folder by linking it into `./public/` and then build the production bundle.

```bash
# Linux/macOS
yarn deploy:prod --dashboard-path=/absolute/path/to/dashboard-json

# Or relative to project root
yarn deploy:prod --dashboard-path=../dashboard-test-json/test-layout
```

Windows:

```powershell
yarn deploy:prod --dashboard-path=C:\path\to\dashboard-json
```

Options:

- **`--name=<publicLinkName>`**
  Controls the folder name under `public/`.
- **`--dashboard-url=/foo/pages/manifest.json`**
  If provided, the script infers `--name=foo` from the first URL segment.
- **`--skip-install`**
  Skip `yarn install --immutable`.
- **`--skip-build`**
  Only create symlink/junction, skip `yarn build:production`.

### Only create dashboard JSON symlink/junction

```bash
yarn symlink:dashboard --dashboard-path=/absolute/path/to/dashboard-json --force
```

Notes:

- **Linux/macOS**
  Uses a directory symlink (type `dir`).
- **Windows**
  Uses a directory junction (type `junction`) for better compatibility.
  Junctions typically require the target and the repo to be on the same drive.

### Deploy from already-built artifacts (no build step)

If you already have `dist/` built (for example from CI), you can deploy the artifacts to a target directory using the cross-platform scripts below.

Linux/macOS:

```bash
./scripts/deploy-artifacts.sh \
  --target /opt/dataviva \
  --artifacts /path/to/artifacts \
  --dashboard-path /data/dashboards \
  --dashboard-name dashboards \
  --keep 5
```

Windows (PowerShell):

```powershell
.\scripts\deploy-artifacts.ps1 -Target C:\dataviva -Artifacts C:\artifacts\dataviva -DashboardPath C:\data\dashboards -DashboardName dashboards -Keep 5
```

Windows (cmd):

```cmd
scripts\deploy-artifacts.bat --target=C:\dataviva --artifacts=C:\artifacts\dataviva --dashboard-path=C:\data\dashboards --dashboard-name=dashboards --keep=5
```

Result:

- Creates `releases/<timestamp>/` under the target
- Copies `dist/` (and optional `public/`, `server/`) into the release
- Creates `public/<dashboard-name>` symlink/junction to the dashboard JSON folder
- Updates `current` to the latest release (unless `--no-current`)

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

