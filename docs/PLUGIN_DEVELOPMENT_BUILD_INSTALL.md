# Plugin Development, Build, and Installation Guide

This guide covers the complete workflow for developing, building, and installing plugins in the visualization platform.

## Table of Contents

1. [Development Workflow](#development-workflow)
2. [Building Plugins](#building-plugins)
3. [Installing Plugins in Production](#installing-plugins-in-production)
4. [Troubleshooting](#troubleshooting)

---

## Development Workflow

### Step 1: Create a New Plugin

Use the plugin creator tool to generate a new plugin:

```bash
yarn create-plugin
```

Or manually create a plugin following the structure in `docs/PLUGIN_DEVELOPMENT.md`.

### Step 2: Develop Your Plugin

1. **Start the development server**:
   ```bash
   yarn dev:all
   ```

2. **Access the dashboard**:
   ```
   http://localhost:3002
   ```

3. **Develop your plugin**:
   - Edit your plugin code in `src/plugins/[category]/[plugin-name]/src/index.ts`
   - Add Vue components if needed in `src/components/`
   - Add utilities in `src/utils/`
   - Add types in `src/types/`
   - Add schemas in `src/schemas/`

4. **Test your plugin**:
   - Add your plugin to a dashboard JSON file
   - Load the dashboard in the browser
   - Verify your plugin renders correctly
   - Test all functionality

### Step 3: Validate Your Plugin

Before building, validate your plugin:

```bash
yarn validate-plugins
```

This checks:
- Plugin structure
- Required files (plugin-list.ts, src/index.ts)
- Configuration schema
- TypeScript types

---

## Building Plugins

### Option 1: Build Individual Plugin

Package a specific plugin for production (default: packages source files without compilation):

```bash
yarn build:plugin [plugin-id]
```

Example:
```bash
yarn build:plugin echarts
```

This will:
1. Copy plugin source files and assets
2. Generate plugin manifest
3. Create a distributable package in `dist/plugins/[plugin-id]/`

**Note**: By default, the build script packages source files without TypeScript compilation. The production system will handle compilation. To enable compilation, use the `--compile` flag:

```bash
yarn build:plugin [plugin-id] --compile
```

To skip type checking during compilation:

```bash
yarn build:plugin [plugin-id] --compile --skip-type-check
```

### Option 2: Build All Plugins

Build all plugins at once:

```bash
yarn build:plugins
```

### Build Output Structure

After building, your plugin will be in:

```
dist/plugins/[plugin-id]/
├── src/                 # Plugin source files (TypeScript)
│   ├── index.ts         # Main plugin class
│   ├── components/      # Vue components (if any)
│   ├── utils/           # Utilities (if any)
│   ├── types/           # TypeScript types (if any)
│   └── schemas/         # Configuration schemas (if any)
├── plugin-list.ts       # Plugin registration file
├── package.json         # Plugin package info
├── manifest.json        # Plugin manifest (if exists)
├── README.md            # Documentation (if exists)
└── assets/              # Static assets (if any)
```

If compiled with `--compile` flag, you'll also have:
```
├── dist/                # Compiled JavaScript (if --compile used)
│   ├── index.js
│   └── index.d.ts
```

### Build Configuration

Each plugin can have its own `package.json` with build scripts:

```json
{
  "name": "my-plugin",
  "version": "1.0.0",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "scripts": {
    "build": "tsc && vite build",
    "dev": "tsc --watch"
  }
}
```

---

## Installing Plugins in Production

### Prerequisites

1. **Production system is running**: Your production dashboard should be deployed and running
2. **Plugin is built**: The plugin must be built using `yarn build:plugin [plugin-id]`
3. **Access to production**: You need access to the production system's file system or deployment method

### Installation Methods

#### Method 1: File System Installation (Recommended)

If you have direct access to the production file system:

```bash
yarn install:plugin [plugin-id] [production-path]
```

Example:
```bash
yarn install:plugin echarts /var/www/dashboard
```

This will:
1. Copy the built plugin to `[production-path]/src/plugins/[category]/[plugin-id]/`
2. Update `src/plugins/index.ts` to register the plugin
3. Rebuild the production system (if needed)

#### Method 2: Manual Installation

1. **Copy plugin files**:
   ```bash
   # From your development machine
   cp -r dist/plugins/[plugin-id] [production-path]/src/plugins/[category]/
   ```

2. **Register the plugin**:
   Edit `[production-path]/src/plugins/index.ts`:
   ```typescript
   // Add import
   import myPluginList from './[category]/[plugin-id]/plugin-list';
   
   // Add to pluginLists array
   export const pluginLists = [
     // ... existing plugins
     myPluginList.pluginList,
   ];
   
   // Add to pluginClasses object
   export const pluginClasses = {
     // ... existing plugins
     '[plugin-id]': myPluginList.pluginClass,
   };
   ```

3. **Rebuild production**:
   ```bash
   cd [production-path]
   yarn build
   ```

4. **Restart the production server** (if needed)

#### Method 3: Dynamic Plugin Loading (Advanced)

For plugins that need to be loaded without rebuilding:

1. **Build plugin as standalone bundle**:
   ```bash
   yarn build:plugin [plugin-id] --standalone
   ```

2. **Host the plugin bundle**:
   - Upload the plugin bundle to a CDN or static file server
   - Ensure CORS is enabled if loading from a different domain

3. **Load plugin dynamically**:
   ```typescript
   import { pluginLoader } from '@/core/plugin-system/loader';
   
   // Load plugin from URL
   await pluginLoader.loadPluginFromUrl('https://cdn.example.com/plugins/my-plugin/manifest.json');
   ```

### Post-Installation Verification

After installation, verify the plugin:

1. **Check plugin registration**:
   ```bash
   # In production system
   yarn validate-plugins
   ```

2. **Test in dashboard**:
   - Create a test dashboard JSON with your plugin
   - Load the dashboard
   - Verify the plugin renders correctly

3. **Check console logs**:
   - Open browser developer tools
   - Look for plugin loading messages
   - Check for any errors

---

## Complete Workflow Example

Here's a complete example from development to production:

### 1. Create and Develop Plugin

```bash
# Create plugin
yarn create-plugin
# Follow prompts: name="my-chart", type="presentation", category="visualization"

# Start development
yarn dev:all

# Develop your plugin in:
# src/plugins/presentation/my-chart/src/index.ts
```

### 2. Test Plugin

```bash
# Validate plugin structure
yarn validate-plugins

# Test in browser at http://localhost:3002
# Add plugin to a dashboard JSON and verify it works
```

### 3. Build Plugin

```bash
# Build the plugin
yarn build:plugin my-chart

# Verify build output
ls -la dist/plugins/my-chart/
```

### 4. Install in Production

```bash
# Install to production (if you have access)
yarn install:plugin my-chart /var/www/dashboard

# Or manually copy and register
cp -r dist/plugins/my-chart /var/www/dashboard/src/plugins/presentation/
# Then edit /var/www/dashboard/src/plugins/index.ts to register
```

### 5. Rebuild Production

```bash
# In production directory
cd /var/www/dashboard
yarn build
# Restart server if needed
```

---

## Troubleshooting

### Plugin Not Found After Installation

**Problem**: Plugin doesn't appear in available plugins list

**Solutions**:
1. Check plugin registration in `src/plugins/index.ts`
2. Verify `plugin-list.ts` exists and exports correctly
3. Check plugin ID matches in all files
4. Run `yarn validate-plugins` to check for errors

### Build Errors

**Problem**: Plugin build fails

**Solutions**:
1. Check TypeScript errors: `yarn type-check`
2. Verify all dependencies are installed
3. Check `package.json` has correct build scripts
4. Ensure plugin structure follows the template

### Installation Errors

**Problem**: Plugin doesn't work after installation

**Solutions**:
1. Verify all files were copied correctly
2. Check file permissions in production
3. Verify plugin is registered in `index.ts`
4. Check browser console for errors
5. Ensure production system has all dependencies

### Dynamic Loading Issues

**Problem**: Plugin fails to load from URL

**Solutions**:
1. Check CORS headers on the plugin server
2. Verify manifest.json is accessible
3. Check network requests in browser dev tools
4. Ensure plugin bundle is correctly formatted

---

## Best Practices

### Development

1. **Use TypeScript**: Always use TypeScript for type safety
2. **Follow structure**: Stick to the plugin template structure
3. **Test thoroughly**: Test all plugin functionality before building
4. **Document**: Add JSDoc comments to your code
5. **Validate**: Always run `yarn validate-plugins` before building

### Building

1. **Version control**: Update plugin version in `package.json` before building
2. **Clean builds**: Remove old build artifacts before rebuilding
3. **Test builds**: Test the built plugin locally before installing
4. **Documentation**: Include README.md with installation instructions

### Installation

1. **Backup**: Backup production system before installing
2. **Test first**: Test plugin in staging before production
3. **Verify**: Always verify plugin after installation
4. **Monitor**: Monitor production logs after installation
5. **Rollback plan**: Have a plan to rollback if issues occur

---

## Additional Resources

- [Plugin Development Guide](./PLUGIN_DEVELOPMENT.md) - Detailed plugin development
- [Plugin Development Manual](./PLUGIN_DEVELOPMENT_MANUAL.md) - Complete plugin manual
- [Quick Start Guide](../QUICK_START_PLUGIN_DEVELOPMENT.md) - Quick start for new developers
- [Platform Architecture](./PLATFORM_ARCHITECTURE.md) - System architecture overview

---

**Happy Plugin Development!** 🚀

