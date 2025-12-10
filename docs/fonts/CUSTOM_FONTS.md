# Custom Fonts Support

The DataViva platform supports loading custom fonts (Google Fonts or custom font files) directly from the dashboard JSON configuration.

## Overview

You can specify fonts in your dashboard JSON that are not installed on the system. The platform will automatically:

1. **Detect fonts** used in your dashboard configuration
2. **Load Google Fonts** automatically for common fonts
3. **Load custom font files** if configured
4. **Apply fonts** to your dashboard elements

## Configuration

### Method 1: Google Fonts (Recommended)

Add a `fonts` array to your dashboard JSON:

```json
{
  "version": "2.0.0",
  "metadata": { ... },
  "fonts": [
    {
      "family": "Inter",
      "googleFontsUrl": "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
    },
    {
      "family": "Roboto Mono",
      "googleFontsUrl": "https://fonts.googleapis.com/css2?family=Roboto+Mono:wght@400;700&display=swap"
    }
  ],
  "header": {
    "titleStyle": {
      "fontFamily": "Inter, sans-serif"
    }
  }
}
```

### Method 2: Custom Font Files

For custom font files, specify the file paths:

```json
{
  "fonts": [
    {
      "family": "CustomFont",
      "fontFiles": {
        "woff2": "/fonts/custom-font.woff2",
        "woff": "/fonts/custom-font.woff"
      }
    }
  ],
  "header": {
    "titleStyle": {
      "fontFamily": "CustomFont, sans-serif"
    }
  }
}
```

### Method 3: Auto-Detection (No Configuration Needed)

For common Google Fonts, the platform can auto-detect and load them:

**Supported auto-detected fonts:**
- Inter
- Roboto
- Roboto Mono
- Open Sans
- Lato
- Montserrat
- Poppins
- Source Sans Pro

Simply use the font name in your JSON:

```json
{
  "header": {
    "titleStyle": {
      "fontFamily": "Inter, sans-serif"
    }
  }
}
```

The platform will automatically load the font from Google Fonts.

## Font Configuration Properties

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `family` | string | Yes | Font family name (must match the name used in `fontFamily`) |
| `googleFontsUrl` | string | No | Google Fonts CSS URL |
| `fontFiles` | object | No | Custom font file paths |
| `fontFiles.woff2` | string | No | WOFF2 font file path |
| `fontFiles.woff` | string | No | WOFF font file path |
| `fontFiles.ttf` | string | No | TTF font file path |
| `fontFiles.otf` | string | No | OTF font file path |
| `weights` | array | No | Font weights to load (for Google Fonts) |
| `styles` | array | No | Font styles to load (normal, italic) |

## Usage Examples

### Example 1: Google Fonts with Multiple Weights

```json
{
  "fonts": [
    {
      "family": "Poppins",
      "googleFontsUrl": "https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600;700&display=swap"
    }
  ],
  "header": {
    "titleStyle": {
      "fontFamily": "Poppins, sans-serif",
      "fontWeight": 700
    },
    "descriptionStyle": {
      "fontFamily": "Poppins, sans-serif",
      "fontWeight": 400
    }
  }
}
```

### Example 2: Custom Font Files

```json
{
  "fonts": [
    {
      "family": "MyCustomFont",
      "fontFiles": {
        "woff2": "/fonts/my-custom-font.woff2",
        "woff": "/fonts/my-custom-font.woff"
      }
    }
  ],
  "header": {
    "titleStyle": {
      "fontFamily": "MyCustomFont, sans-serif"
    }
  }
}
```

### Example 3: Multiple Fonts

```json
{
  "fonts": [
    {
      "family": "Inter",
      "googleFontsUrl": "https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap"
    },
    {
      "family": "Roboto Mono",
      "googleFontsUrl": "https://fonts.googleapis.com/css2?family=Roboto+Mono:wght@400;700&display=swap"
    }
  ],
  "header": {
    "titleStyle": {
      "fontFamily": "Inter, sans-serif"
    }
  },
  "pages": [
    {
      "id": "page1",
      "title": "Page 1",
      "plugins": [
        {
          "id": "code-display",
          "pluginId": "code",
          "config": {
            "fontFamily": "Roboto Mono, monospace"
          }
        }
      ]
    }
  ]
}
```

## Where Fonts Are Applied

Fonts are automatically detected and loaded from:

1. **Header styles**: `header.titleStyle.fontFamily`, `header.descriptionStyle.fontFamily`
2. **Theme styles**: `theme.commonStyles.*.fontFamily`
3. **Page styles**: `pages[].styles.fontFamily`
4. **Plugin configs**: Any `fontFamily` property in plugin configurations

## Best Practices

1. **Always provide fallback fonts**: Use `"Inter, sans-serif"` instead of just `"Inter"`
2. **Use WOFF2 format**: WOFF2 provides the best compression and browser support
3. **Preload critical fonts**: For custom fonts, consider adding `<link rel="preload">` in `index.html`
4. **Test font loading**: Check browser console for font loading warnings
5. **Use Google Fonts when possible**: They're optimized and cached globally

## Troubleshooting

### Font Not Loading

1. **Check console**: Look for warnings about font loading
2. **Verify font name**: Ensure `family` in `fonts` array matches the name in `fontFamily`
3. **Check file paths**: For custom fonts, ensure file paths are correct and accessible
4. **Network issues**: Google Fonts require internet connection

### Font Loading Slowly

1. **Use font-display: swap**: Already applied automatically
2. **Preload fonts**: Add preload links in `index.html` for critical fonts
3. **Optimize font files**: Use WOFF2 format and subset fonts when possible

## Technical Details

- Fonts are loaded **asynchronously** and **non-blocking**
- Font loading happens automatically when dashboard is loaded
- Fonts are cached to avoid reloading
- The platform uses the Font Loading API when available
- Falls back to timeout-based detection for older browsers
