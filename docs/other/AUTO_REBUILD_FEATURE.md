# Automatic Rebuild Feature

## Overview

The plugin installation scripts now support **automatic rebuild** after installation. This makes the deployment workflow smoother and reduces manual steps.

## Usage

### Install with Auto-Rebuild

```bash
# Install plugins and automatically rebuild
yarn install:from-archive plugins-all.tar.gz --rebuild

# Or using the alias
yarn install:from-archive plugins-all.tar.gz --auto-rebuild
```

### Install without Rebuild (Manual)

```bash
# Install plugins only (rebuild manually later)
yarn install:from-archive plugins-all.tar.gz
```

## Benefits

✅ **Faster deployment** - One command does everything  
✅ **Less error-prone** - No forgotten rebuild steps  
✅ **Consistent workflow** - Same process every time  
✅ **Optional** - Can still rebuild manually if needed  

## When to Use Auto-Rebuild

### ✅ Use Auto-Rebuild When:
- You want a fully automated deployment
- You're confident the build will succeed
- You're deploying to a staging/test environment
- You want to minimize manual steps

### ⚠️ Skip Auto-Rebuild When:
- You want to review changes before rebuilding
- You need to fix issues before building
- You're in a critical production environment
- You want to validate plugins first

## Complete Workflow Examples

### Automated Deployment (Recommended)

```bash
# One command does everything
yarn install:from-archive plugins-all.tar.gz --rebuild

# Then restart server
pm2 restart dashboard
```

### Manual Deployment (More Control)

```bash
# Step 1: Install
yarn install:from-archive plugins-all.tar.gz

# Step 2: Validate
yarn validate-plugins

# Step 3: Rebuild
yarn build

# Step 4: Restart
pm2 restart dashboard
```

## Individual Plugin Installation

The auto-rebuild feature also works for individual plugins:

```bash
# Install single plugin with auto-rebuild
yarn install:plugin echarts /var/www/dashboard --rebuild

# Install without rebuild
yarn install:plugin echarts /var/www/dashboard
```

## Deployment Script

A helper script is available for fully automated deployment:

```bash
# Automated deployment with rebuild
./deploy-plugins.sh plugins-all.tar.gz

# Or without rebuild
./deploy-plugins.sh plugins-all.tar.gz --no-rebuild
```

## Error Handling

If auto-rebuild fails:
- ❌ Installation still succeeds (plugins are installed)
- ⚠️ You'll see an error message
- 📌 Instructions for manual rebuild are shown
- ✅ You can fix issues and rebuild manually

## Best Practices

1. **Test First**: Always test in staging before production
2. **Validate**: Run `yarn validate-plugins` before auto-rebuild in production
3. **Backup**: Keep backups before major deployments
4. **Monitor**: Watch build output for any warnings or errors
5. **Rollback Plan**: Know how to rollback if something goes wrong

## Summary

- **Default**: Manual rebuild (safer, more control)
- **Optional**: Auto-rebuild with `--rebuild` flag (faster, automated)
- **Recommended**: Use auto-rebuild for staging, manual for production
- **Flexible**: Choose based on your needs and environment

