# Installing Plugins to Production System

This guide explains how to build plugins into an archive, transfer it to production, and install it.

## Quick Start (Recommended Method)

### Step 1: Build Plugins with Archive (Development Machine)

```bash
# Build all plugins and create archive
yarn build:plugins:archive

# This creates: dist/plugins-all.tar.gz
```

### Step 2: Transfer Archive to Production

```bash
# Transfer the archive file
scp dist/plugins-all.tar.gz user@production-server:/tmp/
# or use any file transfer method (USB, SFTP, etc.)
```

### Step 3: Install on Production

```bash
# On production computer
cd /path/to/dashboard
yarn install:from-archive /tmp/plugins-all.tar.gz

# This will:
# 1. Extract the archive
# 2. Install all plugins
# 3. Register them in src/plugins/index.ts
# 4. Clean up temporary files
```

### Step 4: Rebuild Production

```bash
# On production computer
yarn build
```

### Step 5: Restart Server

Restart your production server as needed.

---

## Alternative Methods

This guide also explains alternative methods for transferring and installing built plugins.

## Step 1: Transfer Built Plugins to Production Computer

You have 10 built plugins ready in `dist/plugins/`:
- button-group-plugin
- card-plugin
- echarts-plugin
- gis-plugin
- http-api-plugin
- modal-plugin
- panel-plugin
- static-data-plugin
- table-plugin
- view-switcher-plugin

### Transfer Methods

#### Method A: Using SCP (Secure Copy) - Recommended for Linux/Mac

```bash
# From your development machine
scp -r dist/plugins/ user@production-server:/path/to/dashboard/dist/plugins/

# Example:
scp -r dist/plugins/ admin@192.168.1.100:/var/www/dashboard/dist/plugins/
```

#### Method B: Using RSYNC (Better for large files)

```bash
# From your development machine
rsync -avz dist/plugins/ user@production-server:/path/to/dashboard/dist/plugins/

# Example:
rsync -avz dist/plugins/ admin@192.168.1.100:/var/www/dashboard/dist/plugins/
```

#### Method C: Using SFTP or File Transfer Tool

1. Connect to production server via SFTP (FileZilla, WinSCP, etc.)
2. Navigate to production dashboard directory
3. Upload the entire `dist/plugins/` folder

#### Method D: Archive and Transfer

```bash
# On development machine - create archive
cd dist
tar -czf plugins.tar.gz plugins/
# or
zip -r plugins.zip plugins/

# Transfer the archive
scp plugins.tar.gz user@production-server:/tmp/

# On production machine - extract
cd /path/to/dashboard
tar -xzf /tmp/plugins.tar.gz -C dist/
# or
unzip /tmp/plugins.zip -d dist/
```

## Step 2: Install Plugins on Production Computer

### Option 1: Using Installation Script (Recommended)

On the production computer, navigate to the dashboard directory and run:

```bash
# Install a single plugin
yarn install:plugin [plugin-id] /path/to/dashboard

# Examples:
yarn install:plugin echarts /var/www/dashboard
yarn install:plugin gis-plugin /var/www/dashboard
yarn install:plugin button-group-plugin /var/www/dashboard
```

**Install all plugins at once:**

```bash
# On production computer
cd /path/to/dashboard

# Install each plugin
yarn install:plugin button-group-plugin .
yarn install:plugin card-plugin .
yarn install:plugin echarts-plugin .
yarn install:plugin gis-plugin .
yarn install:plugin http-api-plugin .
yarn install:plugin modal-plugin .
yarn install:plugin panel-plugin .
yarn install:plugin static-data-plugin .
yarn install:plugin table-plugin .
yarn install:plugin view-switcher-plugin .
```

Or create a script:

```bash
#!/bin/bash
# install-all-plugins.sh
PLUGINS=(
  "button-group-plugin"
  "card-plugin"
  "echarts-plugin"
  "gis-plugin"
  "http-api-plugin"
  "modal-plugin"
  "panel-plugin"
  "static-data-plugin"
  "table-plugin"
  "view-switcher-plugin"
)

for plugin in "${PLUGINS[@]}"; do
  echo "Installing $plugin..."
  yarn install:plugin "$plugin" .
done
```

### Option 2: Manual Installation

If the installation script is not available on production:

1. **Copy plugins to source directory:**

