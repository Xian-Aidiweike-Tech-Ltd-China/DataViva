# Built-in Themes Source

This directory contains the source files for built-in dashboard themes. These themes are part of the platform codebase and are automatically copied to `public/themes/` during the build process.

## Structure

```
src/config/themes/
  ├── themes.json              # Registry of all available themes
  ├── index.ts                 # TypeScript module for programmatic access
  ├── README.md                # This file
  └── {theme-name}/
      ├── theme-tokens.json         # Design tokens
      ├── theme-common-styles.json  # Component styles
      └── theme-backgrounds.json    # Background patterns
```

## Usage

### Programmatic Access

Import the theme utilities:

```typescript
import { getBuiltInTheme, getAvailableThemes, getBuiltInThemeUrls } from '@/config/themes';

// Get a theme by ID
const theme = getBuiltInTheme('factory-dark');

// Get all available themes
const themes = getAvailableThemes();

// Get theme file URLs for dashboard manifest
const urls = getBuiltInThemeUrls('factory-dark');
// Returns: ['/themes/factory-dark/theme-tokens.json', ...]
```

### Dashboard Manifest

Reference built-in themes in dashboard manifests:

```json
{
  "files": {
    "theme": [
      "themes/factory-dark/theme-tokens.json",
      "themes/factory-dark/theme-common-styles.json",
      "themes/factory-dark/theme-backgrounds.json"
    ]
  }
}
```

## Adding a New Theme

1. Create a new directory: `src/config/themes/my-theme/`
2. Add the three theme files
3. Update `themes.json` with theme metadata
4. Import and register in `index.ts`:

```typescript
import myThemeTokens from './my-theme/theme-tokens.json';
import myThemeStyles from './my-theme/theme-common-styles.json';
import myThemeBackgrounds from './my-theme/theme-backgrounds.json';

const themeData: Record<string, ThemeConfig & { backgrounds?: any }> = {
  // ... existing themes
  'my-theme': {
    name: myThemeTokens.name,
    tokens: myThemeTokens.tokens,
    commonStyles: myThemeStyles.commonStyles,
    backgrounds: myThemeBackgrounds.backgrounds
  }
};
```

The theme will be automatically copied to `public/themes/` during build.

