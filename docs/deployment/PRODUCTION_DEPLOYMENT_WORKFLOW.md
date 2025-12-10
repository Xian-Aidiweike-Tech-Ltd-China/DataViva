# Production Deployment Workflow After Plugin Installation

## ✅ Yes, You Must Rebuild and Redeploy

After installing plugins, you **must** rebuild the production system and redeploy it. Here's why and how:

## Why Rebuild is Required

1. **TypeScript Compilation**: Plugins are in TypeScript and need to be compiled
2. **Code Bundling**: Vite needs to bundle the new plugins into the production build
3. **Plugin Registration**: The build process includes the updated `src/plugins/index.ts`
4. **Asset Optimization**: Production build optimizes and minifies code

## Complete Deployment Workflow

### Step 1: Install Plugins (Production Machine)

```bash
cd /path/to/dashboard

# Install from archive
yarn install:from-archive /path/to/plugins-all.tar.gz
```

**What this does:**
- ✅ Extracts plugins to `src/plugins/[category]/[plugin-id]/`
- ✅ Updates `src/plugins/index.ts` with plugin registrations
- ❌ Does NOT rebuild the production bundle yet

### Step 2: Validate Installation (Optional but Recommended)

```bash
# Check that plugins are registered correctly
yarn validate-plugins

# Check for TypeScript errors
yarn type-check
```

### Step 3: Rebuild Production

```bash
# Rebuild the production bundle
yarn build
```

**What this does:**
- ✅ Compiles TypeScript to JavaScript
- ✅ Bundles all code including new plugins
- ✅ Optimizes and minifies for production
- ✅ Generates production files in `dist/` directory

### Step 4: Redeploy

The deployment method depends on your setup:

#### Option A: Static File Server

```bash
# Copy built files to web server
cp -r dist/* /var/www/html/

# Or if using a build server
rsync -avz dist/ user@server:/var/www/html/
```

#### Option B: Node.js Server (PM2)

```bash
# Restart the server to use new build
pm2 restart dashboard

# Or reload without downtime
pm2 reload dashboard
```

#### Option C: Docker Container

```bash
# Rebuild and restart container
docker-compose build
docker-compose up -d

# Or if using existing image
docker-compose restart
```

#### Option D: Systemd Service

```bash
# Restart the service
sudo systemctl restart dashboard

# Or reload configuration
sudo systemctl reload dashboard
```

## Quick Reference: Complete Workflow

```bash
# 1. Install plugins
yarn install:from-archive /path/to/plugins-all.tar.gz

# 2. Validate (optional)
yarn validate-plugins

# 3. Rebuild
yarn build

# 4. Redeploy (choose your method)
# For PM2:
pm2 restart dashboard

# For Docker:
docker-compose restart

# For systemd:
sudo systemctl restart dashboard

# For static files:
cp -r dist/* /var/www/html/
```

## What Happens If You Skip Rebuild?

❌ **Plugins won't work** - They're installed but not compiled/bundled  
❌ **TypeScript errors** - Production code expects compiled JavaScript  
❌ **Missing imports** - Build system hasn't included new plugin code  
❌ **Runtime errors** - Browser can't find plugin modules  

## Automated Deployment Script

You can create a script to automate this:

```bash
#!/bin/bash
# deploy-plugins.sh

ARCHIVE_PATH="$1"

if [ -z "$ARCHIVE_PATH" ]; then
  echo "Usage: ./deploy-plugins.sh /path/to/plugins-all.tar.gz"
  exit 1
fi

echo "📦 Installing plugins..."
yarn install:from-archive "$ARCHIVE_PATH"

echo "✅ Validating plugins..."
yarn validate-plugins

echo "🔨 Rebuilding production..."
yarn build

echo "🚀 Restarting server..."
pm2 restart dashboard  # Adjust for your deployment method

echo "✅ Deployment complete!"
```

## Verification After Deployment

1. **Check build output:**
   ```bash
   ls -lh dist/
   ```

2. **Check server logs:**
   ```bash
   pm2 logs dashboard
   # or
   journalctl -u dashboard -f
   ```

3. **Test in browser:**
   - Open dashboard
   - Check browser console for errors
   - Verify plugins appear in plugin list
   - Test plugin functionality

## Important Notes

⚠️ **Downtime**: Rebuilding and restarting may cause brief downtime  
⚠️ **Backup**: Consider backing up before deployment  
⚠️ **Rollback**: Keep previous build files for quick rollback if needed  
⚠️ **Testing**: Test plugins in staging environment first if possible  

## Summary

**Yes, you must rebuild and redeploy after plugin installation.**

The installation only copies files and updates registration. The production build needs to be regenerated to include the new plugins in the compiled, optimized bundle.