```bash
# On production computer
cd /path/to/dashboard

# Copy each plugin to appropriate category
cp -r dist/plugins/button-group-plugin src/plugins/presentation/
cp -r dist/plugins/card-plugin src/plugins/presentation/
cp -r dist/plugins/echarts-plugin src/plugins/presentation/
cp -r dist/plugins/gis-plugin src/plugins/presentation/
cp -r dist/plugins/modal-plugin src/plugins/presentation/
cp -r dist/plugins/panel-plugin src/plugins/presentation/
cp -r dist/plugins/table-plugin src/plugins/presentation/
cp -r dist/plugins/view-switcher-plugin src/plugins/presentation/
cp -r dist/plugins/http-api-plugin src/plugins/data-source/
cp -r dist/plugins/static-data-plugin src/plugins/data-source/
```

2. **Register plugins in `src/plugins/index.ts`:**

Edit `src/plugins/index.ts` and add:

```typescript
// Presentation plugins
import buttonGroupPluginList from './presentation/button-group-plugin/plugin-list';
import cardPluginList from './presentation/card-plugin/plugin-list';
import echartsPluginList from './presentation/echarts-plugin/plugin-list';
import gisPluginList from './presentation/gis-plugin/plugin-list';
import modalPluginList from './presentation/modal-plugin/plugin-list';
import panelPluginList from './presentation/panel-plugin/plugin-list';
import tablePluginList from './presentation/table-plugin/plugin-list';
import viewSwitcherPluginList from './presentation/view-switcher-plugin/plugin-list';

// Data source plugins
import httpApiPluginList from './data-source/http-api-plugin/plugin-list';
import staticDataPluginList from './data-source/static-data-plugin/plugin-list';

export const pluginLists = [
  // ... existing plugins
  buttonGroupPluginList.pluginList,
  cardPluginList.pluginList,
  echartsPluginList.pluginList,
  gisPluginList.pluginList,
  modalPluginList.pluginList,
  panelPluginList.pluginList,
  tablePluginList.pluginList,
  viewSwitcherPluginList.pluginList,
  httpApiPluginList.pluginList,
  staticDataPluginList.pluginList,
];

export const pluginClasses = {
  // ... existing plugins
  'button-group': buttonGroupPluginList.pluginClass,
  'card': cardPluginList.pluginClass,
  'echarts': echartsPluginList.pluginClass,
  'gis-plugin': gisPluginList.pluginClass,
  'modal': modalPluginList.pluginClass,
  'panel': panelPluginList.pluginClass,
  'table': tablePluginList.pluginClass,
  'view-switcher': viewSwitcherPluginList.pluginClass,
  'http-api-plugin': httpApiPluginList.pluginClass,
  'static-data-plugin': staticDataPluginList.pluginClass,
};
```

## Step 3: Rebuild Production System

After installing plugins, rebuild the production system:

```bash
# On production computer
cd /path/to/dashboard

# Validate plugins first (optional)
yarn validate-plugins

# Build production
yarn build

# Or build with validation
yarn build:validate
```

## Step 4: Restart Production Server

If you have a production server running, restart it:

```bash
# Stop the server
# (method depends on how you're running it)

# Start the server
yarn server
# or
pm2 restart dashboard
# or
systemctl restart dashboard
```

## Step 5: Verify Installation

1. **Check plugin registration:**
   ```bash
   yarn validate-plugins
   ```

2. **Test in dashboard:**
   - Open the dashboard in browser
   - Create or edit a dashboard JSON
   - Add one of the installed plugins
   - Verify it renders correctly

## Quick Reference

### All Plugin IDs:
- `button-group-plugin`
- `card-plugin`
- `echarts-plugin`
- `gis-plugin`
- `http-api-plugin`
- `modal-plugin`
- `panel-plugin`
- `static-data-plugin`
- `table-plugin`
- `view-switcher-plugin`

### Installation Command Template:
```bash
yarn install:plugin [plugin-id] [production-path]
```

### Example Full Workflow:
```bash
# 1. Transfer (from development machine)
scp -r dist/plugins/ user@production:/var/www/dashboard/dist/

# 2. Install (on production machine)
cd /var/www/dashboard
yarn install:plugin echarts-plugin .

# 3. Rebuild (on production machine)
yarn build

# 4. Restart server (on production machine)
pm2 restart dashboard
```

## Troubleshooting

### Plugin not found after installation
- Check that plugin files are in correct directory: `src/plugins/[category]/[plugin-id]/`
- Verify `plugin-list.ts` exists in plugin directory
- Check that plugin is registered in `src/plugins/index.ts`

### Build errors
- Ensure all dependencies are installed: `yarn install`
- Check TypeScript errors: `yarn type-check`
- Validate plugins: `yarn validate-plugins`

### Plugin not appearing in dashboard
- Clear browser cache
- Check browser console for errors
- Verify plugin ID matches in dashboard JSON

