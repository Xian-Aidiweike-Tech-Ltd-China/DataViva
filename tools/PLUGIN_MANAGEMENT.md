# Plugin Management Tools

This document describes the plugin build, installation, and update tools available in this project.

## Table of Contents

- [Quick Start](#quick-start)
- [Build Tools](#build-tools)
- [Installation Tools](#installation-tools)
- [Update Tools](#update-tools)
- [Shell Scripts](#shell-scripts)
- [Workflow Examples](#workflow-examples)

## Quick Start

### Using Shell Scripts (Recommended)

**Linux/macOS:**
```bash
./scripts/install-plugin.sh echarts /var/www/dashboard
./scripts/update-plugin.sh echarts dist/plugins/echarts /var/www/dashboard
```

**Windows (Batch):**
```cmd
scripts\install-plugin.bat echarts C:\www\dashboard
scripts\update-plugin.bat echarts dist\plugins\echarts C:\www\dashboard
```

**Windows (PowerShell):**
```powershell
.\scripts\install-plugin.ps1 -PluginId echarts -ProductionPath C:\www\dashboard
.\scripts\update-plugin.ps1 -PluginId echarts -Source dist\plugins\echarts -ProductionPath C:\www\dashboard
```

### Using Yarn Commands

```bash
yarn install:plugin echarts /var/www/dashboard
yarn update:plugin echarts dist/plugins/echarts /var/www/dashboard
```

## Build Tools

### Build Single Plugin

Build a single plugin for distribution:

```bash
yarn build:plugin [plugin-id]
```

**Options:**
- `--standalone` - Generate standalone manifest for dynamic loading
- `--compile` - Enable TypeScript compilation
- `--skip-type-check` - Skip type checking during compilation
- `--archive` - Create tar.gz archive after build
- `--zip` - Create zip archive after build

**Examples:**
```bash
# Build echarts plugin
yarn build:plugin echarts

# Build with archive
yarn build:plugin echarts --archive

# Build with zip archive
yarn build:plugin echarts --zip
```

### Build All Plugins

Build all plugins at once:

```bash
yarn build:plugins
```

**Options:**
- `--archive` - Create tar.gz archive for all plugins
- `--zip` - Create zip archive for all plugins

**Examples:**
```bash
# Build all plugins
yarn build:plugins

# Build all plugins and create archive
yarn build:plugins --archive

# Build all plugins and create zip
yarn build:plugins --zip
```

**Output:**
- Built plugins are placed in `dist/plugins/[plugin-id]/`
- Archives are created in `dist/` directory

## Installation Tools

### Install from Local Build

Install a plugin from the local `dist/plugins/` directory:

```bash
yarn install:plugin [plugin-id] [production-path]
```

**Options:**
- `--rebuild` or `--auto-rebuild` - Automatically rebuild production after installation

**Examples:**
```bash
# Install echarts plugin to production
yarn install:plugin echarts /var/www/dashboard

# Install with auto-rebuild
yarn install:plugin echarts /var/www/dashboard --rebuild
```

### Install from Archive

Install plugins from a tar.gz or zip archive:

```bash
yarn install:from-archive [archive-path]
```

**Options:**
- `--rebuild` or `--auto-rebuild` - Automatically rebuild production after installation

**Examples:**
```bash
# Install from archive
yarn install:from-archive plugins-all.tar.gz

# Install from archive with auto-rebuild
yarn install:from-archive plugins-all.tar.gz --rebuild
```

**Note:** This command must be run from the production directory.

### Install from Remote URL

Install a plugin directly from a remote URL (HTTP/HTTPS):

```bash
yarn install:plugin:remote [plugin-url] [production-path]
```

**Options:**
- `--rebuild` or `--auto-rebuild` - Automatically rebuild production after installation
- `--checksum <hash>` - Verify SHA256 checksum of downloaded file

**Examples:**
```bash
# Install from remote URL
yarn install:plugin:remote https://example.com/plugins/my-plugin.tar.gz /var/www/dashboard

# Install with checksum verification
yarn install:plugin:remote https://example.com/plugins/my-plugin.tar.gz /var/www/dashboard --checksum abc123...

# Install with auto-rebuild
yarn install:plugin:remote https://example.com/plugins/my-plugin.tar.gz /var/www/dashboard --rebuild
```

**Supported Formats:**
- `.tar.gz` / `.tgz`
- `.tar`
- `.zip`

**Features:**
- Automatic redirect handling
- Progress display during download
- Checksum verification (optional)
- Automatic extraction and installation

## Update Tools

### Update Existing Plugin

Update an existing plugin to a new version:

```bash
yarn update:plugin [plugin-id] [source] [production-path]
```

**Source Types:**
- **Local directory:** `dist/plugins/echarts`
- **Archive file:** `plugins-all.tar.gz`
- **Remote URL:** `https://example.com/plugins/echarts.tar.gz`

**Options:**
- `--rebuild` or `--auto-rebuild` - Automatically rebuild production after update
- `--no-backup` - Skip creating backup of old version
- `--force` - Force update even if versions match

**Examples:**
```bash
# Update from local build
yarn update:plugin echarts dist/plugins/echarts /var/www/dashboard

# Update from archive
yarn update:plugin echarts plugins-all.tar.gz /var/www/dashboard

# Update from remote URL
yarn update:plugin echarts https://example.com/plugins/echarts.tar.gz /var/www/dashboard

# Update with auto-rebuild
yarn update:plugin echarts dist/plugins/echarts /var/www/dashboard --rebuild

# Update without backup
yarn update:plugin echarts dist/plugins/echarts /var/www/dashboard --no-backup
```

**Features:**
- Automatic backup of old version (stored in `.backups/` directory)
- Version comparison and warnings
- Plugin ID verification
- Automatic cleanup of temporary files

## Shell Scripts

For convenience, cross-platform shell scripts are provided in the `scripts/` directory. These scripts wrap the TypeScript tools and provide a simpler interface.

### Available Scripts

**Linux/macOS:**
- `scripts/install-plugin.sh` - Install plugin from local build
- `scripts/install-plugin-remote.sh` - Install plugin from remote URL
- `scripts/update-plugin.sh` - Update existing plugin

**Windows (Batch):**
- `scripts/install-plugin.bat` - Install plugin from local build
- `scripts/install-plugin-remote.bat` - Install plugin from remote URL
- `scripts/update-plugin.bat` - Update existing plugin

**Windows (PowerShell):**
- `scripts/install-plugin.ps1` - Install plugin from local build
- `scripts/install-plugin-remote.ps1` - Install plugin from remote URL
- `scripts/update-plugin.ps1` - Update existing plugin

See `scripts/README.md` for detailed usage instructions.

## Workflow Examples

### Development to Production Workflow

1. **Build plugin:**
   ```bash
   yarn build:plugin echarts --archive
   ```

2. **Transfer to production server:**
   ```bash
   scp dist/plugins/echarts.tar.gz user@production:/tmp/
   ```

3. **Install on production:**
   ```bash
   ssh user@production
   cd /var/www/dashboard
   yarn install:from-archive /tmp/echarts.tar.gz --rebuild
   ```

### Remote Installation Workflow

1. **Host plugin archive on web server:**
   - Upload `echarts.tar.gz` to `https://plugins.example.com/echarts.tar.gz`

2. **Install directly:**
   ```bash
   yarn install:plugin:remote https://plugins.example.com/echarts.tar.gz /var/www/dashboard --rebuild
   ```

### Update Workflow

1. **Build new version:**
   ```bash
   yarn build:plugin echarts --archive
   ```

2. **Update on production:**
   ```bash
   # Option 1: From local build
   yarn update:plugin echarts dist/plugins/echarts /var/www/dashboard --rebuild
   
   # Option 2: From archive
   yarn update:plugin echarts echarts.tar.gz /var/www/dashboard --rebuild
   
   # Option 3: From remote URL
   yarn update:plugin echarts https://plugins.example.com/echarts.tar.gz /var/www/dashboard --rebuild
   ```

3. **Verify installation:**
   ```bash
   yarn validate-plugins
   ```

## Plugin Registration

All installation and update tools automatically:
- Copy plugin files to the correct category directory
- Validate plugin structure (checks for `metadata.ts` and `plugin-list.ts`)
- Verify plugin metadata structure
- **Auto-discovery**: Plugins are automatically discovered via Vite's `import.meta.glob` in `src/plugins/index.ts`
- No manual registration needed - just ensure your plugin has a `plugin-list.ts` file

### Metadata Structure Support

Installation and update tools support both metadata structures:

1. **New Structure (Recommended)**: Uses `src/metadata.ts` as single source of truth
   - Tools check `metadata.ts` first for plugin information
   - Validates that `plugin-list.ts` uses `PLUGIN_METADATA` from `metadata.ts`
   - Warns if plugin doesn't use the new structure

2. **Legacy Structure**: Inline metadata in plugin class
   - Still supported for backward compatibility
   - Tools fall back to reading from `plugin-list.ts` if `metadata.ts` not found

**Benefits of New Structure:**
- ✅ No duplication - metadata defined once
- ✅ No plugin instantiation needed during discovery
- ✅ Better type safety and consistency
- ✅ Easier maintenance

See [Plugin Metadata System](../docs/plugin-development/PLUGIN_METADATA.md) for details.

## Backup and Recovery

When updating a plugin, a backup is automatically created in:
```
src/plugins/[category]/.backups/[plugin-id]-[timestamp]/
```

To restore from backup:
```bash
# Find backup
ls -la src/plugins/presentation/.backups/

# Restore manually
cp -r src/plugins/presentation/.backups/echarts-2024-01-01T12-00-00-000Z src/plugins/presentation/echarts-plugin
```

## Troubleshooting

### Plugin Not Found
- Verify plugin ID matches the `id` field in `plugin-list.ts`
- Check that plugin is built: `ls dist/plugins/[plugin-id]`

### Installation Fails
- Verify production path exists and has correct permissions
- Check that `src/plugins/` directory exists in production
- Ensure plugin manifest.json is valid

### Update Fails
- Verify plugin exists in production: check `src/plugins/[category]/`
- Check plugin ID matches exactly
- Review backup directory if update needs to be rolled back

### Remote Download Fails
- Verify URL is accessible
- Check network connectivity
- Verify archive format is supported (.tar.gz, .tar, .zip)
- Try downloading manually to verify URL

## Best Practices

1. **Always backup before updates:** Use `--no-backup` only when absolutely necessary
2. **Verify checksums:** Use `--checksum` for remote installations
3. **Test locally first:** Build and test plugins before deploying to production
4. **Use version control:** Keep track of plugin versions in manifest.json
5. **Validate after installation:** Run `yarn validate-plugins` after installation/update
6. **Rebuild production:** Always rebuild production after plugin changes

## Related Documentation

- [Plugin Management Scripts](../scripts/README.md) - Shell script usage guide
- [Plugin Management Tools (Chinese)](./PLUGIN_MANAGEMENT_CN.md) - 中文文档
- [Plugin Creator Guide](./PLUGIN_CREATOR_README.md) - Plugin development guide
- [Test Report](./TEST_REPORT.md) - Comprehensive test results

