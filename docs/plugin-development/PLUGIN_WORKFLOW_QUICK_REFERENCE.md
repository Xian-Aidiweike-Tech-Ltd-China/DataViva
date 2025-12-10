# Plugin Development Workflow - Quick Reference

## 🚀 Complete Workflow

### 1. Develop Plugin

```bash
# Create new plugin
yarn create-plugin

# Start development server
yarn dev:all

# Access dashboard at http://localhost:3002
# Develop your plugin in src/plugins/[category]/[plugin-name]/
```

### 2. Validate Plugin

```bash
# Validate plugin structure
yarn validate-plugins
```

### 3. Build Plugin

```bash
# Package single plugin (default: packages source files)
yarn build:plugin [plugin-id]

# Package all plugins
yarn build:plugins

# Package with TypeScript compilation
yarn build:plugin [plugin-id] --compile

# Package standalone (for dynamic loading)
yarn build:plugin [plugin-id] --standalone
```

### 4. Install in Production

```bash
# Install plugin to production system
yarn install:plugin [plugin-id] [production-path]

# Example:
yarn install:plugin echarts /var/www/dashboard
```

### 5. Rebuild Production

```bash
# In production directory
cd [production-path]
yarn build
# Restart server if needed
```

## 📋 Common Commands

| Task | Command |
|------|---------|
| Create plugin | `yarn create-plugin` |
| Start dev server | `yarn dev:all` |
| Validate plugin | `yarn validate-plugins` |
| Build plugin | `yarn build:plugin [id]` |
| Build all plugins | `yarn build:plugins` |
| Install plugin | `yarn install:plugin [id] [path]` |
| Build production | `yarn build` |

## 📁 Plugin Structure

```
src/plugins/[category]/[plugin-name]/
├── src/
│   ├── metadata.ts           # Plugin metadata (REQUIRED - single source of truth)
│   ├── index.ts              # Main plugin class
│   ├── components/           # Vue components (optional)
│   ├── utils/                # Utilities (optional)
│   ├── types/                # TypeScript types (optional)
│   └── schemas/              # Configuration schemas (optional)
├── plugin-list.ts            # Plugin registration (REQUIRED)
├── package.json              # Plugin metadata
├── manifest.json             # Plugin manifest (optional)
└── README.md                 # Documentation
```

## 🔍 Troubleshooting

### Plugin not found
- Check plugin ID matches in all files
- Verify plugin is in correct category directory
- Ensure `plugin-list.ts` exists

### Build fails
- Run `yarn type-check` to check TypeScript errors
- Verify all dependencies are installed
- Check `package.json` has build script

### Installation fails
- Verify production path exists
- Check file permissions
- Ensure plugin is built first

## 📚 Documentation

- **Complete Guide**: `docs/PLUGIN_DEVELOPMENT_BUILD_INSTALL.md`
- **Development Guide**: `docs/PLUGIN_DEVELOPMENT.md`
- **Quick Start**: `QUICK_START_PLUGIN_DEVELOPMENT.md`

---

**Need help?** Check the full documentation or review existing plugins in `src/plugins/`

