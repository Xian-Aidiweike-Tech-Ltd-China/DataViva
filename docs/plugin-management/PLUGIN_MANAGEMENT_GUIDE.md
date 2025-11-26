# Plugin Management Guide

Complete guide to managing plugins in the DataViva platform.

## Overview

The plugin management system provides comprehensive tools for building, installing, and updating plugins across development and production environments. This guide covers all aspects of plugin lifecycle management.

## Table of Contents

1. [Introduction](#introduction)
2. [Quick Start](#quick-start)
3. [Build Tools](#build-tools)
4. [Installation Methods](#installation-methods)
5. [Update Procedures](#update-procedures)
6. [Remote Installation](#remote-installation)
7. [Backup and Recovery](#backup-and-recovery)
8. [Troubleshooting](#troubleshooting)
9. [Best Practices](#best-practices)

## Introduction

### What are Plugin Management Tools?

Plugin management tools are command-line utilities that automate the process of:
- **Building** plugins for distribution
- **Installing** plugins to production environments
- **Updating** existing plugins to new versions
- **Managing** plugin archives and remote installations

### Key Features

- ✅ Cross-platform support (Linux, macOS, Windows)
- ✅ Multiple installation methods (local, archive, remote)
- ✅ Automatic plugin discovery (no manual registration needed)
- ✅ Metadata structure validation (supports new `metadata.ts` structure)
- ✅ Backward compatibility (works with legacy inline metadata)
- ✅ Backup and recovery support
- ✅ Checksum verification for security
- ✅ Progress tracking and error handling

## Quick Start

### Prerequisites

- Node.js and Yarn installed
- Access to production environment
- Plugin source code or built artifacts

### Basic Workflow

```bash
# 1. Build plugin
yarn build:plugin my-plugin --archive

# 2. Install to production
yarn install:plugin my-plugin /var/www/dashboard --rebuild

# 3. Update plugin
yarn update:plugin my-plugin dist/plugins/my-plugin /var/www/dashboard --rebuild
```

## Build Tools

### Building a Single Plugin

```bash
yarn build:plugin [plugin-id]
```ts

**What it does:**
- Packages plugin source files
- Copies required files (plugin-list.ts, package.json, manifest.json, README.md, src/)
- Creates output in `dist/plugins/[plugin-id]/`

**Options:**
- `--standalone` - Generate standalone manifest
- `--compile` - Enable TypeScript compilation
- `--archive` - Create tar.gz archive
- `--zip` - Create zip archive

### Building All Plugins

```bash
yarn build:plugins
```ts

Builds all plugins found in `src/plugins/` directories.

## Installation Methods

### Method 1: Local Build Installation

Install from locally built plugin:

```bash
yarn install:plugin [plugin-id] [production-path]
```ts

**When to use:**
- Installing from development environment
- Direct deployment from build output
- Testing before remote distribution

### Method 2: Archive Installation

Install from archive file:

```bash
yarn install:from-archive [archive-path]
```ts

**When to use:**
- Installing multiple plugins at once
- Transferring via file system
- Offline installations

### Method 3: Remote Installation

Install from remote URL:

```bash
yarn install:plugin:remote [plugin-url] [production-path]
```ts

**When to use:**
- Automated deployments
- CI/CD pipelines
- Centralized plugin distribution

**Security:**
- Use `--checksum` to verify file integrity
- Supports HTTPS for secure downloads

## Update Procedures

### Updating a Plugin

```bash
yarn update:plugin [plugin-id] [source] [production-path]
```ts

### Update Sources

1. **Local Directory:**
   ```bash
   yarn update:plugin echarts dist/plugins/echarts /var/www/dashboard
   ```ts

2. **Archive File:**
   ```bash
   yarn update:plugin echarts echarts.tar.gz /var/www/dashboard
   ```ts

3. **Remote URL:**
   ```bash
   yarn update:plugin echarts https://example.com/plugins/echarts.tar.gz /var/www/dashboard
   ```ts

### Update Safety Features

- **Automatic Backup:** Old version saved to `.backups/` directory
- **Version Comparison:** Warns if versions match
- **Plugin ID Verification:** Ensures correct plugin is updated
- **Rollback Support:** Easy restoration from backups

## Remote Installation

### Setting Up Remote Distribution

1. **Host Plugin Archives:**
   - Upload plugin archives to web server
   - Ensure HTTPS is enabled
   - Provide download URLs

2. **Generate Checksums:**
   ```bash
   sha256sum plugin.tar.gz > plugin.tar.gz.sha256
   ```ts

3. **Install with Verification:**
   ```bash
   yarn install:plugin:remote \
     https://example.com/plugins/plugin.tar.gz \
     /var/www/dashboard \
     --checksum $(cat plugin.tar.gz.sha256)
   ```ts

### Remote Installation Features

- **Progress Display:** Shows download progress
- **Redirect Handling:** Automatically follows redirects
- **Checksum Verification:** Optional SHA256 verification
- **Error Recovery:** Handles network errors gracefully

## Backup and Recovery

### Automatic Backups

When updating a plugin, a backup is automatically created:

```
src/plugins/[category]/.backups/[plugin-id]-[timestamp]/
```

### Manual Backup

```bash
# Create backup directory
mkdir -p src/plugins/presentation/.backups

# Copy plugin
cp -r src/plugins/presentation/my-plugin \
  src/plugins/presentation/.backups/my-plugin-$(date +%Y%m%d-%H%M%S)
```ts

### Recovery Procedure

1. **List available backups:**
   ```bash
   ls -la src/plugins/presentation/.backups/
   ```ts

2. **Restore from backup:**
   ```bash
   rm -rf src/plugins/presentation/my-plugin
   cp -r src/plugins/presentation/.backups/my-plugin-20240101-120000 \
     src/plugins/presentation/my-plugin
   ```ts

3. **Rebuild and restart:**
   ```bash
   yarn build
   # Restart production server
   ```ts

## Troubleshooting

### Common Issues

#### Plugin Not Found

**Problem:** `❌ Plugin not found: [plugin-id]`

**Solutions:**
- Verify plugin ID matches `id` in `plugin-list.ts`
- Check plugin is built: `ls dist/plugins/[plugin-id]`
- Ensure plugin exists in source: `ls src/plugins/*/[plugin-id]`

#### Installation Fails

**Problem:** Installation process fails

**Solutions:**
- Check production path exists and is writable
- Verify `src/plugins/` directory exists
- Ensure manifest.json is valid JSON
- Check file permissions

#### Update Fails

**Problem:** Update process fails

**Solutions:**
- Verify plugin exists in production
- Check plugin ID matches exactly
- Review backup directory for rollback
- Ensure source is accessible

#### Remote Download Fails

**Problem:** Cannot download from remote URL

**Solutions:**
- Verify URL is accessible
- Check network connectivity
- Verify archive format is supported
- Test URL manually with curl/wget

### Debug Mode

Enable verbose output:

```bash
# Set debug environment variable
export DEBUG=1
yarn install:plugin my-plugin /var/www/dashboard
```ts

## Best Practices

### Development Workflow

1. **Build and Test Locally:**
   ```bash
   yarn build:plugin my-plugin
   # Test locally before deployment
   ```ts

2. **Create Archive:**
   ```bash
   yarn build:plugin my-plugin --archive
   ```ts

3. **Verify Archive:**
   ```bash
   tar -tzf dist/plugins/my-plugin.tar.gz
   ```ts

### Production Deployment

1. **Always Use Checksums:**
   ```bash
   yarn install:plugin:remote [url] [path] --checksum [hash]
   ```ts

2. **Enable Auto-Rebuild:**
   ```bash
   yarn install:plugin my-plugin /var/www/dashboard --rebuild
   ```ts

3. **Validate After Installation:**
   ```bash
   yarn validate-plugins
   ```

### Update Strategy

1. **Test Updates in Staging:**
   - Deploy to staging environment first
   - Test functionality thoroughly
   - Verify no breaking changes

2. **Use Backups:**
   - Never use `--no-backup` in production
   - Keep multiple backup versions
   - Document backup locations

3. **Version Management:**
   - Update version in manifest.json
   - Tag releases in version control
   - Document changes in CHANGELOG

### Security Considerations

1. **Verify Checksums:**
   - Always verify checksums for remote installations
   - Store checksums securely
   - Use HTTPS for downloads

2. **Access Control:**
   - Restrict write access to production paths
   - Use secure file transfer methods
   - Audit plugin installations

3. **Validation:**
   - Validate plugins before installation
   - Review plugin code for security issues
   - Test in isolated environment first

## Related Documentation

- [Plugin Management Tools](../tools/PLUGIN_MANAGEMENT.md) - Detailed tool reference
- [Plugin Management Scripts](../scripts/README.md) - Shell script guide
- [Plugin Creator Guide](../tools/PLUGIN_CREATOR_README.md) - Development guide
- [Test Report](../tools/TEST_REPORT.md) - Test results and validation

## Support

For issues or questions:
1. Check troubleshooting section
2. Review test report for known issues
3. Consult plugin development documentation
4. Check error logs for detailed messages

