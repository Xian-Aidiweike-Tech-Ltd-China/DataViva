# Quick Start Guide: Build and Install Plugins

Complete step-by-step guide for building and installing plugins.

## 📦 Building Plugins

### Build All Plugins (Recommended)

```bash
# Build all plugins and create archive (ready for production)
yarn build:plugins:archive

# This creates: dist/plugins-all.tar.gz
```

### Build Individual Plugin

```bash
# Build a single plugin
yarn build:plugin echarts-plugin

# Build with archive
yarn build:plugin echarts-plugin --archive
```

### Build Options

```bash
# Build all plugins (no archive)
yarn build:plugins

# Build all plugins with tar.gz archive
yarn build:plugins:archive

# Build all plugins with zip archive
yarn build:plugins:zip
```

## 🚀 Installing Plugins

### Method 1: Install from Archive (Recommended)

#### Step 1: Build Archive (Development Machine)

```bash
# Build all plugins into archive
yarn build:plugins:archive

# Verify archive was created
ls -lh dist/plugins-all.tar.gz
```

#### Step 2: Transfer Archive to Production

```bash
# Using SCP
scp dist/plugins-all.tar.gz user@production-server:/tmp/

# Or using USB drive, SFTP, etc.
```

#### Step 3: Install on Production (with Auto-Rebuild)

```bash
# On production computer
cd /path/to/dashboard

# Install and automatically rebuild
yarn install:from-archive /tmp/plugins-all.tar.gz --rebuild

# Or install without rebuild (manual control)
yarn install:from-archive /tmp/plugins-all.tar.gz
```

#### Step 4: Restart Server

```bash
# Restart your production server
pm2 restart dashboard
# or
docker-compose restart
# or
sudo systemctl restart dashboard
```

### Method 2: Install Individual Plugin

```bash
# On production computer
cd /path/to/dashboard

# Install single plugin with auto-rebuild
yarn install:plugin echarts-plugin . --rebuild

# Or install without rebuild
yarn install:plugin echarts-plugin .
```

## 📋 Complete Workflow Examples

### Example 1: Full Automated Deployment

```bash
# Development Machine
yarn build:plugins:archive
scp dist/plugins-all.tar.gz user@production:/tmp/

# Production Machine
cd /var/www/dashboard
yarn install:from-archive /tmp/plugins-all.tar.gz --rebuild
pm2 restart dashboard
```

### Example 2: Manual Control Deployment

```bash
# Development Machine
yarn build:plugins:archive
scp dist/plugins-all.tar.gz user@production:/tmp/

# Production Machine
cd /var/www/dashboard
yarn install:from-archive /tmp/plugins-all.tar.gz
yarn validate-plugins
yarn build
pm2 restart dashboard
```

### Example 3: Single Plugin Update

```bash
# Development Machine
yarn build:plugin echarts-plugin --archive
scp dist/plugins/echarts-plugin.tar.gz user@production:/tmp/

# Production Machine
cd /var/www/dashboard
# Extract and install manually, or use install:plugin
yarn install:plugin echarts-plugin . --rebuild
pm2 restart dashboard
```

## 🎯 Quick Reference Commands

### Building

| Command | Description |
|---------|-------------|
| `yarn build:plugins` | Build all plugins (no archive) |
| `yarn build:plugins:archive` | Build all plugins + create tar.gz |
| `yarn build:plugins:zip` | Build all plugins + create zip |
| `yarn build:plugin [id]` | Build single plugin |
| `yarn build:plugin [id] --archive` | Build single plugin + archive |

### Installing

| Command | Description |
|---------|-------------|
| `yarn install:from-archive [file]` | Install from archive |
| `yarn install:from-archive [file] --rebuild` | Install + auto-rebuild |
| `yarn install:plugin [id] [path]` | Install single plugin |
| `yarn install:plugin [id] [path] --rebuild` | Install + auto-rebuild |

### After Installation

| Command | Description |
|---------|-------------|
| `yarn validate-plugins` | Validate plugin installation |
| `yarn build` | Rebuild production (if not auto-rebuilt) |
| `yarn type-check` | Check for TypeScript errors |

## 🔍 Verification Steps

### After Building

```bash
# Check archive was created
ls -lh dist/plugins-all.tar.gz

# Verify archive contents
tar -tzf dist/plugins-all.tar.gz | grep plugin-list.ts
```

### After Installing

```bash
# Check plugins are installed
ls -1 src/plugins/presentation/
ls -1 src/plugins/data-source/

# Validate installation
yarn validate-plugins

# Check registration
grep -A 5 "pluginLists" src/plugins/index.ts
```

### After Rebuilding

```bash
# Check build output
ls -lh dist/

# Check for errors
yarn type-check

# Test in browser
# Open dashboard and verify plugins appear
```

## ⚠️ Important Notes

1. **Always rebuild after installation** - Plugins won't work until production is rebuilt
2. **Use `--rebuild` flag** - Saves time and reduces manual steps
3. **Validate first in staging** - Test plugins before production deployment
4. **Keep backups** - Backup before major deployments
5. **Check server logs** - Monitor for errors after deployment

## 🆘 Troubleshooting

### Archive not found
```bash
# Rebuild archive
yarn build:plugins:archive
```

### Installation fails
```bash
# Check archive is valid
tar -tzf dist/plugins-all.tar.gz

# Check production path exists
ls -la /path/to/dashboard
```

### Build fails after installation
```bash
# Check for TypeScript errors
yarn type-check

# Validate plugins
yarn validate-plugins

# Fix errors and rebuild manually
yarn build
```

### Plugins not appearing
```bash
# Check registration
cat src/plugins/index.ts

# Verify plugins are installed
ls -la src/plugins/presentation/

# Rebuild and restart
yarn build
pm2 restart dashboard
```

## 📚 Related Documentation

- `ARCHIVE_WORKFLOW.md` - Detailed archive workflow
- `AUTO_REBUILD_FEATURE.md` - Auto-rebuild feature details
- `PRODUCTION_DEPLOYMENT_WORKFLOW.md` - Production deployment guide
- `INSTALL_TO_PRODUCTION.md` - Installation methods

