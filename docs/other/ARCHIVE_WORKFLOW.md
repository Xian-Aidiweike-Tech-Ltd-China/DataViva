# Plugin Archive Workflow

This document describes the archive-based workflow for building and installing plugins.

## Overview

Instead of transferring individual plugin directories, you can:
1. Build all plugins into a single archive file
2. Transfer the archive to production
3. Run a single command to extract and install all plugins

## Development Machine (Build)

### Build Plugins with Archive

```bash
# Build all plugins and create tar.gz archive
yarn build:plugins:archive

# Or create a zip archive
yarn build:plugins:zip

# Output: dist/plugins-all.tar.gz or dist/plugins-all.zip
```

### Build Individual Plugin with Archive

```bash
# Build single plugin with archive
yarn build:plugin echarts --archive

# Output: dist/plugins/echarts-plugin.tar.gz
```

## Production Machine (Install)

### Install from Archive

```bash
# Navigate to dashboard directory
cd /path/to/dashboard

# Install all plugins from archive
yarn install:from-archive /path/to/plugins-all.tar.gz

# Or from zip
yarn install:from-archive /path/to/plugins-all.zip
```

The installation script will:
1. ✅ Extract the archive
2. ✅ Copy plugins to `src/plugins/[category]/[plugin-id]/`
3. ✅ Register plugins in `src/plugins/index.ts`
4. ✅ Clean up temporary files

### After Installation

```bash
# Validate plugins
yarn validate-plugins

# Rebuild production
yarn build

# Restart server (if needed)
pm2 restart dashboard
```

## Archive Formats

### Supported Formats

- **tar.gz** (default) - Compressed tar archive
- **zip** - ZIP archive
- **tar** - Uncompressed tar archive

### Creating Different Formats

```bash
# tar.gz (default)
yarn build:plugins:archive

# zip
yarn build:plugins:zip

# Or use flags directly
yarn build:plugins --archive --zip
yarn build:plugins --archive --tar
```

## Complete Workflow Example

### Development Machine

```bash
# 1. Build plugins with archive
yarn build:plugins:archive

# 2. Check archive was created
ls -lh dist/plugins-all.tar.gz

# 3. Transfer to production (choose method)
# Option A: SCP
scp dist/plugins-all.tar.gz user@production:/tmp/

# Option B: SFTP/FileZilla
# Upload dist/plugins-all.tar.gz to production server

# Option C: USB drive
# Copy dist/plugins-all.tar.gz to USB, then copy to production
```

### Production Machine

```bash
# 1. Navigate to dashboard
cd /var/www/dashboard

# 2. Install from archive
yarn install:from-archive /tmp/plugins-all.tar.gz

# 3. Validate
yarn validate-plugins

# 4. Rebuild
yarn build

# 5. Restart server
pm2 restart dashboard
```

## Benefits

✅ **Single file transfer** - Easier than transferring multiple directories  
✅ **Atomic installation** - All plugins installed together  
✅ **Automatic registration** - Plugins automatically registered in index.ts  
✅ **Clean workflow** - Temporary files automatically cleaned up  
✅ **Version control** - Archive file can be versioned and stored  

## Troubleshooting

### Archive extraction fails

- Check archive format is supported (.tar.gz, .tar, .zip)
- Verify archive is not corrupted
- Ensure tar/unzip commands are available on production system

### Plugins not found after installation

- Check that plugins were extracted correctly
- Verify `src/plugins/index.ts` was updated
- Run `yarn validate-plugins` to check registration

### Build errors after installation

- Ensure all dependencies are installed: `yarn install`
- Check TypeScript errors: `yarn type-check`
- Verify plugin structure is correct

