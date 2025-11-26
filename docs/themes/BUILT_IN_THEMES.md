# Built-in Dashboard Themes

The platform includes built-in themes that can be used across all dashboards. These themes are stored in the `public/themes/` directory and can be easily referenced in dashboard configurations.

## Overview

Built-in themes provide a consistent, professional appearance for dashboards without requiring custom theme definitions. Each theme includes:

- **Design Tokens**: Colors, spacing, typography
- **Component Styles**: Styling for panels, headers, tables, charts, etc.
- **Background Patterns**: Reusable background patterns

## Theme Structure

Built-in themes are stored in the source code and follow a split-file structure:

**Source Location** (for development):
```
src/config/themes/
  ├── themes.json                    # Registry of all available themes
  ├── index.ts                       # TypeScript module for programmatic access
  └── {theme-name}/
      ├── theme-tokens.json          # Design tokens
      ├── theme-common-styles.json   # Component styles
      └── theme-backgrounds.json     # Background patterns
```

**Runtime Location** (auto-generated during build):
```
public/themes/
  ├── themes.json                    # Registry (copied from source)
  └── {theme-name}/
      ├── theme-tokens.json          # Design tokens (copied from source)
      ├── theme-common-styles.json   # Component styles (copied from source)
      └── theme-backgrounds.json     # Background patterns (copied from source)
```

Themes are automatically copied from `src/config/themes/` to `public/themes/` during the build process via a Vite plugin, making them accessible via URL while keeping them as part of the platform codebase.

## Using Built-in Themes

### In Split File Mode

Reference the theme files in your dashboard manifest:

```json
{
  "$schema": "../dashboard-schema.json",
  "version": "2.0.0",
  "mode": "split",
  "files": {
    "theme": [
      "themes/factory-dark/theme-tokens.json",
      "themes/factory-dark/theme-common-styles.json",
      "themes/factory-dark/theme-backgrounds.json"
    ]
  }
}
```ts

### In Single File Mode

You can load the theme files programmatically and merge them into your dashboard configuration, or include the theme data directly in your dashboard JSON.

## Available Themes

### Factory Dark

- **ID**: `factory-dark`
- **Name**: Factory Dark
- **Category**: Dark
- **Description**: A dark industrial theme with blue and purple accents, featuring glassmorphism effects and gradient backgrounds
- **Primary Color**: `#3b82f6`
- **Background Color**: `#0a0e1a`

**Features:**
- Dark background with subtle gradients
- Glassmorphism effects with backdrop blur
- Blue and purple accent colors
- Optimized for data visualization dashboards
- Includes plugin theme contributions (automatically merged from all plugins)

## Plugin Theme Contributions

Plugins can contribute default styling that is automatically merged with built-in themes. When a theme is applied, the platform:

1. Loads the base theme (built-in or custom)
2. Discovers all plugin theme contributions
3. Merges plugin contributions into the base theme
4. Applies the final merged theme

This ensures that plugins provide sensible defaults while still allowing themes and dashboard authors to override them.

**Priority**: Built-in Theme < Plugin Contributions < Dashboard JSON

For detailed information, see [Plugin Theme Contributions Guide](./PLUGIN_THEME_CONTRIBUTIONS.md).

## Theme Registry

The `themes.json` file serves as a registry of all available built-in themes. It includes metadata for each theme:

```json
{
  "themes": [
    {
      "id": "factory-dark",
      "name": "Factory Dark",
      "description": "...",
      "category": "dark",
      "preview": {
        "primaryColor": "#3b82f6",
        "backgroundColor": "#0a0e1a"
      },
      "files": [
        "factory-dark/theme-tokens.json",
        "factory-dark/theme-common-styles.json",
        "factory-dark/theme-backgrounds.json"
      ]
    }
  ]
}
```ts

## Adding New Built-in Themes

To add a new built-in theme:

1. **Create Theme Directory**: Create a new directory under `src/config/themes/` with your theme name (e.g., `src/config/themes/my-theme/`)

2. **Create Theme Files**: Add the three required theme files:
   - `theme-tokens.json` - Design tokens (colors, spacing, typography)
   - `theme-common-styles.json` - Component styles
   - `theme-backgrounds.json` - Background patterns

3. **Register Theme**: 
   - Add an entry to `src/config/themes/themes.json` with theme metadata
   - Import and register the theme in `src/config/themes/index.ts`

4. **Documentation**: Update this documentation with the new theme's details

The theme will be automatically copied to `public/themes/` during the build process.

## Theme File Format

### theme-tokens.json

Defines the theme name and design tokens:

```json
{
  "name": "theme-name",
  "tokens": {
    "colors": {
      "primary": "#3b82f6",
      "background": "#0a0e1a",
      ...
    },
    "spacing": {
      "xs": "4px",
      "sm": "8px",
      ...
    },
    "typography": {
      "fontSizes": { ... },
      "fontWeights": { ... }
    }
  }
}
```ts

### theme-common-styles.json

Defines component-specific styles:

```json
{
  "commonStyles": {
    "panel": {
      "headerStyle": { ... },
      "cardStyle": { ... },
      "contentStyle": { ... }
    },
    "table": {
      "headerStyle": { ... },
      "rowStyle": { ... },
      ...
    },
    "chart": { ... }
  }
}
```ts

### theme-backgrounds.json

Defines background patterns:

```json
{
  "backgrounds": {
    "pattern-name": {
      "type": "pattern",
      "pattern": {
        "type": "grid",
        "color": "rgba(255,255,255,0.05)",
        "size": 30
      },
      "opacity": 0.9
    }
  }
}
```

## Best Practices

1. **Consistent Naming**: Use kebab-case for theme IDs and directory names
2. **Complete Coverage**: Ensure all component types have appropriate styles
3. **Accessibility**: Maintain sufficient contrast ratios for text readability
4. **Performance**: Keep theme files optimized and avoid excessive nesting
5. **Documentation**: Include clear descriptions and preview information

## Migration from Dashboard-Specific Themes

If you have a theme in a dashboard that you want to make built-in:

1. Copy the theme files from the dashboard's theme directory
2. Create a new directory under `src/config/themes/` with an appropriate name
3. Copy the three theme files to the new directory
4. Register the theme in `src/config/themes/themes.json` and `src/config/themes/index.ts`
5. Update dashboard manifests to reference the built-in theme paths (e.g., `/themes/factory-dark/theme-tokens.json`)
6. Rebuild the application to copy the theme to `public/themes/`

